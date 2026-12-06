// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the tray order and the sky. ?shot=start|play|fuse|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady (and data-shot-ready on the page) for a
// screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, stepWorld, EVENT_FUSED, EVENT_HINT, EVENT_LOSE, EVENT_LOW_TIME, EVENT_SELECT, EVENT_WIN, EVENT_WRONG } from './world.js';
import { ACTION_CONFIRM, ACTION_DESELECT, ACTION_HINT, ACTION_MUTE, ACTION_PAUSE, ACTION_SHUFFLE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, seed);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.state.score, 0.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      document.documentElement.setAttribute('data-shot-ready', '1');
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  let lastTickSecond = -1;

  // The first gesture unlocks audio on this browser.
  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  // Screen readers (and anyone watching the page's text) hear the screen changes and each fusion.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    clock = 0;
    lastTickSecond = -1;
    screen = SCREEN_PLAY;
    announce('Playing. Pick two tiles that fuse into one word.');
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (won) {
      audio.fanfare();
      announce(`Alchemy complete. Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.descent();
      announce(`Game over. ${world.state.reason} Score ${world.state.score}.`);
    }
  }

  /** A click's CSS pixels, turned into the 1280x720 field's coordinates. */
  function toField(click) {
    const view = renderer.view();
    return { x: (click.x - view.x) / view.scale, y: (click.y - view.y) / view.scale };
  }

  function handleClick() {
    const click = input.takeClick();
    if (click === null) return;
    const point = toField(click);
    if (screen === SCREEN_PLAY) {
      const button = renderer.buttonAt(point);
      if (button === 'hint') {
        pending.hint = true;
        return;
      }
      if (button === 'shuffle') {
        pending.shuffle = true;
        return;
      }
      const tile = renderer.tileAt(point);
      if (tile >= 0) pending.select = world.state.tiles[tile].id;
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
  }

  const pending = { select: null, hint: false, shuffle: false };

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_HINT && screen === SCREEN_PLAY) pending.hint = true;
    if (actions & ACTION_SHUFFLE && screen === SCREEN_PLAY) pending.shuffle = true;
    if (actions & ACTION_DESELECT && screen === SCREEN_PLAY) {
      world.state.selected = [];
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    const select = input.takeSelect();
    if (select !== null && screen === SCREEN_PLAY && select < world.state.tiles.length) {
      pending.select = world.state.tiles[select].id;
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const action = { select: pending.select, hint: pending.hint, shuffle: pending.shuffle };
    pending.select = null;
    pending.hint = false;
    pending.shuffle = false;
    const events = stepWorld(world, STEP, action);
    clock += STEP;
    if (events & EVENT_SELECT) audio.click();
    if (events & EVENT_HINT) audio.ping();
    if (events & EVENT_FUSED) {
      audio.chime();
      const fused = world.state.lastFused;
      if (fused) announce(`Fused ${fused.word}, plus ${fused.points} points.`);
    }
    if (events & EVENT_WRONG) {
      audio.buzz();
      announce('No fusion. Strike.');
    }
    if (events & EVENT_LOW_TIME) {
      audio.tick();
      announce('Ten seconds left.');
    }
    if (world.state.status === 'playing' && world.state.timeLeft <= 10) {
      const whole = Math.ceil(world.state.timeLeft);
      if (whole !== lastTickSecond) {
        lastTickSecond = whole;
        audio.tick();
      }
    }
    if (events & EVENT_WIN) endGame(true);
    else if (events & EVENT_LOSE) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick();
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, clock);
  }

  // Leaving the tab pauses a running game rather than letting the clock run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Word Alchemy. Press Space or click to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
