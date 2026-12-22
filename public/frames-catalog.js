(function () {
  if (window.FrameCatalog) return;

  function injectFrameAnimStyles() {
    if (typeof document === 'undefined' || document.getElementById('frame-anim-styles')) return;
    const st = document.createElement('style');
    st.id = 'frame-anim-styles';
    st.textContent = `
      @keyframes fcSpinCW { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes fcSpinCCW { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes fcWingL { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(-6deg); } }
      @keyframes fcWingR { 0%,100% { transform: rotate(0deg); } 50% { transform: rotate(6deg); } }
      @keyframes fcCrownFloat { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-2.4px); } }
      @keyframes fcTwinkle { 0%,100% { opacity: 0.35; transform: scale(0.75); } 50% { opacity: 1; transform: scale(1.22); } }
      @keyframes fcAuraRare { 0%,100% { filter: drop-shadow(0 0 2px rgba(56,189,248,0.55)); } 50% { filter: drop-shadow(0 0 6px rgba(96,165,250,0.95)); } }
      @keyframes fcAuraEpic { 0%,100% { filter: drop-shadow(0 0 3px rgba(168,85,247,0.65)); } 50% { filter: drop-shadow(0 0 8px rgba(192,132,252,1)); } }
      @keyframes fcAuraLegend { 0%,100% { filter: drop-shadow(0 0 4px rgba(250,204,21,0.75)); } 50% { filter: drop-shadow(0 0 11px rgba(245,158,11,1)); } }
      @keyframes fcAuraSpecial {
        0%   { filter: drop-shadow(0 0 5px rgba(239,68,68,0.85)) hue-rotate(0deg); }
        50%  { filter: drop-shadow(0 0 12px rgba(250,204,21,1)) hue-rotate(24deg); }
        100% { filter: drop-shadow(0 0 5px rgba(239,68,68,0.85)) hue-rotate(0deg); }
      }
      @keyframes fcAuraHolo {
        0%   { filter: drop-shadow(0 0 6px rgba(56,189,248,0.9)) hue-rotate(0deg); }
        50%  { filter: drop-shadow(0 0 12px rgba(236,72,153,1)) hue-rotate(180deg); }
        100% { filter: drop-shadow(0 0 6px rgba(56,189,248,0.9)) hue-rotate(360deg); }
      }
      .av-svg-overlay { overflow: visible; }
      .av-svg-overlay.fc-tier-rare { animation: fcAuraRare 2.6s ease-in-out infinite; }
      .av-svg-overlay.fc-tier-epic { animation: fcAuraEpic 2.2s ease-in-out infinite; }
      .av-svg-overlay.fc-tier-legendary { animation: fcAuraLegend 2s ease-in-out infinite; }
      .av-svg-overlay.fc-tier-special { animation: fcAuraSpecial 2.2s ease-in-out infinite; }
      .av-svg-overlay.fc-holo { animation: fcAuraHolo 3.6s linear infinite; }
      .fc-spin-cw { transform-box: fill-box; transform-origin: center; animation: fcSpinCW 7s linear infinite; }
      .fc-spin-cw-fast { transform-box: fill-box; transform-origin: center; animation: fcSpinCW 3.8s linear infinite; }
      .fc-spin-ccw { transform-box: fill-box; transform-origin: center; animation: fcSpinCCW 5.5s linear infinite; }
      .fc-wing-l { transform-origin: 32px 66px; animation: fcWingL 2.1s ease-in-out infinite; }
      .fc-wing-r { transform-origin: 88px 66px; animation: fcWingR 2.1s ease-in-out infinite; }
      .fc-crown { animation: fcCrownFloat 2.2s ease-in-out infinite; }
      .fc-star { transform-box: fill-box; transform-origin: center; animation: fcTwinkle 1.7s ease-in-out infinite; }
      .fc-star-d { transform-box: fill-box; transform-origin: center; animation: fcTwinkle 1.7s ease-in-out 0.85s infinite; }

      /* 3D Painted PNG Luxury Frames */
      @keyframes fcPngBreath {
        0%, 100% { transform: scale(var(--fc-s, 1)); }
        50%      { transform: scale(calc(var(--fc-s, 1) * 1.032)); }
      }
      @keyframes fcPngGlowRare {
        0%, 100% { filter: drop-shadow(0 0 3px rgba(56,189,248,0.6)) brightness(1); }
        50%      { filter: drop-shadow(0 0 9px rgba(96,165,250,0.95)) brightness(1.09); }
      }
      @keyframes fcPngGlowEpic {
        0%, 100% { filter: drop-shadow(0 0 4px rgba(168,85,247,0.65)) brightness(1); }
        50%      { filter: drop-shadow(0 0 11px rgba(216,180,254,1)) brightness(1.12); }
      }
      @keyframes fcPngGlowLegend {
        0%, 100% { filter: drop-shadow(0 0 5px rgba(250,204,21,0.75)) brightness(1); }
        50%      { filter: drop-shadow(0 0 13px rgba(251,191,36,1)) drop-shadow(0 0 5px rgba(255,255,255,0.65)) brightness(1.14); }
      }
      @keyframes fcPngGlowSpecial {
        0%   { filter: drop-shadow(0 0 5px rgba(239,68,68,0.85)) brightness(1.02) hue-rotate(0deg); }
        50%  { filter: drop-shadow(0 0 14px rgba(250,204,21,1)) drop-shadow(0 0 5px rgba(255,255,255,0.7)) brightness(1.16) hue-rotate(18deg); }
        100% { filter: drop-shadow(0 0 5px rgba(239,68,68,0.85)) brightness(1.02) hue-rotate(0deg); }
      }
      @keyframes fcPngGlowHolo {
        0%   { filter: drop-shadow(0 0 6px rgba(56,189,248,0.9)) brightness(1.04) hue-rotate(0deg); }
        50%  { filter: drop-shadow(0 0 14px rgba(236,72,153,1)) drop-shadow(0 0 6px rgba(255,255,255,0.75)) brightness(1.16) hue-rotate(180deg); }
        100% { filter: drop-shadow(0 0 6px rgba(56,189,248,0.9)) brightness(1.04) hue-rotate(360deg); }
      }
      .av-png-frame {
        position: relative;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        overflow: visible;
      }
      .av-png-frame img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
        pointer-events: none;
        user-select: none;
        -webkit-user-drag: none;
        transform: scale(var(--fc-s, 1));
        transform-origin: center center;
        animation: fcPngBreath 2.8s ease-in-out infinite;
      }
      .av-png-frame.fc-tier-rare { animation: fcPngGlowRare 2.6s ease-in-out infinite; }
      .av-png-frame.fc-tier-epic { animation: fcPngGlowEpic 2.3s ease-in-out infinite; }
      .av-png-frame.fc-tier-legendary { animation: fcPngGlowLegend 2.1s ease-in-out infinite; }
      .av-png-frame.fc-tier-special { animation: fcPngGlowSpecial 2.3s ease-in-out infinite; }
      .av-png-frame.fc-holo { animation: fcPngGlowHolo 3.6s linear infinite; }
      .fc-png-sparks {
        position: absolute;
        inset: -8%;
        width: 116%;
        height: 116%;
        pointer-events: none;
        overflow: visible;
      }
      .fc-orbit-dot {
        transform-origin: 60px 60px;
        animation: fcSpinCW 4.2s linear infinite;
      }
      .fc-orbit-dot-r {
        transform-origin: 60px 60px;
        animation: fcSpinCCW 5.4s linear infinite;
      }

      /* Mythic "Siêu Cấp Vô Địch" Flapping Wing & Prismatic Effects */
      @keyframes fcMythicWingFlapL {
        0%, 100% { transform: rotate(0deg) scale(1); opacity: 0.78; }
        50%      { transform: rotate(-16deg) scale(1.09); opacity: 1; }
      }
      @keyframes fcMythicWingFlapR {
        0%, 100% { transform: rotate(0deg) scale(1); opacity: 0.78; }
        50%      { transform: rotate(16deg) scale(1.09); opacity: 1; }
      }
      @keyframes fcMythicHoly {
        0%, 100% { filter: drop-shadow(0 0 7px rgba(254,240,138,0.95)) drop-shadow(0 0 15px rgba(245,158,11,0.75)) brightness(1.04); }
        50%      { filter: drop-shadow(0 0 14px rgba(255,255,255,1)) drop-shadow(0 0 24px rgba(250,204,21,1)) brightness(1.22); }
      }
      @keyframes fcMythicFire {
        0%, 100% { filter: drop-shadow(0 0 8px rgba(239,68,68,0.95)) drop-shadow(0 0 18px rgba(249,115,22,0.85)) brightness(1.06); }
        50%      { filter: drop-shadow(0 0 14px rgba(254,240,138,1)) drop-shadow(0 0 26px rgba(220,38,38,1)) brightness(1.22) hue-rotate(-10deg); }
      }
      @keyframes fcMythicCosmic {
        0%   { filter: drop-shadow(0 0 9px rgba(56,189,248,0.95)) drop-shadow(0 0 20px rgba(168,85,247,0.85)) brightness(1.08) hue-rotate(0deg); }
        50%  { filter: drop-shadow(0 0 14px rgba(236,72,153,1)) drop-shadow(0 0 26px rgba(56,189,248,1)) brightness(1.24) hue-rotate(180deg); }
        100% { filter: drop-shadow(0 0 9px rgba(56,189,248,0.95)) drop-shadow(0 0 20px rgba(168,85,247,0.85)) brightness(1.08) hue-rotate(360deg); }
      }
      @keyframes fcMythicOverlord {
        0%   { filter: drop-shadow(0 0 9px rgba(250,204,21,1)) drop-shadow(0 0 20px rgba(220,38,38,0.95)) brightness(1.08) hue-rotate(0deg); }
        33%  { filter: drop-shadow(0 0 14px rgba(236,72,153,1)) drop-shadow(0 0 24px rgba(168,85,247,0.95)) brightness(1.22) hue-rotate(45deg); }
        66%  { filter: drop-shadow(0 0 14px rgba(56,189,248,1)) drop-shadow(0 0 24px rgba(250,204,21,1)) brightness(1.2) hue-rotate(-30deg); }
        100% { filter: drop-shadow(0 0 9px rgba(250,204,21,1)) drop-shadow(0 0 20px rgba(220,38,38,0.95)) brightness(1.08) hue-rotate(0deg); }
      }
      .av-png-frame.fc-mythic-holy { animation: fcMythicHoly 2s ease-in-out infinite; }
      .av-png-frame.fc-mythic-fire { animation: fcMythicFire 1.7s ease-in-out infinite; }
      .av-png-frame.fc-mythic-cosmic { animation: fcMythicCosmic 3.2s linear infinite; }
      .av-png-frame.fc-mythic-overlord { animation: fcMythicOverlord 2.6s linear infinite; }
      .fc-mythic-wings-bg {
        position: absolute;
        inset: -26%;
        width: 152%;
        height: 152%;
        pointer-events: none;
        overflow: visible;
        z-index: -1;
      }
      .fc-mythic-wing-l { transform-origin: 48px 66px; animation: fcMythicWingFlapL 1.75s ease-in-out infinite; }
      .fc-mythic-wing-r { transform-origin: 72px 66px; animation: fcMythicWingFlapR 1.75s ease-in-out infinite; }
      .fc-orbit-fast { transform-origin: 60px 60px; animation: fcSpinCW 2.4s linear infinite; }
      .fc-orbit-fast-r { transform-origin: 60px 60px; animation: fcSpinCCW 3.1s linear infinite; }
      .rarity-tag.r-mythic {
        background: linear-gradient(135deg, #dc2626, #9333ea, #f59e0b) !important;
        color: #fef08a !important;
        border: 1px solid #fde047 !important;
        box-shadow: 0 0 8px rgba(250, 204, 21, 0.55);
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  }
  injectFrameAnimStyles();

  const RARITY_META = {
    common: { key: 'common', label: 'Bình Thường', order: 1, color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
    rare: { key: 'rare', label: 'Hiếm', order: 2, color: '#1d4ed8', bg: '#dbeafe', border: '#60a5fa' },
    epic: { key: 'epic', label: 'Sử Thi', order: 3, color: '#6d28d9', bg: '#ede9fe', border: '#a78bfa' },
    legendary: { key: 'legendary', label: 'Huyền Thoại', order: 4, color: '#b45309', bg: '#fef3c7', border: '#f59e0b' },
    special: { key: 'special', label: 'Đặc Biệt', order: 5, color: '#be123c', bg: 'linear-gradient(135deg,#fef08a,#fecdd3)', border: '#f43f5e' },
    mythic: { key: 'mythic', label: 'Siêu Cấp', order: 6, color: '#fef08a', bg: 'linear-gradient(135deg,#dc2626,#9333ea,#f59e0b)', border: '#fde047' }
  };

  function wingPair(fill, stroke, yOffset) {
    const dy = yOffset || 0;
    return `
      <g transform="translate(0,${dy})">
        <g class="fc-wing-l">
          <path d="M22,74 C8,66 3,48 6,29 C12,37 16,42 20,44 C15,31 15,20 18,16 C22,26 24,33 27,37 C24,48 25,62 32,74 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M10,41 C14,45 19,49 23,53 M9,52 C14,55 19,58 24,61 M13,63 C18,65 23,67 28,69" stroke="${stroke}" stroke-width="0.9" fill="none" opacity="0.8"/>
        </g>
        <g class="fc-wing-r">
          <path d="M98,74 C112,66 117,48 114,29 C108,37 104,42 100,44 C105,31 105,20 102,16 C98,26 96,33 93,37 C96,48 95,62 88,74 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M110,41 C106,45 101,49 97,53 M111,52 C106,55 101,58 96,61 M107,63 C102,65 97,67 92,69" stroke="${stroke}" stroke-width="0.9" fill="none" opacity="0.8"/>
        </g>
      </g>`;
  }

  function crownTop(fill, stroke, gem, y, scale) {
    const s = scale || 1;
    const ty = y || 12;
    return `
      <g class="fc-crown">
        <g transform="translate(60,${ty}) scale(${s})">
          <path d="M-16,10 L-19,-6 L-8,2 L0,-11 L8,2 L19,-6 L16,10 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>
          <rect x="-16" y="8" width="32" height="5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
          <circle cx="0" cy="-11" r="2.2" fill="${gem}"/>
          <circle cx="-19" cy="-6" r="1.8" fill="${gem}"/>
          <circle cx="19" cy="-6" r="1.8" fill="${gem}"/>
          <polygon points="0,0 3.5,4 0,8 -3.5,4" fill="${gem}" stroke="#fff" stroke-width="0.5"/>
        </g>
      </g>`;
  }

  function getDefs(uid, c1, c2, c3) {
    return `<defs>
      <linearGradient id="g_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="50%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3 || c1}"/>
      </linearGradient>
    </defs>`;
  }

  function star(cx, cy, r, fill, alt) {
    return `<path class="${alt ? 'fc-star-d' : 'fc-star'}" d="M${cx},${cy-r} L${cx+r*0.28},${cy-r*0.28} L${cx+r},${cy} L${cx+r*0.28},${cy+r*0.28} L${cx},${cy+r} L${cx-r*0.28},${cy+r*0.28} L${cx-r},${cy} L${cx-r*0.28},${cy-r*0.28} Z" fill="${fill}"/>`;
  }

  const TIER_CLASS_MAP = {
    super_pastel_heart: 'fc-tier-rare',
    vip_silver: 'fc-tier-rare',
    super_galaxy: 'fc-tier-rare',
    super_angel_wings: 'fc-tier-rare',
    vip_gold: 'fc-tier-epic',
    super_sun_wings: 'fc-tier-epic',
    super_valkyrie_blue: 'fc-tier-epic',
    vip_emerald: 'fc-tier-epic',
    super_frost_crystal: 'fc-tier-epic',
    super_amethyst_wing: 'fc-tier-legendary',
    vip_diamond: 'fc-tier-legendary',
    super_royal_wing_crown: 'fc-tier-legendary',
    super_golden_dragon: 'fc-tier-legendary',
    excl_dragon: 'fc-tier-special',
    excl_phoenix: 'fc-tier-special',
    excl_cyber: 'fc-holo',
    excl_crown: 'fc-tier-special',
    super_crimson_emperor: 'fc-tier-special',
    super_celestial_crown: 'fc-holo',
    shop_seraphim_wings: 'fc-mythic-holy',
    shop_phoenix_inferno: 'fc-mythic-fire',
    shop_cosmic_emperor: 'fc-mythic-cosmic',
    shop_supreme_overlord: 'fc-mythic-overlord'
  };

  function auraRings(id) {
    const t = TIER_CLASS_MAP[id];
    if (t === 'fc-holo') {
      return `<g class="fc-spin-cw-fast"><circle cx="60" cy="60" r="51" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="14 8 4 8" opacity="0.9"/><circle cx="60" cy="9" r="2.8" fill="#fef08a"/><circle cx="60" cy="111" r="2.8" fill="#f472b6"/></g>
              <g class="fc-spin-ccw"><circle cx="60" cy="60" r="47.5" fill="none" stroke="#e879f9" stroke-width="1.2" stroke-dasharray="6 9" opacity="0.85"/></g>`;
    }
    if (t === 'fc-tier-special') {
      return `<g class="fc-spin-cw-fast"><circle cx="60" cy="60" r="50.5" fill="none" stroke="#facc15" stroke-width="1.8" stroke-dasharray="16 10" opacity="0.92"/><circle cx="110" cy="60" r="2.6" fill="#fef08a"/><circle cx="10" cy="60" r="2.6" fill="#fb7185"/></g>
              <g class="fc-spin-ccw"><circle cx="60" cy="60" r="47" fill="none" stroke="#ef4444" stroke-width="1.3" stroke-dasharray="8 8" opacity="0.82"/></g>`;
    }
    if (t === 'fc-tier-legendary') {
      return `<g class="fc-spin-cw"><circle cx="60" cy="60" r="50" fill="none" stroke="#fde047" stroke-width="1.5" stroke-dasharray="12 10" opacity="0.88"/><circle cx="60" cy="10" r="2.4" fill="#fef08a"/></g>`;
    }
    if (t === 'fc-tier-epic') {
      return `<g class="fc-spin-cw"><circle cx="60" cy="60" r="49" fill="none" stroke="#c084fc" stroke-width="1.4" stroke-dasharray="10 8" opacity="0.82"/></g>`;
    }
    return '';
  }

  // Strict rarity hierarchy: only legendary (4 unique PNGs) and special (6 exclusive luxury PNGs) use 3D painted art
  const PNG_FRAME_MAP = {
    // HUYỀN THOẠI (legendary - 4 unique 3D frames, zero duplicates)
    super_amethyst_wing:    { src: '/images/frames/amethyst_titan.png?v=4', s: 1.12 },
    vip_diamond:            { src: '/images/frames/frost_knight.png?v=4', s: 1.04 },
    super_royal_wing_crown: { src: '/images/frames/royal_crown.png?v=4', s: 1.13 },
    super_golden_dragon:    { src: '/images/frames/crimson_dragon.png?v=4', s: 1.03 },
    // ĐẶC BIỆT (special - Admin exclusive, upgraded aura/holo & unique ruby tint)
    excl_crown:             { src: '/images/frames/royal_crown.png?v=4', s: 1.13 },
    excl_dragon:            { src: '/images/frames/crimson_dragon.png?v=4', s: 1.03 },
    excl_phoenix:           { src: '/images/frames/heart_queen.png?v=4', s: 1.13 },
    excl_cyber:             { src: '/images/frames/violet_wing.png?v=4', s: 1.00 },
    super_crimson_emperor:  { src: '/images/frames/amethyst_titan.png?v=4', s: 1.12, extraFilter: 'hue-rotate(68deg) saturate(1.25)' },
    super_celestial_crown:  { src: '/images/frames/frost_knight.png?v=4', s: 1.04 },
    // SIÊU CẤP VÔ ĐỊCH (mythic - Shop 1 Tỷ+ with animated flapping energy wings!)
    shop_seraphim_wings:    { src: '/images/frames/shop_seraphim.png?v=5', s: 1.24, mythic: 'holy' },
    shop_phoenix_inferno:   { src: '/images/frames/shop_phoenix.png?v=5', s: 1.28, mythic: 'fire' },
    shop_cosmic_emperor:    { src: '/images/frames/shop_cosmic.png?v=5', s: 1.30, mythic: 'cosmic' },
    shop_supreme_overlord:  { src: '/images/frames/shop_overlord.png?v=5', s: 1.34, mythic: 'overlord' }
  };

  function mythicWingsOverlay(kind) {
    const pal = kind === 'holy' ? ['#fef08a', '#ffffff', '#f59e0b']
      : kind === 'fire' ? ['#fde047', '#f97316', '#dc2626']
      : kind === 'cosmic' ? ['#67e8f9', '#c084fc', '#f472b6']
      : ['#fde047', '#ef4444', '#a855f7'];
    const uid = 'mw_' + kind + '_' + Math.floor(Math.random() * 99999);
    return `<svg class="fc-mythic-wings-bg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${pal[0]}" stop-opacity="0.95"/>
          <stop offset="50%" stop-color="${pal[1]}" stop-opacity="0.85"/>
          <stop offset="100%" stop-color="${pal[2]}" stop-opacity="0.45"/>
        </linearGradient>
      </defs>
      <g class="fc-mythic-wing-l">
        <path d="M40,72 C20,64 6,44 2,16 C12,28 20,34 26,38 C16,24 14,12 18,6 C24,18 28,28 34,34 C30,48 34,62 44,72 Z" fill="url(#${uid})"/>
        <path d="M36,78 C18,74 7,60 4,40 C14,50 22,56 30,60 Z" fill="${pal[0]}" opacity="0.65"/>
      </g>
      <g class="fc-mythic-wing-r">
        <path d="M80,72 C100,64 114,44 118,16 C108,28 100,34 94,38 C104,24 106,12 102,6 C96,18 92,28 86,34 C90,48 86,62 76,72 Z" fill="url(#${uid})"/>
        <path d="M84,78 C102,74 113,60 116,40 C106,50 98,56 90,60 Z" fill="${pal[0]}" opacity="0.65"/>
      </g>
      <g class="fc-orbit-fast">
        <circle cx="60" cy="60" r="46" fill="none" stroke="${pal[0]}" stroke-width="1.3" stroke-dasharray="12 10 3 10" opacity="0.85"/>
        <circle cx="60" cy="14" r="3" fill="${pal[1]}"/>
        <circle cx="60" cy="106" r="2.6" fill="${pal[0]}"/>
      </g>
      <g class="fc-orbit-fast-r">
        <circle cx="60" cy="60" r="51" fill="none" stroke="${pal[2]}" stroke-width="1.1" stroke-dasharray="7 12" opacity="0.8"/>
        <circle cx="9" cy="60" r="2.6" fill="${pal[0]}"/>
        <circle cx="111" cy="60" r="2.6" fill="${pal[1]}"/>
      </g>
    </svg>`;
  }

  function pngSparkOverlay(tierCls) {
    const cMain = tierCls === 'fc-holo' ? '#67e8f9'
      : tierCls === 'fc-tier-special' ? '#fef08a'
      : tierCls === 'fc-tier-legendary' ? '#fde047'
      : tierCls === 'fc-tier-epic' ? '#e9d5ff'
      : '#bae6fd';
    const cAlt = tierCls === 'fc-holo' ? '#f472b6'
      : tierCls === 'fc-tier-special' ? '#fb7185'
      : tierCls === 'fc-tier-legendary' ? '#ffffff'
      : tierCls === 'fc-tier-epic' ? '#f0abfc'
      : '#ffffff';
    const orbit = (tierCls === 'fc-holo' || tierCls === 'fc-tier-special' || tierCls === 'fc-tier-legendary')
      ? `<g class="fc-orbit-dot"><circle cx="60" cy="7" r="2.2" fill="${cMain}" opacity="0.95"/><circle cx="60" cy="113" r="1.7" fill="${cAlt}" opacity="0.85"/></g>
         <g class="fc-orbit-dot-r"><circle cx="111" cy="60" r="1.8" fill="${cAlt}" opacity="0.9"/><circle cx="9" cy="60" r="1.4" fill="${cMain}" opacity="0.8"/></g>`
      : (tierCls === 'fc-tier-epic'
        ? `<g class="fc-orbit-dot"><circle cx="60" cy="8" r="1.9" fill="${cMain}" opacity="0.9"/></g>`
        : '');
    return `<svg class="fc-png-sparks" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${orbit}
      ${star(26, 22, 5.2, cMain, false)}
      ${star(95, 25, 4.6, cAlt, true)}
      ${star(16, 76, 4.0, cAlt, false)}
      ${star(104, 78, 4.8, cMain, true)}
      ${star(60, 12, 4.2, '#ffffff', true)}
    </svg>`;
  }

  function getFrameSvg(frameId, meta) {
    injectFrameAnimStyles();
    const id = frameId || 'none';
    const uid = id.replace(/[^a-z0-9]/gi, '') + '_' + Math.floor(Math.random() * 100000);
    if (id === 'none') return '';

    const tierCls = TIER_CLASS_MAP[id] || (meta && meta.rarity ? `fc-tier-${meta.rarity}` : '');
    const pngMeta = PNG_FRAME_MAP[id];
    if (pngMeta) {
      const imgStyle = pngMeta.extraFilter ? ` style="filter:${pngMeta.extraFilter};"` : '';
      const mythicBg = pngMeta.mythic ? mythicWingsOverlay(pngMeta.mythic) : '';
      return `<div class="av-png-frame ${tierCls}" style="--fc-s:${pngMeta.s};">${mythicBg}<img src="${pngMeta.src}" alt="" draggable="false"${imgStyle}>${pngSparkOverlay(tierCls)}</div>`;
    }
    const aura = auraRings(id);
    const wrap = inner => `<svg class="av-svg-overlay ${tierCls}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${aura}${inner}</svg>`;

    if (id === 'vip_bronze') {
      return wrap(`${getDefs(uid, '#f59e0b', '#92400e', '#fcd34d')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="#fde68a" stroke-width="1" stroke-dasharray="6 4"/>
        <polygon points="60,12 65,20 60,25 55,20" fill="#fbbf24" stroke="#78350f" stroke-width="1"/>`);
    }

    if (id === 'vip_silver') {
      return wrap(`${getDefs(uid, '#f8fafc', '#64748b', '#e2e8f0')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <circle cx="60" cy="60" r="46.5" fill="none" stroke="#e2e8f0" stroke-width="1.2"/>
        ${star(60, 15, 7, '#f8fafc')}${star(22, 60, 4.5, '#cbd5e1')}${star(98, 60, 4.5, '#cbd5e1')}`);
    }

    if (id === 'vip_gold') {
      return wrap(`${getDefs(uid, '#fef08a', '#d97706', '#facc15')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <circle cx="60" cy="60" r="47" fill="none" stroke="#fef08a" stroke-width="1.4" stroke-dasharray="8 3"/>
        ${crownTop(`url(#g_${uid})`, '#92400e', '#ef4444', 15, 0.72)}`);
    }

    if (id === 'vip_emerald') {
      return wrap(`${getDefs(uid, '#6ee7b7', '#047857', '#34d399')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <circle cx="60" cy="60" r="47" fill="none" stroke="#a7f3d0" stroke-width="1.3"/>
        <polygon points="60,8 68,18 60,28 52,18" fill="#10b981" stroke="#fef08a" stroke-width="1.4"/>
        <polygon points="60,96 66,104 60,111 54,104" fill="#34d399" stroke="#065f46" stroke-width="1"/>
        ${star(19, 32, 5, '#6ee7b7')}${star(101, 32, 5, '#6ee7b7')}`);
    }

    if (id === 'vip_diamond') {
      return wrap(`${getDefs(uid, '#38bdf8', '#a855f7', '#ec4899')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
        <circle cx="60" cy="60" r="47.5" fill="none" stroke="#e0f2fe" stroke-width="1.5" stroke-dasharray="10 4"/>
        ${crownTop(`url(#g_${uid})`, '#312e81', '#38bdf8', 13, 0.85)}
        ${star(15, 58, 6, '#7dd3fc')}${star(105, 58, 6, '#f0abfc')}`);
    }

    if (id === 'super_corgi') {
      return wrap(`${getDefs(uid, '#f59e0b', '#b45309', '#fde68a')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="#fef3c7" stroke-width="1.1"/>
        <g transform="translate(88,28) rotate(24)">
          <polygon points="-10,-2 -13,-14 -3,-7" fill="#f59e0b" stroke="#78350f" stroke-width="1.2"/>
          <polygon points="10,-2 13,-14 3,-7" fill="#f59e0b" stroke="#78350f" stroke-width="1.2"/>
          <ellipse cx="0" cy="2" rx="12" ry="9.5" fill="#fb923c" stroke="#78350f" stroke-width="1.2"/>
          <ellipse cx="0" cy="5.5" rx="7.5" ry="5.5" fill="#fff7ed"/>
          <circle cx="-4" cy="0" r="1.5" fill="#1e293b"/>
          <circle cx="4" cy="0" r="1.5" fill="#1e293b"/>
          <ellipse cx="0" cy="3.8" rx="2.1" ry="1.5" fill="#1e293b"/>
        </g>
        <g transform="translate(60,101)">
          <rect x="-11" y="-5" width="22" height="10" rx="5" fill="#ef4444" stroke="#fde047" stroke-width="1.2"/>
          <circle cx="0" cy="0" r="3" fill="#fde047"/>
        </g>`);
    }

    if (id === 'super_sakura') {
      const blossom = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
        <circle cx="0" cy="-4.5" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.6"/>
        <circle cx="4.3" cy="-1.4" r="3.4" fill="#f9a8d4" stroke="#db2777" stroke-width="0.6"/>
        <circle cx="2.7" cy="3.6" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.6"/>
        <circle cx="-2.7" cy="3.6" r="3.4" fill="#f9a8d4" stroke="#db2777" stroke-width="0.6"/>
        <circle cx="-4.3" cy="-1.4" r="3.4" fill="#fbcfe8" stroke="#db2777" stroke-width="0.6"/>
        <circle cx="0" cy="0" r="2.1" fill="#fde047"/>
      </g>`;
      return wrap(`${getDefs(uid, '#fbcfe8', '#f472b6', '#fda4af')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <path d="M22,42 L18,62 M98,42 L102,62" stroke="#fbcfe8" stroke-width="1" stroke-dasharray="2 3"/>
        ${blossom(32, 24, 1.15)}${blossom(88, 26, 1.05)}${blossom(20, 68, 1.1)}${blossom(96, 72, 1.2)}${blossom(60, 100, 1.3)}${blossom(46, 19, 0.8)}${blossom(74, 19, 0.8)}
        <circle cx="18" cy="64" r="2" fill="#fff"/>
        <circle cx="102" cy="64" r="2" fill="#fff"/>`);
    }

    if (id === 'super_sky_ribbon') {
      return wrap(`${getDefs(uid, '#e0f2fe', '#38bdf8', '#fde68a')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="#bae6fd" stroke-width="1.2"/>
        <path d="M18,52 L8,44 L10,56 Z M18,52 L8,60 L10,48 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/>
        <path d="M102,52 L112,44 L110,56 Z M102,52 L112,60 L110,48 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1"/>
        <circle cx="19" cy="52" r="3" fill="#fde047" stroke="#0369a1" stroke-width="0.8"/>
        <circle cx="101" cy="52" r="3" fill="#fde047" stroke="#0369a1" stroke-width="0.8"/>
        <path d="M60,12 C67,12 69,18 60,24 C51,18 53,12 60,12 Z" fill="#38bdf8" stroke="#fff" stroke-width="1"/>
        ${star(33, 22, 5.5, '#fde047')}${star(87, 94, 5.5, '#fde047')}${star(24, 88, 4.5, '#7dd3fc')}`);
    }

    if (id === 'super_party') {
      return wrap(`${getDefs(uid, '#f43f5e', '#facc15', '#38bdf8')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <g transform="translate(30,22) rotate(-28)">
          <polygon points="0,-16 -9,6 9,6" fill="#3b82f6" stroke="#fef08a" stroke-width="1.2"/>
          <circle cx="0" cy="-16" r="3" fill="#facc15"/>
          <path d="M-6,-2 L6,-2 M-4,-8 L4,-8" stroke="#fde047" stroke-width="1.6"/>
        </g>
        <ellipse cx="96" cy="40" rx="6" ry="8" fill="#ec4899" stroke="#fff" stroke-width="0.9"/>
        <ellipse cx="103" cy="50" rx="5.5" ry="7" fill="#38bdf8" stroke="#fff" stroke-width="0.9"/>
        <ellipse cx="19" cy="64" rx="5.5" ry="7" fill="#facc15" stroke="#fff" stroke-width="0.9"/>
        <rect x="34" y="96" width="52" height="12" rx="4" fill="#facc15" stroke="#b45309" stroke-width="1.2"/>
        <text x="60" y="105" text-anchor="middle" font-size="7.5" font-weight="900" fill="#1e293b">PARTY!</text>`);
    }

    if (id === 'super_pastel_heart') {
      return wrap(`${getDefs(uid, '#fbcfe8', '#c084fc', '#fde68a')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <circle cx="60" cy="60" r="46.5" fill="none" stroke="#f5d0fe" stroke-width="1.2" stroke-dasharray="6 4"/>
        <path d="M28,22 C24,15 16,19 20,27 L28,34 L36,27 C40,19 32,15 28,22 Z" fill="#ec4899" stroke="#fff" stroke-width="1.1"/>
        <path d="M92,24 C89,18 82,21 85,28 L92,34 L99,28 C102,21 95,18 92,24 Z" fill="#a855f7" stroke="#fff" stroke-width="1.1"/>
        ${star(60, 14, 7, '#fde047')}${star(18, 72, 5, '#f9a8d4')}${star(102, 72, 5, '#d8b4fe')}${star(60, 102, 6, '#fde047')}`);
    }

    if (id === 'super_galaxy') {
      return wrap(`${getDefs(uid, '#38bdf8', '#a855f7', '#4ade80')}
        <circle cx="60" cy="60" r="43" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        <circle cx="60" cy="60" r="47" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="14 6" opacity="0.8"/>
        <g transform="translate(92,86) rotate(-22)">
          <ellipse cx="0" cy="0" rx="16" ry="5" fill="none" stroke="#7dd3fc" stroke-width="2.2"/>
          <circle cx="0" cy="0" r="8.5" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="1"/>
          <path d="M-15,0 A16,5 0 0 0 15,0" fill="none" stroke="#fde047" stroke-width="1.8"/>
        </g>
        <circle cx="32" cy="22" r="4.5" fill="#a855f7" stroke="#fff" stroke-width="1"/>
        ${star(20, 40, 5.5, '#fef08a')}${star(82, 18, 6.5, '#7dd3fc')}${star(44, 102, 5, '#f0abfc')}`);
    }

    if (id === 'super_angel_wings') {
      return wrap(`${getDefs(uid, '#fef08a', '#d97706', '#ffffff')}
        <circle cx="60" cy="60" r="41.5" fill="none" stroke="url(#g_${uid})" stroke-width="5.5"/>
        ${wingPair('#f8fafc', '#94a3b8', 8)}
        <g transform="translate(60,15)">
          <path d="M-14,4 Q-6,-8 0,-6 Q6,-8 14,4" fill="none" stroke="#facc15" stroke-width="2.4" stroke-linecap="round"/>
          <polygon points="0,-10 3.5,-3 0,2 -3.5,-3" fill="#fef08a" stroke="#b45309" stroke-width="0.8"/>
        </g>
        <polygon points="60,96 65,103 60,110 55,103" fill="#facc15" stroke="#78350f" stroke-width="1"/>`);
    }

    if (id === 'super_frost_crystal') {
      return wrap(`${getDefs(uid, '#bae6fd', '#38bdf8', '#c084fc')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <polygon points="16,38 6,28 24,22 28,38" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>
        <polygon points="104,38 114,28 96,22 92,38" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.2"/>
        <polygon points="16,80 6,88 22,96 28,82" fill="#f5d0fe" stroke="#9333ea" stroke-width="1.2"/>
        <polygon points="104,80 114,88 98,96 92,82" fill="#f5d0fe" stroke="#9333ea" stroke-width="1.2"/>
        <g transform="translate(60,14)">
          <polygon points="0,-11 10,0 6,10 -6,10 -10,0" fill="#c084fc" stroke="#e0f2fe" stroke-width="1.3"/>
          <polygon points="0,-6 5,0 0,6 -5,0" fill="#38bdf8"/>
        </g>
        <polygon points="60,93 69,102 60,112 51,102" fill="#38bdf8" stroke="#f0abfc" stroke-width="1.3"/>`);
    }

    if (id === 'super_sun_wings') {
      return wrap(`${getDefs(uid, '#fef08a', '#f59e0b', '#92400e')}
        <circle cx="60" cy="60" r="41" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        ${wingPair(`url(#g_${uid})`, '#78350f', 2)}
        <polygon points="60,8 66,18 60,25 54,18" fill="#fef08a" stroke="#92400e" stroke-width="1.2"/>
        <g transform="translate(60,101)">
          <circle cx="0" cy="0" r="8" fill="#f59e0b" stroke="#fef08a" stroke-width="1.5"/>
          ${star(0, 0, 12, '#fde047')}
          <circle cx="0" cy="0" r="4" fill="#fffbeb"/>
        </g>`);
    }

    if (id === 'super_valkyrie_blue') {
      return wrap(`${getDefs(uid, '#fde68a', '#d97706', '#92400e')}
        <circle cx="60" cy="60" r="41" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <path d="M22,78 C12,86 6,84 4,76 C12,78 16,74 20,70 Z" fill="#2563eb" stroke="#93c5fd" stroke-width="1"/>
        <path d="M98,78 C108,86 114,84 116,76 C108,78 104,74 100,70 Z" fill="#2563eb" stroke="#93c5fd" stroke-width="1"/>
        ${wingPair(`url(#g_${uid})`, '#78350f', -2)}
        <polygon points="60,4 68,14 60,23 52,14" fill="#38bdf8" stroke="#1e3a8a" stroke-width="1.3"/>
        ${crownTop('#fde047', '#92400e', '#38bdf8', 97, 0.72)}`);
    }

    if (id === 'super_amethyst_wing') {
      return wrap(`${getDefs(uid, '#fde047', '#d97706', '#a855f7')}
        <circle cx="60" cy="60" r="41" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <path d="M20,74 C10,82 8,92 14,96 C18,86 22,82 28,80 Z" fill="#9333ea" stroke="#e9d5ff" stroke-width="1"/>
        <path d="M100,74 C110,82 112,92 106,96 C102,86 98,82 92,80 Z" fill="#9333ea" stroke="#e9d5ff" stroke-width="1"/>
        ${wingPair('#fbbf24', '#78350f', -3)}
        <polygon points="60,5 68,15 60,25 52,15" fill="#a855f7" stroke="#f5d0fe" stroke-width="1.4"/>
        <g transform="translate(60,99)">
          <path d="M-9,-4 L9,-4 L5,6 L-5,6 Z" fill="#facc15" stroke="#78350f" stroke-width="1"/>
          <rect x="-4" y="6" width="8" height="4" fill="#d97706"/>
          <circle cx="0" cy="-2" r="3" fill="#c084fc"/>
        </g>`);
    }

    if (id === 'super_royal_wing_crown') {
      return wrap(`${getDefs(uid, '#fef08a', '#f59e0b', '#b45309')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
        <circle cx="60" cy="60" r="45.5" fill="none" stroke="#9333ea" stroke-width="2.4" stroke-dasharray="10 8"/>
        <g transform="translate(0,18)">
          <path d="M20,70 C10,60 6,48 12,42 C18,52 24,58 32,62 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
          <path d="M100,70 C110,60 114,48 108,42 C102,52 96,58 88,62 Z" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.2"/>
        </g>
        ${crownTop('#facc15', '#78350f', '#a855f7', 12, 0.92)}
        <polygon points="60,91 71,102 60,113 49,102" fill="#9333ea" stroke="#facc15" stroke-width="2"/>
        <polygon points="60,96 66,102 60,108 54,102" fill="#e9d5ff"/>`);
    }

    if (id === 'super_golden_dragon') {
      return wrap(`${getDefs(uid, '#fef08a', '#f59e0b', '#b45309')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="8"/>
        <circle cx="60" cy="60" r="46" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="8 5"/>
        <path d="M22,40 C16,24 30,10 52,12 C74,10 88,18 96,34" fill="none" stroke="#fef08a" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(76,20) rotate(18)">
          <polygon points="-10,-2 -4,-12 2,-5 10,-12 10,0 14,5 2,9 -10,5" fill="#facc15" stroke="#92400e" stroke-width="1.2"/>
          <circle cx="4" cy="1" r="2" fill="#dc2626"/>
        </g>
        <circle cx="60" cy="102" r="7" fill="#ef4444" stroke="#fef08a" stroke-width="2"/>
        ${star(60, 102, 5, '#fef08a')}`);
    }

    if (id === 'super_crimson_emperor') {
      return wrap(`${getDefs(uid, '#fef08a', '#ef4444', '#b91c1c')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
        <path d="M24,84 C12,92 10,102 18,104 C22,95 28,90 36,88 Z" fill="#dc2626" stroke="#fde047" stroke-width="1.1"/>
        <path d="M96,84 C108,92 110,102 102,104 C98,95 92,90 84,88 Z" fill="#dc2626" stroke="#fde047" stroke-width="1.1"/>
        ${wingPair('#fbbf24', '#7f1d1d', -1)}
        ${crownTop('#facc15', '#7f1d1d', '#ef4444', 12, 1.05)}
        <polygon points="60,89 72,101 60,113 48,101" fill="#dc2626" stroke="#fde047" stroke-width="2"/>
        <polygon points="60,94 66,101 60,108 54,101" fill="#fecaca"/>`);
    }

    if (id === 'super_celestial_crown') {
      return wrap(`${getDefs(uid, '#f8fafc', '#fde047', '#38bdf8')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <circle cx="60" cy="60" r="47" fill="none" stroke="#e0f2fe" stroke-width="1.2" stroke-dasharray="3 3"/>
        <path d="M18,52 L18,74 M102,52 L102,74 M25,40 L25,58 M95,40 L95,58" stroke="#fef08a" stroke-width="1.1" stroke-dasharray="2 2"/>
        ${crownTop('#fef08a', '#78350f', '#38bdf8', 11, 1.05)}
        ${star(18, 76, 5, '#e0f2fe')}${star(102, 76, 5, '#e0f2fe')}${star(60, 102, 7, '#fde047')}`);
    }

    if (id === 'excl_dragon' || id === 'excl_phoenix') {
      const cA = id === 'excl_dragon' ? '#facc15' : '#fb923c';
      const cB = id === 'excl_dragon' ? '#dc2626' : '#e11d48';
      return wrap(`${getDefs(uid, cA, cB, '#fef08a')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
        ${wingPair(`url(#g_${uid})`, '#7f1d1d', 0)}
        ${crownTop(`url(#g_${uid})`, '#7f1d1d', '#fef08a', 13, 0.9)}
        ${star(60, 102, 8, '#fde047')}`);
    }

    if (id === 'excl_cyber') {
      return wrap(`${getDefs(uid, '#06b6d4', '#ec4899', '#8b5cf6')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6"/>
        <circle cx="60" cy="60" r="47.5" fill="none" stroke="#22d3ee" stroke-width="1.8" stroke-dasharray="16 6 4 6"/>
        ${star(60, 13, 8, '#22d3ee')}${star(15, 60, 5.5, '#f472b6')}${star(105, 60, 5.5, '#f472b6')}${star(60, 106, 7, '#c084fc')}`);
    }

    if (id === 'excl_crown') {
      return wrap(`${getDefs(uid, '#fbbf24', '#7c3aed', '#fde047')}
        <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
        ${crownTop('#fde047', '#581c87', '#a855f7', 12, 1.0)}
        <polygon points="60,92 69,102 60,111 51,102" fill="#7c3aed" stroke="#fde047" stroke-width="1.6"/>`);
    }

    // Custom Admin frames (custom_*)
    const cols = (meta && Array.isArray(meta.colors) && meta.colors.length >= 2) ? meta.colors : ['#facc15', '#ec4899'];
    return wrap(`${getDefs(uid, cols[0], cols[1], cols[0])}
      <circle cx="60" cy="60" r="42" fill="none" stroke="url(#g_${uid})" stroke-width="6.5"/>
      <circle cx="60" cy="60" r="47" fill="none" stroke="${cols[0]}" stroke-width="1.2" stroke-dasharray="8 4"/>
      <text x="60" y="21" text-anchor="middle" font-size="16">${(meta && meta.icon) || '✨'}</text>
      ${star(16, 60, 5, cols[0])}${star(104, 60, 5, cols[1])}${star(60, 104, 6, cols[0])}`);
  }

  function rarityBadgeHtml(rarityKey) {
    const r = RARITY_META[rarityKey] || RARITY_META.common;
    return `<span class="rarity-tag r-${r.key}">${r.label}</span>`;
  }

  window.FrameCatalog = {
    RARITY_META: RARITY_META,
    RARITY_ORDER: ['common', 'rare', 'epic', 'legendary', 'special', 'mythic'],
    getFrameSvg: getFrameSvg,
    rarityBadgeHtml: rarityBadgeHtml
  };
})();
