// Keyboard and mouse: keys 1-8 pick tiles, H hints, S shuffles the tray,
// Space or Enter confirms on the title and end screens, P pauses, M mutes,
// Esc clears a selection. Clicks are reported as CSS pixels; the loop turns
// them into field coordinates.

/** Action bits `takeActions` returns. */
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_HINT = 8;
export const ACTION_SHUFFLE = 16;
export const ACTION_DESELECT = 32;

export function createInput(canvas) {
  let queuedActions = 0;
  let queuedSelect = null;
  let queuedClick = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '8') {
      queuedSelect = Number.parseInt(key, 10) - 1;
      event.preventDefault();
      return;
    }
    switch (key) {
      case ' ':
      case 'Enter':
        queuedActions |= ACTION_CONFIRM;
        event.preventDefault();
        break;
      case 'p':
      case 'P':
        queuedActions |= ACTION_PAUSE;
        break;
      case 'm':
      case 'M':
        queuedActions |= ACTION_MUTE;
        break;
      case 'h':
      case 'H':
        queuedActions |= ACTION_HINT;
        break;
      case 's':
      case 'S':
        queuedActions |= ACTION_SHUFFLE;
        break;
      case 'Escape':
        queuedActions |= ACTION_DESELECT;
        break;
      default:
        break;
    }
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    queuedClick = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The next tile index the player picked (0-7), or null. */
    takeSelect() {
      const select = queuedSelect;
      queuedSelect = null;
      return select;
    },
    /** Action bits queued since the last call. */
    takeActions() {
      const actions = queuedActions;
      queuedActions = 0;
      return actions;
    },
    /** The next click's CSS pixels, or null. */
    takeClick() {
      const click = queuedClick;
      queuedClick = null;
      return click;
    },
  };
}
