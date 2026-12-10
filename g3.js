shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.06; scene.add(shadow);
/* ---------- sound: everything synthesised in the browser, no audio files ---------- */
/* Built for a phone speaker first: the important parts of every sound sit between
   about 300 Hz and 5 kHz, where a small speaker can actually push air. Low end is
   there for headphones, but nothing depends on it to be heard. */
let AC = null, master = null, limiter = null, comp = null;
let musicBus = null, duckBus = null, sfxBus = null, engBus = null, muted = false;
let eng = null, mus = null, noiseBuf = null;

function initBuses(ctx){
  AC = ctx;
  comp = AC.createDynamicsCompressor();
  comp.threshold.value = -13; comp.knee.value = 10; comp.ratio.value = 5;
  comp.attack.value = 0.003; comp.release.value = 0.14;
  comp.connect(AC.destination);
  limiter = AC.createWaveShaper();
  const lc = new Float32Array(1024);
  for (let i = 0; i < 1024; i++){ const x = i / 512 - 1; lc[i] = Math.tanh(x * 1.45) / Math.tanh(1.45); }
  limiter.curve = lc;
  limiter.connect(comp);
  // nothing important may live below ~100 Hz: a phone speaker cannot move that
  // air, so that band would only eat headroom the mids need
  const hpM = AC.createBiquadFilter(); hpM.type = 'highpass'; hpM.frequency.value = 88; hpM.Q.value = 0.7;
  const pres = AC.createBiquadFilter(); pres.type = 'peaking'; pres.frequency.value = 2100; pres.Q.value = 0.9; pres.gain.value = 4.5;
  master = AC.createGain(); master.gain.value = muted ? 0 : 0.82;
  master.connect(hpM); hpM.connect(pres); pres.connect(limiter);
  musicBus = AC.createGain(); musicBus.gain.value = 0.0001;
  duckBus = AC.createGain(); duckBus.gain.value = 1;
  musicBus.connect(duckBus); duckBus.connect(master);
  sfxBus = AC.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
  engBus = AC.createGain(); engBus.gain.value = 1.0;
  const hpE = AC.createBiquadFilter(); hpE.type = 'highpass'; hpE.frequency.value = 125; hpE.Q.value = 0.7;
  engBus.connect(hpE); hpE.connect(master);
  const n = AC.sampleRate * 2 | 0;
  noiseBuf = AC.createBuffer(1, n, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
}
function audioInit(){
  if (AC){ if (AC.state !== 'running') AC.resume(); if (!mus) musicStart(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { initBuses(new C()); } catch(e){ AC = null; return; }
  // iOS only lets a page make sound after a real touch, and only if a source is
  // started inside that touch: push one silent sample through to unlock it.
  try {
    const b = AC.createBuffer(1, 1, AC.sampleRate), src = AC.createBufferSource();
    src.buffer = b; src.connect(AC.destination); src.start(0);
  } catch(e){}
  if (AC.state !== 'running') AC.resume();
  musicStart();
  AC.onstatechange = () => { if (AC && AC.state === 'running' && !mus) musicStart(); };
}
// coming back to the tab or the app: a suspended context stays silent until resumed
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !AC) return;
  if (AC.state !== 'running') AC.resume();
  if (!mus) musicStart();
});
function setMute(m){
  muted = !!m;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.82, AC.currentTime, 0.05);
}
let nowOverride = -1;
function aNow(){ return nowOverride >= 0 ? nowOverride : (AC ? AC.currentTime : 0); }

/* ---- small helpers ---- */
function env(g, t, peak, atk, dec){
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec);
}
function noiseSrc(t, dur, rate){
  const s = AC.createBufferSource();
  s.buffer = noiseBuf;
  s.playbackRate.value = rate || 1;
  s.loop = true;
  s.start(t, Math.random() * 1.4);
  s.stop(t + dur + 0.02);
  return s;
}
function noiseHit(t, dur, vol, freq, q, type, rate){
  const s = noiseSrc(t, dur, rate);
  const f = AC.createBiquadFilter(); f.type = type || 'bandpass';
  f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1;
  const g = AC.createGain(); env(g, t, vol, 0.003, dur);
  s.connect(f); f.connect(g); g.connect(sfxBus);
  return f;
}
function tone(f, dur, type, vol, f2, when){
  if (!AC) return;
  const t0 = aNow() + (when || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  env(g, t0, vol || 0.18, 0.006, dur);
  o.connect(g); g.connect(sfxBus);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
function noiseBurst(dur, vol, freq, q, when){
  if (!AC) return;
  noiseHit(aNow() + (when || 0), dur, vol || 0.22, freq || 900, q || 0.9);
}
/* music steps back for a moment so a coin or a crash is never buried */
let duckUntil = 0;
function duckMusic(amount, hold){
  if (!AC || !duckBus) return;
  const t = aNow();
  duckBus.gain.cancelScheduledValues(t);
  duckBus.gain.setTargetAtTime(amount, t, 0.02);
  duckBus.gain.setTargetAtTime(1, t + (hold || 0.15), 0.10);
}

/* ================= ENGINE: five gears, not one stretched note ================= */
const GEARS = [0, 7, 13, 19, 26, 40];          // speed thresholds in m/s
const GEAR_BASE = [56, 64, 72, 80, 90];        // fundamental at the bottom of each gear
function engineStart(){
  if (!AC || eng) return;
  const t = AC.currentTime;
  const o1 = AC.createOscillator(); o1.type = 'sawtooth';
  const o2 = AC.createOscillator(); o2.type = 'square';
  const sub = AC.createOscillator(); sub.type = 'sine';
  // a mid layer: the part a phone speaker can actually reproduce
  const mid = AC.createOscillator(); mid.type = 'square';
  const midF = AC.createBiquadFilter(); midF.type = 'bandpass'; midF.frequency.value = 900; midF.Q.value = 1.0;
  const midG = AC.createGain(); midG.gain.value = 0.085;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.Q.value = 5;
  const grit = AC.createWaveShaper();
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++){ const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); }
  grit.curve = curve;
  const g = AC.createGain(); g.gain.value = 0.0001;
  const trem = AC.createGain(); trem.gain.value = 1;
  const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 9;
  const lfoG = AC.createGain(); lfoG.gain.value = 0.1;
  lfo.connect(lfoG); lfoG.connect(trem.gain);
  // wind: the sound of moving fast
  const wind = AC.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true;
  const windF = AC.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 900; windF.Q.value = 0.7;
  const windG = AC.createGain(); windG.gain.value = 0.0001;
  o1.frequency.value = 56; o2.frequency.value = 28; sub.frequency.value = 14; mid.frequency.value = 168;
  o1.connect(lp); o2.connect(lp); lp.connect(grit); grit.connect(trem);
  sub.connect(trem);
  mid.connect(midF); midF.connect(midG); midG.connect(trem);
  trem.connect(g); g.connect(engBus);
  wind.connect(windF); windF.connect(windG); windG.connect(engBus);
  o1.start(t); o2.start(t); sub.start(t); mid.start(t); lfo.start(t);
  wind.start(t);
  eng = { o1, o2, sub, mid, midF, lp, g, lfo, wind, windF, windG, boost: 0, gear: 0, lastShift: 0 };
  g.gain.setTargetAtTime(0.12, t, 0.2);
}
function engineUpdate(v, when){
  if (!eng || !AC) return;
  const t = (when === undefined) ? AC.currentTime : when;
  const b = eng.boost;
  const sp = Math.max(0, v);
  // which gear, and how far up it we are
  let gear = 0;
  while (gear < GEARS.length - 2 && sp > GEARS[gear + 1]) gear++;
  const lo = GEARS[gear], hi = GEARS[gear + 1];
  let rpm = Math.max(0, Math.min(1, (sp - lo) / Math.max(1, hi - lo)));
  const base = GEAR_BASE[gear];
  const f = base * (0.86 + rpm * 0.92) * (1 + b * 0.28);
  eng.o1.frequency.setTargetAtTime(f, t, 0.045);
  eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
  eng.sub.frequency.setTargetAtTime(f * 0.5, t, 0.06);
  eng.mid.frequency.setTargetAtTime(f * 4.0, t, 0.045);
  eng.lp.frequency.setTargetAtTime(380 + rpm * 900 + gear * 90 + b * 1800, t, 0.06);
  eng.midF.frequency.setTargetAtTime(700 + rpm * 800, t, 0.07);
  eng.windF.frequency.setTargetAtTime(700 + sp * 55, t, 0.12);
  eng.windG.gain.setTargetAtTime(0.004 + Math.min(0.05, sp * 0.0016), t, 0.2);
  eng.g.gain.setTargetAtTime(0.1 + Math.min(0.12, sp * 0.0035), t, 0.1);
  // a gear change you can hear: pitch drops back and a short clunk lands
  if (gear !== eng.gear){
    const up = gear > eng.gear;
    eng.gear = gear;
    if (up && t - eng.lastShift > 0.25){
      eng.lastShift = t;
      const s = noiseSrc(t, 0.09, 1);
      const bf = AC.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1100; bf.Q.value = 1.4;
      const bg = AC.createGain(); env(bg, t, 0.1, 0.004, 0.08);
      s.connect(bf); bf.connect(bg); bg.connect(engBus);
    }
  }
  if (b > 0) eng.boost = Math.max(0, b - 0.014);
  setIntensity(sp);
}
function engineStop(){
  if (!eng || !AC) return;
  const e = eng; eng = null;
  e.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.06);
  e.windG.gain.setTargetAtTime(0.0001, AC.currentTime, 0.06);
  setTimeout(() => { try { e.o1.stop(); e.o2.stop(); e.sub.stop(); e.mid.stop(); e.lfo.stop(); e.wind.stop(); } catch(err){} }, 400);
  setIntensity(0.34);
}

