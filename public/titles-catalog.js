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
    { id: 'title_vo_dich', name: 'Độc Cô Cầu Bại', icon: '🔥', rarity: 'mythic', price: 15000000, cls: 'ut-overlord', shopOnly: true }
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
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent);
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
