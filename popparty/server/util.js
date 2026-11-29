import os from 'node:os';
import { readFileSync } from 'node:fs';

export const rnd = (n) => Math.floor(Math.random() * n);
export const rndRange = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[rnd(arr.length)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Prend n éléments distincts au hasard. */
export function sample(arr, n) {
  return shuffle(arr).slice(0, n);
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function roomCode() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[rnd(CODE_CHARS.length)];
  return c;
}

export function uid(len = 10) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[rnd(chars.length)];
  return s;
}

// Table d'accents : Node pour Android est compilé sans ICU, où normalize('NFD') ne décompose rien.
const FOLD = { à: 'a', â: 'a', ä: 'a', á: 'a', ã: 'a', å: 'a', ç: 'c', é: 'e', è: 'e', ê: 'e', ë: 'e', î: 'i', ï: 'i', í: 'i', ì: 'i', ô: 'o', ö: 'o', ó: 'o', ò: 'o', õ: 'o', ù: 'u', û: 'u', ü: 'u', ú: 'u', ÿ: 'y', ý: 'y', ñ: 'n', œ: 'oe', æ: 'ae' };
const FOLD_RE = /[àâäáãåçéèêëîïíìôöóòõùûüúÿýñœæ]/gi;
const fold = (s) => s.replace(FOLD_RE, (c) => {
  const r = FOLD[c.toLowerCase()];
  return c === c.toLowerCase() ? r : r.toUpperCase();
});

/** Minuscules, sans accents ni ponctuation : pour comparer des réponses saisies. */
export function norm(s) {
  return fold(String(s ?? ''))
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lettre ou chiffre ? Sans \p{L} (Node pour Android n'a pas ICU : ces expressions y sont une erreur de syntaxe). */
export function isAlnum(c) {
  return /[0-9]/.test(c) || c.toLowerCase() !== c.toUpperCase();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function cleanText(s, max = 80) {
  return String(s ?? '')
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Adresses IPv4 locales (réseau Wi-Fi / Ethernet), pour construire l'URL des manettes. */
export function lanAddresses() {
  const out = [];
  // Version Android TV : l'application écrit l'adresse IP de la télé dans un fichier (relu à chaque appel,
  // car Android interdit à Node de lister les interfaces réseau et l'adresse peut changer).
  if (process.env.PUBLIC_HOST_FILE) {
    try {
      const ip = readFileSync(process.env.PUBLIC_HOST_FILE, 'utf8').trim();
      if (ip) return [ip];
    } catch {
      /* fichier pas encore écrit */
    }
  }
  try {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const i of list ?? []) {
        if (i.family === 'IPv4' && !i.internal) out.push(i.address);
      }
    }
  } catch {
    /* interfaces réseau inaccessibles (ex. Android) */
  }
  // Les réseaux domestiques (192.168.x, 10.x) en premier.
  out.sort((a, b) => Number(b.startsWith('192.168.')) - Number(a.startsWith('192.168.')));
  return out;
}

export const COLORS = [
  '#ff4d6d', '#ffb703', '#2ec4b6', '#4cc9f0', '#b388ff', '#80ed99',
  '#ff8fab', '#f77f00', '#00b4d8', '#e9ff70', '#c77dff', '#ff6b35',
];

export const AVATARS = [
  '🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐯', '🐵', '🐧', '🐶', '🐱', '🐰',
  '🦉', '🐲', '🦖', '🐝', '🦋', '🐳', '🦈', '🐢', '🐷', '🐨', '🦔', '🐹',
];
