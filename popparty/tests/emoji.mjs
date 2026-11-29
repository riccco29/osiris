// Emojis trop récents : sur beaucoup de télés Android (Android 9 à 11) ils s'affichent en carré vide ou pas du tout
// (le logo d'un jeu disparaît). On refuse donc les emojis postérieurs à Unicode 11 (2018) dans le code.
//   node tests/emoji.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const RANGES = [
  [0x1fa70, 0x1faff], // Unicode 12 à 15 (🪀 🪙 🪝 🪢 🪿 🫗 …)
  [0x1f7e0, 0x1f7eb], // ronds et carrés de couleur (🟡 🟢 🟩 🟨 …)
  [0x1f9a5, 0x1f9aa], // 🦥 🦦 🦧 🦨 🦩 🦪
  [0x1f9ae, 0x1f9af], // 🦮 🦯
  [0x1f9ba, 0x1f9bf], // 🦺 🦻 🦼 🦽 🦾 🦿
  [0x1f9c3, 0x1f9ca], // 🧃 🧄 🧅 🧆 🧇 🧈 🧉 🧊
  [0x1f9cd, 0x1f9cf], // 🧍 🧎 🧏
  [0x1f971, 0x1f972], // 🥱 🥲
  [0x1f977, 0x1f978], // 🥷 🥸
  [0x1f6d5, 0x1f6d7],
  [0x1f6fb, 0x1f6fc],
  [0x1f90c, 0x1f90c],
  [0x1f93f, 0x1f93f],
];
const bad = [];
function walk(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name === 'node_modules' || f.name === 'vendor' || f.name.startsWith('.')) continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p);
    else if (/\.(js|html|css)$/.test(f.name)) {
      const s = fs.readFileSync(p, 'utf8');
      const lines = s.split('\n');
      lines.forEach((line, i) => {
        for (const ch of line) {
          const c = ch.codePointAt(0);
          if (RANGES.some(([a, b]) => c >= a && c <= b)) bad.push(`${path.relative(ROOT, p)}:${i + 1} ${ch} (U+${c.toString(16).toUpperCase()})`);
        }
      });
    }
  }
}
walk(path.join(ROOT, 'server'));
walk(path.join(ROOT, 'public'));
if (bad.length) {
  console.log(`✗ emoji : ${bad.length} emoji trop récent(s) pour les télés Android anciennes`);
  for (const b of bad.slice(0, 20)) console.log('  - ' + b);
  process.exit(1);
}
console.log('✓ emoji : aucun emoji postérieur à Unicode 11 (les logos s’affichent sur les vieilles télés)');