/* ================= MUSIC: arcade racer, 148 bpm, builds with speed ================= */
/* Four bars in A minor (Am - F - C - G). Kick and bass hold the pulse from the
   first second; hats, hook, stabs and fills open up as the run gets faster. */
const MBPM = 148, M16 = 60 / MBPM / 4;
const ROOTS = [45, 41, 48, 43];
const CHORDS = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]];
const HOOK_A = [[0, 12], [2, 19], [3, 22], [6, 24], [8, 19], [11, 15], [12, 12], [14, 15]];
const HOOK_B = [[0, 24], [2, 22], [4, 19], [6, 15], [8, 12], [10, 15], [12, 19], [14, 22]];
let mStep = 0, mNext = 0, mTimer = null, intensity = 0.34;

function mtof(m){ return 440 * Math.pow(2, (m - 69) / 12); }

function musicStart(){
  if (!AC || mus) return;
  mus = { on: true };
  mStep = 0; mNext = AC.currentTime + 0.12;
  mTimer = setInterval(musicPump, 90);
  musicBus.gain.setTargetAtTime(0.68, AC.currentTime, 0.9);
}
function musicStop(){
  if (mTimer) clearInterval(mTimer);
  mTimer = null; mus = null;
  if (musicBus && AC) musicBus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.2);
}
let lastISet = -9;
function setIntensity(v, when){
  const now = (when !== undefined) ? when : (AC ? AC.currentTime : 0);
  const i = Math.max(0.3, Math.min(1, v / 34));
  if (i > intensity) intensity += (i - intensity) * 0.25;   // rises quickly with speed
  else intensity += (i - intensity) * 0.05;                 // eases back down
  if (now - lastISet < 0.15) return;
  lastISet = now;
  if (AC && musicBus) musicBus.gain.setTargetAtTime(0.44 + intensity * 0.22, now, 0.25);
}
function musicPump(){
  if (!AC || !mus) return;
  const now = AC.currentTime;
  // if the timer was starved (heavy frame, background tab, phone under load) the
  // next step can fall behind the clock: replaying it there would fire a note whose
  // envelope is already over, which is silence. Resync instead, and never schedule
  // a note in the past.
  if (mNext < now - 0.55) mNext = now + 0.02;
  const horizon = now + 0.6;
  let guard = 0;
  while (mNext < horizon && guard++ < 64){
    musicStep(mStep, Math.max(mNext, now + 0.008));
    mNext += M16;
    mStep = (mStep + 1) % 64;
  }
}

function mKick(t, vol){
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(196, t);
  o.frequency.exponentialRampToValueAtTime(78, t + 0.075);
  env(g, t, vol, 0.003, 0.17);
  o.connect(g); g.connect(musicBus);
  o.start(t); o.stop(t + 0.26);
  // beater click: gives the kick an edge on a small speaker
  const s = noiseSrc(t, 0.02, 1.4);
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.1;
  const cg = AC.createGain(); env(cg, t, vol * 0.22, 0.001, 0.018);
  s.connect(f); f.connect(cg); cg.connect(musicBus);
}
function mSnare(t, vol){
  noiseHit(t, 0.11, vol, 1900, 0.7);
  const s2 = noiseSrc(t, 0.05, 1.8);
  const f2 = AC.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 3200;
  const g2 = AC.createGain(); env(g2, t, vol * 0.55, 0.001, 0.045);
  s2.connect(f2); f2.connect(g2); g2.connect(musicBus);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(215, t);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  env(g, t, vol * 0.75, 0.003, 0.085);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.14);
}
function mHat(t, vol, open){
  const d = open ? 0.085 : 0.026;
  const s = noiseSrc(t, d, 1.7);
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = open ? 6200 : 7200;
  const g = AC.createGain(); env(g, t, vol, 0.002, d);
  s.connect(f); f.connect(g); g.connect(musicBus);
}
function mBass(t, midi, vol, dur){
  const f = mtof(midi + 12);          // an octave up: this is the part you hear on a phone
  const o = AC.createOscillator(), o2 = AC.createOscillator();
  o.type = 'sawtooth'; o2.type = 'square';
  o.frequency.value = f; o2.frequency.value = f * 0.5;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(f * 7, t);
  lp.frequency.exponentialRampToValueAtTime(f * 2.4, t + dur);
  lp.Q.value = 5;
  const g = AC.createGain(); env(g, t, vol, 0.005, dur);
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(musicBus);
  o.start(t); o2.start(t); o.stop(t + dur + 0.04); o2.stop(t + dur + 0.04);
}
function mArp(t, midi, vol){
  const f = mtof(midi);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'square'; o.frequency.value = f;
  env(g, t, vol, 0.003, 0.085);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.11);
}
/* the hook: the part that makes it sound like a racing game rather than a hum */
function mLead(t, midi, vol){
  const f = mtof(midi);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.20);
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(5200, t);
  lp.frequency.exponentialRampToValueAtTime(1900, t + 0.18);
  lp.Q.value = 1.6;
  const a = AC.createOscillator(), b = AC.createOscillator();
  a.type = 'sawtooth'; b.type = 'square';
  a.frequency.value = f; b.frequency.value = f * 1.005;
  const bg = AC.createGain(); bg.gain.value = 0.35;
  a.connect(lp); b.connect(bg); bg.connect(lp);
  lp.connect(g); g.connect(musicBus);
  a.start(t); b.start(t); a.stop(t + 0.24); b.stop(t + 0.24);
}
function mStab(t, notes, vol){
  const g = AC.createGain(); env(g, t, vol, 0.006, 0.15);
  g.connect(musicBus);
  notes.forEach(n => {
    const o = AC.createOscillator(); o.type = 'sawtooth';
    o.frequency.value = mtof(n + 12);
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000;
    o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.2);
  });
}

function musicStep(step, t){
  const bar = (step / 16) | 0;
  const s16 = step % 16;
  const root = ROOTS[bar];
  const ch = CHORDS[bar];
  const I = intensity;
  // drums: four on the floor from the start
  if (s16 % 4 === 0) mKick(t, 0.92);
  if (s16 === 6 && I > 0.42) mKick(t, 0.5);
  if (s16 === 14 && I > 0.66) mKick(t, 0.44);
  if (s16 === 4 || s16 === 12) mSnare(t, 0.30 + I * 0.16);
  if (s16 % 2 === 1) mHat(t, 0.075 + I * 0.06, false);
  if (s16 === 14 && I > 0.5) mHat(t, 0.085, true);
  if (I > 0.8 && s16 % 2 === 0 && s16 !== 4 && s16 !== 12) mHat(t, 0.035, false);
  // bass: driving eighths with octave lifts and a fill at the end of the bar
  if (s16 % 2 === 0){
    const up = (s16 === 6 || s16 === 14) ? 12 : 0;
    mBass(t, root + up, 0.26 + I * 0.12, 0.13);
  }
  if (I > 0.85 && s16 === 15) mBass(t, root + 7, 0.22, 0.08);
  // the hook is there from the first metre, and gets louder with speed
  if (I > 0.28){
    const pat = (bar % 2 === 0) ? HOOK_A : HOOK_B;
    for (const [st, off] of pat){
      if (st === s16) mLead(t, root + off, 0.10 + I * 0.06);
    }
  }
  // shimmer arpeggio on top at full tilt
  if (I > 0.62 && s16 % 2 === 0){
    const seq = [0, 1, 2, 1];
    const n = ch[seq[(s16 >> 1) % 4]];
    mArp(t, root + 36 + n + ((s16 % 8 >= 4) ? 12 : 0), 0.036 + I * 0.032);
  }
  // chord stab on the turnaround
  if (I > 0.72 && (s16 === 6 || s16 === 15)){
    mStab(t, ch.map(n => root + n), 0.045);
  }
}

