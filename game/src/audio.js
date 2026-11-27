// All sound is synthesized with WebAudio: short oscillator blips for the turkey's
// gobble, jumps, corn and hits, plus a cheerful bass-and-pluck loop while running.
// Nothing is loaded from a file. The context is created on the first user gesture
// (browsers refuse sound before one), and every call before that is a silent no-op.

const NOTE = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0, A: 440.0, B: 493.88 };

/** A little autumn loop: bass root notes with a plucky melody over the top. */
const MELODY = [
  NOTE.C, NOTE.E, NOTE.G, NOTE.E, NOTE.A, NOTE.G, NOTE.E, NOTE.C,
  NOTE.F, NOTE.A, NOTE.G, NOTE.E, NOTE.D, NOTE.E, NOTE.G, 0,
];
const BASS = [NOTE.C, NOTE.C, NOTE.F, NOTE.G, NOTE.C, NOTE.C, NOTE.F, NOTE.G];

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context !== null) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(frequency, seconds, type, volume, when = 0, slideTo = 0) {
    if (context === null || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo > 0) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function playMusicStep() {
    if (context === null || muted) return;
    const melody = MELODY[musicStep % MELODY.length];
    const bass = BASS[Math.floor(musicStep / 2) % BASS.length];
    if (melody > 0) tone(melody, 0.22, 'triangle', 0.16);
    if (musicStep % 2 === 0) tone(bass / 2, 0.4, 'sine', 0.2);
    musicStep += 1;
  }

  return {
    /** Call from a click or keypress; browsers need a gesture before any sound. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer !== null) return;
      musicTimer = window.setInterval(playMusicStep, 210);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    click() {
      tone(660, 0.07, 'sine', 0.2);
    },
    gobble() {
      // Two quick low honks: the turkey announcing itself.
      tone(300, 0.09, 'square', 0.16, 0, 210);
      tone(260, 0.11, 'square', 0.16, 0.1, 170);
    },
    jump() {
      tone(280, 0.16, 'sine', 0.22, 0, 620);
    },
    corn() {
      tone(880, 0.09, 'sine', 0.22);
      tone(1320, 0.12, 'sine', 0.18, 0.07);
    },
    golden() {
      tone(880, 0.1, 'sine', 0.2);
      tone(1108, 0.1, 'sine', 0.2, 0.08);
      tone(1318, 0.16, 'sine', 0.2, 0.16);
    },
    feather() {
      tone(523, 0.12, 'triangle', 0.2, 0, 784);
      tone(784, 0.18, 'triangle', 0.2, 0.1);
    },
    hit() {
      tone(140, 0.22, 'sawtooth', 0.28, 0, 60);
      tone(90, 0.25, 'square', 0.2, 0.02, 45);
    },
    alarm() {
      // The farmer's sprint telegraph: two sharp warning notes.
      tone(740, 0.09, 'square', 0.18);
      tone(740, 0.09, 'square', 0.18, 0.14);
    },
    caught() {
      tone(392, 0.22, 'sawtooth', 0.24, 0, 196);
      tone(294, 0.22, 'sawtooth', 0.24, 0.2, 147);
      tone(196, 0.5, 'sawtooth', 0.24, 0.4, 98);
    },
    win() {
      const notes = [NOTE.C, NOTE.E, NOTE.G, NOTE.C * 2, NOTE.G, NOTE.C * 2];
      notes.forEach((frequency, index) => tone(frequency, 0.22, 'triangle', 0.22, index * 0.13));
    },
    stage() {
      tone(523, 0.1, 'triangle', 0.18);
      tone(659, 0.14, 'triangle', 0.18, 0.09);
    },
  };
}
