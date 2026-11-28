/* =========================================================
   Zıpzıp & Kova — Canvas Particle, Confetti & Floating Text Engine
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.Particles = (function () {
  let canvas = null;
  let ctx = null;
  let particles = [];
  let floats = [];
  let ripples = [];
  let rafId = null;

  const COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#FF8FB1', '#A66CFF', '#FFA931'];

  function init() {
    canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function burst(x, y, count = 18, palette = COLORS) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 2.5 + Math.random() * 5.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 5 + Math.random() * 6,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.018 + Math.random() * 0.015,
        gravity: 0.16,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        shape: Math.random() > 0.4 ? 'star' : 'circle'
      });
    }
  }

  function confetti(count = 75) {
    const w = window.innerWidth;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 4.5,
        size: 7 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1,
        decay: 0.007 + Math.random() * 0.005,
        gravity: 0.06,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        shape: 'rect'
      });
    }
  }

  function ripple(x, y, color = 'rgba(255, 255, 255, 0.85)', maxR = 65) {
    ripples.push({ x, y, r: 10, maxR, color, life: 1 });
  }

  function floatText(x, y, text, color = '#FFD93D') {
    floats.push({
      x,
      y,
      text,
      color,
      life: 1,
      vy: -1.6
    });
  }

  function burstAtElement(el, count = 20, label = '') {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    burst(cx, cy, count);
    ripple(cx, cy);
    if (label) floatText(cx, cy - 18, label);
  }

  function drawStar(c, cx, cy, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / 5;
    c.beginPath();
    c.moveTo(cx, cy - outerR);
    for (let i = 0; i < 5; i++) {
      c.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      c.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    c.closePath();
    c.fill();
  }

  function loop() {
    rafId = requestAnimationFrame(loop);
    if (!ctx) return;

    if (particles.length === 0 && floats.length === 0 && ripples.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * 0.14;
      rp.life -= 0.032;
      if (rp.life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = rp.life * 0.85;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0 || p.y > canvas.height + 50) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else if (p.shape === 'star') {
        drawStar(ctx, 0, 0, p.size, p.size * 0.45);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating labels
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.y += f.vy;
      f.life -= 0.02;
      if (f.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
      ctx.font = '800 28px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(20, 35, 50, 0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  return {
    init,
    burst,
    confetti,
    ripple,
    floatText,
    burstAtElement
  };
})();
