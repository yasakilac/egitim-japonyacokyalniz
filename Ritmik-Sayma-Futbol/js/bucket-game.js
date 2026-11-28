/* =========================================================
   Ritmik Sayma (Futbol) — World 2: Top & Kova Atölyesi (v2)
   - Translucent mesh Football Training Ball Cart (Right) & Goal-Net Collector Basket (Left)
   - Bottom-Left: 🪣 Kova Seç (1'lik..10'luk)
   - Bottom-Right: 🧺 Sepet Seç (10'luk..100'lük)
   - Quick One-Click 🙈 Gizle / 👀 Göster toggle right on the counter!
   - Rock-solid drop hit-detection (entire left side drops cleanly — bucket NEVER gets stuck!)
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.BucketGame = (function () {
  const { Audio, Particles, State, Art } = window.RitmikApp;

  const BASKET_SIZES = [10, 12, 15, 16, 20, 24, 30, 40, 50, 60, 100];

  const AUTO_LEVELS = [
    { qty: 10, suggestedBucket: 2, item: 'ball' },
    { qty: 12, suggestedBucket: 2, item: 'goldball' },
    { qty: 15, suggestedBucket: 3, item: 'jersey' },
    { qty: 16, suggestedBucket: 4, item: 'boot' },
    { qty: 20, suggestedBucket: 5, item: 'trophy' },
    { qty: 24, suggestedBucket: 4, item: 'ball' },
    { qty: 30, suggestedBucket: 5, item: 'goldball' },
    { qty: 40, suggestedBucket: 10, item: 'jersey' },
    { qty: 60, suggestedBucket: 10, item: 'ball' },
    { qty: 100, suggestedBucket: 10, item: 'trophy' }
  ];

  let wsMode = 'discover'; // 'discover' | 'game' (left basket hidden count!)
  let hideRightCount = true; // RIGHT basket count starts HIDDEN by default!
  let sourceMode = 'auto';
  let autoLevelIdx = 0;
  let customQty = 20;

  let itemType = 'ball';
  let bucketCap = 2;

  let initialQty = 20;
  let remainingQty = 20;
  let bucketLoaded = 0;
  let pouredGroups = [];
  let pouredTotal = 0;
  let roundSolved = false;
  let isVerifying = false;

  let guessDigits = '';
  let guessStartTime = Date.now();

  // Sticky cursor-held bucket state!
  let holdingBucket = false;
  let lastTouchScoopMs = 0;
  let hintTimer = null;

  function init() {
    // Bottom-Left Bucket Selector
    const bucketTrigger = document.getElementById('btn-ws-bucket-menu');
    const bucketPanel = document.getElementById('ws-bucket-panel');
    bucketTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      closeBasketMenu();
      const willOpen = bucketPanel.classList.contains('hidden');
      bucketPanel.classList.toggle('hidden', !willOpen);
      bucketTrigger.classList.toggle('open', willOpen);
    });

    // Bottom-Right Basket Total Selector (20'lik Sepet, 30'luk Sepet...)
    const basketTrigger = document.getElementById('btn-ws-basket-menu');
    const basketPanel = document.getElementById('ws-basket-size-panel');
    basketTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      closeBucketMenu();
      const willOpen = basketPanel.classList.contains('hidden');
      basketPanel.classList.toggle('hidden', !willOpen);
      basketTrigger.classList.toggle('open', willOpen);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#ws-bucket-dropup')) closeBucketMenu();
      if (!e.target.closest('#ws-basket-dropup')) closeBasketMenu();
    });

    // One-Click Quick Hide / Show Number Button on LEFT basket
    document.getElementById('btn-ws-quick-hide').addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      wsMode = wsMode === 'discover' ? 'game' : 'discover';
      syncModeButtons();
      renderSupplyCrate();
      renderLeftCrate();
      if (remainingQty === 0 && bucketLoaded === 0 && wsMode === 'game' && !roundSolved) {
        document.getElementById('btn-ws-open-guess').classList.remove('hidden');
      }
      showHint(wsMode === 'game' ? '🙈 Sol sayaç gizlendi! Kendin say!' : '👀 Sol sayaç görünür!');
    });

    // One-Click Quick Hide / Show Number Button on RIGHT basket (starts hidden!)
    document.getElementById('btn-ws-right-hide').addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.playClick();
      hideRightCount = !hideRightCount;
      syncModeButtons();
      renderSupplyCrate();
      showHint(hideRightCount ? '🙈 Sağ sepet sayısı gizlendi!' : '👀 Sağ sepet sayısı açıldı!');
    });

    // Settings Popover: Stage 1 / Stage 2
    document.querySelectorAll('#ws-settings-popover [data-wsmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        wsMode = btn.dataset.wsmode;
        syncModeButtons();
        startRound();
      });
    });

    const qtyInput = document.getElementById('teacher-count-input');
    document.getElementById('qty-minus').addEventListener('click', () => {
      Audio.playClick();
      sourceMode = 'custom';
      customQty = Math.max(2, (Number(qtyInput.value) || 20) - 2);
      qtyInput.value = customQty;
      syncSettingsUI();
      startRound();
    });

    document.getElementById('qty-plus').addEventListener('click', () => {
      Audio.playClick();
      sourceMode = 'custom';
      customQty = Math.min(100, (Number(qtyInput.value) || 20) + 2);
      qtyInput.value = customQty;
      syncSettingsUI();
      startRound();
    });

    document.getElementById('btn-apply-qty').addEventListener('click', () => {
      Audio.playClick();
      sourceMode = 'custom';
      customQty = Math.max(2, Math.min(100, Number(qtyInput.value) || 20));
      qtyInput.value = customQty;
      syncSettingsUI();
      startRound();
    });

    document.getElementById('btn-ws-auto').addEventListener('click', () => {
      Audio.playClick();
      sourceMode = 'auto';
      syncSettingsUI();
      startRound();
    });

    document.getElementById('btn-ws-reset').addEventListener('click', () => {
      Audio.playClick();
      closeMenus();
      startRound();
    });

    document.getElementById('btn-ws-open-guess').addEventListener('click', () => {
      Audio.playClick();
      openGuessModal();
    });

    document.getElementById('btn-ws-next-level').addEventListener('click', () => {
      Audio.playClick();
      if (sourceMode === 'auto') {
        autoLevelIdx = (autoLevelIdx + 1) % AUTO_LEVELS.length;
      } else {
        customQty = Math.min(100, customQty + bucketCap);
        qtyInput.value = customQty;
      }
      startRound();
    });

    // Clicking right basket while holding empty/partially filled bucket tops it up (touch-friendly fallback!)
    document.getElementById('ws-supply-zone').addEventListener('click', (e) => {
      if (isVerifying || roundSolved) return;
      if (e.target.closest('.quick-hide-btn')) return;
      if (!holdingBucket) {
        pickUpBucket(e.clientX, e.clientY);
      }
      if (bucketLoaded < bucketCap && remainingQty > 0) {
        scoopOneBall(e.target.closest('.pile-item-node'));
      } else if (bucketLoaded >= bucketCap) {
        showHint('Kova doldu! Soldaki sepetin içine tıkla ve boşalt ⬅️');
      }
    });

    // Clicking LEFT goal basket pours the bucket and KEEPS the empty bucket on the mouse!
    document.getElementById('ws-drop-zone').addEventListener('click', (e) => {
      if (isVerifying || roundSolved) return;
      if (e.target.closest('.quick-hide-btn')) return;
      if (bucketLoaded > 0) {
        if (bucketLoaded < bucketCap && remainingQty > 0) {
          showHint(`Kovada ${bucketLoaded}/${bucketCap} var! Önce ${bucketCap} taneye tamamla ⚽`);
          Audio.playWrong();
          return;
        }
        pourIntoDropZone(holdingBucket);
      } else if (remainingQty > 0) {
        showHint('Kova boş! Sağdaki toplara daldırıp doldur ➡️');
      }
    });

    renderItemPicker();
    renderBasketSizeMenu();
    setupCursorBucket();
    setupGuessModal();
  }

  function closeBucketMenu() {
    document.getElementById('ws-bucket-panel').classList.add('hidden');
    document.getElementById('btn-ws-bucket-menu').classList.remove('open');
  }

  function closeBasketMenu() {
    document.getElementById('ws-basket-size-panel').classList.add('hidden');
    document.getElementById('btn-ws-basket-menu').classList.remove('open');
  }

  function closeMenus() {
    document.getElementById('ws-settings-popover').classList.add('hidden');
    document.getElementById('btn-settings').classList.remove('open');
    closeBucketMenu();
    closeBasketMenu();
  }

  function syncModeButtons() {
    document.querySelectorAll('#ws-settings-popover [data-wsmode]').forEach((b) =>
      b.classList.toggle('active', b.dataset.wsmode === wsMode)
    );
    const qBtn = document.getElementById('btn-ws-quick-hide');
    if (qBtn) {
      qBtn.textContent = wsMode === 'game' ? '👀' : '🙈';
      qBtn.classList.toggle('hidden-active', wsMode === 'game');
    }
    const rBtn = document.getElementById('btn-ws-right-hide');
    if (rBtn) {
      const rightHidden = hideRightCount || (wsMode === 'game' && !roundSolved);
      rBtn.textContent = rightHidden ? '👀' : '🙈';
      rBtn.classList.toggle('hidden-active', rightHidden);
    }
  }

  function enter() {
    startRound();
  }

  function leave() {
    dropBucketToDock();
    closeMenus();
  }

  function syncSettingsUI() {
    document.getElementById('btn-ws-auto').classList.toggle('active', sourceMode === 'auto');
    document.getElementById('ws-level-badge').textContent = String(autoLevelIdx + 1);
    document.getElementById('ws-qty-readout').textContent = String(initialQty);
    document.getElementById('ws-selected-basket-lbl').textContent = `${Art.basketLabel(initialQty)} Sepet`;
    renderBasketSizeMenu();
  }

  function renderBasketSizeMenu() {
    const panel = document.getElementById('ws-basket-size-panel');
    if (!panel) return;
    panel.innerHTML = BASKET_SIZES.map(
      (q) => `<button class="basket-size-btn ${initialQty === q ? 'active' : ''}" data-bsize="${q}">
        <span>🧺</span>
        <span>${Art.basketLabel(q)}</span>
      </button>`
    ).join('');

    panel.querySelectorAll('.basket-size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        sourceMode = 'custom';
        customQty = Number(btn.dataset.bsize);
        document.getElementById('teacher-count-input').value = customQty;
        closeBasketMenu();
        startRound();
      });
    });
  }

  function renderItemPicker() {
    const wrap = document.getElementById('ws-item-picker');
    wrap.innerHTML = Art.ITEMS.map(
      (it) => `<button class="item-pick-btn ${it.id === itemType ? 'active' : ''}" data-item="${it.id}" title="${it.name}">${it.emoji}</button>`
    ).join('');

    wrap.querySelectorAll('.item-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        itemType = btn.dataset.item;
        wrap.querySelectorAll('.item-pick-btn').forEach((b) =>
          b.classList.toggle('active', b.dataset.item === itemType)
        );
        renderAll();
      });
    });
  }

  function startRound() {
    isVerifying = false;
    roundSolved = false;
    bucketLoaded = 0;
    pouredGroups = [];
    pouredTotal = 0;
    dropBucketToDock();

    document.getElementById('ws-guess-overlay').classList.add('hidden');
    document.getElementById('btn-ws-open-guess').classList.add('hidden');
    document.getElementById('btn-ws-next-level').classList.add('hidden');

    if (sourceMode === 'auto') {
      const lvl = AUTO_LEVELS[autoLevelIdx];
      initialQty = lvl.qty;
      bucketCap = lvl.suggestedBucket;
      itemType = lvl.item;
      document.getElementById('teacher-count-input').value = initialQty;
      renderItemPicker();
    } else {
      initialQty = Math.max(2, Math.min(100, customQty));
    }

    remainingQty = initialQty;
    syncModeButtons();
    syncSettingsUI();
    renderAll();
  }

  function renderAll() {
    renderBucketMenu();
    renderActiveBucket();
    renderSupplyCrate();
    renderLeftCrate();
    updateZoneHighlights();
  }

  function renderBucketMenu() {
    const panel = document.getElementById('ws-bucket-panel');
    const lbl = document.getElementById('ws-selected-bucket-lbl');
    lbl.textContent = `${Art.bucketLabel(bucketCap)} Kova`;

    const needSmaller = bucketLoaded === 0 && remainingQty > 0 && remainingQty < bucketCap;
    const trigger = document.getElementById('btn-ws-bucket-menu');
    trigger.classList.toggle('suggested', needSmaller);

    panel.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      .map((cap) => {
        const isActive = cap === bucketCap;
        const isSuggested = needSmaller && (cap === remainingQty || (remainingQty > 5 && cap === 1));
        return `<button class="shelf-bucket-btn ${isActive ? 'active' : ''} ${isSuggested ? 'suggested' : ''}" data-cap="${cap}">
          ${Art.bucketSVG(cap, 0, itemType, 40)}
          <span>${Art.bucketLabel(cap)}</span>
        </button>`;
      })
      .join('');

    panel.querySelectorAll('.shelf-bucket-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (bucketLoaded > 0) {
          Audio.playWrong();
          showHint('Önce dolu kovayı sol sepete boşalt! ⬅️');
          return;
        }
        bucketCap = Number(btn.dataset.cap);
        Audio.playBucketSelect(bucketCap);
        closeBucketMenu();
        renderAll();
      });
    });
  }

  function renderActiveBucket() {
    const el = document.getElementById('active-bucket');
    el.innerHTML = Art.bucketSVG(bucketCap, bucketLoaded, itemType, 148);
    el.classList.toggle('is-filled', bucketLoaded >= bucketCap);
    syncGhostBucket();
  }

  function syncGhostBucket() {
    const ghost = document.getElementById('drag-ghost-bucket');
    if (!ghost) return;
    if (holdingBucket) {
      ghost.innerHTML = Art.bucketSVG(bucketCap, bucketLoaded, itemType, 126);
      ghost.classList.remove('hidden');
    } else {
      ghost.classList.add('hidden');
      ghost.innerHTML = '';
    }
  }

  function pickUpBucket(x, y) {
    if (isVerifying || roundSolved) return;
    holdingBucket = true;
    const bucketEl = document.getElementById('active-bucket');
    const ghost = document.getElementById('drag-ghost-bucket');
    bucketEl.style.opacity = '0.24';
    if (typeof x === 'number' && typeof y === 'number') {
      ghost.style.left = x + 'px';
      ghost.style.top = y + 'px';
    }
    syncGhostBucket();
    Audio.playBucketSelect(bucketCap);
  }

  function dropBucketToDock() {
    holdingBucket = false;
    const bucketEl = document.getElementById('active-bucket');
    const ghost = document.getElementById('drag-ghost-bucket');
    if (bucketEl) bucketEl.style.opacity = '1';
    if (ghost) {
      ghost.classList.add('hidden');
      ghost.innerHTML = '';
      ghost.style.transform = 'translate(-50%, -50%) scale(1.08)';
    }
  }

  function renderSupplyCrate() {
    const pool = document.getElementById('ws-supply-pool');
    const countEl = document.getElementById('ws-supply-count');
    const hideNum = (hideRightCount || wsMode === 'game') && !roundSolved;

    countEl.textContent = hideNum ? (remainingQty > 0 ? '?' : '0') : String(remainingQty);

    if (remainingQty === 0) {
      pool.innerHTML = `<div style="font-size:2.4rem;">🏆</div>`;
      return;
    }

    const visibleCount = remainingQty <= 28 ? remainingQty : Math.max(16, Math.round((remainingQty / 100) * 32));
    const sz = visibleCount <= 12 ? 38 : visibleCount <= 22 ? 32 : 26;

    let html = '';
    for (let i = 0; i < visibleCount; i++) {
      html += `<span class="pile-item-node" data-ball-idx="${i}">${Art.itemSVG(itemType, sz, i)}</span>`;
    }
    pool.innerHTML = html;

    // Dipping the held bucket onto individual balls scoops them one-by-one until FULL!
    pool.querySelectorAll('.pile-item-node').forEach((ballNode) => {
      ballNode.addEventListener('pointerenter', () => {
        if (!holdingBucket || isVerifying || roundSolved) return;
        const now = Date.now();
        if (now - lastTouchScoopMs < 130) return;
        if (bucketLoaded < bucketCap && remainingQty > 0) {
          lastTouchScoopMs = now;
          scoopOneBall(ballNode);
        }
      });
    });
  }

  function renderLeftCrate(jiggle = false) {
    const pile = document.getElementById('ws-poured-pile');
    const valEl = document.getElementById('ws-counter-value');
    const trailEl = document.getElementById('ws-counter-trail');
    const crateEl = document.getElementById('ws-left-crate');
    const hideNum = wsMode === 'game' && !roundSolved;

    valEl.classList.toggle('mystery', hideNum);
    if (hideNum) {
      valEl.textContent = '?';
      trailEl.textContent = pouredGroups.length ? `${pouredGroups.length} kova` : '';
    } else {
      valEl.textContent = String(pouredTotal);
      const recent = pouredGroups.slice(-6).map((g) => g.cumulative);
      const prefix = pouredGroups.length > 6 ? '… · ' : '';
      trailEl.textContent = recent.length ? prefix + recent.join(' · ') : '';
    }

    if (pouredGroups.length === 0) {
      pile.innerHTML = '';
    } else {
      const maxClusters = 15;
      const startIdx = Math.max(0, pouredGroups.length - maxClusters);
      const shown = pouredGroups.slice(startIdx);
      const sz = shown.length <= 6 ? 25 : shown.length <= 11 ? 21 : 18;

      pile.innerHTML = shown
        .map((grp, localI) => {
          const realIdx = startIdx + localI;
          const showIcons = Math.min(grp.count, 5);
          const icons = Array.from({ length: showIcons }, (_, k) => Art.itemSVG(itemType, sz, realIdx * 2 + k)).join('');
          const extra = grp.count > 5 ? `<span style="color:#FFF3B0;font-family:var(--font-display);font-size:0.75rem;font-weight:700;">+${grp.count - 5}</span>` : '';
          return `<div class="poured-mini-cluster" data-grp-idx="${realIdx}">${icons}${extra}</div>`;
        })
        .join('');
    }

    if (jiggle && crateEl) {
      crateEl.classList.remove('jiggle');
      void crateEl.offsetWidth;
      crateEl.classList.add('jiggle');
    }
  }

  function updateZoneHighlights() {
    const full = bucketLoaded >= bucketCap || (bucketLoaded > 0 && remainingQty === 0);
    document.getElementById('ws-supply-zone').classList.toggle('scoop-highlight', !full && remainingQty > 0);
    document.getElementById('ws-drop-zone').classList.toggle('drop-highlight', full);
  }

  function showHint(msg) {
    const el = document.getElementById('ws-hint-pill');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function animateFlyingItems(fromEl, toEl, count) {
    const layer = document.getElementById('ws-fly-layer');
    if (!layer || !fromEl || !toEl) return;
    const fr = fromEl.getBoundingClientRect();
    const tr = toEl.getBoundingClientRect();
    const sx = fr.left + fr.width / 2;
    const sy = fr.top + fr.height / 2;
    const tx = tr.left + tr.width / 2;
    const ty = tr.top + tr.height / 2;

    const vis = Math.min(count, 6);
    for (let i = 0; i < vis; i++) {
      const node = document.createElement('div');
      node.className = 'flying-item';
      const spreadX = (Math.random() - 0.5) * 44;
      const spreadY = (Math.random() - 0.5) * 30;
      node.style.left = sx + spreadX - 15 + 'px';
      node.style.top = sy + spreadY - 15 + 'px';
      node.innerHTML = Art.itemSVG(itemType, 30, i);
      layer.appendChild(node);

      requestAnimationFrame(() => {
        node.style.transform = `translate(${tx - sx - spreadX}px, ${ty - sy - spreadY}px) scale(0.75)`;
        node.style.opacity = '0.15';
      });
      setTimeout(() => node.remove(), 360);
    }
  }

  // TOUCH-TO-SCOOP: Dipping bucket into balls picks up 1 ball per touch until bucket reaches capacity!
  function scoopOneBall(ballEl = null) {
    if (bucketLoaded >= bucketCap || remainingQty <= 0 || isVerifying || roundSolved) return false;

    // If starting fresh scoop and fewer items remain than bucket capacity, suggest smaller bucket
    if (bucketLoaded === 0 && remainingQty < bucketCap) {
      Audio.playWrong();
      showHint(`Sepette ${remainingQty} kaldı! Sol alttan ${Art.bucketLabel(remainingQty)} veya 1'lik kova seç 🪣`);
      renderBucketMenu();
      return false;
    }

    remainingQty -= 1;
    bucketLoaded += 1;

    Audio.playScoop(1);
    const supplyEl = ballEl || document.getElementById('ws-right-crate');
    const targetEl = holdingBucket ? document.getElementById('drag-ghost-bucket') : document.getElementById('active-bucket');
    animateFlyingItems(supplyEl, targetEl, 1);

    const crateEl = document.getElementById('ws-right-crate');
    if (crateEl) {
      crateEl.classList.remove('jiggle');
      void crateEl.offsetWidth;
      crateEl.classList.add('jiggle');
    }

    if (bucketLoaded >= bucketCap) {
      Particles.burstAtElement(targetEl, 14, `DOLU (${bucketLoaded})! ⬅️`);
      Audio.playBucketSelect(bucketCap);
    }

    renderSupplyCrate();
    renderActiveBucket();
    updateZoneHighlights();
    return true;
  }

  // POUR INTO LEFT BASKET & KEEP EMPTY BUCKET ON MOUSE!
  function pourIntoDropZone(fromGhostPoint = false) {
    if (bucketLoaded <= 0 || isVerifying || roundSolved) return false;

    const amount = bucketLoaded;
    bucketLoaded = 0; // Immediately 0 balls inside!
    pouredTotal += amount;
    pouredGroups.push({ count: amount, cumulative: pouredTotal });

    const activeEl = document.getElementById('active-bucket');
    const ghost = document.getElementById('drag-ghost-bucket');
    const leftCrate = document.getElementById('ws-left-crate');
    const sourceEl = fromGhostPoint ? ghost : activeEl;

    if (fromGhostPoint && ghost) {
      // Tilt the bucket right at the mouse cursor to pour, then return upright EMPTY on the mouse!
      ghost.innerHTML = Art.bucketSVG(bucketCap, 0, itemType, 126);
      ghost.style.transform = 'translate(-50%, -50%) scale(1.14) rotate(-52deg)';
      setTimeout(() => {
        if (holdingBucket) ghost.style.transform = 'translate(-50%, -50%) scale(1.08)';
      }, 280);
    } else {
      activeEl.classList.remove('pouring');
      void activeEl.offsetWidth;
      activeEl.classList.add('pouring');
    }

    animateFlyingItems(sourceEl, leftCrate, amount);
    Audio.playPour(amount, pouredGroups.length - 1);

    const hideNum = wsMode === 'game' && !roundSolved;
    Particles.burstAtElement(leftCrate, 18, hideNum ? `+${amount} ⚽` : `${pouredTotal}! ⚽`);
    if (!hideNum) Audio.speak(String(pouredTotal));

    renderActiveBucket();
    renderLeftCrate(true);
    renderBucketMenu();
    updateZoneHighlights();

    if (remainingQty === 0) {
      dropBucketToDock();
      if (wsMode === 'discover') {
        roundSolved = true;
        State.recordWorkshopWin();
        setTimeout(() => {
          State.addStars(2, '');
          window.RitmikApp.showTrophyVictory('GOOOOL! HARİKA!', `Toplam ${pouredTotal} taneyi ritmik boşalttın!`, () => {
            document.getElementById('btn-ws-next-level').classList.remove('hidden');
          });
        }, 380);
      } else {
        document.getElementById('btn-ws-open-guess').classList.remove('hidden');
        setTimeout(() => openGuessModal(), 480);
      }
    } else if (remainingQty < bucketCap) {
      showHint(`Sepette ${remainingQty} kaldı — daha küçük kova seç 🪣`);
    }
    return true;
  }

  function setupCursorBucket() {
    const bucketEl = document.getElementById('active-bucket');
    const ghost = document.getElementById('drag-ghost-bucket');

    bucketEl.addEventListener('dragstart', (e) => e.preventDefault());

    // Click center bucket to pick it up onto mouse (or put it back down if already holding empty)
    bucketEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isVerifying || roundSolved) return;
      if (!holdingBucket) {
        pickUpBucket(e.clientX, e.clientY);
      } else if (bucketLoaded === 0) {
        dropBucketToDock();
      }
    });

    // Smoothly follow mouse cursor while holding the bucket!
    window.addEventListener('pointermove', (e) => {
      if (!holdingBucket) return;
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
    });

    // ESC puts bucket neatly back on dock
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && holdingBucket && bucketLoaded === 0) {
        dropBucketToDock();
      }
    });
  }

  function setupGuessModal() {
    document.querySelectorAll('#guess-numpad button[data-digit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        if (guessDigits.length < 3) {
          guessDigits += btn.dataset.digit;
          document.getElementById('guess-input-display').textContent = guessDigits;
        }
      });
    });

    document.getElementById('guess-backspace').addEventListener('click', () => {
      Audio.playClick();
      guessDigits = guessDigits.slice(0, -1);
      document.getElementById('guess-input-display').textContent = guessDigits || '?';
    });

    document.getElementById('guess-submit').addEventListener('click', submitGuess);
  }

  function openGuessModal() {
    guessDigits = '';
    guessStartTime = Date.now();
    document.getElementById('guess-input-display').textContent = '?';
    const itemInfo = Art.ITEMS.find((i) => i.id === itemType) || Art.ITEMS[0];
    document.getElementById('guess-title').textContent = `Toplam Kaç ${itemInfo.name}?`;

    const fb = document.getElementById('guess-feedback');
    fb.className = 'guess-feedback hidden';

    const set = new Set([pouredTotal]);
    const stepHint = pouredGroups[0] ? pouredGroups[0].count : 2;
    [-stepHint, stepHint, -1, 1, stepHint * 2, -2].forEach((o) => {
      if (set.size < 4 && pouredTotal + o > 0) set.add(pouredTotal + o);
    });
    const choices = Array.from(set).sort((a, b) => a - b);
    const wrap = document.getElementById('guess-quick-choices');
    wrap.innerHTML = choices.map((c) => `<button class="quick-choice-pill" data-q="${c}">${c}</button>`).join('');
    wrap.querySelectorAll('.quick-choice-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.playClick();
        guessDigits = btn.dataset.q;
        document.getElementById('guess-input-display').textContent = guessDigits;
      });
    });

    document.getElementById('ws-guess-overlay').classList.remove('hidden');
  }

  function submitGuess() {
    const val = Number(guessDigits);
    const fb = document.getElementById('guess-feedback');
    if (!guessDigits || Number.isNaN(val)) {
      Audio.playWrong();
      fb.textContent = 'Bir sayı seç veya yaz ⚽';
      fb.className = 'guess-feedback retry';
      return;
    }

    const primaryStep = pouredGroups[0] ? pouredGroups[0].count : bucketCap;
    const isCorrect = val === pouredTotal;
    State.recordAttempt({
      skill: 'bucketGuess',
      step: primaryStep,
      targetNumber: pouredTotal,
      correct: isCorrect,
      responseMs: Date.now() - guessStartTime
    });

    if (isCorrect) {
      Audio.playFanfare();
      fb.textContent = `⚽ GOOOOL! Birlikte sayalım...`;
      fb.className = 'guess-feedback ok';
      State.recordWorkshopWin();
      State.addStars(4, '');
      setTimeout(() => {
        document.getElementById('ws-guess-overlay').classList.add('hidden');
        runVerification(true);
      }, 750);
    } else {
      Audio.playWrong();
      fb.textContent = `Direkten döndü! Birlikte sayalım ⚽`;
      fb.className = 'guess-feedback retry';
      setTimeout(() => {
        document.getElementById('ws-guess-overlay').classList.add('hidden');
        runVerification(false);
      }, 900);
    }
  }

  function runVerification(wasCorrect) {
    isVerifying = true;
    roundSolved = true;
    document.getElementById('btn-ws-open-guess').classList.add('hidden');

    const valEl = document.getElementById('ws-counter-value');
    const trailEl = document.getElementById('ws-counter-trail');
    valEl.classList.remove('mystery');
    valEl.textContent = '0';
    trailEl.textContent = '';

    const intervalMs = pouredGroups.length > 12 ? 220 : 450;
    let i = 0;
    const timer = setInterval(() => {
      if (i >= pouredGroups.length) {
        clearInterval(timer);
        isVerifying = false;
        renderSupplyCrate();
        if (wasCorrect) {
          window.RitmikApp.showTrophyVictory('MÜKEMMEL TAHMİN!', `Tam ${pouredTotal} tane — Şampiyon gibi saydın!`, () => {
            document.getElementById('btn-ws-next-level').classList.remove('hidden');
          });
        } else {
          document.getElementById('btn-ws-next-level').classList.remove('hidden');
        }
        return;
      }

      const grp = pouredGroups[i];
      document.querySelectorAll('.poured-mini-cluster.verifying').forEach((c) => c.classList.remove('verifying'));
      const cluster = document.querySelector(`.poured-mini-cluster[data-grp-idx="${i}"]`);
      if (cluster) cluster.classList.add('verifying');

      valEl.textContent = String(grp.cumulative);
      const recent = pouredGroups.slice(Math.max(0, i - 5), i + 1).map((g) => g.cumulative);
      trailEl.textContent = recent.join(' · ');

      Audio.playHop(i);
      if (pouredGroups.length <= 12) Audio.speak(String(grp.cumulative));
      i++;
    }, intervalMs);
  }

  return { init, enter, leave };
})();
