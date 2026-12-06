import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Room } from './room.js';
import { roomCode, lanAddresses } from './util.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT) || 3000;

// Journal des erreurs dans un fichier (LOG_FILE, fourni par l'appli Android) : sur une télé il n'y a pas de console.
const LOG_FILE = process.env.LOG_FILE;
let logCount = 0;
function logLine(level, args) {
  if (!LOG_FILE) return;
  try {
    const text = args.map((a) => (a instanceof Error ? a.stack : typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    fs.appendFileSync(LOG_FILE, `${new Date().toISOString()} ${level} ${text}\n`);
    if (++logCount % 50 === 0 && fs.statSync(LOG_FILE).size > 400000) fs.renameSync(LOG_FILE, `${LOG_FILE}.1`);
  } catch {
    /* journal indisponible : on ne bloque jamais le jeu pour ça */
  }
}
for (const level of ['error', 'warn']) {
  const orig = console[level].bind(console);
  console[level] = (...a) => {
    logLine(level.toUpperCase(), a);
    orig(...a);
  };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

class Manager {
  constructor() {
    this.rooms = new Map();
    setInterval(() => this.sweep(), 10 * 60 * 1000).unref();
  }

  info() {
    // PUBLIC_HOST permet de forcer l'adresse affichée dans le QR code (ex. IP du Raspberry Pi).
    const forced = process.env.PUBLIC_HOST ? [process.env.PUBLIC_HOST] : [];
    return { port: PORT, lan: [...forced, ...lanAddresses()] };
  }

  create() {
    let code;
    do code = roomCode();
    while (this.rooms.has(code));
    const room = new Room(code, this);
    this.rooms.set(code, room);
    return room;
  }

  /** Supprime les salons abandonnés depuis plus de 3 h. */
  sweep() {
    const now = Date.now();
    for (const [code, room] of this.rooms) {
      const alive = room.tv || [...room.players.values()].some((p) => p.connected);
      if (!alive && now - room.lastActive > 3 * 3600 * 1000) {
        room.destroy();
        this.rooms.delete(code);
      }
    }
  }

  handle(ws, raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg.t !== 'string') return;

    // Anti-flood simple : 120 messages / seconde par connexion.
    const now = Date.now();
    if (now - (ws._win ?? 0) > 1000) {
      ws._win = now;
      ws._cnt = 0;
    }
    if (++ws._cnt > 120) return;

    if (!ws.room) {
      if (msg.t === 'tv') {
        let room = msg.code ? this.rooms.get(String(msg.code).toUpperCase()) : null;
        if (room && msg.tvToken !== room.tvToken) room = null;
        room ??= this.create();
        room.attachTv(ws);
      } else if (msg.t === 'join') {
        const room = this.rooms.get(String(msg.code ?? '').toUpperCase().trim());
        if (!room) {
          ws.send(JSON.stringify({ t: 'err', code: 'noroom', msg: 'Salon introuvable. Vérifie le code affiché sur la TV.' }));
          return;
        }
        const res = room.join(ws, msg);
        if (res.error) ws.send(JSON.stringify({ t: 'err', code: 'full', msg: res.error }));
      } else if (msg.t === 'ping') {
        ws.send(JSON.stringify({ t: 'pong', now: Date.now(), c: msg.c }));
      }
      return;
    }
    ws.room.onMessage(ws, msg);
  }
}

// Dernier filet de sécurité : une erreur inattendue ne doit jamais interrompre la soirée.
process.on('uncaughtException', (err) => console.error('Erreur non interceptée :', err));
process.on('unhandledRejection', (err) => console.error('Promesse rejetée :', err));

const mgr = new Manager();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let p = decodeURIComponent(url.pathname);

    if (p === '/api/info') {
      res.writeHead(200, { 'content-type': MIME['.json'], 'cache-control': 'no-store' });
      res.end(JSON.stringify(mgr.info()));
      return;
    }
    if (p === '/api/log') {
      // Dernières lignes du journal d'erreurs (pour comprendre un incident sur la télé).
      let text = '(journal désactivé)';
      if (LOG_FILE) {
        try {
          text = fs.readFileSync(LOG_FILE, 'utf8').split('\n').slice(-200).join('\n') || '(journal vide)';
        } catch {
          text = '(journal vide)';
        }
      }
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
      res.end(text);
      return;
    }
    const ph = /^\/photo\/([A-Za-z0-9]{3,10})\/([A-Za-z0-9]{6,32})\.jpg$/.exec(p);
    if (ph) {
      const buf = mgr.rooms.get(ph[1].toUpperCase())?.photos.get(ph[2]);
      if (!buf) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('404');
        return;
      }
      res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': buf.length, 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' });
      res.end(buf);
      return;
    }
    if (p === '/qr') {
      const text = url.searchParams.get('u') ?? '';
      if (!text || text.length > 300) {
        res.writeHead(400).end('bad request');
        return;
      }
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0b0b1a', light: '#ffffff' } });
      res.writeHead(200, { 'content-type': MIME['.svg'], 'cache-control': 'public, max-age=3600' });
      res.end(svg);
      return;
    }
    if (p === '/') p = '/index.html';
    if (p === '/tv') p = '/tv.html';
    if (p === '/play') p = '/play.html';

    const file = path.resolve(PUBLIC_DIR, '.' + p);
    if (!file.startsWith(PUBLIC_DIR + path.sep)) {
      res.writeHead(403).end('forbidden');
      return;
    }
    const data = await fs.promises.readFile(file).catch(() => null);
    if (!data) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('404');
      return;
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    res.end(data);
  } catch (err) {
    console.error(err);
    res.writeHead(500).end('erreur');
  }
});

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 512 * 1024 });
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', (raw) => {
    try {
      mgr.handle(ws, raw.toString());
    } catch (err) {
      console.error('erreur message', err);
    }
  });
  ws.on('close', () => {
    try {
      ws.room?.onClose(ws);
    } catch (err) {
      console.error('erreur fermeture', err);
    }
  });
  ws.on('error', () => {});
});

// Détecte les connexions mortes (téléphone en veille, Wi-Fi coupé…).
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {
      /* ignoré */
    }
  }
}, 15000).unref();

server.listen(PORT, '0.0.0.0', () => {
  const lan = lanAddresses();
  console.log('\n  🎉  POP PARTY — 91 mini-jeux, la TV affiche, les téléphones jouent\n');
  console.log(`  📺  Écran TV (à ouvrir dans le navigateur de la TV / du PC) :`);
  console.log(`      http://localhost:${PORT}/tv`);
  for (const ip of lan) console.log(`      http://${ip}:${PORT}/tv`);
  console.log(`\n  📱  Les joueurs scannent le QR code affiché sur la TV.\n`);
  if (process.env.OPEN_TV) {
    // Ouvre l'écran TV dans le navigateur par défaut (lanceurs en un clic).
    const url = `http://localhost:${PORT}/tv`;
    const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
    exec(cmd, () => {});
  }
});

export { server, mgr };