/* ================= SFX ================= */
let coinN = 0, coinT = -9;
const COIN_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function sndCoin(){
  if (!AC) return;
  const now = aNow();
  if (now - coinT > 1.2) coinN = 0; else coinN = Math.min(COIN_STEPS.length - 1, coinN + 1);
  coinT = now;
  const det = (Math.random() - 0.5) * 0.02;           // never the same twice in a row
  const f = 1046 * Math.pow(2, (COIN_STEPS[coinN] + det) / 12);
  const car = AC.createOscillator(), mod = AC.createOscillator();
  const mg = AC.createGain(), g = AC.createGain();
  car.type = 'sine'; car.frequency.value = f;
  mod.type = 'sine'; mod.frequency.value = f * 3.01;
  mg.gain.setValueAtTime(f * 1.6, now);
  mg.gain.exponentialRampToValueAtTime(f * 0.03, now + 0.10);
  mod.connect(mg); mg.connect(car.frequency);
  env(g, now, 0.30, 0.003, 0.15);
  car.connect(g); g.connect(sfxBus);
  car.start(now); mod.start(now); car.stop(now + 0.2); mod.stop(now + 0.2);
  const o = AC.createOscillator(), g2 = AC.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(f * 2, now);
  env(g2, now, 0.1, 0.002, 0.075);
  o.connect(g2); g2.connect(sfxBus); o.start(now); o.stop(now + 0.1);
  noiseHit(now, 0.014, 0.13, 6400, 1.3, 'highpass');
  duckMusic(0.55, 0.10);
}
function sndNear(){ tone(1240, 0.06, 'triangle', 0.13, 1760); }
function sndStar(){
  const n = [880, 1108, 1318, 1760];
  n.forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, f * 1.01, i * 0.055));
  noiseHit(aNow(), 0.2, 0.1, 4200, 1.4, 'highpass');
  duckMusic(0.5, 0.2);
}
function sndJump(){
  noiseHit(aNow(), 0.15, 0.13, 2200, 1.2);
  tone(280, 0.2, 'sine', 0.15, 820);
}
function sndLand(hard){
  tone(hard ? 100 : 145, hard ? 0.18 : 0.1, 'sine', hard ? 0.34 : 0.16, 50);
  noiseHit(aNow(), 0.11, hard ? 0.2 : 0.09, 480, 1.1);
}
function sndCrash(){
  if (!AC) return;
  const t = aNow();
  // weight: a low thud that pushes air
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(165, t);
  o.frequency.exponentialRampToValueAtTime(62, t + 0.38);
  env(g, t, 0.5, 0.004, 0.4);
  const bo = AC.createOscillator(), bg = AC.createGain();
  bo.type = 'triangle';
  bo.frequency.setValueAtTime(420, t);
  bo.frequency.exponentialRampToValueAtTime(180, t + 0.18);
  env(bg, t, 0.22, 0.004, 0.16);
  bo.connect(bg); bg.connect(sfxBus); bo.start(t); bo.stop(t + 0.24);
  o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.5);
  // crunch: broadband, with the body in the phone band
  noiseHit(t, 0.32, 0.34, 900, 0.6);
  noiseHit(t, 0.10, 0.24, 2900, 1.0, 'highpass');
  // metal and plastic ringing out of tune
  [318, 517, 731, 1093].forEach((f, i) => {
    const os = AC.createOscillator(), gs = AC.createGain();
    os.type = i % 2 ? 'square' : 'triangle';
    const d = 1 + (Math.random() - 0.5) * 0.06;
    os.frequency.setValueAtTime(f * d, t);
    os.frequency.exponentialRampToValueAtTime(f * 0.8 * d, t + 0.35);
    env(gs, t, 0.09 - i * 0.016, 0.004, 0.32 - i * 0.05);
    os.connect(gs); gs.connect(sfxBus); os.start(t); os.stop(t + 0.45);
  });
  noiseHit(t + 0.02, 0.05, 0.28, 2400, 2.2, 'bandpass');
  duckMusic(0.2, 0.55);
}
function sndPit(){
  const t = aNow();
  tone(380, 0.5, 'sine', 0.24, 55);
  noiseHit(t, 0.45, 0.18, 700, 0.7);
  noiseHit(t, 0.3, 0.12, 200, 0.6, 'lowpass');
  duckMusic(0.3, 0.4);
}
function sndBoost(){
  if (!AC) return;
  const t = aNow();
  if (eng) eng.boost = 1;
  const o = AC.createOscillator(), lp = AC.createBiquadFilter(), g = AC.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(170, t);
  o.frequency.exponentialRampToValueAtTime(1400, t + 0.42);
  lp.type = 'lowpass'; lp.Q.value = 9;
  lp.frequency.setValueAtTime(500, t);
  lp.frequency.exponentialRampToValueAtTime(5600, t + 0.42);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.24, t + 0.16);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(lp); lp.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + 0.75);
  const s = noiseSrc(t, 0.65, 1);
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
  bp.frequency.setValueAtTime(600, t);
  bp.frequency.exponentialRampToValueAtTime(6000, t + 0.45);
  const g2 = AC.createGain();
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.exponentialRampToValueAtTime(0.3, t + 0.2);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
  s.connect(bp); bp.connect(g2); g2.connect(sfxBus);
  noiseHit(t + 0.4, 0.16, 0.24, 260, 0.8, 'lowpass');
  duckMusic(0.45, 0.3);
}
function sndOof(){
  if (!AC) return;
  const t = aNow();
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(260, t);
  o.frequency.exponentialRampToValueAtTime(120, t + 0.22);
  const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.6;
  env(g, t, 0.16, 0.01, 0.2);
  o.connect(bp); bp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.26);
  noiseHit(t, 0.14, 0.1, 640, 1.1);
}
function sndUi(){ tone(780, 0.04, 'square', 0.1); }
function sndBuy(){
  tone(560, 0.07, 'square', 0.15, 820);
  tone(820, 0.12, 'square', 0.14, 1240, 0.06);
  noiseHit(aNow() + 0.06, 0.16, 0.09, 4600, 1.3, 'highpass');
}
function sndWin(){
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => tone(f, 0.26, 'triangle', 0.17, f * 1.005, i * 0.1));
  notes.forEach((f, i) => tone(f * 0.5, 0.3, 'sine', 0.1, f * 0.5, i * 0.1));
}
function sndScrape(){ noiseHit(aNow(), 0.08, 0.09, 2800, 2.4); }

