// Synthesised sound: war drums, horns, clashes, coins and a low march loop. No audio files needed.
let ac: BaseAudioContext | null = null, master: GainNode, sfx: GainNode, music: GainNode;
// trailer: render into an offline context on the film's clock instead of the speakers
let clock: (() => number) | null = null, offline: OfflineAudioContext | null = null;
const now = () => clock ? clock() : ac!.currentTime;
export function useOfflineAudio(seconds: number, filmClock: () => number) {
  offline = new OfflineAudioContext(2, Math.ceil(48000 * seconds), 48000); ac = offline; clock = filmClock;
  master = ac.createGain(); sfx = ac.createGain(); music = ac.createGain();
  sfx.connect(master); music.connect(master); master.connect(ac.destination); applyVolume();
}
export async function renderOfflineAudio(): Promise<AudioBuffer | null> { return offline ? offline.startRendering() : null; }
export const vol = { master: 0.8, music: 0.5, sfx: 0.8 };
export function initAudio() {
  if (ac) { if (!offline && ac.state === 'suspended') (ac as AudioContext).resume(); return; }
  ac = new AudioContext(); master = ac.createGain(); sfx = ac.createGain(); music = ac.createGain();
  sfx.connect(master); music.connect(master); master.connect(ac.destination); applyVolume();
}
export function applyVolume() { if (!ac) return; master.gain.value = vol.master; sfx.gain.value = vol.sfx; music.gain.value = vol.music * 0.6; }
const noise = () => { const b = ac!.createBuffer(1, ac!.sampleRate * 0.5, ac!.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
let nb: AudioBuffer | null = null;
function env(g: GainNode, t: number, a: number, peak: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(freq: number, freq2: number, dur: number, type: OscillatorType, peak: number, bus = sfx, when = 0, pan = 0) {
  if (!ac) return; const t = now() + when; const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t + dur);
  env(g, t, 0.005, peak, dur); p.pan.value = pan; o.connect(g); g.connect(p); p.connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
function hiss(dur: number, f: number, q: number, peak: number, bus = sfx, when = 0, pan = 0) {
  if (!ac) return; nb ??= noise(); const t = now() + when; const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner();
  s.buffer = nb; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; env(g, t, 0.002, peak, dur); p.pan.value = pan;
  s.connect(bp); bp.connect(g); g.connect(p); p.connect(bus); s.start(t); s.stop(t + dur + 0.05);
}
export const sfxDrum = (k: number) => { // 0 DUM 1 TAK 2 KRA 3 HO!
  if (k === 0) tone(110, 45, 0.25, 'sine', 0.9);
  if (k === 1) { hiss(0.08, 1800, 1.2, 0.5); tone(220, 120, 0.06, 'triangle', 0.3); }
  if (k === 2) { hiss(0.12, 4200, 3, 0.45); tone(600, 420, 0.08, 'square', 0.08); }
  if (k === 3) { tone(196, 185, 0.22, 'sawtooth', 0.18); tone(147, 140, 0.22, 'sawtooth', 0.12); }
};
export const sfxClick = () => tone(900, 700, 0.03, 'square', 0.05);
export const sfxCoin = () => { tone(1320, 1320, 0.05, 'triangle', 0.12); tone(1760, 1760, 0.08, 'triangle', 0.1, sfx, 0.05); };
export const sfxMuster = () => { tone(262, 262, 0.12, 'sawtooth', 0.08); tone(392, 392, 0.2, 'sawtooth', 0.07, sfx, 0.1); };
export const sfxDeny = () => tone(140, 110, 0.15, 'square', 0.08);
export const sfxHorn = (pan = 0) => { tone(146, 140, 0.9, 'sawtooth', 0.12, sfx, 0, pan); tone(220, 212, 0.9, 'sawtooth', 0.07, sfx, 0.05, pan); };
export const sfxClash = (pan = 0) => { hiss(0.06, 3000 + Math.random() * 2000, 4, 0.12, sfx, 0, pan); tone(1200 + Math.random() * 600, 900, 0.05, 'square', 0.03, sfx, 0, pan); };
export const sfxShot = (pan = 0) => hiss(0.05, 900, 1, 0.08, sfx, 0, pan);
export const sfxDeath = (pan = 0) => tone(180, 70, 0.3, 'triangle', 0.08, sfx, 0, pan);
export const sfxBoom = (pan = 0) => { tone(80, 30, 0.5, 'sine', 0.5, sfx, 0, pan); hiss(0.3, 400, 0.6, 0.3, sfx, 0, pan); };
// battle noise: one voice per kind at a time, nudged off the beat so a big melee reads as a din, not a buzz
const lastHit: Record<string, number> = {};
export function sfxHit(kind: number, pan = 0) {
  if (!ac) return;
  const g = kind === 1 ? 'shot' : kind === 3 ? 'death' : kind === 2 || kind === 4 || kind === 7 ? 'boom' : 'clash';
  const gap = ({ clash: 0.14, shot: 0.12, death: 0.22, boom: 0.4 } as Record<string, number>)[g];
  const tn = now(); if ((lastHit[g] ?? -9) > tn - gap) return;
  const w = 0.01 + Math.random() * 0.07; lastHit[g] = tn + w;
  if (g === 'clash') { hiss(0.05, 2400 + Math.random() * 1600, 3, 0.045, sfx, w, pan); tone(900 + Math.random() * 500, 700, 0.04, 'triangle', 0.012, sfx, w, pan); }
  if (g === 'shot') hiss(0.05, 800 + Math.random() * 300, 1, 0.035, sfx, w, pan);
  if (g === 'death') tone(170 + Math.random() * 30, 70, 0.25, 'triangle', 0.04, sfx, w, pan);
  if (g === 'boom') { tone(80, 30, 0.45, 'sine', 0.22, sfx, w, pan); hiss(0.25, 400, 0.6, 0.1, sfx, w, pan); }
}
// a mine changes hands to you: a short rising fanfare and a coin
export const sfxCapture = () => { tone(262, 262, 0.14, 'sawtooth', 0.07); tone(330, 330, 0.14, 'sawtooth', 0.07, sfx, 0.12); tone(392, 392, 0.32, 'sawtooth', 0.08, sfx, 0.24); tone(1320, 1320, 0.06, 'triangle', 0.1, sfx, 0.3); tone(1760, 1760, 0.1, 'triangle', 0.08, sfx, 0.36); };
export const sfxOrder = () => { tone(330, 330, 0.06, 'triangle', 0.08); tone(440, 440, 0.08, 'triangle', 0.07, sfx, 0.06); };
// march loop: soft bass drum on beats 1 and 3, shaker on 2 and 4, a drone that darkens with the Blight
let loopOn = false, nextBeat = 0, beatN = 0, drone: OscillatorNode | null = null, droneG: GainNode | null = null;
// a bell: a sine with an inharmonic overtone, long ring
function bell(f: number, peak: number, when: number) { tone(f, f, 1.6, 'sine', peak, music, when); tone(f * 2.76, f * 2.76, 0.5, 'sine', peak * 0.35, music, when); tone(f * 2, f * 2, 0.9, 'triangle', peak * 0.2, music, when); }
// last 30 s: a tick-tock chime swells in, then the final ten climb the scale to the octave
const CLIMB = [440, 466.2, 523.3, 587.3, 659.3, 698.5, 784, 830.6, 880, 932.3, 1046.5]; // A Phrygian up to the top
function countdownChime(leftAt: number, when: number) {
  const s = Math.round(leftAt * 2) / 2; if (s > 30 || s <= 0) return;
  const whole = Number.isInteger(s);
  if (s > 10) { if (whole) bell(s % 2 ? 659.3 : 880, 0.012 + 0.05 * Math.min(1, (30 - s) / 18), when); return; }
  if (whole) { bell(CLIMB[10 - s], 0.07, when); if (s <= 3) bell(CLIMB[10 - s] / 2, 0.05, when); }
  else if (s < 5) bell(1760, 0.02, when); // the last five fill in the off-beats
}
export function musicTick(serverT: number, intensity: number, left = 999) {
  if (!ac || !loopOn) return;
  const beat = 0.5, tn = now();
  if (!nextBeat || nextBeat < tn) { const into = serverT % beat; nextBeat = tn + (beat - into); beatN = Math.floor(serverT / beat) + 1; }
  while (nextBeat < tn + 0.15) {
    const k = beatN % 4, when = nextBeat - tn;
    if (k === 0 || (k === 2 && intensity > 0.4)) tone(70, 40, 0.3, 'sine', 0.35 + intensity * 0.3, music, when);
    if (k === 1 || k === 3) hiss(0.04, 6000, 2, 0.04 + intensity * 0.05, music, when);
    if (intensity > 0.7 && k === 3) tone(98, 60, 0.15, 'sine', 0.25, music, when + 0.25);
    if (left < 31) countdownChime(left - when, when);
    nextBeat += beat; beatN++;
  }
  if (droneG) droneG.gain.setTargetAtTime(0.02 + intensity * 0.03, tn, 0.3);
}
export function startMusic() {
  if (!ac || loopOn) return; loopOn = true; nextBeat = 0;
  drone = ac.createOscillator(); droneG = ac.createGain(); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300;
  drone.type = 'sawtooth'; drone.frequency.value = 55; drone.connect(lp); lp.connect(droneG); droneG.connect(music); droneG.gain.setValueAtTime(0.02, now()); drone.start(now());
}
export function stopMusic() { loopOn = false; drone?.stop(); drone = null; droneG = null; }
export const audioTime = () => ac ? now() : 0;

// ---------- trailer score: a dark march in A Phrygian that adds a layer after every cut ----------
let sNext = 0, sBeat = 0, sDrones: { o: OscillatorNode; g: GainNode }[] = [];
const A = 55, CH = [[110, 130.8, 164.8], [116.5, 138.6, 174.6]]; // Am, Bb (the flat second: dread)
function pad(freqs: number[], dur: number, peak: number, when: number) {
  for (const f of freqs) for (const d of [-3, 3]) { // two detuned saws per note through a lowpass
    const t = now() + when, o = ac!.createOscillator(), g = ac!.createGain(), lp = ac!.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.4); lp.frequency.linearRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.25); g.gain.setValueAtTime(peak, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp); lp.connect(g); g.connect(music); o.start(t); o.stop(t + dur + 0.05);
  }
}
let sEnded = false, riserNodes: { o: OscillatorNode; g: GainNode }[] = [];
// a riser that climbs over everything else, then is cut dead (the release)
export function startRiser(dur: number, peak: number, from = 110, to = 440) {
  if (!ac) return; stopRiser(0.02); const t = now();
  for (const [m, d] of [[1, -6], [1.5, 5], [2, 0]] as [number, number][]) {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o.type = 'sawtooth'; o.detune.value = d; o.frequency.setValueAtTime(from * m, t); o.frequency.exponentialRampToValueAtTime(to * m, t + dur);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(350, t); lp.frequency.exponentialRampToValueAtTime(5000, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak / (m === 2 ? 2 : 1), t + dur);
    o.connect(lp); lp.connect(g); g.connect(music); o.start(t); o.stop(t + dur + 3); riserNodes.push({ o, g });
  }
}
export function stopRiser(release = 0.04) { if (!ac) return; const t = now(); for (const r of riserNodes.splice(0)) { r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value || 0.0001, t); r.g.gain.linearRampToValueAtTime(0, t + release); r.o.stop(t + release + 0.05); } }
export function trailerScore(level: number, build = 0) {
  if (!ac) return;
  const tn = now(), beat = 0.5;
  if (level < 0) { // the logo: one last swelling chord over a dying drone, then quiet
    if (!sEnded) { sEnded = true; stopRiser(0.03); for (const d of sDrones) { d.g.gain.cancelScheduledValues(tn); d.g.gain.setValueAtTime(0, tn + 0.03); }
      // release: a beat of silence, then one wide chord blooming under the title
      pad([...CH[0], 220, 329.6], 5, 0.045, 0.18); tone(55, 28, 2.6, 'sine', 0.9, music, 0.18); hiss(1.2, 500, 0.5, 0.12, music, 0.18); }
    return;
  }
  if (!sDrones.length) for (const [f, v] of [[A, 0.05], [A * 1.5, 0.0]] as [number, number][]) {
    const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 260;
    g.gain.setValueAtTime(v, tn); o.connect(lp); lp.connect(g); g.connect(music); o.start(tn); sDrones.push({ o, g });
  }
  sDrones[0].g.gain.setTargetAtTime((0.05 + level * 0.012) * (1 - build * 0.75), tn, 0.4);
  sDrones[1].g.gain.setTargetAtTime(level >= 3 ? 0.03 * (1 - build * 0.8) : 0, tn, 0.6);
  if (!sNext) sNext = tn + 0.05;
  while (sNext < tn + 0.2) {
    const k = sBeat % 16, w = sNext - tn, bar = Math.floor(sBeat / 4);
    // the heartbeat kick: 1 at first, then 1 and 3, then every beat
    if (k % 4 === 0 || (level >= 1 && k % 4 === 2) || level >= 4 || build > 0.45) tone(62, 34, 0.42, 'sine', (0.5 + level * 0.07) * (1 + build * 0.9), music, w);
    // the build: a snare roll that tightens and a rising wash of noise
    if (build > 0.15) { const sub = build < 0.4 ? 1 : build < 0.65 ? 2 : build < 0.85 ? 4 : 8; for (let j = 0; j < sub; j++) hiss(0.04, 2600, 1.4, 0.025 + build * 0.07, music, w + j * beat / sub); hiss(beat, 900 + build * 5200, 0.7, build * 0.05, music, w); }
    if (level >= 1 && k % 2 === 1) hiss(0.05, 6500, 2, 0.03 + level * 0.012, music, w);
    // war toms roll into each fourth bar
    if (level >= 2 && (k === 13 || k === 14 || k === 15)) { tone(150, 80, 0.22, 'sine', 0.22, music, w); if (level >= 3) tone(150, 80, 0.2, 'sine', 0.16, music, w + beat / 2); }
    if (level >= 3 && k % 4 === 3) hiss(0.08, 2200, 1.2, 0.07, music, w + beat / 2);
    // brass pads: Am, then the dread of Bb, every two bars
    if (k % 8 === 0 && (level >= 2 || k === 0)) pad(CH[bar % 4 === 2 ? 1 : 0], beat * 8, (0.012 + level * 0.006) * (1 - build * 0.5), w);
    if (level >= 4 && k % 2 === 0) tone(220, 220, 0.12, 'square', 0.025, music, w);
    sNext += beat; sBeat++;
  }
}
