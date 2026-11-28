// Cartes à jouer classiques (rendu CSS) partagées par plusieurs jeux.
import { injectCSS } from './common.js';

export const SUITS = ['♠', '♥', '♦', '♣'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

injectCSS('playing-cards', `
.pc{--w:4.6rem;position:relative;width:var(--w);height:calc(var(--w)*1.42);border-radius:calc(var(--w)*.12);background:linear-gradient(160deg,#fff,#e8e8f0);color:#1a1a2e;box-shadow:0 .25rem .7rem #0009;flex:none;font-weight:900;display:inline-block;transition:transform .15s}
.pc.red{color:#d62839}
.pc .r{position:absolute;top:.2rem;left:.3rem;font-size:calc(var(--w)*.3);line-height:1}
.pc .r2{position:absolute;bottom:.2rem;right:.3rem;font-size:calc(var(--w)*.3);line-height:1;transform:rotate(180deg)}
.pc .s{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--w)*.62)}
.pc.back{background:repeating-linear-gradient(45deg,#3b2a8a 0 .4rem,#4d3aa8 .4rem .8rem);border:calc(var(--w)*.05) solid #fff}
.pc.back *{display:none}
.pc.joker{background:linear-gradient(160deg,#fff,#f3dcff);color:#9b2dca}
.pc.sel{transform:translateY(-.8rem);box-shadow:0 0 1rem var(--yel),0 .25rem .7rem #0009}
.pc.sm{--w:3.2rem}.pc.lg{--w:7rem}.pc.xl{--w:9rem}
`);

/** c = {s: 0..3, r: 0..12} (couleur, rang). Retourne le HTML d'une carte. */
export function playingCard(c, cls = '', attrs = '') {
  if (!c) return `<div class="pc back ${cls}" ${attrs}></div>`;
  if (c.j) return `<div class="pc joker ${cls}" ${attrs}><span class="s">🃏</span></div>`;
  const red = c.s === 1 || c.s === 2;
  const r = RANKS[c.r];
  const s = SUITS[c.s];
  return `<div class="pc ${red ? 'red' : ''} ${cls}" ${attrs}><span class="r">${r}<br>${s}</span><span class="s">${s}</span><span class="r2">${r}<br>${s}</span></div>`;
}
export const backCard = (cls = '') => playingCard(null, cls);