/* ================= language: Arabic (RTL) + English (LTR) ================= */
const STR = {
  ar: {
    dir: 'rtl', play: 'العب', best: 'أحسن',
    boost: 'بوست', jump: 'قفز', pause: 'وقفة', resume: 'كمل', restart: 'من الأول', quit: 'المستويات',
    levels: 'المستويات', levelsSub: 'خلّص المرحلة تفتح اللي بعدها', backToPlay: 'رجع للعب',
    shop: 'الترقيات', shopClose: 'رجوع', garage: 'الجراج', garageClose: 'رجوع',
    carsBtn: 'سيارات', shopBtn: 'ترقيات', again: 'تاني', next: 'المرحلة الجاية', time: 'الوقت',
    distance: 'المسافة', collected: 'جمعت', starOf: 'من 3',
    intro: (n, len) => 'وصّل ' + len + ' متر · 3 نجوم',
    dragHint: 'اسحب العربية لتحت وارميها', pullMore: 'اسحب أكتر',
    dodgeHint: 'خد بالك من القلم والممحاة', offroad: 'ارجع للطريق! الحافة بتبطّأك',
    near: 'قريب! ×', light: 'خبطة خفيفة!', jumpMsg: 'نطة!', starMsg: 'نجمة!',
    boostMsg: 'بوست!', noEnergy: 'الطاقة مش كفاية',
    crashTitle: 'خبطة!', pitTitle: 'وقعت!', stopTitle: 'العربية وقفت',
    finishTitle: 'عدّيت خط النهاية!', allDone: 'خلصت المرحلة!',
    bestCombo: 'أحسن كومبو: ', distCoins: ' على المسافة',
    unlocked: 'فتحت المرحلة الجاية', locked: 'مقفول', bestOf: 'أحسن ',
    max: 'ماكس', lang: 'EN',
    m: 'م', meter: 'متر',
    stSpeed: 'سرعة', stAccel: 'تسارع', stGrip: 'تحكم', stBoost: 'اندفاع',
    carSelected: 'مختارة', carPick: 'اختار', metres: 'م',
    upSpd: 'السرعة القصوى', upAccel: 'التسارع', upCtl: 'التحكم', upBoost: 'كفاءة الاندفاع',
    efSpd: l => 'سرعة أعلى' + (l ? ' · +' + (l * 5) + '%' : ''),
    efAccel: l => 'ترجع لسرعتك أسرع' + (l ? ' · +' + (l * 6) + '%' : ''),
    efCtl: l => 'توجيه أسرع' + (l ? ' · +' + (l * 8) + '%' : ''),
    efBoost: l => 'اندفاع أقوى' + (l ? ' · +' + (l * 10) + '%' : '')
  },
  en: {
    dir: 'ltr', play: 'Play', best: 'Best',
    boost: 'Boost', jump: 'Jump', pause: 'Paused', resume: 'Resume', restart: 'Restart', quit: 'Levels',
    levels: 'Levels', levelsSub: 'Finish a level to unlock the next', backToPlay: 'Back to game',
    shop: 'Upgrades', shopClose: 'Back', garage: 'Garage', garageClose: 'Back',
    carsBtn: 'Cars', shopBtn: 'Upgrades', again: 'Retry', next: 'Next level', time: 'Time',
    distance: 'Distance', collected: 'Collected', starOf: 'of 3',
    intro: (n, len) => 'Reach ' + len + ' m · 3 stars',
    dragHint: 'Pull the car down and launch', pullMore: 'Pull further',
    dodgeHint: 'Watch the pencil and the eraser', offroad: 'Get back on the desk! The edge slows you',
    near: 'Close! ×', light: 'Light bump!', jumpMsg: 'Jump!', starMsg: 'Star!',
    boostMsg: 'Boost!', noEnergy: 'Not enough energy',
    crashTitle: 'Crash!', pitTitle: 'You fell!', stopTitle: 'The car stopped',
    finishTitle: 'Finish line!', allDone: 'Level cleared!',
    bestCombo: 'Best combo: ', distCoins: ' for distance',
    unlocked: 'Next level unlocked', locked: 'Locked', bestOf: 'Best ',
    max: 'MAX', lang: 'ع',
    m: 'm', meter: 'm',
    stSpeed: 'Speed', stAccel: 'Accel', stGrip: 'Grip', stBoost: 'Boost',
    carSelected: 'Selected', carPick: 'Select', metres: 'm',
    upSpd: 'Top speed', upAccel: 'Acceleration', upCtl: 'Handling', upBoost: 'Boost efficiency',
    efSpd: l => 'Higher top speed' + (l ? ' · +' + (l * 5) + '%' : ''),
    efAccel: l => 'Back up to speed faster' + (l ? ' · +' + (l * 6) + '%' : ''),
    efCtl: l => 'Sharper steering' + (l ? ' · +' + (l * 8) + '%' : ''),
    efBoost: l => 'Stronger boost' + (l ? ' · +' + (l * 10) + '%' : '')
  }
};
let LANG = 'ar';
function t(k){ const d = STR[LANG] || STR.ar; const v = d[k]; return v === undefined ? (STR.ar[k] || k) : v; }
function thLabel(th){ return (!th) ? '' : ((LANG === 'en' && th.labelEn) ? th.labelEn : th.label); }
function upName(u){ return LANG === 'en' ? (u.en || u.nm) : u.nm; }
function upEffect(u, l){ return (LANG === 'en' ? (u.efEn || u.ef) : u.ef)(l); }

function applyLang(){
  const d = STR[LANG] || STR.ar;
  document.documentElement.lang = LANG;
  document.documentElement.dir = d.dir;
  const set = (id, txt) => { const e = document.getElementById(id); if (e) e.textContent = txt; };
  const attr = (id, k, v) => { const e = document.getElementById(id); if (e) e.setAttribute(k, v); };
  set('boostBtn', d.boost); set('jumpBtn', d.jump);
  set('resumeBtn', d.resume); set('restartBtn', d.restart); set('quitBtn', d.quit);
  set('lvHead', d.levels); set('lvSub', d.levelsSub); set('lvClose', d.backToPlay);
  const html = (id, h) => { const e = document.getElementById(id); if (e) e.innerHTML = h; };
  html('shopHead', d.shop + ' ' + ICON.wrench); html('shopClose', d.shopClose);
  html('garageHead', d.garage + ' ' + ICON.car); html('garageClose', d.garageClose);
  set('shopBtn', d.shopBtn); set('shopBtn2', d.shopBtn);
  set('garageBtn', d.carsBtn); set('garageBtn2', d.carsBtn);
  set('againBtn', d.again); set('nextBtn', d.next);
  set('resLbl', d.distance); set('resCollected', d.collected);
  set('distUnit', d.meter);
  set('langBtn', d.lang);
  html('sndBtn', save.mute ? ICON.sndOff : ICON.sndOn);
  html('lvCoins', ICON.coin + ' ' + save.coins);
  html('garageCoins', ICON.coin + ' ' + save.coins);
  html('shopCoins', ICON.coin + ' ' + save.coins);
  attr('gear', 'aria-label', d.levels); attr('pauseBtn', 'aria-label', d.pause);
  const pTitle = document.querySelector('#pause > div');
  if (pTitle) pTitle.textContent = d.pause;
  const bestChip = document.querySelector('#topRight .chip small');
  if (bestChip) bestChip.textContent = d.best;
  if (typeof G !== 'undefined' && typeof theme !== 'undefined' && theme){
    const in_ = document.getElementById('introGoal');
    if (in_) in_.textContent = d.intro(0, theme.len);
    const ln = document.getElementById('lvlName');
    if (ln) ln.textContent = thLabel(theme);
    const inm = document.getElementById('introName');
    if (inm) inm.textContent = thLabel(theme);
  }
  if (typeof renderLevels === 'function') renderLevels();
  if (typeof syncHud === 'function') syncHud();
  if (typeof paintRes === 'function') paintRes();
  if (typeof renderShop === 'function' && !el('shop').classList.contains('hidden')) renderShop();
  if (typeof renderGarage === 'function' && !el('garage').classList.contains('hidden')) renderGarage();
}
function toggleLang(){
  LANG = LANG === 'ar' ? 'en' : 'ar';
  save.lang = LANG;
  if (typeof persist === 'function') persist();
  applyLang();
}
/* ================= CARS + GARAGE ================= */
/* Each car is one clear strength and one clear weakness. The base car is free and never locked. */
const CARS = [
  { key: 'racerx', name: 'Racer X', ar: 'راسر إكس', price: 0, body: 0x3aa862, accent: 0x9aa3b0, neon: 0, model: 'c_racer',
    top: 1.00, accel: 1.00, handle: 1.00, boost: 1.00,
    tag: 'متوازن', tagEn: 'Balanced' },
  { key: 'bolt', name: 'Bolt', ar: 'بولت', price: 900, dist: 800, body: 0xe2622b, accent: 0x8b93a3, neon: 0, model: 'c_drag',
    top: 0.94, accel: 1.16, handle: 1.02, boost: 1.00,
    tag: 'تسارع أعلى · سرعة أقل', tagEn: 'Quick off the mark, lower top end' },
  { key: 'dune', name: 'Dune Bug', ar: 'دون باج', price: 1200, dist: 1500, body: 0x9a7fd0, accent: 0x6f5aa8, neon: 0, model: 'c_suv',
    top: 1.02, accel: 0.96, handle: 1.16, boost: 1.00,
    tag: 'تماسك أعلى · تسارع أقل', tagEn: 'Grips harder, slower to recover' },
  { key: 'gecko', name: 'Comet', ar: 'كوميت', price: 1500, dist: 2200, body: 0xe85a2a, accent: 0xffb08a, neon: 0, model: 'c_speed',
    top: 1.06, accel: 1.04, handle: 0.92, boost: 1.00,
    tag: 'سرعة أعلى · توجيه أبطأ', tagEn: 'Faster, heavier steering' },
  { key: 'night', name: 'Night Runner', ar: 'نايت رانر', price: 2200, dist: 3000, body: 0x24222c, accent: 0x8a5cff, neon: 0x9d6bff, model: 'c_mon',
    top: 0.98, accel: 1.00, handle: 1.00, boost: 1.22,
    tag: 'اندفاع أقوى · سرعة أقل', tagEn: 'Big boost, slightly lower top' }
];
let CAR = CARS[0];

function carOwned(key){ return key === 'racerx' || !!(save.owned && save.owned[key]); }
function applyCar(){
  CAR = CARS.find(c => c.key === save.car) || CARS[0];
  if (!carOwned(CAR.key)) CAR = CARS[0];
  const want = 'v2:' + CAR.key;
  if (car.userData.modelKey !== want){ buildCar(); return; }
  // paint the body (primitive fallback only)
  if (car && car.userData.paint) car.userData.paint.forEach(m => m.material.color.setHex(CAR.body));
  if (car && car.userData.accent) car.userData.accent.forEach(m => m.material.color.setHex(CAR.accent));
  if (car && car.userData.neon) car.userData.neon.forEach(m => m.material.color.setHex(CAR.neon || CAR.accent));
}

