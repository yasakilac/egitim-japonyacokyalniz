/* =========================================================
   Ritmik Subway v2 — Lively Motivating Funk-Arcade Soundtrack + SFX!
   148 BPM Punchy Kick + Snare + Hi-Hat + Pumping Bass + Heroic Synth Lead + Chord Stabs!
   ========================================================= */
window.SubwayApp = window.SubwayApp || {};

window.SubwayApp.Audio = (function () {
  let ctx = null;
  let soundEnabled = true;
  let musicEnabled = true;
  let musicVolume = 0.28;
  let bgmTimer = null;
  let bgmStep = 0;

  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, delay = 0) {
    if (!soundEnabled) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function bgmKick() {
    if (!musicEnabled || musicVolume <= 0.005) return;
    const c = ensure();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(Math.max(0.0002, 0.42 * musicVolume), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  function bgmSnare() {
    if (!musicEnabled || musicVolume <= 0.005) return;
    const c = ensure();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.11);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 1900;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, 0.24 * musicVolume), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + 0.12);
    // Snare body pop
    bgmSynth(190, 0.06, 'triangle', 0.16);
  }

  function bgmHat(open = false) {
    if (!musicEnabled || musicVolume <= 0.005) return;
    const c = ensure();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const dur = open ? 0.09 : 0.038;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 5400;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, (open ? 0.13 : 0.09) * musicVolume), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  function bgmSynth(freq, dur, type, relVol) {
    if (!musicEnabled || musicVolume <= 0.005) return;
    const c = ensure();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const filt = c.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(type === 'sawtooth' ? 1600 : 3200, now);
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, relVol * musicVolume), now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Iconic Subway Surfers-style Electro-Funk Runner Groove (138 BPM, punchy kick + clap-snare + funky slap bass + bright synth brass!)
  // Energetic, motivating, and 100% offline-ready!
  const LEAD = [
    // Bar 1 (E minor / G major funk riff)
    659.25, 0, 783.99, 659.25, 0, 587.33, 659.25, 0,
    // Bar 2
    987.77, 0, 880.00, 783.99, 0, 659.25, 587.33, 659.25,
    // Bar 3
    523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 523.25,
    // Bar 4 (turnaround hype!)
    587.33, 659.25, 783.99, 0, 880.00, 0, 987.77, 0
  ];
  const BASS = [
    164.81, 0, 164.81, 329.63, 0, 164.81, 196.00, 246.94,
    164.81, 0, 164.81, 329.63, 0, 196.00, 246.94, 196.00,
    130.81, 0, 130.81, 261.63, 0, 130.81, 164.81, 196.00,
    146.83, 0, 146.83, 293.66, 0, 196.00, 246.94, 0
  ];
  const CHORDS = [
    [329.63, 392.00, 493.88], // Em
    [329.63, 392.00, 493.88], // Em
    [261.63, 329.63, 392.00], // C
    [293.66, 369.99, 440.00]  // D
  ];

  function startMusic() {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (!musicEnabled || musicVolume <= 0.005) return;
      const i = bgmStep % 32;
      const bar = Math.floor(i / 8);

      // Driving Subway electro-breakbeat: Kick on 0, 3, 4; Snare+Clap on 2, 6; Crisp hats on off-beats
      const b = i % 8;
      if (b === 0 || b === 3 || b === 4) bgmKick();
      if (b === 2 || b === 6) bgmSnare();
      if (b % 2 === 1) bgmHat(b === 7);

      // Funky chord stabs on 1 and 5
      if (b === 1 || b === 5) {
        CHORDS[bar].forEach((f) => bgmSynth(f, 0.13, 'triangle', 0.08));
      }

      // Pumping slap-synth bass
      if (BASS[i]) bgmSynth(BASS[i], 0.14, 'sawtooth', 0.16);

      // Bright energetic Subway lead synth
      if (LEAD[i]) {
        bgmSynth(LEAD[i], 0.16, 'sawtooth', 0.12);
        bgmSynth(LEAD[i], 0.16, 'triangle', 0.16);
      }

      bgmStep++;
    }, 145);
  }

  function stopMusic() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  function unlock() { ensure(); startMusic(); }

  function playLaneSwitch() {
    if (!soundEnabled) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.06);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playJump() {
    if (!soundEnabled) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(820, now + 0.15);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playSlide() {
    if (!soundEnabled) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
    g.gain.setValueAtTime(0.15, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function playCollect(stepIdx = 0) {
    const f = SCALE[stepIdx % SCALE.length];
    tone(f, 0.15, 'triangle', 0.25, 0);
    tone(f * 1.5, 0.18, 'sine', 0.18, 0.05);
    tone(f * 2, 0.12, 'sine', 0.09, 0.09);
  }

  function playShieldUp() {
    [440, 554, 659, 880].forEach((f, i) => tone(f, 0.16, 'triangle', 0.17, i * 0.05));
  }

  function playShieldBreak() {
    tone(420, 0.12, 'sawtooth', 0.14, 0);
    tone(240, 0.22, 'triangle', 0.16, 0.07);
  }

  function playCrash() {
    tone(190, 0.22, 'sawtooth', 0.22, 0);
    tone(105, 0.34, 'triangle', 0.22, 0.08);
  }

  function playVictory() {
    [
      { f: 523.25, t: 0, d: 0.14 },
      { f: 659.25, t: 0.11, d: 0.14 },
      { f: 783.99, t: 0.22, d: 0.16 },
      { f: 1046.5, t: 0.35, d: 0.45 },
      { f: 783.99, t: 0.52, d: 0.16 },
      { f: 1046.5, t: 0.65, d: 0.55 }
    ].forEach((n) => tone(n.f, n.d, 'triangle', 0.24, n.t));
  }

  return {
    unlock,
    startMusic,
    stopMusic,
    isSoundEnabled: () => soundEnabled,
    setSoundEnabled: (v) => { soundEnabled = !!v; },
    isMusicEnabled: () => musicEnabled,
    setMusicEnabled: (v) => { musicEnabled = !!v; if (musicEnabled) startMusic(); },
    getMusicVolume: () => musicVolume,
    setMusicVolume: (v) => { musicVolume = Math.max(0, Math.min(1, Number(v))); },
    getBeatPhase: () => bgmStep,
    playLaneSwitch,
    playJump,
    playSlide,
    playCollect,
    playShieldUp,
    playShieldBreak,
    playCrash,
    playVictory
  };
})();
