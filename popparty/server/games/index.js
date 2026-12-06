import Quiz from './quiz.js';
import Train from './train.js';
import { Gomoku, Othello, Breakthrough, Isola } from './board1.js';
import { Awale, Nim, Boxes, FoxGeese } from './board2.js';
import { Hex, Pentago, Quixo, Moulin, Halma } from './board3.js';
import { Rpsls, Pig, GuessNum, D421 } from './choice1.js';
import { Wordle, Hangman, Anagram, QuizDuel, TrueFalse } from './word1.js';
import { Snake, Flappy, Dodge, Coins, Stack, Archery, Fishing, Rhythm } from './arcade1.js';
import JustePrix from './justeprix.js';
import { PhotoSafari, PhotoGrimace, PhotoCaption, PhotoZoom } from './photo.js';
import { WhoAmI, Rebus, Intrus, Flags, BlindTest } from './qz.js';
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
import Kolor from './kolor.js';
import Cheat from './cheat.js';
import Oie from './oie.js';
import Checkers from './checkers.js';
import Uttt from './uttt.js';
import Naval from './naval.js';
import Ludo from './ludo.js';
import Race from './race.js';
import Drag from './drag.js';
import Artillery from './artillery.js';
import Hockey from './hockey.js';
import Darts from './darts.js';
import Burger from './burger.js';
import Cooking from './cooking.js';
import Mastermind from './mastermind.js';
import Maze from './maze.js';
import Blackjack from './blackjack.js';
import TruthDare from './truthdare.js';
import Never from './never.js';
import Compat from './compat.js';
import Rummy from './rummy.js';
import Chess from './chess.js';
import Poker from './poker.js';
import Sumo from './sumo.js';
import Cowboys from './cowboys.js';
import Basket from './basket.js';
import MemoryDuel from './memoryduel.js';
import Cocktail from './cocktail.js';
import Roulette from './roulette.js';
import Bowling from './bowling.js';

// Ordre = ordre d'affichage dans le menu (grille de 10 colonnes × 5 lignes).
const ALL = [
  Quiz, Estim, Bluff, Quip, Bac,
  Brain, Draw, Wolf, Spy, Liar,
  Likely, Code, C4, Tron, Tank,
  Pong, Bomb, Tug, Mole, Simon,
  // Jeux à deux (des robots complètent si besoin)
  Kolor, Cheat, Oie, Checkers, Uttt, Naval, Ludo,
  Race, Drag, Artillery, Hockey, Darts,
  Burger, Cooking, Mastermind, Maze, Blackjack,
  TruthDare, Never, Compat, Rummy,
  Chess, Poker, Sumo, Cowboys, Basket,
  MemoryDuel, Cocktail, Roulette, Bowling,
  Train,
  Gomoku, Othello, Breakthrough, Isola,
  Awale, Nim, Boxes, FoxGeese,
  Hex, Pentago, Quixo, Moulin, Halma,
  Rpsls, Pig, GuessNum, D421,
  Wordle, Hangman, Anagram, QuizDuel, TrueFalse,
  Snake, Flappy, Dodge, Coins, Stack, Archery, Fishing, Rhythm,
  JustePrix,
  PhotoSafari, PhotoGrimace, PhotoCaption, PhotoZoom,
  WhoAmI, Rebus, Intrus, Flags, BlindTest,
];

// Catalogue plafonné (91 jeux).
const MAX_GAMES = 150;
const LIST = ALL.slice(0, MAX_GAMES);

// Catégories des 20 premiers jeux (les nouveaux jeux déclarent leurs tags dans leur propre meta).
const TAGS = {
  quiz: ['quiz', 'reflexion'], estim: ['quiz'], bluff: ['drole'], quip: ['drole'], bac: ['reflexion'], brain: ['reflexion'],
  draw: ['drole'], wolf: ['strategie', 'equipe'], spy: ['strategie', 'drole'], liar: ['strategie', 'cartes'], likely: ['drole'],
  code: ['strategie', 'equipe'], c4: ['plateau', 'strategie'], tron: ['action', 'course'], tank: ['action', 'strategie'],
  pong: ['action'], bomb: ['action', 'drole'], tug: ['action', 'equipe'], mole: ['action'], simon: ['reflexion'],
};
for (const G of ALL) G.meta.tags ??= TAGS[G.meta.id] ?? [];

export const GAMES = Object.fromEntries(LIST.map((G) => [G.meta.id, G]));
export const CATALOG = LIST.map((G) => G.meta);
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((m) => [m.id, m]));
