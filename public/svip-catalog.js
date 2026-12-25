(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SvipCatalog = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const TIERS = [
    { level: 1, id: 'svip_1', name: 'Lam Ngọc Tôn Quý', shortName: 'Lam Ngọc', icon: '💎', rarity: 'svip', price: 100000, bonusPct: 15, frameId: 'svip_1', titleId: 'title_svip_1', cls: 'svip-b1', winged: false, colors: ['#38bdf8', '#1d4ed8'] },
    { level: 2, id: 'svip_2', name: 'Lục Bảo Thánh Quang', shortName: 'Lục Bảo', icon: '🍀', rarity: 'svip', price: 200000, bonusPct: 20, frameId: 'svip_2', titleId: 'title_svip_2', cls: 'svip-b2', winged: false, colors: ['#34d399', '#047857'] },
    { level: 3, id: 'svip_3', name: 'Tử Tinh Hoàng Gia', shortName: 'Tử Tinh', icon: '🔮', rarity: 'svip', price: 350000, bonusPct: 25, frameId: 'svip_3', titleId: 'title_svip_3', cls: 'svip-b3', winged: false, colors: ['#c084fc', '#6d28d9'] },
    { level: 4, id: 'svip_4', name: 'Huyết Ngọc Chiến Vương', shortName: 'Huyết Ngọc', icon: '❤️‍🔥', rarity: 'svip', price: 500000, bonusPct: 30, frameId: 'svip_4', titleId: 'title_svip_4', cls: 'svip-b4', winged: false, colors: ['#fb7185', '#b91c1c'] },
    { level: 5, id: 'svip_5', name: 'Thiên Dực Hoàng Kim', shortName: 'Thiên Dực', icon: '🪽', rarity: 'mythic', price: 800000, bonusPct: 35, frameId: 'svip_5', titleId: 'title_svip_5', cls: 'svip-b5', winged: true, colors: ['#fef08a', '#d97706'] },
    { level: 6, id: 'svip_6', name: 'Băng Long Thần Dực', shortName: 'Băng Long', icon: '❄️', rarity: 'mythic', price: 1200000, bonusPct: 40, frameId: 'svip_6', titleId: 'title_svip_6', cls: 'svip-b6', winged: true, colors: ['#bae6fd', '#0284c7'] },
    { level: 7, id: 'svip_7', name: 'Hỏa Phượng Chí Tôn', shortName: 'Hỏa Phượng', icon: '🔥', rarity: 'mythic', price: 2000000, bonusPct: 45, frameId: 'svip_7', titleId: 'title_svip_7', cls: 'svip-b7', winged: true, colors: ['#fdba74', '#dc2626'] },
    { level: 8, id: 'svip_8', name: 'Tinh Vân Vũ Trụ', shortName: 'Tinh Vân', icon: '🌌', rarity: 'supreme', price: 3500000, bonusPct: 50, frameId: 'svip_8', titleId: 'title_svip_8', cls: 'svip-b8', winged: true, colors: ['#38bdf8', '#a855f7'] },
    { level: 9, id: 'svip_9', name: 'Hắc Kim Long Đế', shortName: 'Long Đế', icon: '🐉', rarity: 'supreme', price: 6000000, bonusPct: 55, frameId: 'svip_9', titleId: 'title_svip_9', cls: 'svip-b9', winged: true, colors: ['#fde047', '#1e293b'] },
    { level: 10, id: 'svip_10', name: 'Chí Tôn Vô Thượng', shortName: 'Chí Tôn', icon: '👑', rarity: 'supreme', price: 10000000, bonusPct: 60, frameId: 'svip_10', titleId: 'title_svip_10', cls: 'svip-b10', winged: true, colors: ['#fde047', '#ec4899'] }
  ];

  const MAP = {};
  TIERS.forEach(t => { MAP[t.level] = t; });

  function clampLevel(level) {
    return Math.min(10, Math.max(0, Math.floor(Number(level) || 0)));
  }

  function getTier(level) {
    const lvl = clampLevel(level);
    return lvl > 0 ? (MAP[lvl] || null) : null;
  }

  function getBonusPct(level) {
    const t = getTier(level);
    return t ? t.bonusPct : 0;
  }

  function getUnlockedFrameIds(level) {
    const lvl = clampLevel(level);
    return TIERS.filter(t => t.level <= lvl).map(t => t.frameId);
  }

  function getUnlockedTitleIds(level) {
    const lvl = clampLevel(level);
    return TIERS.filter(t => t.level <= lvl).map(t => t.titleId);
  }

  function injectSvipStyles() {
    if (typeof document === 'undefined' || document.getElementById('svip-badge-styles')) return;
    const st = document.createElement('style');
    st.id = 'svip-badge-styles';
    st.textContent = `
      @keyframes svipFlow {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes svipSheen {
        0% { transform: translateX(-150%) skewX(-24deg); }
        52%, 100% { transform: translateX(280%) skewX(-24deg); }
      }
      @keyframes svipPulse {
        0%, 100% { filter: brightness(1); }
        50% { filter: brightness(1.12); }
      }
      .svip-pill {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 2.5px;
        padding: 1.5px 7px;
        border-radius: 999px;
        font-size: 9.5px;
        font-weight: 900;
        letter-spacing: 0.4px;
        white-space: nowrap;
        overflow: hidden;
        line-height: 1.25;
        vertical-align: middle;
        border: 1px solid rgba(255,255,255,0.55);
        background-size: 260% 260%;
        animation: svipFlow 3.4s ease infinite;
        text-shadow: 0 1px 2px rgba(0,0,0,0.72);
        flex-shrink: 0;
        font-variant-numeric: tabular-nums;
      }
      .svip-pill::after {
        content: '';
        position: absolute;
        top: 0; left: 0;
        width: 44%; height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent);
        animation: svipSheen 3.1s ease-in-out infinite;
        pointer-events: none;
      }
      .svip-pill.svip-sm {
        font-size: 8px;
        padding: 1px 5px;
        gap: 2px;
        letter-spacing: 0.25px;
      }
      .svip-pill.svip-lg {
        font-size: 11px;
        padding: 3px 10px;
        gap: 4px;
      }
      .svip-pill.svip-b1 {
        background-image: linear-gradient(110deg, #0c4a6e, #0284c7, #7dd3fc, #1d4ed8, #0ea5e9);
        color: #f0f9ff; border-color: #bae6fd;
        box-shadow: 0 0 8px rgba(56,189,248,0.48), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .svip-pill.svip-b2 {
        background-image: linear-gradient(110deg, #064e3b, #059669, #6ee7b7, #d97706, #047857);
        color: #ecfdf5; border-color: #a7f3d0;
        box-shadow: 0 0 8px rgba(16,185,129,0.5), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .svip-pill.svip-b3 {
        background-image: linear-gradient(110deg, #3b0764, #7e22ce, #e879f9, #f59e0b, #6d28d9);
        color: #faf5ff; border-color: #f5d0fe;
        box-shadow: 0 0 9px rgba(168,85,247,0.52), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .svip-pill.svip-b4 {
        background-image: linear-gradient(110deg, #450a0a, #dc2626, #fb7185, #facc15, #991b1b);
        color: #fff1f2; border-color: #fde047;
        box-shadow: 0 0 10px rgba(239,68,68,0.55), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .svip-pill.svip-b5 {
        background-image: linear-gradient(110deg, #92400e, #d97706, #f59e0b, #b45309, #78350f);
        color: #fffbeb; border-color: #fef08a;
        text-shadow: 0 1px 2px rgba(0,0,0,0.92);
        box-shadow: 0 0 11px rgba(250,204,21,0.62), inset 0 1px 0 rgba(255,255,255,0.45);
        animation: svipFlow 3.0s ease infinite, svipPulse 3.2s ease-in-out infinite;
      }
      .svip-pill.svip-b6 {
        background-image: linear-gradient(110deg, #0c4a6e, #0284c7, #38bdf8, #0369a1, #075985);
        color: #f0f9ff; border-color: #bae6fd;
        text-shadow: 0 1px 2px rgba(2,18,36,0.95);
        box-shadow: 0 0 12px rgba(56,189,248,0.68), inset 0 1px 0 rgba(255,255,255,0.45);
        animation: svipFlow 2.9s ease infinite, svipPulse 3.0s ease-in-out infinite;
      }
      .svip-pill.svip-b7 {
        background-image: linear-gradient(110deg, #7c2d12, #ea580c, #fde047, #ef4444, #991b1b);
        color: #fffbeb; border-color: #fef08a;
        box-shadow: 0 0 12px rgba(249,115,22,0.68), inset 0 1px 0 rgba(255,255,255,0.4);
        animation: svipFlow 2.7s ease infinite, svipPulse 2.8s ease-in-out infinite;
      }
      .svip-pill.svip-b8 {
        background-image: linear-gradient(110deg, #0f172a, #0ea5e9, #a855f7, #ec4899, #38bdf8);
        color: #ffffff; border-color: #e0f2fe;
        box-shadow: 0 0 13px rgba(168,85,247,0.72), 0 0 6px rgba(56,189,248,0.55);
        animation: svipFlow 2.5s linear infinite, svipPulse 2.8s ease-in-out infinite;
      }
      .svip-pill.svip-b9 {
        background-image: linear-gradient(110deg, #09090b, #27272a, #713f12, #451a03, #18181b, #854d0e);
        color: #fde047; border-color: #fde047;
        text-shadow: 0 1px 2px rgba(0,0,0,0.95);
        box-shadow: 0 0 14px rgba(250,204,21,0.75), inset 0 1px 0 rgba(254,240,138,0.55);
        animation: svipFlow 2.4s linear infinite, svipPulse 2.6s ease-in-out infinite;
      }
      .svip-pill.svip-b10 {
        background-image: linear-gradient(110deg, #b91c1c, #d97706, #0891b2, #7c3aed, #db2777, #ca8a04);
        color: #ffffff; border-color: #fef9c3;
        text-shadow: 0 1px 3px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.6);
        box-shadow: 0 0 15px rgba(250,204,21,0.8), 0 0 8px rgba(236,72,153,0.55), inset 0 1px 0 rgba(255,255,255,0.55);
        animation: svipFlow 2.2s linear infinite, svipPulse 2.4s ease-in-out infinite;
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function renderSvipBadgeHtml(level, extraCls) {
    const t = getTier(level);
    if (!t) return '';
    if (typeof document !== 'undefined') injectSvipStyles();
    const cls = extraCls ? ` ${extraCls}` : '';
    return `<span class="svip-pill ${t.cls}${cls}" title="SVIP ${t.level} • ${t.name} (+${t.bonusPct}% Giftcode & Điểm Danh)">${t.icon} SVIP ${t.level}</span>`;
  }

  return {
    TIERS,
    clampLevel,
    getTier,
    getBonusPct,
    getUnlockedFrameIds,
    getUnlockedTitleIds,
    injectSvipStyles,
    renderSvipBadgeHtml
  };
});
