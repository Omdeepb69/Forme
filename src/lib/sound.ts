import { store } from './store.svelte';

let ac: AudioContext | null = null;
let noise: AudioBuffer;
let roller: { gain: GainNode; filter: BiquadFilterNode } | null = null;

function ctx() {
  if (!store.db.settings.sound) return null;
  if (!ac) {
    ac = new AudioContext();
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = b * 0.86 + (Math.random() * 2 - 1) * 0.14;
      d[i] = b * 2.4;
    }
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}
function burst(freq: number, q: number, vol: number, length: number, type: BiquadFilterType = 'bandpass', to = freq) {
  const a = ctx();
  if (!a) return;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = noise;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, length / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(a.destination);
  s.start(t, Math.random());
  s.stop(t + length + 0.05);
}
/** Tacky hiss of a roller; the speed runs from 0 to 1. */
export function roll(speed: number) {
  const a = ctx();
  if (!a) return;
  if (!roller) {
    const s = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
    s.buffer = noise;
    s.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    gain.gain.value = 0;
    s.connect(filter).connect(gain).connect(a.destination);
    s.start();
    roller = { gain, filter };
  }
  roller.gain.gain.setTargetAtTime(Math.min(1, speed) * 0.22, a.currentTime, 0.04);
  roller.filter.frequency.setTargetAtTime(700 + speed * 2200, a.currentTime, 0.05);
}
export function thunk() {
  const a = ctx();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.frequency.setValueAtTime(132, t);
  o.frequency.exponentialRampToValueAtTime(46, t + 0.16);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + 0.26);
  burst(1800, 0.7, 0.16, 0.05);
}
export const notch = () => burst(2600, 3, 0.1, 0.03);
export const sheet = () => burst(900, 0.6, 0.2, 0.42, 'bandpass', 3800);
