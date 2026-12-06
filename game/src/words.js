// The words themselves: ten rounds, one compound word each. Every round's
// tray holds exactly eight tiles — the two halves of its compound plus six
// decoys — and the decoys were chosen by hand so that no other pair on the
// tray fuses into a real English word. That is the whole game: exactly one
// fusion per tray, and the player has to spot it.
//
// Checked pair by pair while writing: e.g. round 1 keeps SUNSTONE out by
// never putting STONE on the tray, and RAIN + JACKET stays out because a
// "rain jacket" is two words, not one — so JACKET is not a decoy either.

import { shuffle } from './random.js';

/**
 * One round: `pair` are the two halves (in order), `word` is what they fuse
 * into, `decoys` are six words that fuse with nothing on the tray.
 */
export const ROUNDS = [
  { pair: ['SUN', 'FLOWER'], word: 'SUNFLOWER', decoys: ['PAPER', 'CLOUD', 'BRICK', 'APPLE', 'HORSE', 'GREEN'] },
  { pair: ['BUTTER', 'FLY'], word: 'BUTTERFLY', decoys: ['PIANO', 'ROBOT', 'VELVET', 'POCKET', 'MAGNET', 'JUNGLE'] },
  { pair: ['FIRE', 'WORK'], word: 'FIREWORK', decoys: ['SILVER', 'MARBLE', 'COTTON', 'ROCKET', 'TIGER', 'LANTERN'] },
  { pair: ['STAR', 'FISH'], word: 'STARFISH', decoys: ['COPPER', 'GARDEN', 'PENCIL', 'MIRROR', 'WINTER', 'BANANA'] },
  { pair: ['MOON', 'LIGHT'], word: 'MOONLIGHT', decoys: ['GUITAR', 'ELEPHANT', 'WINDOW', 'CHEESE', 'TOWER', 'OCTOPUS'] },
  { pair: ['RAIN', 'BOW'], word: 'RAINBOW', decoys: ['TURTLE', 'CASTLE', 'SPIDER', 'PUMPKIN', 'VOLCANO', 'MEADOW'] },
  { pair: ['SEA', 'SHELL'], word: 'SEASHELL', decoys: ['DIAMOND', 'FOREST', 'CAMEL', 'ZIPPER', 'BALLOON', 'THUNDER'] },
  { pair: ['BOOK', 'MARK'], word: 'BOOKMARK', decoys: ['ORANGE', 'POTATO', 'RABBIT', 'BRIDGE', 'HAMMER', 'VIOLET'] },
  { pair: ['KEY', 'BOARD'], word: 'KEYBOARD', decoys: ['PLASTIC', 'COCONUT', 'WALNUT', 'DESERT', 'FALCON', 'MOUNTAIN'] },
  { pair: ['SNOW', 'BALL'], word: 'SNOWBALL', decoys: ['CANDLE', 'DONKEY', 'GRAPE', 'PIANO', 'SATURN', 'JELLY'] },
];

/** How many rounds the game has. */
export const ROUND_COUNT = ROUNDS.length;

/**
 * The tray for a round: the eight words shuffled by `rng`, each with a
 * stable id (its word) and a colour slot. The same seed always deals the
 * same tray.
 */
export function trayFor(roundIndex, rng) {
  const round = ROUNDS[roundIndex];
  const words = shuffle([round.pair[0], round.pair[1], ...round.decoys], rng);
  return words.map((word, i) => ({ id: word, word, color: i }));
}

/**
 * Does this unordered pair fuse in this round? Only the round's own pair
 * does — order does not matter, FLOWER + SUN still makes SUNFLOWER.
 */
export function isFusion(first, second, roundIndex) {
  const pair = ROUNDS[roundIndex].pair;
  return (first === pair[0] && second === pair[1]) || (first === pair[1] && second === pair[0]);
}

/** The compound word a round is hiding. */
export function roundWord(roundIndex) {
  return ROUNDS[roundIndex].word;
}