function carSpeedMul(){ return CAR.top * (1 + upLvl('spd') * 0.05); }
function carDecay(){ return DECAY_K / (CAR.top * (1 + upLvl('spd') * 0.05)); }
function carSteer(){ return STEER_MAX * CAR.handle * (1 + upLvl('ctl') * 0.08); }
function carSteerResp(){ return STEER_RESP * CAR.handle * (1 + upLvl('ctl') * 0.06); }
function carBoostMul(){ return CAR.boost * (1 + upLvl('boost') * 0.10); }
function carAccel(){ return CAR.accel * (1 + upLvl('accel') * 0.06); }

function renderGarage(){
  const list = el('garageList');
  if (!list) return;
  list.innerHTML = '';
  el('garageCoins').innerHTML = ICON.coin + ' ' + save.coins;
  CARS.forEach(c => {
    const owned = carOwned(c.key), on = save.car === c.key || (!save.car && c.key === 'racerx');
    const far = !owned && (save.bestAll || 0) < (c.dist || 0);
    const card = document.createElement('div');
    card.className = 'carcard' + (on ? ' on' : '');
    const bars = (label, v) => {
      let dots = '';
      const n = Math.round(Math.max(1, Math.min(5, v * 4)));
      for (let i = 0; i < 5; i++) dots += '<i class="' + (i < n ? 'on' : '') + '"></i>';
      return '<span class="st"><b>' + label + '</b><span class="dots">' + dots + '</span></span>';
    };
    card.innerHTML =
      '<span class="swatch" style="background:#' + c.body.toString(16).padStart(6, '0') + '"></span>' +
      '<span class="mid"><span class="nm">' + (LANG === 'en' ? c.name : (c.ar || c.name)) + '</span>' +
      '<span class="ef">' + (LANG === 'en' ? c.tagEn : c.tag) + '</span>' +
      bars(t('stSpeed'), c.top) + bars(t('stAccel'), c.accel) + bars(t('stGrip'), c.handle) + bars(t('stBoost'), c.boost) +
      '</span>' +
      '<button class="buy">' + (on ? t('carSelected') : (owned ? t('carPick') : (far ? (c.dist + ' ' + t('metres')) : ICON.coin + ' ' + c.price))) + '</button>';
    const btn = card.querySelector('.buy');
    btn.disabled = on || far || (!owned && save.coins < c.price);
    btn.addEventListener('click', () => {
      if (on) return;
      if (far) return;
      if (!owned){
        if (save.coins < c.price) return;
        save.coins -= c.price;
        save.owned = save.owned || {};
        save.owned[c.key] = true;
        sndBuy();
      } else sndUi();
      save.car = c.key;
      persist(); applyCar(); renderGarage(); syncHud();
    });
    list.appendChild(card);
  });
}
function openGarage(){ renderGarage(); el('garage').classList.remove('hidden'); }

/* ---------- save ---------- */
const SAVE_KEY = 'rockyfish.v2';
let save = {coins:0, unlocked:1, level:0, best:{}, bestAll:0, stars:{}, up:{spd:0,accel:0,ctl:0,boost:0}, owned:{racerx:true}, car:'racerx', mute:false};
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw){
    const p = JSON.parse(raw);
    save.coins = p.coins|0; save.unlocked = Math.max(1, p.unlocked|0);
    save.level = p.level|0; save.best = p.best || {}; save.bestAll = +p.bestAll || 0;
    save.stars = p.stars || {};
    save.up = p.up || save.up;
    save.owned = p.owned || save.owned;
    save.lang = p.lang || save.lang;
    save.car = p.car || save.car;
    save.mute = !!p.mute;
  } else {
    const old = localStorage.getItem('rockyfish.v1');
    if (old){ const p = JSON.parse(old); save.coins = p.coins|0; save.bestAll = +p.best||0; save.best['L0'] = +p.best||0; }
  }
} catch(e){}
if (!save.up) save.up = {spd:0,accel:0,ctl:0,boost:0};
if (!save.owned) save.owned = {racerx:true};
LANG = save.lang || 'ar';
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch(e){} };

/* ---------- state ---------- */
const G = {
  mode: 'aim', level: 0,
  s: 6, u: 0, v: 0,
  y: 0, vy: 0, air: false,
  coins: 0, stars: 0, combo: 0, crashT: 0, shake: 0, mud: false, crashKind: 'hit',
  stickX: 0, power: 0, uVel: 0, boostReady: true, boostT: 0,
  energy: 1, jumpCd: 0, time: 0, paused: false
};
let DECAY_K = 0.011;
const DECAY_C = 0.03;
let STEER_MAX = 7.6, STEER_RESP = 7.5, COIN_R = 1.6, OFFROAD_CLAMP = 15, LAUNCH_MUL = 1;
const GRAV = 22;

/* ---------- upgrades ---------- */
const UPG = [
  {k:'spd',   ico:ICON.spd, key2:'upSpd',   ef:l => STR.ar.efSpd(l),   efEn:l => STR.en.efSpd(l)},
  {k:'accel', ico:ICON.accel, key2:'upAccel', ef:l => STR.ar.efAccel(l), efEn:l => STR.en.efAccel(l)},
  {k:'ctl',   ico:ICON.ctl, key2:'upCtl',   ef:l => STR.ar.efCtl(l),   efEn:l => STR.en.efCtl(l)},
  {k:'boost', ico:ICON.boost, key2:'upBoost', ef:l => STR.ar.efBoost(l), efEn:l => STR.en.efBoost(l)}
];
const MAXLVL = 4, UP_COST = [120, 260, 480, 800];
const upLvl = k => Math.max(0, Math.min(MAXLVL, save.up[k] | 0));
const upCost = u => upLvl(u.k) >= MAXLVL ? 0 : UP_COST[upLvl(u.k)];
function applyUpgrades(){
  DECAY_K = 0.011;
  STEER_MAX = 7.6;
  STEER_RESP = 7.5;
  COIN_R = 1.7;
  OFFROAD_CLAMP = 15;
  LAUNCH_MUL = carSpeedMul();
  applyCar();
}
applyUpgrades();
setMute(save.mute);

/* ---------- dom ---------- */
const el = id => document.getElementById(id);
const hud = el('hud'), stickEl = el('stick'), knobEl = el('knob'), powerWrap = el('powerWrap'), powerFill = el('powerFill'), hintEl = el('hint');
const distVal = el('distVal'), coinVal = el('coinVal'), bestVal = el('bestVal'), spdVal = el('spdVal'), progressFill = el('progressFill');
const introEl = el('intro'), starVal = el('starVal'), comboEl = el('combo');
let hintT = 0, introT = 0, comboT = 0;
function showHint(t, ms){
  hintEl.textContent = t; hintEl.style.opacity = '1';
  clearTimeout(hintT); hintT = setTimeout(() => { hintEl.style.opacity = '0'; }, ms || 2600);
}
function showCombo(txt){
  comboEl.textContent = txt;
  comboEl.classList.add('on');
  clearTimeout(comboT); comboT = setTimeout(() => comboEl.classList.remove('on'), 900);
}

