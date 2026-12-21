"use client";

/**
 * All draw-screen audio, played through one Web Audio context.
 *  - Small effects (whoosh, pop, firework bangs) are generated in code.
 *  - The background song (public/song.mp3) plays from Start until "Next draw".
 *    During selection it plays at a moderate level. When the winner is shown it
 *    is boosted (louder, with more bass) to highlight the moment, and a
 *    compressor keeps the boost from distorting.
 */

let ctx: AudioContext | null = null;
const getCtx = () => (ctx ??= new AudioContext());

/* ---------------- tiny synth effects ---------------- */
function beep(freq: number, dur = 0.05, vol = 0.05, type: OscillatorType = "triangle", when = 0) {
  try {
    const c = getCtx();
    const t = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio not available */ }
}

let noiseBuf: AudioBuffer | null = null;
function noise(dur: number, vol: number, lowpass: number, when = 0) {
  try {
    const c = getCtx();
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + when;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const f = c.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  } catch { /* audio not available */ }
}

export const sfx = {
  whoosh: () => [300, 450, 650, 900].forEach((f, i) => beep(f, 0.12, 0.04, "sine", i * 0.05)),
  pop: () => { beep(180, 0.12, 0.12, "square"); beep(1400, 0.25, 0.05, "triangle", 0.03); },
  /** A firework burst: a soft boom plus a few crackles. Kept quiet so the music stays on top. */
  bang: (big = false) => {
    noise(big ? 0.9 : 0.5, big ? 0.09 : 0.05, big ? 500 : 900);
    for (let i = 0; i < (big ? 6 : 3); i++) noise(0.04, 0.025, 6000, 0.25 + Math.random() * 0.6);
  },
};

/* ---------------- background song ---------------- */
const SONG_URL = "/song.mp3";
const SELECT_LEVEL = 0.55;  // volume while Santa is choosing
const WINNER_LEVEL = 1.6;   // boosted volume while the winner is shown
const WINNER_BASS_DB = 7;   // extra low end during the winner reveal

let audio: HTMLAudioElement | null = null;
let gain: GainNode | null = null;
let bass: BiquadFilterNode | null = null;
let stopTimer = 0;

function ensureGraph() {
  if (gain) return;
  const c = getCtx();
  audio ??= makeAudio();
  const src = c.createMediaElementSource(audio);
  bass = c.createBiquadFilter();
  bass.type = "lowshelf"; bass.frequency.value = 220; bass.gain.value = 0;
  gain = c.createGain();
  gain.gain.value = 0;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 4;
  comp.attack.value = 0.01; comp.release.value = 0.25;
  src.connect(bass).connect(gain).connect(comp).connect(c.destination);
}

function makeAudio() {
  const a = new Audio(SONG_URL);
  a.loop = true;
  a.preload = "auto";
  return a;
}

function ramp(param: AudioParam, to: number, seconds: number) {
  const c = getCtx();
  const now = c.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(to, now + seconds);
}

export const music = {
  /** Start downloading the song early so it plays instantly on Start. */
  preload() {
    if (typeof window !== "undefined") audio ??= makeAudio();
  },
  /** Start the song from the top at selection level. Call from a click or key press. */
  start() {
    try {
      ensureGraph();
      window.clearTimeout(stopTimer);
      void getCtx().resume();
      audio!.currentTime = 0;
      ramp(gain!.gain, SELECT_LEVEL, 0.6);
      ramp(bass!.gain, 0, 0.1);
      void audio!.play().catch(() => { /* file missing or blocked */ });
    } catch { /* audio not available */ }
  },
  /** Swell the song up for the winner announcement. */
  boost() {
    if (!gain || !bass) return;
    ramp(gain.gain, WINNER_LEVEL, 1.2);
    ramp(bass.gain, WINNER_BASS_DB, 1.2);
  },
  /** Fade the song out, then pause it. */
  stop(fade = 1) {
    if (!gain || !audio) return;
    ramp(gain.gain, 0, fade);
    window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(() => audio?.pause(), fade * 1000 + 50);
  },
};
