import Quiz from './quiz.js';
import Estim from './estim.js';
import Bluff from './bluff.js';
import Quip from './quip.js';
import Bac from './bac.js';
import Brain from './brain.js';
import Draw from './draw.js';
import Wolf from './wolf.js';
import Spy from './spy.js';
import Liar from './liar.js';
import Likely from './likely.js';
import Code from './code.js';
import C4 from './c4.js';
import Tron from './tron.js';
import Tank from './tank.js';
import Pong from './pong.js';
import Bomb from './bomb.js';
import Tug from './tug.js';
import Mole from './mole.js';
import Simon from './simon.js';

// Ordre = ordre d'affichage dans le menu (grille de 5 colonnes × 4 lignes).
const LIST = [
  Quiz, Estim, Bluff, Quip, Bac,
  Brain, Draw, Wolf, Spy, Liar,
  Likely, Code, C4, Tron, Tank,
  Pong, Bomb, Tug, Mole, Simon,
];

// Catégories des 20 premiers jeux (les nouveaux jeux déclarent leurs tags dans leur propre meta).
const TAGS = {
  quiz: ['quiz', 'reflexion'], estim: ['quiz'], bluff: ['drole'], quip: ['drole'], bac: ['reflexion'], brain: ['reflexion'],
  draw: ['drole'], wolf: ['strategie', 'equipe'], spy: ['strategie', 'drole'], liar: ['strategie', 'cartes'], likely: ['drole'],
  code: ['strategie', 'equipe'], c4: ['plateau', 'strategie'], tron: ['action', 'course'], tank: ['action', 'strategie'],
  pong: ['action'], bomb: ['action', 'drole'], tug: ['action', 'equipe'], mole: ['action'], simon: ['reflexion'],
};
for (const G of LIST) G.meta.tags ??= TAGS[G.meta.id] ?? [];

export const GAMES = Object.fromEntries(LIST.map((G) => [G.meta.id, G]));
export const CATALOG = LIST.map((G) => G.meta);
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((m) => [m.id, m]));
