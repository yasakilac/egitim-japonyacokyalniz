/* =========================================================
   Ritmik Sayma (Futbol) — Stadium SFX, Soft Adjustable BGM & Gemini 3.8 TTS!
   Zero robotic browser speechSynthesis!
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.Audio = (function () {
  const TTS_KEY_STORAGE = 'ritmik_gemini_tts_key';
  const BGM_VOL_STORAGE = 'ritmik_bgm_vol';

  let ctx = null;
  let soundEnabled = true;
  let musicEnabled = true;
  let musicVolume = Number(localStorage.getItem(BGM_VOL_STORAGE) ?? 0.22);
  let geminiApiKey = localStorage.getItem(TTS_KEY_STORAGE) || '';

  let rhythmTimer = null;
  let bgmTimer = null;
  let bgmStep = 0;

  // In-memory audio buffer cache for Gemini TTS clips (instant repeat!)
  const ttsCache = new Map();
  let currentTtsSource = null;

  const SCALE = [
    261.63, 293.66, 329.63, 392.0, 440.0,
    523.25, 587.33, 659.25, 783.99, 880.0, 1046.5
  ];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.18, delay = 0) {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Gentle background music tone (controlled exclusively by musicEnabled & musicVolume)
  function playBgmTone(freq, duration, type = 'sine', relVol = 0.12) {
    if (!musicEnabled || musicVolume <= 0.005 || rhythmTimer) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const vol = relVol * musicVolume;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  // Lively, upbeat sports-arcade stadium groove (~142 BPM eighth-note bounce, light & cheerful!)
  const BGM_MELODY = [
    523.25, 0, 587.33, 659.25, 0, 783.99, 659.25, 587.33,
    523.25, 659.25, 0, 783.99, 880.0, 0, 783.99, 659.25,
    698.46, 0, 783.99, 880.0, 0, 783.99, 698.46, 659.25,
    587.33, 659.25, 783.99, 0, 659.25, 0, 587.33, 0
  ];
  const BGM_BASS = [
    130.81, 0, 196.0, 0, 130.81, 0, 196.0, 164.81,
    130.81, 0, 196.0, 0, 220.0, 0, 196.0, 0,
    174.61, 0, 220.0, 0, 174.61, 0, 220.0, 196.0,
    196.0, 0, 146.83, 0, 196.0, 0, 164.81, 0
  ];

  function playBgmHat(relVol = 0.05) {
    if (!musicEnabled || musicVolume <= 0.005 || rhythmTimer) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const len = Math.floor(c.sampleRate * 0.045);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.setValueAtTime(4200, now);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, relVol * musicVolume), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    src.connect(filt);
    filt.connect(g);
    g.connect(c.destination);
    src.start(now);
    src.stop(now + 0.05);
  }

  function startBackgroundMusic() {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
      if (!musicEnabled || musicVolume <= 0.005 || rhythmTimer) return;
      const idx = bgmStep % BGM_MELODY.length;
      const mel = BGM_MELODY[idx];
      const bas = BGM_BASS[idx];
      // Bouncy light stadium pulse (kick on 0/4, crisp shaker hat on off-beats)
      if (idx % 4 === 0) playBgmTone(92, 0.09, 'sine', 0.22);
      if (idx % 4 === 2) playBgmHat(0.09);
      if (mel) playBgmTone(mel, 0.22, 'triangle', 0.16);
      if (bas) playBgmTone(bas, 0.28, 'sine', 0.15);
      bgmStep++;
    }, 210);
  }

  function unlockAudio() {
    ensureContext();
    startBackgroundMusic();
  }

  function setMusicVolume(v01) {
    musicVolume = Math.max(0, Math.min(1, Number(v01)));
    try { localStorage.setItem(BGM_VOL_STORAGE, String(musicVolume)); } catch (e) {}
    if (musicVolume > 0 && musicEnabled) startBackgroundMusic();
  }

  function setMusicEnabled(v) {
    musicEnabled = !!v;
    if (musicEnabled) startBackgroundMusic();
  }

  function playNoise(duration, filterFreq, volume = 0.14, delay = 0) {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  function playHop(stepIndex = 0) {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.14);
    setTimeout(() => playStepNote(stepIndex), 65);
  }

  function playStepNote(stepIndex) {
    if (!soundEnabled) return;
    const note = SCALE[stepIndex % SCALE.length];
    const boost = stepIndex >= SCALE.length ? 1.25 : 1;
    playTone(note * boost, 0.25, 'triangle', 0.22, 0);
    playTone(note * boost * 2, 0.12, 'sine', 0.07, 0.01);
  }

  function playWhistle() {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.02);
    gain.gain.setValueAtTime(0.09, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.34);
    lfo.stop(now + 0.34);
  }

  function playWrong() {
    if (!soundEnabled) return;
    playTone(230, 0.15, 'triangle', 0.16, 0);
    playTone(170, 0.2, 'triangle', 0.16, 0.08);
  }

  function playClick() { playTone(580, 0.055, 'sine', 0.11, 0); }

  function playBucketSelect(capacity = 2) {
    const idx = Math.min(capacity - 1, SCALE.length - 1);
    playTone(SCALE[idx], 0.14, 'triangle', 0.18, 0);
    playNoise(0.05, 1600, 0.06, 0.02);
  }

  function playScoop(count = 2) {
    if (!soundEnabled) return;
    const kicks = Math.min(count, 5);
    for (let i = 0; i < kicks; i++) {
      playTone(320 + i * 70, 0.08, 'triangle', 0.14, i * 0.042);
    }
  }

  function playPour(count = 2, pourIndex = 0) {
    if (!soundEnabled) return;
    playNoise(0.18, 1200, 0.15, 0);
    const drops = Math.min(count, 5);
    for (let i = 0; i < drops; i++) {
      playTone(180 - i * 16, 0.09, 'sine', 0.16, i * 0.04);
    }
    setTimeout(() => playStepNote(pourIndex), 110);
  }

  function playBubblePop(stepIndex = 0) { playHop(stepIndex); }

  function playCrabCaught() {
    playWhistle();
    playTone(523.25, 0.16, 'triangle', 0.16, 0.12);
    playTone(659.25, 0.2, 'triangle', 0.18, 0.22);
  }

  function playChestUnlock() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone(f, 0.24, 'triangle', 0.18, i * 0.08));
  }

  function playFanfare() {
    if (!soundEnabled) return;
    playNoise(0.95, 920, 0.17, 0.05);
    playNoise(0.85, 1850, 0.1, 0.12);
    const notes = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.11 },
      { f: 783.99, d: 0.16, t: 0.22 },
      { f: 1046.5, d: 0.44, t: 0.34 },
      { f: 783.99, d: 0.15, t: 0.52 },
      { f: 1046.5, d: 0.55, t: 0.65 }
    ];
    notes.forEach((n) => {
      playTone(n.f, n.d, 'sawtooth', 0.075, n.t);
      playTone(n.f, n.d, 'triangle', 0.19, n.t);
    });
  }

  function startRhythmBeat(getComboFn, onBeatCallback) {
    stopRhythmBeat();
    let beat = 0;
    const chant = [523.25, 523.25, 659.25, 783.99, 659.25, 783.99, 880, 783.99];
    const bass = [130.81, 130.81, 196.0, 196.0, 174.61, 174.61, 196.0, 146.83];

    rhythmTimer = setInterval(() => {
      if (!soundEnabled) {
        if (onBeatCallback) onBeatCallback(beat);
        beat++;
        return;
      }
      const combo = getComboFn ? getComboFn() : 0;
      const idx = beat % 4;
      if (idx === 0 || idx === 1) playTone(105, 0.11, 'sine', 0.24, 0);
      else if (idx === 2) playNoise(0.11, 1600, 0.18, 0);

      if (combo >= 2 && idx % 2 === 0) playTone(bass[beat % 8], 0.22, 'triangle', 0.12, 0);
      if (combo >= 4) {
        playTone(chant[beat % 8], 0.18, 'sawtooth', 0.06, 0.01);
        playTone(chant[beat % 8], 0.18, 'triangle', 0.1, 0.01);
      }
      if (combo >= 7 && idx === 3) playNoise(0.08, 2200, 0.11, 0);

      if (onBeatCallback) onBeatCallback(beat);
      beat++;
    }, 520);
  }

  function stopRhythmBeat() {
    if (rhythmTimer) { clearInterval(rhythmTimer); rhythmTimer = null; }
  }

  // ==================== GEMINI 3.8 FLASH-LITE TTS (NATURAL TURKISH!) ====================
  function setGeminiApiKey(key) {
    geminiApiKey = (key || '').trim();
    try { localStorage.setItem(TTS_KEY_STORAGE, geminiApiKey); } catch (e) {}
  }

  function hasGeminiTts() {
    return !!geminiApiKey;
  }

  function playBuffer(audioBuf) {
    const c = ensureContext();
    if (!c || !soundEnabled) return;
    if (currentTtsSource) {
      try { currentTtsSource.stop(); } catch (e) {}
    }
    const src = c.createBufferSource();
    src.buffer = audioBuf;
    const gain = c.createGain();
    gain.gain.value = 0.95;
    src.connect(gain);
    gain.connect(c.destination);
    currentTtsSource = src;
    src.start(0);
  }

  function base64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  async function speak(text, style = 'energetic, warm, friendly Turkish football coach speaking to a 7-year-old') {
    if (!soundEnabled || !geminiApiKey) return false;
    const phrase = String(text).trim();
    if (!phrase) return false;

    if (ttsCache.has(phrase)) {
      playBuffer(ttsCache.get(phrase));
      return true;
    }

    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'x-goog-api-key': geminiApiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gemini-3.8-flash-lite-tts',
          input: [{
            type: 'user_input',
            content: [{
              type: 'text',
              text: phrase,
              annotations: [{
                type: 'speech_metadata',
                style
              }]
            }]
          }],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [{ voice: 'Puck' }]
          }
        })
      });

      if (!res.ok) return false;
      const json = await res.json();

      // Extract base64 WAV audio block from Interactions API response
      let b64 = json?.output_audio?.data || null;
      if (!b64 && Array.isArray(json?.steps)) {
        for (let i = json.steps.length - 1; i >= 0; i--) {
          const step = json.steps[i];
          if (step?.type === 'model_output' && Array.isArray(step.content)) {
            const audioPart = step.content.find((c) => c.type === 'audio' && c.data);
            if (audioPart) { b64 = audioPart.data; break; }
          }
        }
      }
      if (!b64) return false;

      const c = ensureContext();
      const buf = await c.decodeAudioData(base64ToArrayBuffer(b64));
      ttsCache.set(phrase, buf);
      playBuffer(buf);
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    unlockAudio,
    isSoundEnabled: () => soundEnabled,
    setSoundEnabled: (v) => { soundEnabled = !!v; if (!soundEnabled) stopRhythmBeat(); },
    isMusicEnabled: () => musicEnabled,
    setMusicEnabled,
    getMusicVolume: () => musicVolume,
    setMusicVolume,
    setGeminiApiKey,
    getGeminiApiKey: () => geminiApiKey,
    hasGeminiTts,
    playStepNote,
    playHop,
    playWhistle,
    playWrong,
    playClick,
    playBucketSelect,
    playScoop,
    playPour,
    playBubblePop,
    playCrabCaught,
    playChestUnlock,
    playFanfare,
    startRhythmBeat,
    stopRhythmBeat,
    speak
  };
})();
