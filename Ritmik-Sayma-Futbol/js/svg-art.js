/* =========================================================
   Ritmik Sayma (Futbol) — High-Craft Realistic 3D Football & Sports SVG Art
   ========================================================= */
window.RitmikApp = window.RitmikApp || {};

window.RitmikApp.Art = (function () {
  const ITEMS = [
    { id: 'ball', name: 'Futbol Topu', plural: 'toplar', emoji: '⚽' },
    { id: 'goldball', name: 'Altın Top', plural: 'altın toplar', emoji: '🥇' },
    { id: 'jersey', name: '7 Forma', plural: 'formalar', emoji: '🎽' },
    { id: 'boot', name: 'Krampon', plural: 'kramponlar', emoji: '👟' },
    { id: 'trophy', name: 'Kupa', plural: 'kupalar', emoji: '🏆' },
    { id: 'glove', name: 'Eldiven', plural: 'eldivenler', emoji: '🧤' }
  ];

  const BUCKET_LABELS = {
    1: "1'lik", 2: "2'lik", 3: "3'lük", 4: "4'lük", 5: "5'lik",
    6: "6'lık", 7: "7'lik", 8: "8'lik", 9: "9'luk", 10: "10'luk"
  };

  const BASKET_LABELS = {
    10: "10'luk", 12: "12'lik", 15: "15'lik", 16: "16'lık", 20: "20'lik",
    24: "24'lük", 30: "30'luk", 40: "40'lık", 50: "50'lik", 60: "60'lık", 100: "100'lük"
  };

  function bucketLabel(cap) {
    return BUCKET_LABELS[cap] || `${cap}'lik`;
  }

  function basketLabel(qty) {
    return BASKET_LABELS[qty] || `${qty}'lik`;
  }

  const BUCKET_COLORS = {
    1: { main: '#E63946', dark: '#A4161A', light: '#FF758F', rim: '#FFD93D' },
    2: { main: '#1D6FE2', dark: '#0E4499', light: '#66A7FF', rim: '#FFD93D' },
    3: { main: '#2B9348', dark: '#16602A', light: '#70E000', rim: '#FFF3B0' },
    4: { main: '#FB8500', dark: '#B85B00', light: '#FFB703', rim: '#FFF3B0' },
    5: { main: '#7209B7', dark: '#480CA8', light: '#B565FF', rim: '#FFD93D' },
    6: { main: '#D90429', dark: '#8D0801', light: '#FF4D6D', rim: '#FFFFFF' },
    7: { main: '#F4B400', dark: '#B57B00', light: '#FFE066', rim: '#E63946' },
    8: { main: '#0096C7', dark: '#005F73', light: '#48CAE4', rim: '#FFD93D' },
    9: { main: '#3A5A40', dark: '#233827', light: '#588157', rim: '#FFD93D' },
    10: { main: '#2B2D42', dark: '#141521', light: '#6B709E', rim: '#FFD93D' }
  };

  let svgUid = 0;

  function itemSVG(type, size = 36, variant = 0) {
    svgUid++;
    const uid = `s${svgUid}_${variant}`;

    switch (type) {
      case 'ball':
        // Authentic 3D-shaded Telstar Championship Soccer Ball with curved outer pentagons & stitched seams!
        return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" class="item-svg">
          <defs>
            <clipPath id="clip_${uid}">
              <circle cx="32" cy="32" r="28"/>
            </clipPath>
            <radialGradient id="sphere_${uid}" cx="34%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="58%" stop-color="#F1F5F9"/>
              <stop offset="86%" stop-color="#CBD5E1"/>
              <stop offset="100%" stop-color="#94A3B8"/>
            </radialGradient>
            <radialGradient id="shade_${uid}" cx="35%" cy="25%" r="72%">
              <stop offset="0%" stop-color="rgba(255,255,255,0.45)"/>
              <stop offset="60%" stop-color="rgba(255,255,255,0)"/>
              <stop offset="100%" stop-color="rgba(15,23,42,0.34)"/>
            </radialGradient>
          </defs>
          <!-- Soft ground shadow -->
          <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="rgba(0,0,0,0.22)"/>
          <!-- Base white 3D sphere -->
          <circle cx="32" cy="32" r="28" fill="url(#sphere_${uid})"/>
          <!-- Panel seams + authentic curved pentagons clipped to sphere -->
          <g clip-path="url(#clip_${uid})">
            <!-- Subtle hexagonal leather seams -->
            <path d="M32 21 L32 8 M42 29 L55 24 M38 41 L47 53 M26 41 L17 53 M22 29 L9 24" stroke="#64748B" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M23 11 L32 8 L41 11 M53 16 L55 24 L52 34 M52 46 L47 53 L37 56 M27 56 L17 53 L12 46 M12 34 L9 24 L11 16" fill="none" stroke="#94A3B8" stroke-width="1.4"/>
            <!-- Center classic black pentagon -->
            <polygon points="32,20.5 42.5,28.2 38.5,40.8 25.5,40.8 21.5,28.2" fill="#1E293B" stroke="#0F172A" stroke-width="1.2" stroke-linejoin="round"/>
            <!-- 5 outer curved edge pentagons -->
            <polygon points="23,2 41,2 37,10 27,10" fill="#1E293B"/>
            <polygon points="56,14 63,28 54,32 49,21" fill="#1E293B"/>
            <polygon points="55,48 44,61 38,53 47,45" fill="#1E293B"/>
            <polygon points="9,48 20,61 26,53 17,45" fill="#1E293B"/>
            <polygon points="8,14 1,28 10,32 15,21" fill="#1E293B"/>
            <!-- Spherical 3D shading overlay -->
            <circle cx="32" cy="32" r="28" fill="url(#shade_${uid})"/>
            <!-- Crisp specular shine -->
            <ellipse cx="22" cy="18" rx="8" ry="4.5" transform="rotate(-30 22 18)" fill="rgba(255,255,255,0.68)"/>
          </g>
          <circle cx="32" cy="32" r="28" fill="none" stroke="#1E293B" stroke-width="2.2"/>
        </svg>`;

      case 'goldball':
        return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" class="item-svg">
          <defs>
            <clipPath id="clip_${uid}"><circle cx="32" cy="32" r="28"/></clipPath>
            <radialGradient id="gold_${uid}" cx="32%" cy="26%" r="72%">
              <stop offset="0%" stop-color="#FFFBEB"/>
              <stop offset="35%" stop-color="#FDE047"/>
              <stop offset="76%" stop-color="#EAB308"/>
              <stop offset="100%" stop-color="#92400E"/>
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="59" rx="18" ry="3.5" fill="rgba(0,0,0,0.22)"/>
          <circle cx="32" cy="32" r="28" fill="url(#gold_${uid})"/>
          <g clip-path="url(#clip_${uid})">
            <path d="M32 21 L32 8 M42 29 L55 24 M38 41 L47 53 M26 41 L17 53 M22 29 L9 24" stroke="#92400E" stroke-width="1.8" opacity="0.65"/>
            <polygon points="32,20.5 42.5,28.2 38.5,40.8 25.5,40.8 21.5,28.2" fill="#B45309" opacity="0.65"/>
            <polygon points="23,2 41,2 37,10 27,10" fill="#B45309" opacity="0.55"/>
            <polygon points="56,14 63,28 54,32 49,21" fill="#B45309" opacity="0.55"/>
            <polygon points="8,14 1,28 10,32 15,21" fill="#B45309" opacity="0.55"/>
            <ellipse cx="22" cy="18" rx="9" ry="5" transform="rotate(-28 22 18)" fill="rgba(255,255,255,0.72)"/>
          </g>
          <circle cx="32" cy="32" r="28" fill="none" stroke="#854D0E" stroke-width="2.2"/>
        </svg>`;

      case 'jersey':
        return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="item-svg">
          <path d="M12 6 L4 14 L8 20 L12 17 L12 35 L28 35 L28 17 L32 20 L36 14 L28 6 L24 9 Q20 12 16 9 Z" fill="#E63946" stroke="#780000" stroke-width="2" stroke-linejoin="round"/>
          <text x="20" y="28" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="16" fill="#FFD93D">7</text>
        </svg>`;

      case 'boot':
        return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="item-svg">
          <path d="M6 25 L6 15 L15 15 L21 21 L33 23 C36 24, 36 29, 33 30 L7 30 C5.5 30, 5 28, 6 25 Z" fill="#FFD43B" stroke="#8C4A00" stroke-width="2" stroke-linejoin="round"/>
          <path d="M12 22 L20 26" stroke="#E63946" stroke-width="3" stroke-linecap="round"/>
          <circle cx="10" cy="32.5" r="2" fill="#1D2D44"/>
          <circle cx="18" cy="32.5" r="2" fill="#1D2D44"/>
          <circle cx="28" cy="32.5" r="2" fill="#1D2D44"/>
        </svg>`;

      case 'trophy':
        return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="item-svg">
          <path d="M11 7 L29 7 L27 20 C26 25, 14 25, 13 20 Z" fill="#FFD43B" stroke="#9C5600" stroke-width="2"/>
          <path d="M11 10 C6 10, 6 18, 12 18 M29 10 C34 10, 34 18, 28 18" fill="none" stroke="#E69A00" stroke-width="2.5"/>
          <rect x="17" y="24" width="6" height="6" fill="#E69A00"/>
          <rect x="12" y="30" width="16" height="5" rx="2" fill="#78350F"/>
          <ellipse cx="17" cy="13" rx="2" ry="4" fill="rgba(255,255,255,0.55)"/>
        </svg>`;

      case 'glove':
        return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="item-svg">
          <path d="M11 33 L11 19 C11 16, 13 10, 15 10 C17 10, 17 16, 17 16 L17 7 C17 5, 20 5, 20 7 L20 15 L21 6 C21 4, 24 4, 24 6 L24 15 L26 8 C26 6, 29 7, 29 9 L28 21 L32 18 C34 17, 36 19, 34 22 L28 33 Z" fill="#4CC9F0" stroke="#1D3557" stroke-width="2" stroke-linejoin="round"/>
          <rect x="11" y="29" width="17" height="6" rx="2" fill="#1D3557"/>
        </svg>`;

      default:
        return '';
    }
  }

  function bucketSVG(capacity, filledCount = 0, itemType = 'ball', size = 132) {
    const col = BUCKET_COLORS[capacity] || BUCKET_COLORS[2];
    const itemsInside = [];
    const showN = Math.min(filledCount, 10);
    for (let i = 0; i < showN; i++) {
      const row = i < 5 ? 0 : 1;
      const colIdx = i % 5;
      const rowCount = row === 0 ? Math.min(showN, 5) : showN - 5;
      const x = 60 + (colIdx - (rowCount - 1) / 2) * 14;
      const y = 39 - row * 11;
      itemsInside.push(`<g transform="translate(${x - 10}, ${y - 10}) scale(0.5)">${itemSVG(itemType, 40, i)}</g>`);
    }

    return `<svg width="${size}" height="${size}" viewBox="0 0 120 120" class="bucket-svg">
      <path d="M24 44 C24 10, 96 10, 96 44" fill="none" stroke="#1D3557" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M24 44 C24 10, 96 10, 96 44" fill="none" stroke="#FFD93D" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="60" cy="44" rx="40" ry="11" fill="${col.dark}" stroke="#1D3557" stroke-width="2.5"/>
      <g class="bucket-contents">${itemsInside.join('')}</g>
      <path d="M21 45 L32 103 C34 111, 86 111, 88 103 L99 45 C90 54, 30 54, 21 45 Z" fill="${col.main}" stroke="#1D3557" stroke-width="3" stroke-linejoin="round"/>
      <path d="M31 54 L39 98" stroke="${col.light}" stroke-width="7" stroke-linecap="round" opacity="0.5"/>
      <path d="M89 54 L81 98" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.3"/>
      <path d="M20 44 C30 55, 90 55, 100 44" fill="none" stroke="${col.rim}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M20 44 C30 55, 90 55, 100 44" fill="none" stroke="#1D3557" stroke-width="2" stroke-linecap="round"/>
      <circle cx="60" cy="78" r="19" fill="#FFFFFF" stroke="#1D3557" stroke-width="3"/>
      <text x="60" y="85" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="22" fill="${col.dark}">${capacity}</text>
      ${filledCount > 0 ? `<circle cx="96" cy="24" r="5" fill="#FFD93D"/><circle cx="24" cy="22" r="3.5" fill="#FFF3B0"/>` : ''}
    </svg>`;
  }

  function babyFrogSVG(size = 64) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 80 80">
      <rect x="8" y="16" width="64" height="44" rx="6" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" stroke-width="4.5"/>
      <path d="M10 26 L70 50 M10 38 L58 58 M24 18 L70 36 M70 26 L10 50 M70 38 L22 58 M56 18 L10 36" stroke="rgba(255,255,255,0.45)" stroke-width="1.5"/>
      <g transform="translate(26,31) scale(0.45)">${itemSVG('ball', 64, 1)}</g>
    </svg>`;
  }

  return {
    ITEMS,
    BUCKET_COLORS,
    bucketLabel,
    basketLabel,
    itemSVG,
    bucketSVG,
    babyFrogSVG
  };
})();
