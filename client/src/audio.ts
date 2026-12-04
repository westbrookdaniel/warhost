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
export const sfxOrder = () => { tone(330, 330, 0.06, 'triangle', 0.08); tone(440, 440, 0.08, 'triangle', 0.07, sfx, 0.06); };
// march loop: soft bass drum on beats 1 and 3, shaker on 2 and 4, a drone that darkens with the Blight
let loopOn = false, nextBeat = 0, beatN = 0, drone: OscillatorNode | null = null, droneG: GainNode | null = null;
export function musicTick(serverT: number, intensity: number) {
  if (!ac || !loopOn) return;
  const beat = 0.5, tn = now();
  if (!nextBeat || nextBeat < tn) { const into = serverT % beat; nextBeat = tn + (beat - into); beatN = Math.floor(serverT / beat) + 1; }
  while (nextBeat < tn + 0.15) {
    const k = beatN % 4, when = nextBeat - tn;
    if (k === 0 || (k === 2 && intensity > 0.4)) tone(70, 40, 0.3, 'sine', 0.35 + intensity * 0.3, music, when);
    if (k === 1 || k === 3) hiss(0.04, 6000, 2, 0.04 + intensity * 0.05, music, when);
    if (intensity > 0.7 && k === 3) tone(98, 60, 0.15, 'sine', 0.25, music, when + 0.25);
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
