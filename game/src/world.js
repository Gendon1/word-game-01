// The rules: ten rounds, one fusion each. Pick two tiles and they either
// fuse into the round's compound word (points, streak, a log line) or they
// don't (a strike, the streak resets). Three strikes or an empty clock ends
// the game; fusing all ten wins it, with a bonus for the time left.

import { GAME_SECONDS, HINTS_PER_GAME, HINT_COST, MAX_STRIKES, PHASE, SCORE } from './config.js';
import { ROUNDS, ROUND_COUNT, isFusion, roundWord, trayFor } from './words.js';

/** Event bits `step` returns, so the loop knows what to play and announce. */
export const EVENT_FUSED = 1;
export const EVENT_WRONG = 2;
export const EVENT_WIN = 4;
export const EVENT_LOSE = 8;
export const EVENT_HINT = 16;
export const EVENT_LOW_TIME = 32;
export const EVENT_SELECT = 64;

/** A fresh game state. */
export function createWorld(rng) {
  const world = {
    rng,
    state: null,
    reset() {
      world.state = {
        status: 'playing',
        reason: '',
        roundIndex: 0,
        tiles: trayFor(0, rng),
        selected: [],
        phase: 'idle',
        phaseT: 0,
        score: 0,
        streak: 0,
        strikes: 0,
        hintsLeft: HINTS_PER_GAME,
        hintTile: null,
        hintT: 0,
        timeLeft: GAME_SECONDS,
        lowTimeAnnounced: false,
        log: ['Welcome, alchemist — pick two tiles to fuse.'],
        fusedWords: [],
        lastFused: null,
        lastWrong: null,
      };
    },
  };
  world.reset();
  return world;
}

/**
 * One fixed step. `action` carries what the player did since the last step:
 * { select: a tile id or null, hint: true, shuffle: true }. Returns event
 * bits. The clock runs through every phase — a fusion banner costs time.
 */
export function stepWorld(world, dt, action) {
  const state = world.state;
  if (state.status !== 'playing') return 0;
  let events = 0;

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.status = 'lost';
    state.reason = 'The clock ran out.';
    return events | EVENT_LOSE;
  }
  if (state.timeLeft <= 10 && !state.lowTimeAnnounced) {
    state.lowTimeAnnounced = true;
    events |= EVENT_LOW_TIME;
  }
  if (state.hintT > 0) {
    state.hintT -= dt;
    if (state.hintT <= 0) state.hintTile = null;
  }

  if (state.phase === 'fusing') {
    state.phaseT += dt;
    if (state.phaseT >= PHASE.fusing) events |= resolveFusion(world);
    return events;
  }
  if (state.phase === 'fused') {
    state.phaseT += dt;
    if (state.phaseT >= PHASE.fused) events |= advanceRound(world);
    return events;
  }
  if (state.phase === 'wrong') {
    state.phaseT += dt;
    if (state.phaseT >= PHASE.wrong) {
      state.phase = 'idle';
      state.selected = [];
      state.lastWrong = null;
    }
    return events;
  }

  // Idle: the player may act.
  if (action.shuffle) {
    state.tiles = shuffleTiles(state.tiles, world.rng);
    return events | EVENT_SELECT;
  }
  if (action.hint) {
    events |= useHint(world);
  }
  if (action.select) {
    const id = action.select;
    const at = state.selected.indexOf(id);
    if (at >= 0) state.selected.splice(at, 1);
    else if (state.selected.length < 2) {
      state.selected.push(id);
      events |= EVENT_SELECT;
      if (state.selected.length === 2) {
        state.phase = 'fusing';
        state.phaseT = 0;
      }
    }
  }
  return events;
}

/** Re-deal the same eight tiles in a new order. */
function shuffleTiles(tiles, rng) {
  const out = tiles.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Spend a hint: one correct tile glows, at a cost in points. */
function useHint(world) {
  const state = world.state;
  if (state.hintsLeft <= 0) return 0;
  const pair = ROUNDS[state.roundIndex].pair;
  const unselected = pair.filter((word) => !state.selected.includes(word));
  const pick = unselected.length > 0 ? unselected[0] : pair[0];
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintTile = pick;
  state.hintT = PHASE.hint;
  state.log.unshift(`Hint: one of the pair glows (−${HINT_COST}).`);
  trimLog(state);
  return EVENT_HINT;
}

/** The verdict on the two selected tiles. */
function resolveFusion(world) {
  const state = world.state;
  const [a, b] = state.selected;
  if (isFusion(a, b, state.roundIndex)) {
    const word = roundWord(state.roundIndex);
    const bonus = Math.min(SCORE.streakCap, SCORE.streakStep * state.streak);
    const points = SCORE.base + bonus;
    state.streak += 1;
    state.score += points;
    state.fusedWords.push({ word, points });
    state.lastFused = { word, points, a, b };
    state.log.unshift(`✓ ${a} + ${b} = ${word}  +${points}`);
    trimLog(state);
    state.phase = 'fused';
    state.phaseT = 0;
    return EVENT_FUSED;
  }
  state.strikes += 1;
  state.streak = 0;
  state.lastWrong = { a, b };
  state.log.unshift(`✗ ${a} + ${b} — no fusion. Strike ${state.strikes}/${MAX_STRIKES}.`);
  trimLog(state);
  state.phase = 'wrong';
  state.phaseT = 0;
  if (state.strikes >= MAX_STRIKES) {
    state.status = 'lost';
    state.reason = 'Three wrong fusions.';
    return EVENT_WRONG | EVENT_LOSE;
  }
  return EVENT_WRONG;
}

/** After a fusion banner, deal the next round — or win the game. */
function advanceRound(world) {
  const state = world.state;
  state.lastFused = null;
  if (state.roundIndex >= ROUND_COUNT - 1) {
    const bonus = Math.floor(state.timeLeft) * SCORE.winTimeBonus;
    state.score += bonus;
    state.status = 'won';
    state.reason = `All ${ROUND_COUNT} words fused — time bonus +${bonus}.`;
    return EVENT_WIN;
  }
  state.roundIndex += 1;
  state.tiles = trayFor(state.roundIndex, world.rng);
  state.selected = [];
  state.hintTile = null;
  state.phase = 'idle';
  state.phaseT = 0;
  return 0;
}

function trimLog(state) {
  while (state.log.length > 7) state.log.pop();
}
