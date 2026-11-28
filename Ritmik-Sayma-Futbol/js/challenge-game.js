/* =========================================================
   Ritmik Sayma (Futbol) — World 3: 🏆 Şampiyonluk Maçı (Challenge Mode!)
   3 Difficulty Tiers | Live Score | Streak Combo Multiplier | Time Penalties & Lives | High Score!
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.ChallengeGame = (function () {
  const { Audio, Particles, State } = window.RitmikApp;
  const RECORD_KEY = 'ritmik_futbol_challenge_records_v1';

  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      name: 'Amatör Lig',
      badge: '🟢 Kolay',
      steps: [2, 5, 10],
      maxVal: 50,
      allowBackward: false,
      timeSec: 15,
      lives: 3,
      pointsOk: 10,
      penalty: 3,
      totalQ: 10,
      desc: "2'şer, 5'er, 10'ar · 15 sn · +10 / −3 puan"
    },
    medium: {
      id: 'medium',
      name: 'Süper Lig',
      badge: '🟡 Orta',
      steps: [2, 3, 4, 5, 10],
      maxVal: 80,
      allowBackward: true,
      timeSec: 11,
      lives: 3,
      pointsOk: 20,
      penalty: 5,
      totalQ: 10,
      desc: "2'şer–10'ar · İleri & Geri · 11 sn · +20 / −5 puan"
    },
    hard: {
      id: 'hard',
      name: 'Şampiyonlar Ligi',
      badge: '🔴 Zor',
      steps: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      maxVal: 100,
      allowBackward: true,
      timeSec: 8,
      lives: 3,
      pointsOk: 30,
      penalty: 10,
      totalQ: 10,
      desc: "2–10 Karışık · Hızlı 8 sn · +30 / −10 puan"
    }
  };

  let records = loadRecords();
  let diff = DIFFICULTIES.easy;
  let phase = 'lobby'; // lobby | playing | over
  let score = 0;
  let lives = 3;
  let combo = 0;
  let bestCombo = 0;
  let qIndex = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let currentQ = null;
  let timeLeft = 15;
  let timerId = null;
  let locked = false;
  let qStartMs = Date.now();

  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(RECORD_KEY)) || { easy: 0, medium: 0, hard: 0 };
    } catch (e) {
      return { easy: 0, medium: 0, hard: 0 };
    }
  }

  function saveRecords() {
    try { localStorage.setItem(RECORD_KEY, JSON.stringify(records)); } catch (e) {}
  }

  function init() {
    // Nothing static to bind outside arena
  }

  function enter() {
    stopTimer();
    phase = 'lobby';
    renderLobby();
  }

  function leave() {
    stopTimer();
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function renderLobby() {
    const arena = document.getElementById('challenge-arena');
    arena.innerHTML = `
      <div class="ch-lobby">
        <div class="ch-lobby-header">
          <img src="assets/golden-trophy.png" alt="" class="ch-lobby-trophy" />
          <h2>🏆 Şampiyonluk Maçı</h2>
          <p>10 pozisyonda en yüksek skoru topla — dikkat, yanlış pas ceza puanı ve can götürür!</p>
        </div>

        <div class="ch-diff-grid">
          ${Object.values(DIFFICULTIES)
            .map(
              (d) => `<button class="ch-diff-card ch-diff-${d.id}" data-diff="${d.id}">
                <span class="ch-diff-badge">${d.badge}</span>
                <h3>${d.name}</h3>
                <p class="ch-diff-desc">${d.desc}</p>
                <div class="ch-diff-record">🏅 Rekor: ${records[d.id] || 0}</div>
                <div class="ch-diff-go">Maça Başla ⚽</div>
              </button>`
            )
            .join('')}
        </div>
      </div>
    `;

    arena.querySelectorAll('.ch-diff-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.unlockAudio();
        Audio.playWhistle();
        startMatch(btn.dataset.diff);
      });
    });
  }

  function startMatch(diffId) {
    diff = DIFFICULTIES[diffId] || DIFFICULTIES.easy;
    phase = 'playing';
    score = 0;
    lives = diff.lives;
    combo = 0;
    bestCombo = 0;
    qIndex = 0;
    correctCount = 0;
    wrongCount = 0;
    locked = false;
    nextQuestion();
  }

  function generateQuestion() {
    const step = diff.steps[Math.floor(Math.random() * diff.steps.length)];
    const dir = diff.allowBackward && Math.random() < 0.35 ? -1 : 1;
    const maxMult = Math.max(6, Math.floor(diff.maxVal / step));

    // Mix 3 exciting football question types!
    const roll = Math.random();
    let type = 'next'; // next | impostor | rule
    if (roll > 0.72) type = 'rule';
    else if (roll > 0.45) type = 'impostor';

    if (type === 'next') {
      const startMult =
        dir === 1
          ? 1 + Math.floor(Math.random() * Math.max(1, maxMult - 4))
          : 4 + Math.floor(Math.random() * Math.max(1, maxMult - 4));
      const a = startMult * step;
      const seq = [a, a + dir * step, a + dir * step * 2, a + dir * step * 3];
      const ans = seq[3];
      const set = new Set([ans]);
      const offsets = [-step, step, -1, 1, 2, -2, step + 1, step - 1];
      let g = 0;
      while (set.size < 4 && g < 50) {
        g++;
        const cand = ans + offsets[Math.floor(Math.random() * offsets.length)];
        if (cand > 0 && cand !== seq[2]) set.add(cand);
      }
      return {
        type: 'next',
        step,
        dir,
        prompt: `${step}'er ${dir === 1 ? 'ileri' : 'geri'} sıradaki gol hangisi?`,
        shown: [seq[0], seq[1], seq[2], '?'],
        correct: ans,
        choices: Array.from(set).sort((x, y) => x - y)
      };
    }

    if (type === 'impostor') {
      const startMult =
        dir === 1
          ? 1 + Math.floor(Math.random() * Math.max(1, maxMult - 4))
          : 4 + Math.floor(Math.random() * Math.max(1, maxMult - 4));
      const a = startMult * step;
      const seq = [a, a + dir * step, a + dir * step * 2, a + dir * step * 3];
      const badIdx = 1 + Math.floor(Math.random() * 2); // index 1 or 2
      const realVal = seq[badIdx];
      const deltaChoices = [-2, -1, 1, 2].filter((o) => realVal + o > 0 && (realVal + o) % step !== 0);
      const fakeVal = realVal + (deltaChoices[Math.floor(Math.random() * deltaChoices.length)] || 1);
      const displayed = seq.slice();
      displayed[badIdx] = fakeVal;
      return {
        type: 'impostor',
        step,
        dir,
        prompt: `🟨 ${step}'er ${dir === 1 ? 'ileri' : 'geri'} pasta HANGİSİ HATALI?`,
        shown: displayed,
        correct: fakeVal,
        realVal,
        choices: displayed
      };
    }

    // type === 'rule'
    const startMult =
      dir === 1
        ? 1 + Math.floor(Math.random() * Math.max(1, maxMult - 3))
        : 4 + Math.floor(Math.random() * Math.max(1, maxMult - 4));
    const a = startMult * step;
    const seq = [a, a + dir * step, a + dir * step * 2];
    const sign = dir === 1 ? '+' : '−';
    const keySet = new Set([step]);
    [2, 3, 4, 5, 6, 10, step + 1, Math.max(2, step - 1)].forEach((k) => {
      if (keySet.size < 4 && k > 0) keySet.add(k);
    });
    return {
      type: 'rule',
      step,
      dir,
      prompt: `🗝️ Bu pas zincirinin kuralı ne?`,
      shown: seq,
      correct: step,
      sign,
      choices: Array.from(keySet).sort((x, y) => x - y)
    };
  }

  function nextQuestion() {
    stopTimer();
    if (lives <= 0 || qIndex >= diff.totalQ) {
      finishMatch();
      return;
    }
    locked = false;
    currentQ = generateQuestion();
    timeLeft = diff.timeSec;
    qStartMs = Date.now();
    renderMatch();

    timerId = setInterval(() => {
      timeLeft = Math.max(0, +(timeLeft - 0.1).toFixed(1));
      updateTimerBar();
      if (timeLeft <= 0) {
        stopTimer();
        handleAnswer(null, null, true);
      }
    }, 100);
  }

  function updateTimerBar() {
    const fill = document.getElementById('ch-timer-fill');
    const txt = document.getElementById('ch-timer-text');
    if (fill) {
      const pct = Math.max(0, (timeLeft / diff.timeSec) * 100);
      fill.style.width = pct + '%';
      fill.classList.toggle('danger', pct < 32);
    }
    if (txt) txt.textContent = Math.ceil(timeLeft) + 's';
  }

  function renderMatch() {
    const arena = document.getElementById('challenge-arena');
    const q = currentQ;
    const hearts = '❤️'.repeat(Math.max(0, lives)) + '🖤'.repeat(Math.max(0, diff.lives - lives));

    const slotsHtml = q.shown
      .map((item, idx) => {
        const isMys = item === '?';
        const arrow = idx < q.shown.length - 1 ? '<span class="ch-arrow">→</span>' : '';
        return `<div class="ch-slot ${isMys ? 'mystery' : ''}">${item}</div>${arrow}`;
      })
      .join('');

    const choicesHtml = q.choices
      .map((val) => {
        const lbl = q.type === 'rule' ? `${q.sign}${val}` : String(val);
        return `<button class="ch-choice-btn" data-val="${val}">${lbl}</button>`;
      })
      .join('');

    arena.innerHTML = `
      <div class="ch-scoreboard">
        <div class="ch-sb-item ch-hearts">${hearts}</div>
        <div class="ch-sb-item ch-score-val">🏆 <span id="ch-score-num">${score}</span></div>
        <div class="ch-sb-item ch-combo-pill ${combo >= 2 ? 'hot' : ''}">🔥 x${Math.max(1, combo)}</div>
        <div class="ch-sb-item ch-progress">${qIndex + 1} / ${diff.totalQ}</div>
        <button class="ch-quit-btn" id="btn-ch-lobby" title="Zorluk Seçimine Dön">✕</button>
      </div>

      <div class="ch-timer-wrap">
        <div class="ch-timer-track"><div class="ch-timer-fill" id="ch-timer-fill" style="width:100%"></div></div>
        <span class="ch-timer-text" id="ch-timer-text">${diff.timeSec}s</span>
      </div>

      <div class="ch-play-card">
        <div class="ch-prompt-badge">${diff.badge} · ${q.prompt}</div>
        <div class="ch-slots-row">${slotsHtml}</div>
        <div class="ch-choices-row">${choicesHtml}</div>
      </div>
    `;

    document.getElementById('btn-ch-lobby').addEventListener('click', () => {
      Audio.playClick();
      stopTimer();
      renderLobby();
    });

    arena.querySelectorAll('.ch-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.val), btn, false));
    });
  }

  function handleAnswer(pickedVal, btnEl, isTimeout) {
    if (locked) return;
    locked = true;
    stopTimer();

    const q = currentQ;
    const isCorrect = !isTimeout && pickedVal === q.correct;

    State.recordAttempt({
      skill: q.type === 'impostor' ? 'impostor' : q.type === 'rule' ? 'chest' : 'rhythm',
      step: q.step,
      targetNumber: q.type === 'impostor' ? q.realVal : q.correct,
      correct: isCorrect,
      responseMs: Date.now() - qStartMs
    });

    if (isCorrect) {
      correctCount++;
      combo++;
      if (combo > bestCombo) bestCombo = combo;
      const mult = combo >= 5 ? 3 : combo >= 3 ? 2 : 1;
      const speedBonus = timeLeft >= diff.timeSec * 0.55 ? 5 : 0;
      const gained = diff.pointsOk * mult + speedBonus;
      score += gained;

      Audio.playHop(qIndex);
      if (btnEl) {
        btnEl.classList.add('correct');
        Particles.burstAtElement(btnEl, 22, `+${gained} ⚽`);
      }
      qIndex++;
      setTimeout(() => nextQuestion(), 620);
    } else {
      wrongCount++;
      combo = 0;
      lives = Math.max(0, lives - 1);
      score = Math.max(0, score - diff.penalty);

      Audio.playWrong();
      const targetEl = btnEl || document.querySelector('.ch-play-card');
      if (btnEl) btnEl.classList.add('wrong');
      // Highlight right answer briefly so child learns!
      const rightBtn = document.querySelector(`.ch-choice-btn[data-val="${q.correct}"]`);
      if (rightBtn) rightBtn.classList.add('correct');

      if (targetEl) {
        const r = targetEl.getBoundingClientRect();
        Particles.floatText(
          r.left + r.width / 2,
          r.top,
          isTimeout ? `⏱️ Süre! −${diff.penalty}` : `🟥 −${diff.penalty} Puan!`,
          '#FF595E'
        );
      }

      qIndex++;
      setTimeout(() => nextQuestion(), 1150);
    }
  }

  function finishMatch() {
    stopTimer();
    phase = 'over';
    const won = lives > 0;
    const isNewRecord = score > (records[diff.id] || 0);
    if (isNewRecord) {
      records[diff.id] = score;
      saveRecords();
    }

    if (won) {
      State.addStars(diff.id === 'hard' ? 6 : diff.id === 'medium' ? 4 : 3, '');
      window.RitmikApp.showTrophyVictory(
        isNewRecord ? '🏆 YENİ REKOR!' : '⚽ MAÇI KAZANDIN!',
        `${diff.name} Skoru: ${score} Puan · Kombo x${bestCombo}`,
        () => renderResultCard(won, isNewRecord)
      );
    } else {
      Audio.playWhistle();
      renderResultCard(false, isNewRecord);
    }
  }

  function renderResultCard(won, isNewRecord) {
    const arena = document.getElementById('challenge-arena');
    arena.innerHTML = `
      <div class="ch-result-card">
        <img src="assets/${won ? 'golden-trophy.png' : 'mascot-striker.png'}" alt="" class="ch-res-img" />
        <h2>${won ? (isNewRecord ? '🏆 YENİ REKOR!' : '🎉 ŞAMPİYON!') : '⏱️ Maç Bitti!'}</h2>
        <div class="ch-res-score">${score} PUAN</div>
        <div class="ch-res-stats">
          <span>✅ Doğru: <b>${correctCount}</b></span>
          <span>🟥 Hata: <b>${wrongCount}</b></span>
          <span>🔥 Kombo: <b>x${bestCombo}</b></span>
          <span>🏅 Rekor: <b>${records[diff.id]}</b></span>
        </div>
        <div class="ch-res-actions">
          <button class="ch-btn-replay" id="btn-ch-replay">🔄 Tekrar Oyna</button>
          <button class="ch-btn-levels" id="btn-ch-levels">🏆 Lig Değiştir</button>
        </div>
      </div>
    `;

    document.getElementById('btn-ch-replay').addEventListener('click', () => {
      Audio.playWhistle();
      startMatch(diff.id);
    });
    document.getElementById('btn-ch-levels').addEventListener('click', () => {
      Audio.playClick();
      renderLobby();
    });
  }

  return { init, enter, leave };
})();
