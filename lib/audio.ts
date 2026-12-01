"use client";
// Tiny synthesized drum machine for the demo beats. One shared engine for the whole page.

type Listener = (s: { id: string | null; name: string; bpm: number }) => void;

let ac: AudioContext | null = null;
let an: AnalyserNode | null = null;
let master: GainNode;
let noiseBuf: AudioBuffer;
let timer: ReturnType<typeof setInterval> | undefined;
let step = 0, bar = 0, bpm = 0, nextT = 0, pat = "house";
let playingId: string | null = null, playingName = "";
const listeners = new Set<Listener>();

const emit = () => listeners.forEach((l) => l({ id: playingId, name: playingName, bpm }));
export const subscribe = (l: Listener) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const analyser = () => an;
export const isPlaying = () => playingId !== null;

function init() {
  if (ac) return;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ac = new AC();
  master = ac.createGain();
  master.gain.value = 0.55;
  an = ac.createAnalyser();
  an.fftSize = 128;
  an.smoothingTimeConstant = 0.75;
  master.connect(an);
  an.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const env = (g: GainNode, t: number, v: number, dur: number) => {
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
};
function kick(t: number) {
  const o = ac!.createOscillator(), g = ac!.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  env(g, t, 1, 0.38);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.4);
}
function noise(t: number, f: number, type: BiquadFilterType, v: number, dur: number) {
  const s = ac!.createBufferSource(), fl = ac!.createBiquadFilter(), g = ac!.createGain();
  s.buffer = noiseBuf;
  fl.type = type;
  fl.frequency.value = f;
  env(g, t, v, dur);
  s.connect(fl).connect(g).connect(master);
  s.start(t);
  s.stop(t + dur + 0.02);
}
function tone(t: number, f: number, type: OscillatorType, v: number, dur: number, cut = 900) {
  const o = ac!.createOscillator(), fl = ac!.createBiquadFilter(), g = ac!.createGain();
  o.type = type;
  o.frequency.value = f;
  fl.type = "lowpass";
  fl.frequency.value = cut;
  env(g, t, v, dur);
  o.connect(fl).connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const BASS = [55, 55, 65.4, 49];
const PATS: Record<string, (s: number, t: number, bar: number) => void> = {
  house: (s, t, bar) => { if (s % 4 === 0) kick(t); if (s % 4 === 2) { noise(t, 7000, "highpass", 0.25, 0.05); tone(t, BASS[bar % 4], "sawtooth", 0.28, 0.18, 500); } if (s === 4 || s === 12) noise(t, 1800, "bandpass", 0.35, 0.15); if (s % 2 === 1) noise(t, 9000, "highpass", 0.07, 0.03); },
  pop: (s, t, bar) => { if (s === 0 || s === 8 || s === 10) kick(t); if (s === 4 || s === 12) noise(t, 1600, "bandpass", 0.45, 0.18); if (s % 2 === 0) noise(t, 8000, "highpass", 0.1, 0.04); if (s % 4 === 0) tone(t, BASS[bar % 4] * 2, "triangle", 0.25, 0.25, 1200); if (s === 0) [261.6, 329.6, 392].forEach((f) => tone(t, f * (bar % 2 ? 0.89 : 1), "square", 0.05, 0.5, 1500)); },
  arm: (s, t, bar) => { if ([0, 3, 6, 8, 11, 14].includes(s)) kick(t); if ([2, 5, 10, 13].includes(s)) tone(t, 180, "sine", 0.4, 0.12, 800); if (s % 2 === 1) noise(t, 6000, "highpass", 0.12, 0.04); if (s % 8 === 0) tone(t, [293.7, 349.2, 329.6, 293.7][bar % 4], "sawtooth", 0.07, 0.45, 1800); },
  hiphop: (s, t, bar) => { if ([0, 7, 10].includes(s)) kick(t); if (s === 4 || s === 12) noise(t, 1400, "bandpass", 0.5, 0.2); if (s % 2 === 0) noise(t, 8500, "highpass", 0.09, 0.03); if (s === 0) tone(t, BASS[bar % 4], "sine", 0.5, 0.6, 300); },
};
function sched() {
  while (nextT < ac!.currentTime + 0.12) {
    PATS[pat](step, nextT, bar);
    nextT += 60 / bpm / 4;
    step = (step + 1) % 16;
    if (step === 0) bar++;
  }
}

export function stop() {
  clearInterval(timer);
  playingId = null;
  playingName = "";
  emit();
}

export function play(id: string, name: string, newBpm: number, newPat: string) {
  init();
  if (ac!.state === "suspended") ac!.resume();
  if (playingId === id) return stop();
  bpm = newBpm; pat = newPat; playingId = id; playingName = name;
  step = 0; bar = 0; nextT = ac!.currentTime + 0.05;
  clearInterval(timer);
  timer = setInterval(sched, 25);
  emit();
}

/** Change tempo/pattern of the current beat without restarting (used by the mood sliders). */
export function retune(id: string, newBpm: number, newPat: string) {
  if (playingId !== id) return;
  bpm = newBpm; pat = newPat;
  emit();
}
