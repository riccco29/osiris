// Thèmes pour les robots de « Noms de Code » : un chef espion robot donne le nom du thème comme indice,
// et des coéquipiers robots devinent les mots de la grille qui appartiennent au thème de l'indice.
import { norm } from '../util.js';

const RAW = [
  ['animal', 'animaux bête bestiole zoo ferme mammifère', 'Abeille Araignée Baleine Canard Chat Cheval Chien Éléphant Fourmi Gorille Kangourou Lion Loup Ours Poisson Serpent Singe Souris Taureau Tigre Tortue Zèbre Ver'],
  ['nourriture', 'manger repas cuisine aliment dessert gourmand', 'Banane Beurre Baguette Café Crème Fraise Gâteau Glace Orange Œuf Pâtes Pomme Raisin Rhum Salade Sauce Vin Éclair'],
  ['transport', 'voyage véhicule voyager déplacement', 'Avion Bateau Fusée Moto Train Roue Parachute Vaisseau Pilote Port'],
  ['espace', 'cosmos galaxie univers astronomie ciel', 'Étoile Fusée Lune Planète Satellite Soleil Télescope Vaisseau Atlas'],
  ['métier', 'travail profession job', 'Agent Avocat Chef Docteur Espion Juge Magicien Pilote Pirate Soldat Voleur Champion'],
  ['marin', 'océan eau mer bateau piscine nager', 'Baleine Bateau Eau Île Lac Mer Plage Piscine Port Sable Vague Voile Poisson'],
  ['fantastique', 'magie conte féerie légende royaume', 'Ange Château Couronne Dragon Fée Prince Reine Roi Vampire Trésor Magicien Pirate'],
  ['musique', 'chanson son concert instrument chanter', 'Guitare Opéra Piano Tambour Trompette Violon Danse Scène Radio Cloche'],
  ['spectacle', 'show divertissement sortie culture', 'Cinéma Cirque Danse Musée Opéra Scène Théâtre Masque'],
  ['lieu', 'endroit bâtiment ville', 'École Hôpital Hôtel Banque Bureau Cuisine Jardin Marché Musée Parc Piscine Prison Poste Temple Théâtre Château'],
  ['nature', 'paysage campagne plein air', 'Alpes Désert Forêt Jungle Lac Montagne Neige Plante Fleur Sable Volcan Vent Étoile'],
  ['militaire', 'armée combat bataille soldat arme', 'Armée Bombe Casque Guerre Soldat Flèche Mine Frontière Agent'],
  ['objet', 'chose truc ustensile outil', 'Bouteille Boîte Brique Clé Couteau Livre Lunettes Miroir Montre Pendule Pelle Pince Poche Savon Table Tapis Verre Fil Chaîne'],
  ['bijou', 'précieux riche luxe or richesse', 'Anneau Argent Diamant Médaille Perle Couronne Pièce Trésor'],
  ['corps', 'anatomie humain', 'Bras Dent Main Nez'],
  ['technologie', 'informatique numérique robot futur', 'Code Laser Machine Robot Virus Radio Satellite'],
  ['froid', 'hiver glacé gel', 'Neige Glace Alpes'],
  ['flamme', 'chaud brûler incendie', 'Feu Dragon Volcan Bombe Soleil'],
  ['écrit', 'lecture papier écrire texte', 'Journal Lettre Livre Page Papier Carte Titre Poste'],
  ['sport', 'compétition match équipe', 'Ballon Champion Club Jeu Médaille'],
  ['peur', 'effrayant horreur frisson', 'Araignée Vampire Serpent Nuit Prison'],
];

export const CODE_CATS = RAW.map(([name, alias, words]) => ({
  name,
  alias: alias.split(' ').map(norm),
  set: new Set(words.split(' ').map(norm)),
}));
