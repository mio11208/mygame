(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TitleCatalog = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const TITLES = [
    { id: 'title_daigia', name: 'Đại Gia Tỷ Phú', icon: '💎', rarity: 'legendary', price: 1000000, cls: 'ut-gold', shopOnly: true },
    { id: 'title_thanbai', name: 'Thần Bài Bất Bại', icon: '🃏', rarity: 'legendary', price: 2000000, cls: 'ut-emerald', shopOnly: true },
    { id: 'title_vuavongquay', name: 'Vua Vòng Quay', icon: '👑', rarity: 'special', price: 3500000, cls: 'ut-fire', shopOnly: true },
    { id: 'title_chien_than', name: 'Chiến Thần Sảnh', icon: '⚔️', rarity: 'special', price: 6000000, cls: 'ut-crimson', shopOnly: true },
    { id: 'title_thien_de', name: 'Thiên Đế Tối Thượng', icon: '✨', rarity: 'mythic', price: 10000000, cls: 'ut-cosmic', shopOnly: true },
    { id: 'title_vo_dich', name: 'Độc Cô Cầu Bại', icon: '🔥', rarity: 'mythic', price: 15000000, cls: 'ut-overlord', shopOnly: true },
    // SVIP 1–10 Exclusive Animated Titles (unlocked sequentially via SVIP tier)
    { id: 'title_svip_1', name: 'SVIP 1 • Lam Ngọc', icon: '💎', rarity: 'mythic', price: 0, cls: 'ut-svip-1', shopOnly: false, svipOnly: true, minSvip: 1 },
    { id: 'title_svip_2', name: 'SVIP 2 • Lục Bảo', icon: '🍀', rarity: 'mythic', price: 0, cls: 'ut-svip-2', shopOnly: false, svipOnly: true, minSvip: 2 },
    { id: 'title_svip_3', name: 'SVIP 3 • Tử Tinh', icon: '🔮', rarity: 'mythic', price: 0, cls: 'ut-svip-3', shopOnly: false, svipOnly: true, minSvip: 3 },
    { id: 'title_svip_4', name: 'SVIP 4 • Huyết Ngọc', icon: '❤️‍🔥', rarity: 'mythic', price: 0, cls: 'ut-svip-4', shopOnly: false, svipOnly: true, minSvip: 4 },
    { id: 'title_svip_5', name: 'SVIP 5 • Thiên Dực', icon: '🪽', rarity: 'mythic', price: 0, cls: 'ut-svip-5', shopOnly: false, svipOnly: true, minSvip: 5 },
    { id: 'title_svip_6', name: 'SVIP 6 • Băng Long', icon: '❄️', rarity: 'mythic', price: 0, cls: 'ut-svip-6', shopOnly: false, svipOnly: true, minSvip: 6 },
    { id: 'title_svip_7', name: 'SVIP 7 • Hỏa Phượng', icon: '🔥', rarity: 'mythic', price: 0, cls: 'ut-svip-7', shopOnly: false, svipOnly: true, minSvip: 7 },
    { id: 'title_svip_8', name: 'SVIP 8 • Tinh Vân', icon: '🌌', rarity: 'mythic', price: 0, cls: 'ut-svip-8', shopOnly: false, svipOnly: true, minSvip: 8 },
    { id: 'title_svip_9', name: 'SVIP 9 • Long Đế', icon: '🐉', rarity: 'mythic', price: 0, cls: 'ut-svip-9', shopOnly: false, svipOnly: true, minSvip: 9 },
    { id: 'title_svip_10', name: 'SVIP 10 • Chí Tôn', icon: '👑', rarity: 'mythic', price: 0, cls: 'ut-svip-10', shopOnly: false, svipOnly: true, minSvip: 10 }
  ];

  const MAP = {};
  TITLES.forEach(t => { MAP[t.id] = t; });

  function getTitle(id) {
    return id ? (MAP[id] || null) : null;
  }

  function injectTitleStyles() {
    if (typeof document === 'undefined' || document.getElementById('user-title-styles')) return;
    const st = document.createElement('style');
    st.id = 'user-title-styles';
    st.textContent = `
      @keyframes utFlow {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes utGlowPulse {
        0%, 100% { filter: brightness(1); transform: scale(1); }
        50% { filter: brightness(1.16); transform: scale(1.03); }
      }
      @keyframes utSheen {
        0% { transform: translateX(-140%) skewX(-22deg); }
        55%, 100% { transform: translateX(260%) skewX(-22deg); }
      }
      .user-title-pill {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 2px 8px;
        border-radius: 999px;
        font-size: 9.5px;
        font-weight: 900;
        letter-spacing: 0.2px;
        white-space: nowrap;
        overflow: hidden;
        line-height: 1.25;
        vertical-align: middle;
        border: 1px solid rgba(255,255,255,0.45);
        background-size: 260% 260%;
        animation: utFlow 3.4s ease infinite;
        text-shadow: 0 1px 2px rgba(0,0,0,0.65);
      }
      .user-title-pill::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 45%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.38), transparent);
        animation: utSheen 3.2s ease-in-out infinite;
        pointer-events: none;
      }
      .user-title-pill.ut-sm {
        font-size: 8px;
        padding: 1px 5px;
        gap: 2px;
      }
      .user-title-pill.ut-gold {
        background-image: linear-gradient(110deg, #b45309, #f59e0b, #fef08a, #d97706);
        color: #1c1917;
        text-shadow: 0 1px 0 rgba(255,255,255,0.5);
        border-color: #fef08a;
        box-shadow: 0 0 10px rgba(250,204,21,0.55);
      }
      .user-title-pill.ut-emerald {
        background-image: linear-gradient(110deg, #064e3b, #10b981, #6ee7b7, #047857);
        color: #ecfdf5;
        border-color: #a7f3d0;
        box-shadow: 0 0 10px rgba(16,185,129,0.55);
      }
      .user-title-pill.ut-fire {
        background-image: linear-gradient(110deg, #991b1b, #ef4444, #f97316, #fde047, #dc2626);
        color: #fffbeb;
        border-color: #fef08a;
        box-shadow: 0 0 12px rgba(249,115,22,0.7);
      }
      .user-title-pill.ut-crimson {
        background-image: linear-gradient(110deg, #450a0a, #b91c1c, #f43f5e, #fbbf24, #7f1d1d);
        color: #fef2f2;
        border-color: #fda4af;
        box-shadow: 0 0 13px rgba(244,63,94,0.72);
      }
      .user-title-pill.ut-cosmic {
        background-image: linear-gradient(110deg, #0ea5e9, #8b5cf6, #ec4899, #facc15, #06b6d4);
        color: #ffffff;
        border-color: #e0f2fe;
        box-shadow: 0 0 15px rgba(139,92,246,0.85), 0 0 6px rgba(56,189,248,0.65);
        animation: utFlow 2.6s linear infinite, utGlowPulse 2.4s ease-in-out infinite;
      }
      .user-title-pill.ut-overlord {
        background-image: linear-gradient(110deg, #0f172a, #dc2626, #f59e0b, #a855f7, #fef08a, #991b1b);
        color: #fef08a;
        border-color: #fde047;
        box-shadow: 0 0 16px rgba(250,204,21,0.85), 0 0 24px rgba(220,38,38,0.65);
        animation: utFlow 2.2s linear infinite, utGlowPulse 2.1s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-1 {
        background-image: linear-gradient(110deg, #0c4a6e, #0284c7, #7dd3fc, #1d4ed8, #38bdf8);
        color: #f0f9ff; border-color: #bae6fd;
        box-shadow: 0 0 10px rgba(56,189,248,0.62);
      }
      .user-title-pill.ut-svip-2 {
        background-image: linear-gradient(110deg, #064e3b, #059669, #6ee7b7, #f59e0b, #047857);
        color: #ecfdf5; border-color: #a7f3d0;
        box-shadow: 0 0 11px rgba(16,185,129,0.65);
      }
      .user-title-pill.ut-svip-3 {
        background-image: linear-gradient(110deg, #3b0764, #7e22ce, #e879f9, #f59e0b, #6d28d9);
        color: #faf5ff; border-color: #f5d0fe;
        box-shadow: 0 0 12px rgba(168,85,247,0.68);
      }
      .user-title-pill.ut-svip-4 {
        background-image: linear-gradient(110deg, #450a0a, #dc2626, #fb7185, #facc15, #991b1b);
        color: #fff1f2; border-color: #fde047;
        box-shadow: 0 0 13px rgba(239,68,68,0.72);
      }
      .user-title-pill.ut-svip-5 {
        background-image: linear-gradient(110deg, #92400e, #d97706, #f59e0b, #b45309, #78350f);
        color: #fffbeb; border-color: #fef08a;
        text-shadow: 0 1px 2px rgba(0,0,0,0.92);
        box-shadow: 0 0 14px rgba(250,204,21,0.76);
        animation: utFlow 2.7s linear infinite, utGlowPulse 2.8s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-6 {
        background-image: linear-gradient(110deg, #0c4a6e, #0284c7, #38bdf8, #0369a1, #075985);
        color: #f0f9ff; border-color: #bae6fd;
        text-shadow: 0 1px 2px rgba(2,18,36,0.95);
        box-shadow: 0 0 14px rgba(56,189,248,0.78);
        animation: utFlow 2.6s linear infinite, utGlowPulse 2.6s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-7 {
        background-image: linear-gradient(110deg, #7c2d12, #ea580c, #fde047, #ef4444, #991b1b);
        color: #fffbeb; border-color: #fef08a;
        box-shadow: 0 0 15px rgba(249,115,22,0.8);
        animation: utFlow 2.5s linear infinite, utGlowPulse 2.5s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-8 {
        background-image: linear-gradient(110deg, #0f172a, #0ea5e9, #a855f7, #ec4899, #38bdf8);
        color: #ffffff; border-color: #e0f2fe;
        box-shadow: 0 0 16px rgba(139,92,246,0.85), 0 0 6px rgba(56,189,248,0.65);
        animation: utFlow 2.4s linear infinite, utGlowPulse 2.4s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-9 {
        background-image: linear-gradient(110deg, #09090b, #27272a, #713f12, #451a03, #18181b, #854d0e);
        color: #fde047; border-color: #fde047;
        text-shadow: 0 1px 2px rgba(0,0,0,0.95);
        box-shadow: 0 0 16px rgba(250,204,21,0.85), 0 0 10px rgba(113,63,18,0.7);
        animation: utFlow 2.3s linear infinite, utGlowPulse 2.3s ease-in-out infinite;
      }
      .user-title-pill.ut-svip-10 {
        background-image: linear-gradient(110deg, #b91c1c, #d97706, #0891b2, #7c3aed, #db2777, #ca8a04);
        color: #ffffff; border-color: #fef9c3;
        text-shadow: 0 1px 3px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.6);
        box-shadow: 0 0 18px rgba(250,204,21,0.88), 0 0 12px rgba(236,72,153,0.68);
        animation: utFlow 2.0s linear infinite, utGlowPulse 2.1s ease-in-out infinite;
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function renderTitleHtml(id, extraCls) {
    const t = getTitle(id);
    if (!t) return '';
    if (typeof document !== 'undefined') injectTitleStyles();
    const cls = extraCls ? ` ${extraCls}` : '';
    return `<span class="user-title-pill ${t.cls}${cls}">${t.icon} ${t.name}</span>`;
  }

  return {
    TITLES,
    getTitle,
    injectTitleStyles,
    renderTitleHtml
  };
});