/* ---------- level flow ---------- */
function applyLevel(i, seed){
  G.level = i;
  buildLevelWorld(i, seed);
  G.s = 15; G.u = 0; G.v = 0; G.y = 0; G.vy = 0; G.air = false;
  G.coins = 0; G.stars = 0; G.combo = 0; G.crashT = 0; G.shake = 0; G.mud = false; G.crashKind = 'hit'; G.offHint = false; G.grace = 0;
  G.power = 0; G.stickX = 0; G.uVel = 0; G.boostReady = true; G.boostT = 0;
  G.energy = 1; G.jumpCd = 0; G.time = 0; G.paused = false;
  el('pause').classList.add('hidden');
  el('jumpBtn').disabled = false;
  el('energyFill').style.width = '100%';
  el('boostBtn').disabled = false;
  resetRider();
  placeCar();
  updateCamera(1, true);
  el('lvlEmoji').textContent = theme.emoji;
  el('lvlName').textContent = thLabel(theme);
  el('introName').textContent = thLabel(theme);
  el('introGoal').textContent = t('intro')(0, theme.len);
  introEl.classList.add('on');
  clearTimeout(introT); introT = setTimeout(() => introEl.classList.remove('on'), 3400);
  powerFill.style.width = '0%';
  syncHud();
}
function placeCar(){
  const p = worldAt(G.s, G.u, new THREE.Vector3());
  car.position.set(p.x, G.y, p.z);
  if (typeof carBlob !== 'undefined' && carBlob){
    carBlob.position.set(p.x, 0.085, p.z);
    carBlob.scale.setScalar(1 + G.y * 0.05);
  }
  const {tg} = pathAt(G.s);
  car.rotation.set(0, Math.atan2(tg.x, tg.z), 0);
  shadow.position.set(p.x, 0.07, p.z);
  shadow.material.opacity = Math.max(0.04, 0.25 - G.y * 0.03);
  shadow.scale.setScalar(Math.max(0.55, 1 - G.y * 0.05));
}
function startRun(i){
  audioInit();
  applyLevel(i);
  save.level = i; persist();
  G.mode = 'aim';
  el('result').classList.add('hidden');
  el('levels').classList.add('hidden');
  hud.classList.remove('hidden');
  powerWrap.style.opacity = '1';
  showHint(t('dragHint'), 3200);
}
let RES = null;
function paintRes(){
  if (!RES) return;
  const {dist, finished, hasNext, distCoins, reason} = RES;
  const tIcon = finished ? (hasNext ? ICON.flag : ICON.trophy)
    : (reason === 'pit' ? ICON.hole : (reason === 'stop' ? ICON.stop : ICON.boom));
  el('resTitle').innerHTML = tIcon + ' ' + (finished ? (hasNext ? t('finishTitle') : t('allDone'))
    : (reason === 'pit' ? t('pitTitle') : (reason === 'stop' ? t('stopTitle') : t('crashTitle'))));
  el('resDist').textContent = Math.round(dist) + ' ' + t('m');
  el('resCoins').textContent = G.coins;
  el('resStars').textContent = G.stars + '/3';
  const ts = Math.floor(G.time);
  el('resTime').textContent = t('time') + ' ' + Math.floor(ts / 60) + ':' + String(ts % 60).padStart(2, '0');
  el('resNote').textContent = (finished
    ? (hasNext ? t('unlocked') : t('allDone'))
    : (G.combo > 0 ? t('bestCombo') + G.combo : ''))
    + (distCoins > 0 ? ' · +' + distCoins + ' ' + t('distCoins') : '');
  el('nextBtn').classList.toggle('hidden', !(finished && hasNext));
  if (typeof introEl !== 'undefined' && introEl) introEl.classList.remove('on');
}
function endRun(reason){
  if (G.mode === 'over') return;
  G.mode = 'over';
  const dist = Math.max(0, G.s - 15);
  const key = 'L' + G.level;
  const distCoins = Math.floor(dist / 6);
  G.coins += distCoins;
  const finished = reason === 'finish';
  const earned = (finished ? 1 : 0) + (G.coins >= 45 ? 1 : 0) + (finished && G.time <= 95 ? 1 : 0);
  G.stars = Math.max(G.stars, earned);
  save.coins += G.coins;
  save.best[key] = Math.max(save.best[key] || 0, dist);
  save.bestAll = Math.max(save.bestAll, dist);
  save.stars[key] = Math.max(save.stars[key] || 0, G.stars);
  const hasNext = G.level + 1 < THEMES.length;
  if (finished && hasNext) save.unlocked = Math.max(save.unlocked, G.level + 2);
  persist();
  RES = {dist, finished, hasNext, distCoins, reason};
  paintRes();
  el('result').classList.remove('hidden');
  engineStop();
  if (finished) sndWin();
  powerWrap.style.opacity = '0';
  stickEl.style.opacity = '0';
  syncHud();
}
function syncHud(){
  distVal.textContent = Math.round(Math.max(0, G.s - 15));
  coinVal.textContent = save.coins + G.coins;
  bestVal.textContent = Math.round(save.best['L' + G.level] || 0);
  spdVal.textContent = Math.round(Math.max(0, G.v) * 3.6);
  starVal.textContent = G.stars + '/3';
  const secs = Math.floor(G.time);
  el('timer').textContent = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  el('energyFill').style.width = Math.round(G.energy * 100) + '%';
  progressFill.style.height = Math.min(100, (G.s / LEVEL_LEN) * 100) + '%';
}

/* ---------- upgrades shop ---------- */
function renderShop(){
  const list = el('shopList');
  list.innerHTML = '';
  el('shopCoins').innerHTML = ICON.coin + ' ' + save.coins;
  UPG.forEach(u => {
    const l = upLvl(u.k), max = l >= MAXLVL, cost = upCost(u);
    const card = document.createElement('div');
    card.className = 'upcard' + (max ? ' max' : '');
    let dots = '';
    for (let i = 0; i < MAXLVL; i++) dots += '<i class="' + (i < l ? 'on' : '') + '"></i>';
    card.innerHTML = '<span class="ico">' + u.ico + '</span>' +
      '<span class="mid"><span class="nm">' + t(u.key2) + '</span>' +
      '<span class="ef">' + upEffect(u, l) + '</span>' +
      '<span class="dots">' + dots + '</span></span>' +
      '<button class="buy">' + (max ? t('max') : ICON.coin + ' ' + cost) + '</button>';
    const btn = card.querySelector('.buy');
    btn.disabled = max || save.coins < cost;
    btn.addEventListener('click', () => {
      if (max || save.coins < cost) return;
      save.coins -= cost;
      save.up[u.k] = l + 1;
      persist(); applyUpgrades(); renderShop(); syncHud(); sndBuy();
      showCombo(t('shop') + ': ' + t(u.key2) + ' ' + u.ico);
    });
    list.appendChild(card);
  });
}
function openShop(){ renderShop(); el('shop').classList.remove('hidden'); }

/* ---------- level select ---------- */
function renderLevels(){
  const grid = el('lvGrid');
  grid.innerHTML = '';
  THEMES.forEach((th, i) => {
    const locked = i >= save.unlocked;
    const best = save.best['L' + i] || 0;
    const st = save.stars['L' + i] || 0;
    const b = document.createElement('button');
    b.className = 'lvlcard' + (i === G.level ? ' on' : '') + (locked ? ' locked' : '') + (i === THEMES.length - 1 ? ' wide' : '');
    b.innerHTML = '<span class="no">' + (i+1) + '</span>' +
      '<span class="em">' + (locked ? ICON.lock : '<b>' + (i + 1) + '</b>') + '</span>' +
      '<span class="nm">' + thLabel(th) + '</span>' +
      '<span class="bs">' + (locked ? t('locked') : t('bestOf') + Math.round(best) + ' ' + t('m') + ' · ' + ICON.star + ' ' + st + '/3') + '</span>';
    b.disabled = locked;
    b.addEventListener('click', () => { if (!locked){ sndUi(); startRun(i); } });
    grid.appendChild(b);
  });
  el('lvCoins').innerHTML = ICON.coin + ' ' + save.coins;
}

/* ---------- input ---------- */
let aimDrag = null;
let stickId = null, stickBase = {x:0,y:0};
function onDown(e){
  const t = e.changedTouches ? e.changedTouches[0] : e;
  if (G.mode === 'aim'){
    aimDrag = {x: t.clientX, y: t.clientY, id: t.identifier};
    G.power = 0; powerFill.style.width = '0%';
  } else if (G.mode === 'run'){
    stickId = t.identifier;
    stickBase = {x: t.clientX, y: t.clientY};
    stickEl.style.opacity = '1';
    stickEl.style.left = (t.clientX - 59) + 'px';
    stickEl.style.top = (t.clientY - 59) + 'px';
    knobEl.style.left = '33px'; knobEl.style.top = '33px';
    G.stickX = 0;
  }
}
function onMove(e){
  const t = e.changedTouches ? e.changedTouches[0] : e;
  if (G.mode === 'aim' && aimDrag){
    const dy = t.clientY - aimDrag.y;
    const dx = t.clientX - aimDrag.x;
    const pull = Math.max(0, dy) * 1.0 + Math.max(0, -dx) * 0.35;
    G.power = Math.min(1, pull / (window.innerHeight * 0.26));
    powerFill.style.width = (G.power * 100) + '%';
    car.position.y = -G.power * 0.8;
  } else if (G.mode === 'run' && stickId !== null){
    let dx = t.clientX - stickBase.x, dy = t.clientY - stickBase.y;
    const len = Math.hypot(dx, dy);
    const max = 56;
    if (len > max){ dx = dx/len*max; dy = dy/len*max; }
    knobEl.style.left = (33 + dx) + 'px';
    knobEl.style.top = (33 + dy) + 'px';
    G.stickX = Math.max(-1, Math.min(1, dx / max));
  }
}
function onUp(e){
  const pt = e.changedTouches ? e.changedTouches[0] : e;   // not t: that name is the translator
  if (G.mode === 'aim' && aimDrag){
    const p = G.power;
    aimDrag = null;
    powerWrap.style.opacity = '0';
    car.position.y = 0;
    if (p < 0.08){ showHint(t('pullMore')); powerWrap.style.opacity = '1'; return; }
    G.v = (8 + 26 * p) * carSpeedMul();
    G.mode = 'run';
    sndJump(); engineStart();
    hintEl.style.opacity = '0';
    showHint(t('dodgeHint'), 2200);
  } else if (G.mode === 'run'){
    stickId = null; G.stickX = 0; stickEl.style.opacity = '0';
  }
}
cv.addEventListener('touchstart', e => { e.preventDefault(); onDown(e); }, {passive:false});
cv.addEventListener('touchmove', e => { e.preventDefault(); onMove(e); }, {passive:false});
cv.addEventListener('touchend', e => { e.preventDefault(); onUp(e); }, {passive:false});
cv.addEventListener('touchcancel', e => { onUp(e); }, {passive:false});
cv.addEventListener('mousedown', onDown);
window.addEventListener('mousemove', onMove);
window.addEventListener('mouseup', onUp);
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a') G.stickX = -1;
  if (e.key === 'ArrowRight' || e.key === 'd') G.stickX = 1;
  if (e.key === ' ') el('boostBtn').click();
});
window.addEventListener('keyup', e => {
  if (['ArrowLeft','ArrowRight','a','d'].includes(e.key)) G.stickX = 0;
});

