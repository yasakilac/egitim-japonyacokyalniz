/* =========================================================
   Ritmik Sayma (Futbol) — Persistent State & Coach Analytics
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.State = (function () {
  const STORAGE_KEY = 'ritmik_futbol_v1';

  function createFresh() {
    return {
      stars: 0,
      badges: [],
      skills: {
        explore: { ok: 0, fail: 0 },
        impostor: { ok: 0, fail: 0 },
        rescue: { ok: 0, fail: 0 },
        chest: { ok: 0, fail: 0 },
        rhythm: { ok: 0, fail: 0 },
        bucketGuess: { ok: 0, fail: 0 }
      },
      byStep: {},
      struggles: {},
      responseTimes: [],
      workshopCompleted: 0,
      lastPlayed: Date.now()
    };
  }

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createFresh();
      const parsed = JSON.parse(raw);
      return Object.assign(createFresh(), parsed, {
        skills: Object.assign(createFresh().skills, parsed.skills || {})
      });
    } catch (e) {
      return createFresh();
    }
  }

  function save() {
    data.lastPlayed = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function resetAll() {
    data = createFresh();
    save();
    updateHud();
  }

  function addStars(amount, reason = '') {
    data.stars += amount;
    checkBadges();
    save();
    updateHud();
    if (reason) showToast('⚽ GOOOOL! +' + amount, reason, '🏆');
  }

  function recordAttempt({ skill, step, targetNumber, correct, responseMs }) {
    if (skill && data.skills[skill]) {
      if (correct) data.skills[skill].ok++;
      else data.skills[skill].fail++;
    }
    if (step) {
      const key = String(step);
      if (!data.byStep[key]) data.byStep[key] = { ok: 0, fail: 0, maxReached: 0 };
      if (correct) {
        data.byStep[key].ok++;
        if (targetNumber && targetNumber > data.byStep[key].maxReached) {
          data.byStep[key].maxReached = targetNumber;
        }
      } else {
        data.byStep[key].fail++;
        if (targetNumber) {
          const sk = `${step}:${targetNumber}`;
          data.struggles[sk] = (data.struggles[sk] || 0) + 1;
        }
      }
    }
    if (correct && typeof responseMs === 'number' && responseMs > 150 && responseMs < 30000) {
      data.responseTimes.push(responseMs);
      if (data.responseTimes.length > 40) data.responseTimes.shift();
    }
    checkBadges();
    save();
  }

  function recordWorkshopWin() {
    data.workshopCompleted++;
    checkBadges();
    save();
  }

  function getAdaptiveStruggleTarget(step, maxVal) {
    const candidates = [];
    Object.keys(data.struggles).forEach((k) => {
      const [s, num] = k.split(':').map(Number);
      if (s === step && num <= maxVal && num >= step * 2) {
        candidates.push({ num, weight: data.struggles[k] });
      }
    });
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.weight - a.weight);
    return candidates[0].num;
  }

  const BADGE_DEFS = [
    { id: 'first_goal', icon: '⚽', title: 'İlk Gol', check: (d) => d.stars >= 3 },
    { id: 'pass_hunter', icon: '🟨', title: 'Hatalı Pas Avcısı', check: (d) => d.skills.impostor.ok >= 2 },
    { id: 'midfield', icon: '🥅', title: 'Orta Saha Yıldızı', check: (d) => d.skills.rescue.ok >= 3 },
    { id: 'trophy_lift', icon: '🏆', title: 'Altın Kupa', check: (d) => d.skills.chest.ok >= 2 },
    { id: 'stadium_dj', icon: '🥁', title: 'Tribün Şefi', check: (d) => d.skills.rhythm.ok >= 5 },
    { id: 'ball_boss', icon: '🪣', title: 'Top Ustası', check: (d) => d.workshopCompleted >= 2 },
    { id: 'hidden_ace', icon: '🧠', title: 'Gizli Skor Dehası', check: (d) => d.skills.bucketGuess.ok >= 2 },
    { id: 'legend7', icon: '7️⃣', title: '7 Numara Efsane', check: (d) => d.stars >= 30 }
  ];

  function checkBadges() {
    BADGE_DEFS.forEach((b) => {
      if (!data.badges.includes(b.id) && b.check(data)) {
        data.badges.push(b.id);
        showToast(`${b.icon} ${b.title}!`, 'Şampiyon gibi oynuyorsun!', '🏆');
      }
    });
  }

  function updateHud() {
    const el = document.getElementById('hud-stars');
    if (el) el.textContent = data.stars;
  }

  let toastTimer = null;
  function showToast(title, msg, emoji = '⚽') {
    const el = document.getElementById('celebration-toast');
    if (!el) return;
    document.getElementById('celeb-emoji').textContent = emoji;
    document.getElementById('celeb-title').textContent = title;
    document.getElementById('celeb-msg').textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2500);
  }

  function pct(ok, fail) {
    const total = ok + fail;
    if (total === 0) return null;
    return Math.round((ok / total) * 100);
  }

  const STEP_LABELS = {
    1: "1'er", 2: "2'şer", 3: "3'er", 4: "4'er", 5: "5'er",
    6: "6'şar", 7: "7'şer", 8: "8'er", 9: "9'ar", 10: "10'ar"
  };

  function stepLabel(n) {
    return STEP_LABELS[Number(n)] || `${n}'er`;
  }

  function renderAnalyticsHTML() {
    const skillRows = [
      { key: 'explore', icon: '⚽', name: 'Antrenman (Baştan Ritmik Pas)' },
      { key: 'impostor', icon: '🟨', name: 'Hatalı Pas Avı (Örüntüyü Görme)' },
      { key: 'rescue', icon: '🥅', name: 'Orta Saha (Ortadan Başlama & Geri)' },
      { key: 'chest', icon: '🏆', name: 'Altın Kupa (Kuralı Keşfetme)' },
      { key: 'rhythm', icon: '🎆', name: 'Stadyum Ritim (Akıcılık & Hız)' },
      { key: 'bucketGuess', icon: '🪣', name: 'Top Atölyesi — Gizli Sayı Tahmini' }
    ];

    const avgMs = data.responseTimes.length
      ? (data.responseTimes.reduce((a, b) => a + b, 0) / data.responseTimes.length / 1000).toFixed(1)
      : '—';

    const notes = [];
    const expPct = pct(data.skills.explore.ok, data.skills.explore.fail);
    const midPct = pct(data.skills.rescue.ok, data.skills.rescue.fail);
    const impPct = pct(data.skills.impostor.ok, data.skills.impostor.fail);
    const bktPct = pct(data.skills.bucketGuess.ok, data.skills.bucketGuess.fail);

    if (expPct !== null && midPct !== null && expPct >= 80 && midPct < 70) {
      notes.push('💡 Baştan saymada çok iyi (%' + expPct + '), ancak <strong>ortadan başlama / geri saymada</strong> (%' + midPct + ') pratik faydalı olur. "Orta Saha" oyunu önerilir.');
    }
    if (impPct !== null && impPct >= 80) {
      notes.push('🌟 Hatalı pası yakalamada çok başarılı (%' + impPct + ') — örüntüyü ezberlemeden kavrıyor!');
    }
    if (bktPct !== null && bktPct >= 75) {
      notes.push('🥅 Top Atölyesi gizli sayı tahmininde harika (%' + bktPct + ') — ritmik gruplamayı zihinde tutabiliyor!');
    }

    const struggleEntries = Object.entries(data.struggles).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (struggleEntries.length > 0) {
      const list = struggleEntries
        .map(([k, count]) => {
          const [s, n] = k.split(':');
          return `<span class="struggle-pill">${stepLabel(s)} saymada <b>${n}</b> (${count} kez)</span>`;
        })
        .join(' ');
      notes.push(`🎯 <strong>Tekrar Edilecek Noktalar:</strong> ${list}`);
    }

    if (notes.length === 0) {
      notes.push('⚽ Henüz yeterli maç verisi yok. Birkaç tur oynadığında burada otomatik pedagojik analiz belirecek!');
    }

    const stepCards = Object.keys(data.byStep).length
      ? Object.entries(data.byStep)
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([s, info]) => {
            const p = pct(info.ok, info.fail) ?? 0;
            return `<div class="stat-step-card">
              <div class="stat-step-num">${stepLabel(s)}</div>
              <div class="stat-step-pct">%${p}</div>
              <div class="stat-step-sub">En yüksek: ${info.maxReached || '-'}</div>
            </div>`;
          })
          .join('')
      : '<p class="muted-text">Henüz ritmik sayma kaydı yok.</p>';

    return `
      <div class="analytics-summary-grid">
        <div class="sum-card"><span class="sum-val">⚽ ${data.stars}</span><span class="sum-lbl">Gol Puanı</span></div>
        <div class="sum-card"><span class="sum-val">🏆 ${data.badges.length}/${BADGE_DEFS.length}</span><span class="sum-lbl">Kupa &amp; Rozet</span></div>
        <div class="sum-card"><span class="sum-val">⚡ ${avgMs} sn</span><span class="sum-lbl">Ort. Tepki</span></div>
        <div class="sum-card"><span class="sum-val">🥅 ${data.workshopCompleted}</span><span class="sum-lbl">Atölye Turu</span></div>
      </div>

      <div class="analytics-section">
        <h3>🧠 Antrenör Gözlemi</h3>
        <div class="diagnosis-box">${notes.map((n) => `<p>${n}</p>`).join('')}</div>
      </div>

      <div class="analytics-section">
        <h3>🎯 6 Boyutlu Beceri Profili</h3>
        <div class="skill-bars">
          ${skillRows
            .map((r) => {
              const s = data.skills[r.key];
              const p = pct(s.ok, s.fail);
              const barW = p === null ? 0 : p;
              const label = p === null ? 'Henüz denenmedi' : `%${p} (${s.ok}/${s.ok + s.fail})`;
              return `<div class="skill-row">
                <div class="skill-meta"><span>${r.icon} ${r.name}</span><strong>${label}</strong></div>
                <div class="skill-track"><div class="skill-fill" style="width:${barW}%"></div></div>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="analytics-section">
        <h3>🔢 Ritmik Sayma Basamakları</h3>
        <div class="stat-steps-grid">${stepCards}</div>
      </div>
    `;
  }

  return {
    getData: () => data,
    addStars,
    recordAttempt,
    recordWorkshopWin,
    getAdaptiveStruggleTarget,
    updateHud,
    showToast,
    renderAnalyticsHTML,
    resetAll
  };
})();
