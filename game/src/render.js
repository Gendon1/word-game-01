// All drawing: the violet sky with drifting letters, the HUD, the fusion
// stage, the alchemy log, the tile tray, and the four screens. The game
// draws in a fixed 1280x720 field; the renderer letterboxes it onto the
// window, so clicks map back through view().

import { FONT, GAME_SECONDS, LOG, MAX_STRIKES, PALETTE, PHASE, STAGE, TILE_COLORS, TRAY, VIEW } from './config.js';
import { ROUND_COUNT } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const BUBBLE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BUBBLE_COLORS = ['#ff5a8a', '#ffb02e', '#2ee6c8', '#7b5cff', '#35e0ff', '#59d867', '#e3b3ff'];

function formatScore(n) {
  return n.toLocaleString('en-US');
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function tileRect(index) {
  const col = index % TRAY.cols;
  const row = Math.floor(index / TRAY.cols);
  return {
    x: TRAY.x + col * (TRAY.tileW + TRAY.gapX),
    y: TRAY.y + row * (TRAY.tileH + TRAY.gapY),
    w: TRAY.tileW,
    h: TRAY.tileH,
  };
}

const HINT_BUTTON = { x: 1092, y: 452, w: 148, h: 48 };
const SHUFFLE_BUTTON = { x: 1092, y: 512, w: 148, h: 48 };

export function createRenderer(canvas, seed) {
  const ctx = canvas.getContext('2d');

  // The drifting letters behind everything: seeded, so the same seed paints
  // the same sky, and they drift with the time passed to draw().
  let s = seed >>> 0;
  const rand = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const bubbles = [];
  for (let i = 0; i < 26; i += 1) {
    bubbles.push({
      x: rand() * VIEW.width,
      y: rand() * VIEW.height,
      size: 26 + rand() * 54,
      letter: BUBBLE_LETTERS[Math.floor(rand() * BUBBLE_LETTERS.length)],
      color: BUBBLE_COLORS[Math.floor(rand() * BUBBLE_COLORS.length)],
      speed: 6 + rand() * 14,
      alpha: 0.07 + rand() * 0.09,
    });
  }

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  /** The field's place in the window: { x, y, scale }. */
  function view() {
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    return {
      x: (canvas.width - VIEW.width * scale) / 2,
      y: (canvas.height - VIEW.height * scale) / 2,
      scale,
    };
  }

  /** Which tile (0-7) a field point is on, or -1. */
  function tileAt(point) {
    for (let i = 0; i < 8; i += 1) {
      const r = tileRect(i);
      if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) return i;
    }
    return -1;
  }

  function inRect(point, r) {
    return point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h;
  }

  function panel(x, y, w, h) {
    roundRect(ctx, x, y, w, h, 16);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawBackground(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, PALETTE.backdropTop);
    grad.addColorStop(1, PALETTE.backdropBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const b of bubbles) {
      const y = ((b.y - time * b.speed) % VIEW.height + VIEW.height) % VIEW.height;
      ctx.globalAlpha = b.alpha;
      ctx.fillStyle = b.color;
      ctx.font = `800 ${b.size}px ${FONT}`;
      ctx.fillText(b.letter, b.x, y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state) {
    // Left: title and score.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('WORD ALCHEMY', 40, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(formatScore(state.score), 40, 66);

    // Centre: the clock, a draining bar under it.
    const cx = VIEW.width / 2;
    ctx.textAlign = 'center';
    const low = state.timeLeft <= 10;
    ctx.fillStyle = low ? PALETTE.red : PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(formatTime(state.timeLeft), cx, 66);
    const barW = 300;
    const frac = Math.max(0, state.timeLeft / GAME_SECONDS);
    roundRect(ctx, cx - barW / 2, 74, barW, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();
    roundRect(ctx, cx - barW / 2, 74, barW * frac, 8, 4);
    ctx.fillStyle = low ? PALETTE.red : PALETTE.cyan;
    ctx.fill();

    // Right: round, strikes, streak.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(`ROUND ${state.roundIndex + 1} / ${ROUND_COUNT}`, 1240, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('STRIKES', 1152, 58);
    for (let i = 0; i < MAX_STRIKES; i += 1) {
      ctx.beginPath();
      ctx.arc(1176 + i * 24, 53, 7, 0, Math.PI * 2);
      if (i < state.strikes) {
        ctx.fillStyle = PALETTE.red;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    if (state.streak >= 2) {
      ctx.fillStyle = '#ff9a3d';
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText(`STREAK ×${state.streak}`, 1240, 84);
    }
  }

  function drawStage(state, time) {
    panel(STAGE.x, STAGE.y, STAGE.w, STAGE.h);
    const cx = STAGE.x + STAGE.w / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Progress dots: one per word, gold when fused.
    for (let i = 0; i < ROUND_COUNT; i += 1) {
      ctx.beginPath();
      ctx.arc(STAGE.x + 24 + i * 26, STAGE.y + 26, 7, 0, Math.PI * 2);
      ctx.fillStyle = i < state.fusedWords.length ? PALETTE.gold : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('WORDS FUSED', STAGE.x + 24, STAGE.y + 52);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 16px ${FONT}`;
    ctx.fillText(`${state.fusedWords.length} / ${ROUND_COUNT}`, STAGE.x + 150, STAGE.y + 52);

    // The dots and labels above draw left-aligned; every branch below
    // centres its text again, so no alignment leaks between them.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.phase === 'fused' && state.lastFused) {
      const t = state.phaseT;
      // Burst rays behind the word, fading as the banner ages.
      ctx.save();
      ctx.translate(cx, 215);
      ctx.globalAlpha = Math.max(0, 0.5 - t * 0.3);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2 + time * 0.4;
        ctx.strokeStyle = BUBBLE_COLORS[i % BUBBLE_COLORS.length];
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 90, Math.sin(a) * 90);
        ctx.lineTo(Math.cos(a) * 165, Math.sin(a) * 165);
        ctx.stroke();
      }
      ctx.restore();
      const pop = 1 + 0.35 * Math.max(0, 1 - t * 5);
      // The longest fused word is ten letters: shrink the font until it
      // fits the stage instead of spilling over the log panel.
      let wordSize = 76;
      ctx.font = `800 ${wordSize}px ${FONT}`;
      while (ctx.measureText(state.lastFused.word).width > 720 && wordSize > 40) {
        wordSize -= 4;
        ctx.font = `800 ${wordSize}px ${FONT}`;
      }
      ctx.save();
      ctx.translate(cx, 215);
      ctx.scale(pop, pop);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(state.lastFused.word, 0, 0);
      ctx.restore();
      ctx.fillStyle = PALETTE.green;
      ctx.font = `800 26px ${FONT}`;
      ctx.fillText(`✓ ${state.lastFused.a} + ${state.lastFused.b} = ${state.lastFused.word}   +${state.lastFused.points}`, cx, 300);
      return;
    }

    if (state.phase === 'wrong' && state.lastWrong) {
      const shake = Math.sin(state.phaseT * 42) * 7 * (1 - state.phaseT / PHASE.wrong);
      ctx.save();
      ctx.translate(shake, 0);
      ctx.fillStyle = PALETTE.red;
      ctx.font = `800 54px ${FONT}`;
      ctx.fillText(`${state.lastWrong.a} + ${state.lastWrong.b}`, cx, 200);
      ctx.restore();
      ctx.fillStyle = PALETTE.red;
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText('✗ No fusion — try another pair', cx, 272);
      return;
    }

    if (state.phase === 'fusing') {
      const t = Math.min(1, state.phaseT / PHASE.fusing);
      const [a, b] = state.selected;
      const fromA = chipFromTile(a);
      const fromB = chipFromTile(b);
      const ax = fromA.x + (cx - 190 - fromA.x) * t;
      const ay = fromA.y + (185 - fromA.y) * t;
      const bx = fromB.x + (cx + 190 - fromB.x) * t;
      const by = fromB.y + (185 - fromB.y) * t;
      drawChip(a, ax, ay, 1);
      drawChip(b, bx, by, 1);
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `800 40px ${FONT}`;
      ctx.fillText('+', cx, 185);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 20px ${FONT}`;
      ctx.fillText('FUSING…', cx, 268);
      return;
    }

    // Idle: the prompt and the two picked chips, if any.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('Pick two tiles that fuse into ONE word', cx, 182);
    const first = state.selected[0] ?? null;
    const second = state.selected[1] ?? null;
    if (first) drawChip(first, cx - 190, 240, 1);
    else drawEmptyChip(cx - 190, 240);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText('+', cx, 240);
    if (second) drawChip(second, cx + 190, 240, 1);
    else drawEmptyChip(cx + 190, 240);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText(state.selected.length === 0 ? 'Click two tiles — or press 1–8' : state.selected.length === 1 ? 'One more…' : '', cx, 318);
  }

  /** The centre of a tile in the tray, for the fusing flight. */
  function chipFromTile(word) {
    const index = stateTilesIndex(word);
    const r = tileRect(index);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }

  let currentTiles = [];
  function stateTilesIndex(word) {
    for (let i = 0; i < currentTiles.length; i += 1) {
      if (currentTiles[i].id === word) return i;
    }
    return 0;
  }

  function drawChip(word, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    roundRect(ctx, -105, -34, 210, 68, 14);
    ctx.fillStyle = '#2a1650';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(word, 0, 2);
    ctx.restore();
  }

  function drawEmptyChip(cx, cy) {
    roundRect(ctx, cx - 105, cy - 34, 210, 68, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy + 1);
  }

  function drawLog(state) {
    panel(LOG.x, LOG.y, LOG.w, LOG.h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('ALCHEMY LOG', LOG.x + 18, LOG.y + 32);
    ctx.font = `600 15px ${FONT}`;
    let y = LOG.y + 62;
    for (const entry of state.log) {
      const good = entry.startsWith('✓');
      const bad = entry.startsWith('✗');
      ctx.fillStyle = good ? PALETTE.green : bad ? PALETTE.red : PALETTE.muted;
      // Wrap long lines to the panel width.
      const words = entry.split(' ');
      let line = '';
      for (const word of words) {
        const test = line === '' ? word : `${line} ${word}`;
        if (ctx.measureText(test).width > LOG.w - 36 && line !== '') {
          ctx.fillText(line, LOG.x + 18, y);
          y += 22;
          line = word;
        } else line = test;
      }
      if (line !== '') {
        ctx.fillText(line, LOG.x + 18, y);
        y += 22;
      }
      y += 6;
      if (y > LOG.y + LOG.h - 12) break;
    }
  }

  function drawTray(state, time) {
    const flying = state.phase === 'fusing' ? state.selected : [];
    for (let i = 0; i < state.tiles.length; i += 1) {
      const tile = state.tiles[i];
      const r = tileRect(i);
      const selected = state.selected.includes(tile.id);
      const hinted = state.hintTile === tile.id;
      const isFlying = flying.includes(tile.id);
      ctx.save();
      if (isFlying) ctx.globalAlpha = 0.35;
      const lift = selected ? -8 : 0;
      roundRect(ctx, r.x, r.y + lift, r.w, r.h, 16);
      ctx.fillStyle = TILE_COLORS[tile.color % TILE_COLORS.length];
      ctx.fill();
      ctx.strokeStyle = selected ? '#ffffff' : hinted ? PALETTE.gold : PALETTE.tileEdge;
      ctx.lineWidth = selected ? 4 : hinted ? 4 : 1.5;
      if (hinted) ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 6);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `800 32px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.word, r.x + r.w / 2, r.y + r.h / 2 + lift + 1);
      ctx.fillStyle = 'rgba(26, 16, 51, 0.55)';
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), r.x + 10, r.y + 18 + lift);
      ctx.restore();
    }

    // Hint and shuffle buttons beside the tray.
    drawButton(HINT_BUTTON, `HINT (${state.hintsLeft})`, state.hintsLeft > 0);
    drawButton(SHUFFLE_BUTTON, 'SHUFFLE', true);
  }

  function drawButton(rect, label, enabled) {
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = enabled ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = enabled ? PALETTE.panelEdge : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = enabled ? PALETTE.text : PALETTE.muted;
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  }

  function drawControlsLine() {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('1–8 pick tiles · H hint (−25) · S shuffle · P pause · M sound', VIEW.width / 2, 700);
  }

  function drawTitle(state, best) {
    drawBackground(0.5);
    panel(190, 92, 900, 460);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const grad = ctx.createLinearGradient(480, 120, 800, 200);
    grad.addColorStop(0, PALETTE.gold);
    grad.addColorStop(0.5, PALETTE.pink);
    grad.addColorStop(1, PALETTE.cyan);
    ctx.fillStyle = grad;
    ctx.font = `800 84px ${FONT}`;
    ctx.fillText('WORD ALCHEMY', 640, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText('Fuse two words into one — before the clock runs out.', 640, 222);

    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('HOW TO PLAY', 250, 272);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 19px ${FONT}`;
    ctx.fillText('1. Pick TWO tiles from the tray.', 250, 306);
    ctx.fillText('2. If they fuse into ONE real word, you score. If not, that’s a strike.', 250, 334);
    ctx.fillText('3. Fuse all 10 words before the clock ends — 3 strikes ends the game.', 250, 362);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('Keys 1–8 pick · H hint (−25) · S shuffle · P pause · M sound — or click the tiles.', 250, 398);

    // The example fusion, drawn as chips, grouped around the panel centre.
    ctx.textAlign = 'center';
    drawChip('SUN', 430, 448, 0.85);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 36px ${FONT}`;
    ctx.fillText('+', 545, 448);
    drawChip('FLOWER', 660, 448, 0.85);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 36px ${FONT}`;
    ctx.fillText('=', 775, 448);
    ctx.fillStyle = PALETTE.green;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText('SUNFLOWER ✓', 920, 448);

    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('Press Space or click to play', 640, 516);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(`Best score: ${formatScore(best)}`, 640, 544);
    }
    drawControlsLine();
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('Press P to keep playing', VIEW.width / 2, 390);
  }

  function drawOver(state, best) {
    drawBackground(0.5);
    panel(190, 92, 900, 500);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const won = state.status === 'won';
    ctx.fillStyle = won ? PALETTE.green : PALETTE.red;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText(won ? 'ALCHEMY COMPLETE!' : 'GAME OVER', 640, 168);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 21px ${FONT}`;
    ctx.fillText(state.reason, 640, 214);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText(`SCORE  ${formatScore(state.score)}`, 640, 272);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(`Best score: ${formatScore(best)}`, 640, 306);
    }
    // The words this run fused, in two columns.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText('WORDS YOU FUSED', 250, 348);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 19px ${FONT}`;
    state.fusedWords.forEach((entry, i) => {
      const x = 250 + (i % 2) * 420;
      const y = 380 + Math.floor(i / 2) * 30;
      ctx.fillText(`${i + 1}. ${entry.word}`, x, y);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`+${entry.points}`, x + 190, y);
      ctx.fillStyle = PALETTE.text;
    });
    if (state.fusedWords.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('No words fused this time.', 250, 380);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText('Press Space or click to play again', 640, 552);
    drawControlsLine();
  }

  return {
    view,
    tileAt,
    hintButton() {
      return HINT_BUTTON;
    },
    shuffleButton() {
      return SHUFFLE_BUTTON;
    },
    buttonAt(point) {
      if (inRect(point, HINT_BUTTON)) return 'hint';
      if (inRect(point, SHUFFLE_BUTTON)) return 'shuffle';
      return null;
    },
    draw(state, screen, best, time) {
      currentTiles = state.tiles;
      const v = view();
      ctx.setTransform(v.scale, 0, 0, v.scale, v.x, v.y);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, best);
        return;
      }
      if (screen === SCREEN_OVER) {
        drawOver(state, best);
        return;
      }
      drawBackground(time);
      drawHud(state);
      drawStage(state, time);
      drawLog(state);
      drawTray(state, time);
      drawControlsLine();
      if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