/* ---------- camera ---------- */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function updateCamera(dt, snap){
  const {tg} = pathAt(G.s + 2);
  const cp = worldAt(G.s, G.u*0.55, new THREE.Vector3());
  const want = new THREE.Vector3(cp.x - tg.x*8.8, 4.3 + G.y*0.55, cp.z - tg.z*8.8);
  const look = new THREE.Vector3(cp.x + tg.x*12.5, 2.0 + G.y*0.6, cp.z + tg.z*12.5);
  if (snap){ camPos.copy(want); camLook.copy(look); }
  else {
    camPos.lerp(want, 1 - Math.pow(0.0009, dt));
    camLook.lerp(look, 1 - Math.pow(0.0004, dt));
  }
  if (theme.interior){
    // daylight comes in through the windows on the right-hand wall
    sun.position.set(car.position.x - tg.z * 52 - tg.x * 18, 56, car.position.z + tg.x * 52 - tg.z * 18);
  } else {
    sun.position.set(car.position.x - 40, 70, car.position.z - 30);
  }
  sun.target.position.copy(car.position);
  sun.target.updateMatrixWorld();
  camera.position.copy(camPos);
  if (G.shake > 0.001){
    camera.position.x += (Math.random()-0.5) * G.shake;
    camera.position.y += (Math.random()-0.5) * G.shake;
  }
  sunDisc.position.copy(camera.position).addScaledVector(SUN_DIR, 300);
  sunGlow.position.copy(sunDisc.position);
  sunDisc.lookAt(camera.position);
  sunGlow.lookAt(camera.position);
  camera.lookAt(camLook);
  const baseFov = (window.innerWidth / window.innerHeight) < 0.62 ? 76 : 66;
  const wantFov = baseFov + Math.min(17, Math.max(0, G.v) * 0.36) + (G.boostT > 0 ? 7 : 0);
  camera.fov += (wantFov - camera.fov) * Math.min(1, 6 * dt);
  camera.updateProjectionMatrix();
}

/* ---------- run logic ---------- */
let riderFall = null;
function riderOff(){
  const rd = car.userData.rider;
  if (!rd || riderFall || rd.parent !== car) return;
  const wp = new THREE.Vector3(), wq = new THREE.Quaternion();
  rd.getWorldPosition(wp); rd.getWorldQuaternion(wq);
  car.remove(rd); scene.add(rd);
  rd.position.copy(wp); rd.quaternion.copy(wq);
  const fwd = Math.max(5, Math.max(0, G.v) * 0.5);
  riderFall = {
    v: new THREE.Vector3(Math.sin(car.rotation.y) * fwd + (Math.random() - 0.5) * 2, 5.4, Math.cos(car.rotation.y) * fwd),
    spin: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12)
  };
  if (typeof sndOof === 'function') sndOof();
}
function resetRider(){
  const rd = car.userData.rider;
  if (!rd) return;
  if (riderFall){ scene.remove(rd); car.add(rd); }
  riderFall = null;
  const home = car.userData.riderHome || { x: 0, y: 0, z: 0 };
  rd.position.set(home.x, home.y, home.z);
  rd.rotation.set(0, 0, 0);
}
function updateRider(dt){
  if (!riderFall) return;
  const rd = car.userData.rider;
  if (!rd) return;
  riderFall.v.y -= 24 * dt;
  rd.position.addScaledVector(riderFall.v, dt);
  rd.rotation.x += riderFall.spin.x * dt;
  rd.rotation.y += riderFall.spin.y * dt;
  rd.rotation.z += riderFall.spin.z * dt;
  if (rd.position.y < 0.16){
    rd.position.y = 0.16;
    riderFall.v.y = Math.abs(riderFall.v.y) * 0.26;
    riderFall.v.x *= 0.55; riderFall.v.z *= 0.55;
    riderFall.spin.multiplyScalar(0.45);
  }
}
function crash(kind){
  if (G.mode !== 'run') return;
  G.mode = 'crash'; G.crashT = 0; G.crashKind = kind || 'hit';
  G.shake = 1.2;
  engineStop();
  if ((kind || 'hit') === 'pit') sndPit(); else sndCrash();
  if ((kind || 'hit') !== 'light') riderOff();
}
function land(){
  const hard = G.vy < -15;
  sndLand(hard);
  G.air = false; G.y = 0;
  G.shake = hard ? 1.0 : 0.55;
  if (hard) G.v *= Math.min(0.99, 0.88 + carAccel() * 0.08);
  G.vy = 0;
  for (const o of obstacles){
    if (Math.abs(o.s - G.s) < o.l*0.9 + 0.6 && Math.abs(o.u - G.u) < o.w*0.9 + 0.45){ crash('hit'); return; }
  }
  for (const p of pits){ if (G.s > p.s0 && G.s < p.s1){ crash('pit'); return; } }
}
function update(dt){
  const nowS = performance.now() * 0.001;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.2);
  if (G.mode === 'run'){
    let decel = carDecay() * G.v + DECAY_C;
    G.mud = false;
    for (const m of muds){ if (G.s > m.s0 && G.s < m.s1){ G.mud = true; decel += 2.0; } }
    const edge = roadHalfAt(G.s);
    const offroad = Math.abs(G.u) > edge - 0.2;
    if (offroad){
      decel += 5.0;
      if (G.v > OFFROAD_CLAMP) G.v -= (G.v - OFFROAD_CLAMP) * 3.2 * dt;
      G.shake = Math.max(G.shake, 0.3);
      if (!G.offHint){ G.offHint = true; showHint(t('offroad'), 1700); }
    } else if (G.offHint){ G.offHint = false; G.grace = 0; }
    G.v -= decel * dt;
    if (G.v < 0) G.v = 0;
    G.s += G.v * dt;
    const speedFactor = Math.min(1, 0.34 + G.v / 18);
    const ctl = G.air ? 0.4 : 1;
    const target = G.stickX * carSteer() * speedFactor * ctl;
    G.uVel += (target - G.uVel) * Math.min(1, carSteerResp() * dt * (G.air ? 0.5 : 1));
    G.u += G.uVel * dt;
    const hw = roadHalfAt(G.s) + 6.5;
    if (G.u > hw){ G.u = hw; G.uVel *= 0.3; }
    if (G.u < -hw){ G.u = -hw; G.uVel *= 0.3; }
    if (G.air){
      G.vy -= GRAV * dt;
      G.y += G.vy * dt;
      if (G.y <= 0){ land(); }
    } else {
      // ride up a ramp, then launch off the lip
      let ride = null;
      for (const rp of ramps){
        if (!rp.used && !G.air && G.s > rp.s + rp.len - 1.2 && G.s < rp.s + rp.len + 3.2){
          rp.used = true; G.air = true; G.y = rp.h; G.vy = 9.5 + Math.min(7, G.v * 0.22);
          G.shake = 0.35; showCombo(t('jumpMsg')); sndJump();
        } else if (G.s > rp.s && G.s < rp.s + rp.len){
          ride = rp;
        }
      }
      if (!G.air) G.y = ride ? ride.h * Math.min(1, (G.s - ride.s) / ride.len) : 0;
      if (!G.air) for (const b of bumps){
        if (!b.used && Math.abs(G.s - b.s) < 1.4){ b.used = true; G.air = true; G.y = 0.2; G.vy = 4.6; G.shake = 0.7; }
      }
    }
    if (G.mode === 'run'){
      placeCar();
      car.rotation.z = -Math.max(-1, Math.min(1, G.uVel / carSteer())) * 0.13;
      if (G.air) car.rotation.x = -Math.max(-0.5, Math.min(0.5, G.vy * 0.035));
      else car.rotation.x *= 0.85;
      for (const w of wheels) w.rotation.x += wheelSpinDir * G.v * dt / wheelR;
      const rd = car.userData.rider;
      if (rd && rd.parent === car){
        const lean = Math.max(-1, Math.min(1, G.stickX || 0));
        rd.rotation.z += (-lean * 0.34 - rd.rotation.z) * Math.min(1, dt * 9);
        rd.rotation.x += ((-Math.max(0, G.v) * 0.0045) - rd.rotation.x) * Math.min(1, dt * 6);
        rd.rotation.y += (-lean * 0.12 - rd.rotation.y) * Math.min(1, dt * 9);
        rd.position.y = Math.sin(G.time * 9) * 0.008 * Math.min(1, Math.max(0, G.v) / 18);
      }
      for (const p of pits){ if (G.s > p.s0 && G.s < p.s1 && G.y < 0.5){ crash('pit'); break; } }
      if (G.grace > 0) G.grace -= dt;
      for (const o of obstacles){
        const du = Math.abs(o.u - G.u) - (o.w * 0.85 + 0.45);
        const ds = Math.abs(o.s - G.s) - (o.l * 0.85 + 0.7);
        if (du < 0 && ds < 0 && G.y < o.h * 0.8){
          const depth = Math.min(-du, -ds);
          if (depth < 0.34 && G.grace <= 0){
            G.v *= 0.8; G.uVel += (o.u > G.u ? -3.4 : 3.4); G.grace = 0.45; G.shake = 0.9;
            showCombo(t('light'));
          } else if (G.grace <= 0){ crash('hit'); break; }
        }
        if (!o.near && !G.air && Math.abs(o.s - G.s) < 2.2 && Math.abs(o.u - G.u) < o.w + 2.6 && Math.abs(o.u - G.u) > o.w*0.9 + 0.7){
          o.near = true; G.combo++; G.coins += 2; G.v += 0.9; sndNear();
          showCombo(t('near') + G.combo);
        }
      }
      for (const mv of movers){
        if (mv.type === 'slide'){
          mv.u = mv.u0 + Math.sin(t * mv.spd + mv.phase) * mv.amp;
        } else {
          if (!mv.dropped && G.s > mv.s - 52){ mv.dropped = true; mv.fallV = 0; mv.y = 16; }
          if (mv.dropped && mv.y > 0){ mv.fallV += 34 * dt; mv.y = Math.max(0, mv.y - mv.fallV * dt); if (mv.y === 0) G.shake = 0.5; }
        }
        const mp = worldAt(mv.s, mv.u, new THREE.Vector3());
        mv.m.position.set(mp.x, mv.y, mp.z);
        mv.m.rotation.y = Math.atan2(pathAt(mv.s).tg.x, pathAt(mv.s).tg.z);
        if (Math.abs(mv.s - G.s) < mv.l*0.9 + 0.8 && Math.abs(mv.u - G.u) < mv.w*0.9 + 0.55 && G.y < mv.y + mv.h * 0.85 && G.y + 1.1 > mv.y) crash('hit');
      }
      updateW1Obstacles(dt, nowS);
      for (const c of coinList){
        if (c.got) continue;
        if (Math.abs(c.s - G.s) < 1.7 && Math.abs(c.u - G.u) < COIN_R && Math.abs(G.y + 0.6 - 1.5) < 1.7){
          c.got = true; G.coins++; sndCoin();
          if (c.m) c.m.visible = false;
        }
      }
      for (const st of stars){
        if (st.got) continue;
        if (Math.abs(st.s - G.s) < 2.2 && Math.abs(st.u - G.u) < 2.0 && Math.abs(G.y + 0.9 - st.y) < 1.6){
          st.got = true; G.stars++; G.coins += 10; sndStar();
          if (st.m) st.m.visible = false;
          showCombo(t('starMsg') + ' ' + G.stars + '/3');
        }
      }
      G.time += dt;
      G.energy = Math.min(1, G.energy + dt * 0.11);
      if (G.jumpCd > 0) G.jumpCd -= dt;
      el('jumpBtn').disabled = G.jumpCd > 0 || G.air;
      if (G.v < 1.2 && !G.air) endRun('stop');
      if (G.s >= LEVEL_LEN - 4) endRun('finish');
      syncHud();
    }
  } else if (G.mode === 'crash'){
    G.crashT += dt;
    G.v *= (1 - 6*dt);
    G.s += G.v * dt;
    placeCar();
    car.rotation.z += dt * 3.2;
    car.rotation.x += dt * 2.1;
    car.position.y = G.y - Math.min(0.9, G.crashT * 1.4);
    if (G.crashT > 0.85) endRun(G.crashKind || 'hit');
  }
  if (G.boostT > 0) G.boostT -= dt;
  if (G.mode === 'run') engineUpdate(G.v);
  updateRider(dt);
  for (let i = 0; i < crowd.length; i++){
    const c = crowd[i];
    c.g.position.y = Math.abs(Math.sin(t * 2.1 + c.phase)) * c.amp;
  }
  updateLampLights();
  for (const c of coinList){ if (!c.got && c.m) c.m.rotation.y = nowS * 3; }
  for (const st of stars){ if (!st.got && st.m){ st.m.rotation.y = nowS * 1.6; st.m.position.y = st.y + Math.sin(nowS*2)*0.35; } }
  updateCamera(dt, false);
}

