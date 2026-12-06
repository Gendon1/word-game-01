// The screenshot scenes behind ?shot=start|play|fuse|end. Each one plays
// the real rules forward from a fresh world, steered by an autopilot that
// picks the round's true pair — so every frame is what a real game looks
// like, and the same seed always gives the same frame.

import { ROUNDS } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stepWorld } from './world.js';

const PLAY_ROUNDS_DONE = 2;
const FUSE_HOLD_SECONDS = 0.6;
const END_LIMIT_SECONDS = 900;

/** The tile ids of the round's true pair, in tray order. */
function pairIds(world) {
  const pair = ROUNDS[world.state.roundIndex].pair;
  return world.state.tiles.filter((tile) => pair.includes(tile.id)).map((tile) => tile.id);
}

/** Play one whole round correctly: pick both halves, wait out the banner. */
function playRound(world) {
  const ids = pairIds(world);
  stepWorld(world, 1 / 60, { select: ids[0], hint: false, shuffle: false });
  stepWorld(world, 1 / 60, { select: ids[1], hint: false, shuffle: false });
  let guard = 0;
  while (world.state.phase !== 'idle' && guard < 600) {
    stepWorld(world, 1 / 60, { select: null, hint: false, shuffle: false });
    guard += 1;
  }
}

/**
 * Set `world` to the named scene (start, play, fuse or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    for (let i = 0; i < PLAY_ROUNDS_DONE; i += 1) playRound(world);
    // Round 3 in progress: one tile already picked, the fusion not yet made.
    const ids = pairIds(world);
    stepWorld(world, 1 / 60, { select: ids[0], hint: false, shuffle: false });
    return { screen: SCREEN_PLAY };
  }
  if (name === 'fuse') {
    const ids = pairIds(world);
    stepWorld(world, 1 / 60, { select: ids[0], hint: false, shuffle: false });
    stepWorld(world, 1 / 60, { select: ids[1], hint: false, shuffle: false });
    // Hold mid-banner: the fused word is big on screen, the log already
    // carries the fusion.
    for (let i = 0; i < FUSE_HOLD_SECONDS * 60; i += 1) {
      stepWorld(world, 1 / 60, { select: null, hint: false, shuffle: false });
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    let guard = 0;
    while (world.state.status === 'playing' && guard < END_LIMIT_SECONDS * 60) {
      playRound(world);
      guard += 600;
    }
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
