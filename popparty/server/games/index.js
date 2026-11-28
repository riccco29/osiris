import Quiz from './quiz.js';
import Estim from './estim.js';
import Bluff from './bluff.js';
import Quip from './quip.js';
import Bac from './bac.js';
import Brain from './brain.js';
import Draw from './draw.js';
import Wolf from './wolf.js';
import Spy from './spy.js';

// Ordre = ordre d'affichage dans le menu (grille de 5 colonnes).
const LIST = [Quiz, Estim, Bluff, Quip, Bac, Brain, Draw, Wolf, Spy];

export const GAMES = Object.fromEntries(LIST.map((G) => [G.meta.id, G]));
export const CATALOG = LIST.map((G) => G.meta);
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((m) => [m.id, m]));