/* ---------- resize + loop ---------- */
function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w / h < 0.62 ? 76 : 66;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));

el('boostBtn').addEventListener('click', () => {
  if (G.mode !== 'run' || !G.boostReady) return;
  if (G.energy < 0.34) { showCombo(t('noEnergy')); return; }
  G.energy -= 0.34;
  G.boostReady = false; G.boostT = 0.5;
  G.v += 12 * carBoostMul();
  sndBoost();
  el('boostBtn').disabled = true;
  showCombo(t('boostMsg'));
  setTimeout(() => { el('boostBtn').disabled = false; G.boostReady = true; }, 1400);
});
el('jumpBtn').addEventListener('click', () => {
  if (G.mode !== 'run' || G.air || G.jumpCd > 0) return;
  G.air = true; G.y = Math.max(G.y, 0.08); G.vy = 8.2; G.jumpCd = 0.95;
  sndJump();
});
el('pauseBtn').addEventListener('click', () => {
  if (G.mode !== 'run' && G.mode !== 'aim') return;
  G.paused = true;
  engineStop();
  el('pause').classList.remove('hidden');
  sndUi();
});
el('resumeBtn').addEventListener('click', () => {
  G.paused = false;
  el('pause').classList.add('hidden');
  sndUi();
});
el('restartBtn').addEventListener('click', () => { G.paused = false; sndUi(); startRun(G.level); });
el('quitBtn').addEventListener('click', () => { G.paused = false; sndUi(); el('pause').classList.add('hidden'); renderLevels(); el('levels').classList.remove('hidden'); });
el('againBtn').addEventListener('click', () => { sndUi(); startRun(G.level); });
el('nextBtn').addEventListener('click', () => startRun(Math.min(G.level + 1, THEMES.length - 1)));
el('gear').addEventListener('click', () => { sndUi(); renderLevels(); el('levels').classList.remove('hidden'); });
el('lvClose').addEventListener('click', () => { sndUi(); el('levels').classList.add('hidden'); });
el('shopBtn').addEventListener('click', () => { sndUi(); openShop(); });
el('garageBtn').addEventListener('click', () => { sndUi(); openGarage(); });
el('garageBtn2').addEventListener('click', () => { sndUi(); openGarage(); });
el('garageClose').addEventListener('click', () => { sndUi(); el('garage').classList.add('hidden'); renderLevels(); });
el('shopBtn2').addEventListener('click', () => { sndUi(); openShop(); });
el('langBtn').addEventListener('click', () => { sndUi(); toggleLang(); });
el('shopClose').addEventListener('click', () => { sndUi(); el('shop').classList.add('hidden'); renderLevels(); });
el('sndBtn').innerHTML = save.mute ? ICON.sndOff : ICON.sndOn;
el('sndBtn').addEventListener('click', () => {
  audioInit();
  save.mute = !save.mute; persist(); setMute(save.mute);
  el('sndBtn').innerHTML = save.mute ? ICON.sndOff : ICON.sndOn;
  if (!save.mute) sndUi();
});
window.addEventListener('pointerdown', audioInit, {passive:true});
window.addEventListener('keydown', audioInit);

await loadModels();
buildCar();
resize();
const startIdx = Math.max(0, Math.min(Math.min(save.level || 0, save.unlocked - 1), THEMES.length - 1));
startRun(startIdx);
el('loader').classList.add('hidden');
applyLang();

let last = 0;
function loop(ts){
  if (!last) last = ts;
  const dt = Math.min(0.05, (ts - last) / 1000);
  last = ts;
  if (!G.paused) update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
