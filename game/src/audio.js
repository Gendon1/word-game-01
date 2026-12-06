// Synthesized WebAudio: no sound files, every effect is an oscillator (or a
// filtered noise burst) shaped by a gain envelope. The first user gesture
// unlocks the context; until then everything is silent.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context !== null) return true;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** Call from the first gesture: browsers start audio only after one. */
  function unlock() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, at, dur, type, volume) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime + at;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.22;
      return muted;
    },
    /** A tile picked. */
    click() {
      tone(660, 0, 0.07, 'triangle', 0.5);
    },
    /** Two tiles fusing: a rising chime. */
    chime() {
      tone(523.25, 0, 0.16, 'sine', 0.6);
      tone(659.25, 0.08, 0.16, 'sine', 0.6);
      tone(783.99, 0.16, 0.3, 'sine', 0.7);
      tone(1046.5, 0.24, 0.4, 'sine', 0.5);
    },
    /** A pair that does not fuse: a low buzz. */
    buzz() {
      tone(160, 0, 0.22, 'sawtooth', 0.35);
      tone(110, 0.1, 0.28, 'sawtooth', 0.3);
    },
    /** A hint spent: a soft ping. */
    ping() {
      tone(880, 0, 0.12, 'sine', 0.4);
      tone(1174.66, 0.07, 0.18, 'sine', 0.3);
    },
    /** The last ten seconds: a tick. */
    tick() {
      tone(1200, 0, 0.05, 'square', 0.18);
    },
    /** All ten words fused: a fanfare. */
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => tone(freq, i * 0.11, 0.28, 'triangle', 0.55));
    },
    /** The game lost: a short descent. */
    descent() {
      tone(392, 0, 0.25, 'triangle', 0.5);
      tone(311.13, 0.18, 0.25, 'triangle', 0.5);
      tone(233.08, 0.36, 0.5, 'triangle', 0.5);
    },
  };
}
