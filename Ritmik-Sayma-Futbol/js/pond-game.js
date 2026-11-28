/* =========================================================
   Ritmik Sayma (Futbol) — World 1: Oval Stadyum Pistinde Antrenman & Maçlar!
   - Oval stadium lap around the pitch (ZERO hanging rows!)
   - All numbers nearly equal size & CLICKABLE (including wrong numbers like 5!)
   - Hint Mode (subtle ring) vs Challenge Mode (uniform spots)
   - Grand Zooming Golden Trophy Victory Celebration!
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.PondGame = (function () {
  const { Audio, Particles, State, Art } = window.RitmikApp;

  const MODE_META = {
    explore: { icon: '⚽', label: 'Antrenman' },
    impostor: { icon: '🟨', label: 'Hatalı Pas' },
    rescue: { icon: '🥅', label: 'Orta Saha' },
    chest: { icon: '🏆', label: 'Altın Kupa' },
    rhythm: { icon: '🎆', label: 'Stadyum Ritim' }
  };

  let mode = 'explore';
  let step = 2;
  let maxVal = 20;
  let direction = 1;
  let hintHighlight = true; // true: target multiples subtly distinct; false: all spots uniform!

  let exploreSequence = [];
  let exploreIdx = 0;
  let exploreLap = 0;
  let laps = []; // array of { numbers: [...], targetIndices: [...] }
  let demoTimer = null;
  let lastPromptTime = Date.now();

  let impostorRound = null;
  let rescueRound = null;
  let chestRound = null;
  let rhythmRound = null;

  const STEP_LABELS = {
    2: "2'şer", 3: "3'er", 4: "4'er", 5: "5'er",
    6: "6'şar", 7: "7'şer", 8: "8'er", 9: "9'ar", 10: "10'ar"
  };

  function applyStep(newStep) {
    step = Number(newStep);
    document.querySelectorAll('#pond-step-selector .pop-chip, #pond-step-dropup-panel .basket-size-btn').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.step) === step)
    );
    const stepLbl = document.getElementById('pond-current-step-label');
    if (stepLbl) stepLbl.textContent = `${STEP_LABELS[step] || step + "'er"} Say`;
    if (maxVal < step * 4) {
      maxVal = step === 3 ? 30 : step === 4 ? 40 : step === 5 ? 50 : 100;
      syncMaxChips();
    }
    startCurrentMode();
  }

  function init() {
    const trigger = document.getElementById('btn-pond-modes');
    const panel = document.getElementById('pond-mode-panel');
    const stepTrigger = document.getElementById('btn-pond-step-menu');
    const stepPanel = document.getElementById('pond-step-dropup-panel');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      stepPanel.classList.add('hidden');
      stepTrigger.classList.remove('open');
      const willOpen = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !willOpen);
      trigger.classList.toggle('open', willOpen);
    });

    panel.querySelectorAll('.dropup-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        panel.classList.add('hidden');
        trigger.classList.remove('open');
        setMode(btn.dataset.mode);
      });
    });

    // Bottom-right upward "Kaçar Kaçar" step menu
    stepTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      panel.classList.add('hidden');
      trigger.classList.remove('open');
      const willOpen = stepPanel.classList.contains('hidden');
      stepPanel.classList.toggle('hidden', !willOpen);
      stepTrigger.classList.toggle('open', willOpen);
    });

    stepPanel.querySelectorAll('.basket-size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        stepPanel.classList.add('hidden');
        stepTrigger.classList.remove('open');
        applyStep(btn.dataset.step);
      });
    });

    document.querySelectorAll('#pond-step-selector .pop-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        applyStep(btn.dataset.step);
      });
    });

    document.querySelectorAll('#pond-max-chips .pop-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        maxVal = Number(btn.dataset.max);
        syncMaxChips();
        startCurrentMode();
      });
    });

    const dirBtn = document.getElementById('pond-dir-btn');
    dirBtn.addEventListener('click', () => {
      Audio.playClick();
      direction = direction === 1 ? -1 : 1;
      dirBtn.textContent = direction === 1 ? '➡️ İleri' : '⬅️ Geri';
      dirBtn.classList.toggle('backward', direction === -1);
      startCurrentMode();
    });

    const hintBtn = document.getElementById('pond-hint-btn');
    hintBtn.addEventListener('click', () => {
      Audio.playClick();
      hintHighlight = !hintHighlight;
      hintBtn.textContent = hintHighlight ? '💡 İpucu: Açık' : '🔥 İpucu: Kapalı';
      hintBtn.classList.toggle('challenge', !hintHighlight);
      if (mode === 'explore') renderExplore();
    });

    document.getElementById('pond-demo-btn').addEventListener('click', () => {
      closeMenus();
      if (mode !== 'explore') setMode('explore');
      runExploreDemo();
    });

    document.getElementById('pond-restart-btn').addEventListener('click', () => {
      Audio.playClick();
      closeMenus();
      startCurrentMode();
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#pond-mode-dropup')) {
        panel.classList.add('hidden');
        trigger.classList.remove('open');
      }
      if (!e.target.closest('#pond-step-dropup')) {
        stepPanel.classList.add('hidden');
        stepTrigger.classList.remove('open');
      }
    });
  }

  function syncMaxChips() {
    document.querySelectorAll('#pond-max-chips .pop-chip').forEach((b) =>
      b.classList.toggle('active', Number(b.dataset.max) === maxVal)
    );
  }

  function closeMenus() {
    document.getElementById('pond-settings-popover').classList.add('hidden');
    document.getElementById('btn-settings').classList.remove('open');
    document.getElementById('pond-mode-panel').classList.add('hidden');
    document.getElementById('btn-pond-modes').classList.remove('open');
    document.getElementById('pond-step-dropup-panel').classList.add('hidden');
    document.getElementById('btn-pond-step-menu').classList.remove('open');
  }

  function enter() {
    Audio.playWhistle();
    startCurrentMode();
  }

  function leave() {
    clearTimers();
    closeMenus();
  }

  function clearTimers() {
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
    Audio.stopRhythmBeat();
  }

  function setMode(newMode) {
    mode = newMode;
    const meta = MODE_META[mode] || MODE_META.explore;
    document.getElementById('pond-current-mode-label').textContent = `Maçlar · ${meta.label}`;
    document.querySelectorAll('#pond-mode-panel .dropup-item').forEach((b) =>
      b.classList.toggle('active', b.dataset.mode === mode)
    );
    const bg = document.getElementById('pond-bg');
    if (bg) bg.classList.toggle('night-mode', mode === 'rhythm');
    startCurrentMode();
  }

  function buildFullSequence(s, maxV, dir) {
    const seq = [];
    for (let v = s; v <= maxV; v += s) seq.push(v);
    if (seq.length < 4) {
      seq.length = 0;
      for (let i = 1; i <= 5; i++) seq.push(i * s);
    }
    return dir === 1 ? seq : seq.slice().reverse();
  }

  function startCurrentMode() {
    clearTimers();
    lastPromptTime = Date.now();
    if (mode === 'explore') startExplore();
    else if (mode === 'impostor') startImpostor();
    else if (mode === 'rescue') startRescue();
    else if (mode === 'chest') startChest();
    else if (mode === 'rhythm') startRhythm();
  }

  // ==================== 1. OVAL STADIUM TRACK ANTRENMAN ====================
  function buildOvalLaps() {
    exploreSequence = buildFullSequence(step, maxVal, direction);
    laps = [];

    if (step <= 5 && direction === 1) {
      // Show EVERY integer around the oval so child sees the gap AND can click wrong numbers like 5!
      const lapSpan = step === 3 || step === 4 ? 12 : 10;
      const topVal = exploreSequence[exploreSequence.length - 1];
      for (let start = 1; start <= topVal; start += lapSpan) {
        const end = Math.min(topVal, start + lapSpan - 1);
        const nums = [];
        for (let n = start; n <= end; n++) nums.push(n);
        laps.push(nums);
      }
    } else {
      // For backward or steps 6..10: build clean 10-spot oval laps mixing multiples + neighboring decoys!
      const perLap = 5;
      for (let i = 0; i < exploreSequence.length; i += perLap) {
        const targets = exploreSequence.slice(i, i + perLap);
        const ovalNums = [];
        targets.forEach((t) => {
          const decoy = direction === 1 ? t - 1 : t + 1;
          if (decoy > 0 && decoy % step !== 0 && !ovalNums.includes(decoy)) ovalNums.push(decoy);
          ovalNums.push(t);
        });
        laps.push(ovalNums);
      }
    }
  }

  function startExplore() {
    buildOvalLaps();
    exploreIdx = 0;
    exploreLap = 0;
    renderExplore();
  }

  function getLapIndexForTarget(targetNum) {
    for (let i = 0; i < laps.length; i++) {
      if (laps[i].includes(targetNum)) return i;
    }
    return laps.length - 1;
  }

  function renderExplore() {
    const arena = document.getElementById('pond-arena');
    const lapNums = laps[exploreLap] || [];
    const totalLaps = laps.length;
    const currentTarget = exploreSequence[exploreIdx];

    const visitedInLap = exploreSequence.slice(0, exploreIdx).filter((v) => lapNums.includes(v));
    const concreteHTML = visitedInLap
      .map((val) => {
        const balls = Array.from({ length: Math.min(step, 5) }, () => `<span class="mini-ball-dot">⚽</span>`).join('');
        return `<div class="firefly-cluster">${balls}<span>${val}</span></div>`;
      })
      .join('');

    const cueText =
      currentTarget === undefined
        ? '🏆 ŞAMPİYON!'
        : exploreIdx === 0
        ? `${step}'er ${direction === 1 ? 'ileri' : 'geri'} → ${currentTarget}`
        : `${exploreSequence[exploreIdx - 1]} ${direction === 1 ? '+' : '−'} ${step} = ?`;

    // Parametric ellipse positions around the stadium oval! (Starts top-left, goes clockwise cleanly!)
    const totalSpots = lapNums.length;
    const spotsHTML = lapNums
      .map((num, i) => {
        const angle = -Math.PI * 0.88 + (i / totalSpots) * (Math.PI * 2);
        const leftPct = (50 + 42 * Math.cos(angle)).toFixed(2);
        const topPct = (50 + 39 * Math.sin(angle)).toFixed(2);

        const seqPos = exploreSequence.indexOf(num);
        const isStep = seqPos !== -1;
        const isVisited = isStep && seqPos < exploreIdx;
        const isFirstGlow = hintHighlight && isStep && seqPos === exploreIdx && exploreIdx === 0;

        let cls = 'oval-spot';
        if (!hintHighlight) cls += ' uniform';
        else if (!isStep) cls += ' inbetween';
        if (isVisited) cls += ' visited';
        if (isFirstGlow) cls += ' target-glow';

        return `<button class="${cls}" data-num="${num}" data-seq-pos="${seqPos}" style="left:${leftPct}%;top:${topPct}%;">${num}</button>`;
      })
      .join('');

    arena.innerHTML = `
      <div class="pond-cue-pill">
        <img src="assets/mascot-striker.png" alt="" class="cue-avatar" />
        <span id="explore-next-label">${cueText}</span>
      </div>

      <div class="pond-playfield">
        <div class="oval-track-stage" id="oval-track-stage">
          <div class="oval-track-ring"></div>
          <div class="oval-center-hub">
            <div class="concrete-group-bar" id="concrete-bar">${concreteHTML}</div>
          </div>
          <img src="assets/mascot-striker.png" id="pond-frog" class="pond-frog-sprite" alt="" />
          ${spotsHTML}
        </div>
        <div class="stage-progress-footer" id="explore-step-count">
          ⚽ ${exploreIdx} / ${exploreSequence.length}${totalLaps > 1 ? ` · Tur ${exploreLap + 1}/${totalLaps}` : ''}
        </div>
      </div>
    `;

    // ALL spots (both targets AND in-between numbers like 5!) are clickable!
    arena.querySelectorAll('.oval-spot').forEach((spotEl) => {
      spotEl.addEventListener('click', () => handleExploreClick(spotEl));
    });

    requestAnimationFrame(positionStrikerOnOval);
  }

  function positionStrikerOnOval() {
    const striker = document.getElementById('pond-frog');
    const stage = document.getElementById('oval-track-stage');
    if (!striker || !stage) return;

    let anchor = null;
    if (exploreIdx > 0) {
      anchor = stage.querySelector(`.oval-spot[data-seq-pos="${exploreIdx - 1}"]`);
    }
    if (!anchor) {
      // Stand near the start of the oval track ready to sprint!
      striker.style.left = '12%';
      striker.style.top = '19%';
      return;
    }
    striker.style.left = anchor.style.left;
    striker.style.top = anchor.style.top;
  }

  function handleExploreClick(spotEl, isAutoDemo = false) {
    const num = Number(spotEl.dataset.num);
    const seqPos = Number(spotEl.dataset.seqPos);
    const expected = exploreSequence[exploreIdx];

    if (seqPos !== -1 && seqPos < exploreIdx) return;

    const now = Date.now();
    if (num === expected) {
      if (!isAutoDemo) {
        State.recordAttempt({ skill: 'explore', step, targetNumber: num, correct: true, responseMs: now - lastPromptTime });
      }
      lastPromptTime = now;

      Audio.playHop(exploreIdx);
      Audio.speak(String(num));
      spotEl.classList.remove('target-glow');
      spotEl.classList.add('visited');
      Particles.burstAtElement(spotEl, 18, `${direction === 1 ? '+' : '−'}${step} ⚽`);

      exploreIdx++;
      const countEl = document.getElementById('explore-step-count');
      if (countEl) {
        countEl.textContent = `⚽ ${exploreIdx} / ${exploreSequence.length}${laps.length > 1 ? ` · Tur ${exploreLap + 1}/${laps.length}` : ''}`;
      }
      const lblEl = document.getElementById('explore-next-label');
      if (lblEl) {
        lblEl.textContent =
          exploreIdx >= exploreSequence.length
            ? '🏆 ŞAMPİYON!'
            : `${num} ${direction === 1 ? '+' : '−'} ${step} = ?`;
      }

      const striker = document.getElementById('pond-frog');
      if (striker) {
        striker.classList.remove('hopping');
        void striker.offsetWidth;
        striker.classList.add('hopping');
      }
      positionStrikerOnOval();

      const bar = document.getElementById('concrete-bar');
      if (bar) {
        const balls = Array.from({ length: Math.min(step, 5) }, () => `<span class="mini-ball-dot">⚽</span>`).join('');
        const div = document.createElement('div');
        div.className = 'firefly-cluster';
        div.innerHTML = `${balls}<span>${num}</span>`;
        bar.appendChild(div);
      }

      if (exploreIdx >= exploreSequence.length) {
        clearTimers();
        setTimeout(() => {
          if (!isAutoDemo) State.addStars(3, '');
          window.RitmikApp.showTrophyVictory('GOOOOL! ŞAMPİYON!', `${step}'er ${maxVal}'e kadar harika koştun!`);
        }, 420);
      } else {
        const nextLap = getLapIndexForTarget(exploreSequence[exploreIdx]);
        if (nextLap !== exploreLap) {
          exploreLap = nextLap;
          setTimeout(() => renderExplore(), 480);
        }
      }
    } else {
      // Student clicked a wrong number (like 5 instead of 6!) -> playful teaching feedback!
      Audio.playWrong();
      spotEl.classList.remove('wrong-shake');
      void spotEl.offsetWidth;
      spotEl.classList.add('wrong-shake');
      Particles.floatText(
        spotEl.getBoundingClientRect().left + 32,
        spotEl.getBoundingClientRect().top - 10,
        `${num} değil!`,
        '#FF6B6B'
      );
      State.recordAttempt({ skill: 'explore', step, targetNumber: expected, correct: false });
      const hintSpot = document.querySelector(`.oval-spot[data-seq-pos="${exploreIdx}"]`);
      if (hintSpot) hintSpot.classList.add('target-glow');
    }
  }

  function runExploreDemo() {
    clearTimers();
    exploreIdx = 0;
    exploreLap = 0;
    renderExplore();
    demoTimer = setInterval(() => {
      if (exploreIdx >= exploreSequence.length) { clearTimers(); return; }
      const nextSpot = document.querySelector(`.oval-spot[data-seq-pos="${exploreIdx}"]`);
      if (nextSpot) handleExploreClick(nextSpot, true);
    }, 640);
  }

  // ==================== 2. HATALI PAS AVI ====================
  function startImpostor() {
    const seq = buildFullSequence(step, Math.max(maxVal, step * 6), direction);
    const struggle = State.getAdaptiveStruggleTarget(step, maxVal);
    let startIdx = Math.floor(Math.random() * Math.max(1, seq.length - 5));
    if (struggle) {
      const idx = seq.indexOf(struggle);
      if (idx >= 2) startIdx = Math.max(0, Math.min(idx - 2, seq.length - 5));
    }
    const slice = seq.slice(startIdx, startIdx + 5);
    const badPos = 1 + Math.floor(Math.random() * (slice.length - 2));
    const correctVal = slice[badPos];
    const offsets = [-2, -1, 1, 2].filter((o) => correctVal + o > 0 && (correctVal + o) % step !== 0);
    const fakeVal = correctVal + (offsets[Math.floor(Math.random() * offsets.length)] || 1);

    const displayed = slice.slice();
    displayed[badPos] = fakeVal;

    const choices = new Set([correctVal]);
    [-step, step, -1, 1, 2, -2].forEach((d) => {
      if (choices.size < 4 && correctVal + d > 0 && correctVal + d !== fakeVal) choices.add(correctVal + d);
    });

    impostorRound = { displayed, badPos, correctVal, phase: 'find', choices: Array.from(choices).sort((a, b) => a - b) };
    lastPromptTime = Date.now();
    renderImpostor();
  }

  function renderImpostor() {
    const arena = document.getElementById('pond-arena');
    const r = impostorRound;
    const sLbl = STEP_LABELS[step] || `${step}'er`;
    const dirTxt = direction === 1 ? 'ileri' : 'geri';

    arena.innerHTML = `
      <div class="pond-cue-pill">
        <img src="assets/rival-defender.png" alt="" class="cue-avatar" />
        <span>${
          r.phase === 'find'
            ? `${sLbl} ${dirTxt} pasta hatalı pası yakala!`
            : r.phase === 'fix'
            ? `${sLbl} ${dirTxt} pas: Doğru sayı hangisi?`
            : `⚽ GOOOOL! (${sLbl} ${dirTxt})`
        }</span>
        <button class="cue-next-btn" id="btn-next-impostor">Yeni ➡️</button>
      </div>

      <div class="impostor-stage">
        <div class="bridge-stones-row">
          ${r.displayed
            .map((val, idx) => {
              const isCaught = r.phase === 'fix' && idx === r.badPos;
              const isFixed = r.phase === 'done' && idx === r.badPos;
              return `<button class="bridge-stone ${isCaught ? 'caught' : ''} ${isFixed ? 'fixed' : ''}" data-pos="${idx}">
                ${isCaught ? `<img src="assets/rival-defender.png" class="crab-peeker" alt="" />` : ''}
                ${isCaught ? '?' : isFixed ? r.correctVal : val}
              </button>`;
            })
            .join('')}
        </div>

        ${r.phase === 'fix'
          ? `<div class="fix-choices-panel"><div class="fix-choices-row">
              ${r.choices.map((c) => `<button class="choice-bubble-btn" data-fix="${c}">${c}</button>`).join('')}
            </div></div>`
          : ''}
      </div>
    `;

    document.getElementById('btn-next-impostor').addEventListener('click', () => { Audio.playClick(); startImpostor(); });

    if (r.phase === 'find') {
      arena.querySelectorAll('.bridge-stone').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (Number(btn.dataset.pos) === r.badPos) {
            Audio.playCrabCaught();
            Particles.burstAtElement(btn, 22, 'OFSAYT! 🟨');
            r.phase = 'fix';
            renderImpostor();
          } else {
            Audio.playWrong();
            btn.classList.add('wrong-shake');
            setTimeout(() => btn.classList.remove('wrong-shake'), 420);
            State.recordAttempt({ skill: 'impostor', step, targetNumber: r.correctVal, correct: false });
          }
        });
      });
    } else if (r.phase === 'fix') {
      arena.querySelectorAll('.choice-bubble-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = Number(btn.dataset.fix);
          if (val === r.correctVal) {
            Audio.speak(String(val));
            State.recordAttempt({ skill: 'impostor', step, targetNumber: r.correctVal, correct: true, responseMs: Date.now() - lastPromptTime });
            State.addStars(2, '');
            r.phase = 'done';
            renderImpostor();
            window.RitmikApp.showTrophyVictory('HARİKA GOL!', 'Hatalı pası yakalayıp ağlara gönderdin!', () => {
              if (mode === 'impostor') startImpostor();
            });
          } else {
            Audio.playWrong();
            btn.classList.add('wrong-shake');
            setTimeout(() => btn.classList.remove('wrong-shake'), 420);
            State.recordAttempt({ skill: 'impostor', step, targetNumber: r.correctVal, correct: false });
          }
        });
      });
    }
  }

  // ==================== 3. ORTA SAHA ATAĞI ====================
  function startRescue() {
    const seq = buildFullSequence(step, Math.max(maxVal, step * 8), direction);
    const minIdx = seq.length > 6 ? 2 : 1;
    const maxStart = Math.max(minIdx, seq.length - 5);
    const startIdx = minIdx + Math.floor(Math.random() * Math.max(1, maxStart - minIdx + 1));

    rescueRound = { chain: seq.slice(startIdx, startIdx + 5), solvedCount: 1 };
    lastPromptTime = Date.now();
    renderRescue();
  }

  function renderRescue() {
    const arena = document.getElementById('pond-arena');
    const r = rescueRound;
    const isComplete = r.solvedCount >= r.chain.length;
    const expected = r.chain[r.solvedCount];

    let balls = [];
    if (!isComplete) {
      const set = new Set([expected]);
      const offsets = [-step, step * 2, -1, 1, 2, -2, step + 1, step - 1];
      let g = 0;
      while (set.size < 6 && g < 40) {
        g++;
        const c = expected + offsets[Math.floor(Math.random() * offsets.length)];
        if (c > 0 && c !== r.chain[r.solvedCount - 1]) set.add(c);
      }
      balls = Array.from(set).sort(() => Math.random() - 0.5);
    }

    arena.innerHTML = `
      <div class="pond-cue-pill">
        <span>🥅</span>
        <span>${isComplete ? '⚽ GOOOOL!' : `${r.chain[r.solvedCount - 1]} ${direction === 1 ? '+' : '−'} ${step} = ?`}</span>
        <button class="cue-next-btn" id="btn-next-rescue">Yeni ➡️</button>
      </div>

      <div class="rescue-stage">
        <div class="rescue-ladder-panel">
          <div>${Art.babyFrogSVG(60)}</div>
          <div class="rescue-steps-stack">
            ${r.chain.map((val, idx) => `<div class="rescue-rung ${idx < r.solvedCount ? 'done' : idx === r.solvedCount ? 'current' : ''}">${idx < r.solvedCount ? val : idx === r.solvedCount ? '⚽' : '•'}</div>`).join('')}
          </div>
        </div>

        <div class="bubble-sky">
          ${isComplete ? `<div style="font-size:3.6rem;">⚽🏆🎉</div>` : balls.map((num, i) => `<button class="floating-bubble" data-bnum="${num}" style="animation-delay:${(i * 0.38).toFixed(2)}s">${num}</button>`).join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-next-rescue').addEventListener('click', () => { Audio.playClick(); startRescue(); });

    arena.querySelectorAll('.floating-bubble').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.dataset.bnum);
        if (picked === expected) {
          Audio.playBubblePop(r.solvedCount);
          Audio.speak(String(picked));
          Particles.burstAtElement(btn, 20, `${picked}! ⚽`);
          State.recordAttempt({ skill: 'rescue', step, targetNumber: expected, correct: true, responseMs: Date.now() - lastPromptTime });
          lastPromptTime = Date.now();
          r.solvedCount++;
          if (r.solvedCount >= r.chain.length) {
            State.addStars(3, '');
            renderRescue();
            window.RitmikApp.showTrophyVictory('SÜPER GOL!', 'Orta saha pas zincirini tamamladın!', () => {
              if (mode === 'rescue') startRescue();
            });
          } else {
            renderRescue();
          }
        } else {
          Audio.playWrong();
          btn.classList.add('wrong-shake');
          setTimeout(() => btn.classList.remove('wrong-shake'), 420);
          State.recordAttempt({ skill: 'rescue', step, targetNumber: expected, correct: false });
        }
      });
    });
  }

  // ==================== 4. ALTIN KUPA ====================
  function startChest() {
    const pool = [2, 3, 4, 5, 10];
    const mysteryStep = Math.random() < 0.55 ? step : pool[Math.floor(Math.random() * pool.length)];
    const dir = direction;
    const startMult = dir === 1 ? 1 + Math.floor(Math.random() * 6) : 5 + Math.floor(Math.random() * 5);
    const startNum = startMult * mysteryStep;
    const seq = [startNum, startNum + dir * mysteryStep, startNum + dir * mysteryStep * 2, startNum + dir * mysteryStep * 3];

    const keySet = new Set([mysteryStep]);
    [2, 3, 4, 5, 10, mysteryStep + 1].forEach((k) => { if (keySet.size < 4 && k > 0) keySet.add(k); });
    const missing = seq[3];
    const ansSet = new Set([missing]);
    [-mysteryStep, mysteryStep, -1, 1, 2].forEach((o) => {
      if (ansSet.size < 4 && missing + o > 0 && missing + o !== seq[2]) ansSet.add(missing + o);
    });

    chestRound = { mysteryStep, dir, seq, missing, phase: 'rule', keys: Array.from(keySet).sort((a, b) => a - b), answers: Array.from(ansSet).sort((a, b) => a - b) };
    lastPromptTime = Date.now();
    renderChest();
  }

  function renderChest() {
    const arena = document.getElementById('pond-arena');
    const r = chestRound;
    const sign = r.dir === 1 ? '+' : '−';

    arena.innerHTML = `
      <div class="pond-cue-pill">
        <img src="assets/golden-trophy.png" alt="" class="cue-avatar" />
        <span>${r.phase === 'rule' ? 'Taktik kuralı seç!' : r.phase === 'number' ? `Kural ${sign}${r.mysteryStep} → ? kaç?` : '🏆 ŞAMPİYON!'}</span>
        <button class="cue-next-btn" id="btn-next-chest">Yeni ➡️</button>
      </div>

      <div class="chest-stage">
        <div class="chest-hero-row">
          <img src="assets/golden-trophy.png" alt="" class="chest-sprite ${r.phase === 'open' ? 'unlocked' : ''}" />
          <div class="code-banner">
            <div class="code-slot">${r.seq[0]}</div><span class="code-arrow">→</span>
            <div class="code-slot">${r.seq[1]}</div><span class="code-arrow">→</span>
            <div class="code-slot">${r.seq[2]}</div><span class="code-arrow">→</span>
            <div class="code-slot ${r.phase !== 'open' ? 'mystery' : ''}">${r.phase === 'open' ? r.missing : '?'}</div>
          </div>
        </div>

        ${r.phase === 'rule'
          ? `<div class="chest-keys-box"><div class="fix-choices-row">${r.keys.map((k) => `<button class="key-btn" data-key="${k}">⚽ ${sign}${k}</button>`).join('')}</div></div>`
          : r.phase === 'number'
          ? `<div class="chest-keys-box"><div class="fix-choices-row">${r.answers.map((a) => `<button class="choice-bubble-btn" data-ans="${a}">${a}</button>`).join('')}</div></div>`
          : ''}
      </div>
    `;

    document.getElementById('btn-next-chest').addEventListener('click', () => { Audio.playClick(); startChest(); });

    if (r.phase === 'rule') {
      arena.querySelectorAll('.key-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (Number(btn.dataset.key) === r.mysteryStep) {
            Audio.playChestUnlock();
            Particles.burstAtElement(btn, 20, `${sign}${r.mysteryStep} 🏆`);
            r.phase = 'number';
            renderChest();
          } else {
            Audio.playWrong();
            btn.classList.add('wrong-shake');
            setTimeout(() => btn.classList.remove('wrong-shake'), 420);
            State.recordAttempt({ skill: 'chest', step: r.mysteryStep, targetNumber: r.missing, correct: false });
          }
        });
      });
    } else if (r.phase === 'number') {
      arena.querySelectorAll('.choice-bubble-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (Number(btn.dataset.ans) === r.missing) {
            Audio.speak(String(r.missing));
            State.recordAttempt({ skill: 'chest', step: r.mysteryStep, targetNumber: r.missing, correct: true, responseMs: Date.now() - lastPromptTime });
            State.addStars(3, '');
            r.phase = 'open';
            renderChest();
            window.RitmikApp.showTrophyVictory('ALTIN KUPA SENİN!', 'Kuralı çözüp kupayı kaldırdın!', () => {
              if (mode === 'chest') startChest();
            });
          } else {
            Audio.playWrong();
            btn.classList.add('wrong-shake');
            setTimeout(() => btn.classList.remove('wrong-shake'), 420);
            State.recordAttempt({ skill: 'chest', step: r.mysteryStep, targetNumber: r.missing, correct: false });
          }
        });
      });
    }
  }

  // ==================== 5. STADYUM RİTİM FİNALİ ====================
  function startRhythm() {
    const seq = buildFullSequence(step, Math.max(maxVal, step * 10), direction);
    rhythmRound = { seq: seq.slice(0, 10), idx: 0, combo: 0, bestCombo: 0, done: false };
    lastPromptTime = Date.now();
    renderRhythm();

    Audio.startRhythmBeat(
      () => (rhythmRound ? rhythmRound.combo : 0),
      () => {
        const orb = document.getElementById('rhythm-orb');
        if (orb) { orb.classList.add('pulse'); setTimeout(() => orb.classList.remove('pulse'), 140); }
      }
    );
  }

  function renderRhythm() {
    const arena = document.getElementById('pond-arena');
    const r = rhythmRound;
    const expected = r.seq[r.idx];

    let pads = [];
    if (!r.done) {
      const set = new Set([expected]);
      const offsets = [-step, step * 2, -1, 1, 2, -2, 3];
      while (set.size < 4) {
        const cand = expected + offsets[Math.floor(Math.random() * offsets.length)];
        if (cand > 0 && cand !== r.seq[r.idx - 1]) set.add(cand);
      }
      pads = Array.from(set).sort(() => Math.random() - 0.5);
    }

    arena.innerHTML = `
      <div class="pond-cue-pill night">
        <span class="rhythm-beat-orb" id="rhythm-orb"></span>
        <span>🥁 ${step}'er Stadyum · 🔥 x${r.combo}</span>
        <button class="cue-next-btn" id="btn-restart-rhythm">🔄</button>
      </div>

      <div class="rhythm-stage">
        <div class="rhythm-trail">
          ${r.seq.slice(0, r.idx).map((n) => `<span class="rhythm-chip">${n}</span>`).join('')}
          ${!r.done ? `<span class="rhythm-chip" style="border-style:dashed;">?</span>` : ''}
        </div>

        <div class="rhythm-pads-grid">
          ${r.done
            ? `<div style="text-align:center;color:#FFFDF6;font-family:var(--font-display);font-size:2.2rem;">🎆🏆 SİUUU! x${r.bestCombo} ⚽</div>`
            : pads.map((n) => `<button class="rhythm-pad" data-rnum="${n}">${n}</button>`).join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-restart-rhythm').addEventListener('click', () => { Audio.playClick(); startRhythm(); });

    arena.querySelectorAll('.rhythm-pad').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.dataset.rnum);
        if (picked === expected) {
          r.combo++;
          if (r.combo > r.bestCombo) r.bestCombo = r.combo;
          Audio.playHop(r.idx);
          Audio.speak(String(picked));
          Particles.burstAtElement(btn, 22, `x${r.combo} 🔥`);
          State.recordAttempt({ skill: 'rhythm', step, targetNumber: expected, correct: true, responseMs: Date.now() - lastPromptTime });
          lastPromptTime = Date.now();
          r.idx++;
          if (r.idx >= r.seq.length) {
            r.done = true;
            Audio.stopRhythmBeat();
            State.addStars(4, '');
            renderRhythm();
            window.RitmikApp.showTrophyVictory('STADYUM ŞAMPİYONU!', `En yüksek kombo: x${r.bestCombo} 🔥`, () => {
              if (mode === 'rhythm') startRhythm();
            });
          } else {
            renderRhythm();
          }
        } else {
          r.combo = 0;
          Audio.playWrong();
          btn.classList.add('wrong-shake');
          setTimeout(() => btn.classList.remove('wrong-shake'), 420);
          State.recordAttempt({ skill: 'rhythm', step, targetNumber: expected, correct: false });
          const rightBtn = arena.querySelector(`.rhythm-pad[data-rnum="${expected}"]`);
          if (rightBtn) rightBtn.classList.add('target-glow');
        }
      });
    });
  }

  return { init, enter, leave, setMode };
})();
