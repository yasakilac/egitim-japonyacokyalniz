/* =========================================================
   Ritmik Sayma (Futbol) — Main Navigation, Trophy Victory, BGM Slider & Gemini TTS!
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

(function () {
  const { Audio, Particles, State, PondGame, BucketGame, ChallengeGame } = window.RitmikApp;
  let currentScreen = 'hub';
  let victoryCallback = null;

  // Grand Zooming Golden Trophy Celebration!
  window.RitmikApp.showTrophyVictory = function (headline, sub, onClose) {
    victoryCallback = onClose || null;
    document.getElementById('victory-headline').textContent = headline || 'GOOOOL! ŞAMPİYON!';
    document.getElementById('victory-sub').textContent = sub || 'Harika bir seri!';
    const overlay = document.getElementById('trophy-victory-overlay');
    overlay.classList.remove('hidden');

    // Re-trigger zoom animation cleanly
    const trophy = overlay.querySelector('.victory-trophy-zoom');
    if (trophy) {
      trophy.style.animation = 'none';
      void trophy.offsetWidth;
      trophy.style.animation = '';
    }

    Audio.playFanfare();
    Audio.speak('Goool! Şampiyon oldun!');
    Particles.confetti(120);
    setTimeout(() => Particles.burst(window.innerWidth * 0.25, window.innerHeight * 0.35, 28), 260);
    setTimeout(() => Particles.burst(window.innerWidth * 0.75, window.innerHeight * 0.35, 28), 460);
  };

  function closeVictory() {
    Audio.playClick();
    document.getElementById('trophy-victory-overlay').classList.add('hidden');
    if (victoryCallback) {
      const fn = victoryCallback;
      victoryCallback = null;
      fn();
    }
  }

  function closeAllPopovers() {
    document.querySelectorAll('.settings-popover').forEach((p) => p.classList.add('hidden'));
    document.getElementById('btn-settings').classList.remove('open');
  }

  function switchScreen(name) {
    if (currentScreen === 'pond' && name !== 'pond') PondGame.leave();
    if (currentScreen === 'workshop' && name !== 'workshop') BucketGame.leave();
    if (currentScreen === 'challenge' && name !== 'challenge') ChallengeGame.leave();
    closeAllPopovers();
    currentScreen = name;

    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const target = document.getElementById('screen-' + name);
    if (target) target.classList.add('active');

    const homeBtn = document.getElementById('btn-home');
    const settingsBtn = document.getElementById('btn-settings');

    if (name === 'hub') {
      homeBtn.classList.add('hidden');
      settingsBtn.classList.add('hidden');
      State.updateHud();
    } else if (name === 'pond') {
      homeBtn.classList.remove('hidden');
      settingsBtn.classList.remove('hidden');
      PondGame.enter();
    } else if (name === 'workshop') {
      homeBtn.classList.remove('hidden');
      settingsBtn.classList.remove('hidden');
      BucketGame.enter();
    } else if (name === 'challenge') {
      homeBtn.classList.remove('hidden');
      settingsBtn.classList.add('hidden');
      ChallengeGame.enter();
    }
  }

  function syncMusicSliders() {
    const pct = Math.round(Audio.getMusicVolume() * 100);
    document.querySelectorAll('.music-slider').forEach((el) => { el.value = pct; });
    document.querySelectorAll('.music-vol-readout').forEach((el) => { el.textContent = String(pct); });
  }

  function syncTtsInputs() {
    const key = Audio.getGeminiApiKey();
    document.querySelectorAll('.tts-key-input').forEach((el) => { el.value = key; });
    document.querySelectorAll('.tts-status-line').forEach((el) => {
      el.textContent = key ? '✅ Gemini TTS aktif (Doğal Türkçe ses)' : 'Anahtar girilince Gemini TTS devreye girer.';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    Particles.init();
    State.updateHud();
    PondGame.init();
    BucketGame.init();
    ChallengeGame.init();
    syncMusicSliders();
    syncTtsInputs();

    // Unlock audio + start very soft background music on first interaction
    const firstTap = () => {
      Audio.unlockAudio();
      window.removeEventListener('pointerdown', firstTap);
    };
    window.addEventListener('pointerdown', firstTap);

    document.getElementById('btn-victory-continue').addEventListener('click', closeVictory);
    document.getElementById('trophy-victory-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'trophy-victory-overlay') closeVictory();
    });

    document.getElementById('enter-pond').addEventListener('click', () => {
      Audio.unlockAudio();
      Audio.playHop(2);
      switchScreen('pond');
    });
    document.getElementById('enter-workshop').addEventListener('click', () => {
      Audio.unlockAudio();
      Audio.playBucketSelect(3);
      switchScreen('workshop');
    });
    document.getElementById('enter-challenge').addEventListener('click', () => {
      Audio.unlockAudio();
      Audio.playWhistle();
      switchScreen('challenge');
    });

    document.getElementById('btn-home').addEventListener('click', () => {
      Audio.playClick();
      switchScreen('hub');
    });

    const settingsBtn = document.getElementById('btn-settings');
    settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      const popId = currentScreen === 'pond' ? 'pond-settings-popover' : 'ws-settings-popover';
      const pop = document.getElementById(popId);
      if (!pop) return;
      const willOpen = pop.classList.contains('hidden');
      closeAllPopovers();
      if (willOpen) {
        pop.classList.remove('hidden');
        settingsBtn.classList.add('open');
      }
    });

    document.querySelectorAll('[data-close-pop]').forEach((btn) => {
      btn.addEventListener('click', () => { Audio.playClick(); closeAllPopovers(); });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.settings-popover') && !e.target.closest('#btn-settings')) {
        closeAllPopovers();
      }
    });

    // Music toggle & adjustable volume sliders
    const musicBtn = document.getElementById('btn-music');
    musicBtn.addEventListener('click', () => {
      Audio.unlockAudio();
      const next = !Audio.isMusicEnabled();
      Audio.setMusicEnabled(next);
      musicBtn.classList.toggle('active', next);
      document.getElementById('music-icon').textContent = next ? '🎵' : '🔇';
    });

    document.querySelectorAll('.music-slider').forEach((slider) => {
      slider.addEventListener('input', () => {
        Audio.unlockAudio();
        Audio.setMusicVolume(Number(slider.value) / 100);
        syncMusicSliders();
      });
    });

    // Gemini TTS Key Save & Test
    document.querySelectorAll('.tts-save-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const input = btn.parentElement.querySelector('.tts-key-input');
        Audio.setGeminiApiKey(input ? input.value : '');
        syncTtsInputs();
        if (Audio.hasGeminiTts()) {
          const ok = await Audio.speak('Harika! Ritmik saymaya hazırız!');
          document.querySelectorAll('.tts-status-line').forEach((el) => {
            el.textContent = ok ? '✅ Gemini TTS test edildi ve çalışıyor!' : '⚠️ Anahtar veya bağlantı kontrol edilsin.';
          });
        }
      });
    });

    // Sound FX toggle
    const soundBtn = document.getElementById('btn-sound');
    soundBtn.addEventListener('click', () => {
      const next = !Audio.isSoundEnabled();
      Audio.setSoundEnabled(next);
      soundBtn.classList.toggle('active', next);
      document.getElementById('sound-icon').textContent = next ? '🔊' : '🔇';
      if (next) Audio.playClick();
    });

    // Analytics Modal
    document.getElementById('btn-analytics').addEventListener('click', () => {
      Audio.playClick();
      closeAllPopovers();
      document.getElementById('analytics-body').innerHTML = State.renderAnalyticsHTML();
      document.getElementById('modal-analytics').classList.remove('hidden');
    });
    document.getElementById('close-analytics').addEventListener('click', () => {
      Audio.playClick();
      document.getElementById('modal-analytics').classList.add('hidden');
    });
    document.getElementById('btn-ok-analytics').addEventListener('click', () => {
      Audio.playClick();
      document.getElementById('modal-analytics').classList.add('hidden');
    });
    document.getElementById('modal-analytics').addEventListener('click', (e) => {
      if (e.target.id === 'modal-analytics') document.getElementById('modal-analytics').classList.add('hidden');
    });
    document.getElementById('btn-reset-stats').addEventListener('click', () => {
      if (confirm('Tüm verileri sıfırlamak istiyor musun?')) {
        State.resetAll();
        document.getElementById('analytics-body').innerHTML = State.renderAnalyticsHTML();
      }
    });

    const initialScreen = new URLSearchParams(window.location.search).get('screen');
    if (initialScreen === 'pond' || initialScreen === 'workshop' || initialScreen === 'challenge') {
      switchScreen(initialScreen);
    }
  });
})();
