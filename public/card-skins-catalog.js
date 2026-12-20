(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CardSkinCatalog = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const SKINS = [
    { id: 'classic_red', name: 'Đỏ Cổ Điển', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#ffffff 0%,#f1f5f9 100%);border-color:#475569;color:#0f172a;',
      frontRedColor: '#dc2626',
      backCss: 'background:repeating-linear-gradient(45deg,#b91c1c,#b91c1c 4px,#7f1d1d 4px,#7f1d1d 8px);border-color:#fde047;color:#fff;' },
    { id: 'ocean_blue', name: 'Xanh Đại Dương', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#f8fbff 0%,#e0f2fe 100%);border-color:#0284c7;color:#0c4a6e;',
      frontRedColor: '#e11d48',
      backCss: 'background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 4px,#0c4a6e 4px,#0c4a6e 8px);border-color:#bae6fd;color:#fff;' },
    { id: 'emerald_vip', name: 'Ngọc Lục Bảo', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#f7fefb 0%,#d1fae5 100%);border-color:#059669;color:#064e3b;',
      frontRedColor: '#dc2626',
      backCss: 'background:repeating-linear-gradient(45deg,#047857,#047857 4px,#064e3b 4px,#064e3b 8px);border-color:#6ee7b7;color:#fff;' },
    { id: 'sakura_pink', name: 'Hoa Anh Đào', rarity: 'rare', minVip: 1, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#fff5f7 0%,#fce7f3 100%);border-color:#ec4899;color:#831843;',
      frontRedColor: '#db2777',
      backCss: 'background:repeating-linear-gradient(135deg,#ec4899,#ec4899 5px,#be185d 5px,#be185d 10px);border-color:#fbcfe8;color:#fff;' },
    { id: 'midnight_gold', name: 'Hắc Kim Huyền Bí', rarity: 'rare', minVip: 2, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#1e293b 0%,#0f172a 100%);border-color:#eab308;color:#fde047;',
      frontRedColor: '#fb7185',
      backCss: 'background:repeating-linear-gradient(45deg,#0f172a,#0f172a 4px,#451a03 4px,#451a03 8px);border-color:#facc15;color:#fef08a;' },
    { id: 'cyber_neon', name: 'Cyber Neon', rarity: 'epic', minVip: 4, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#1e1b4b 0%,#090d24 100%);border-color:#22d3ee;color:#67e8f9;box-shadow:0 0 10px rgba(34,211,238,0.45);',
      frontRedColor: '#f472b6',
      backCss: 'background:linear-gradient(135deg,#0ea5e9,#6366f1 50%,#ec4899);border-color:#67e8f9;color:#fff;box-shadow:0 0 8px rgba(34,211,238,0.6);' },
    { id: 'royal_velvet', name: 'Nhung Hoàng Gia', rarity: 'epic', minVip: 6, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#fdf4ff 0%,#ede9fe 100%);border-color:#9333ea;color:#3b0764;box-shadow:0 0 8px rgba(168,85,247,0.35);',
      frontRedColor: '#be123c',
      backCss: 'background:repeating-linear-gradient(45deg,#581c87,#581c87 4px,#3b0764 4px,#3b0764 8px);border-color:#facc15;color:#fef08a;' },
    { id: 'golden_dragon', name: 'Hoàng Kim Chân Long', rarity: 'legendary', minVip: 8, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#fefce8 0%,#fde68a 100%);border-color:#b45309;color:#451a03;box-shadow:0 0 12px rgba(245,158,11,0.55);',
      frontRedColor: '#b91c1c',
      backCss: 'background:linear-gradient(135deg,#facc15,#d97706 48%,#78350f);border-color:#fef9c3;color:#451a03;box-shadow:0 0 10px rgba(250,204,21,0.65);' },
    { id: 'phoenix_flame', name: 'Phượng Hoàng Lửa', rarity: 'legendary', minVip: 9, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#fff7ed 0%,#fed7aa 100%);border-color:#ea580c;color:#431407;box-shadow:0 0 12px rgba(249,115,22,0.55);',
      frontRedColor: '#dc2626',
      backCss: 'background:linear-gradient(135deg,#dc2626,#ea580c 50%,#facc15);border-color:#fef08a;color:#fff;box-shadow:0 0 10px rgba(249,115,22,0.7);' },
    { id: 'celestial_emperor', name: 'Thiên Đế Kim Cương', rarity: 'special', minVip: 0, exclusive: true,
      frontCss: 'background:linear-gradient(145deg,#eff6ff 0%,#e0e7ff 45%,#fae8ff 100%);border-color:#38bdf8;color:#1e1b4b;box-shadow:0 0 14px rgba(56,189,248,0.68),inset 0 0 6px rgba(255,255,255,0.85);',
      frontRedColor: '#e11d48',
      backCss: 'background:linear-gradient(135deg,#0ea5e9,#8b5cf6 40%,#ec4899 75%,#facc15);border-color:#ffffff;color:#fff;box-shadow:0 0 14px rgba(139,92,246,0.75);' },
    { id: 'jade_imperial', name: 'Ngọc Tỷ Hoàng Đế', rarity: 'special', minVip: 0, exclusive: true,
      frontCss: 'background:linear-gradient(160deg,#064e3b 0%,#022c22 100%);border-color:#facc15;color:#fef08a;box-shadow:0 0 14px rgba(16,185,129,0.7),inset 0 0 6px rgba(250,204,21,0.3);',
      frontRedColor: '#fca5a5',
      backCss: 'background:linear-gradient(135deg,#10b981,#047857 50%,#f59e0b);border-color:#fef08a;color:#fff;box-shadow:0 0 14px rgba(16,185,129,0.75);' }
  ];

  const MAP = {};
  SKINS.forEach(s => { MAP[s.id] = s; });

  function getSkin(id) {
    return MAP[id] || MAP.classic_red;
  }

  function injectCardSkinStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('card-skins-styles')) return;
    let css = '';
    SKINS.forEach(s => {
      css += `
        .hand-card.cskin-front-${s.id},
        .pcard.cskin-front-${s.id},
        .bcard.cskin-front-${s.id},
        .mcard.cskin-front-${s.id},
        .cskin-front-${s.id} { ${s.frontCss} }
        .hand-card.cskin-front-${s.id}.red,
        .pcard.cskin-front-${s.id}.red,
        .bcard.cskin-front-${s.id}.red,
        .mcard.cskin-front-${s.id}.red,
        .cskin-front-${s.id}.red { color: ${s.frontRedColor} !important; }
        .card-back-badge.cskin-back-${s.id},
        .mcard.back.cskin-back-${s.id},
        .bcard.back.cskin-back-${s.id},
        .deal-deck.cskin-back-${s.id},
        .deal-fly-card.cskin-back-${s.id},
        .opp-stack-card.cskin-back-${s.id},
        .cskin-back-${s.id} { ${s.backCss} }
      `;
    });
    const st = document.createElement('style');
    st.id = 'card-skins-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function renderMiniPreview(skinId) {
    const s = getSkin(skinId);
    return `<div style="display:flex;align-items:center;justify-content:center;gap:4px;height:48px;">
      <div style="width:30px;height:42px;border-radius:5px;border:1.5px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:900;line-height:1;${s.frontCss}color:${s.frontRedColor};"><span>A</span><span>♥</span></div>
      <div style="width:30px;height:42px;border-radius:5px;border:1.5px solid;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;${s.backCss}">✦</div>
    </div>`;
  }

  return { SKINS, getSkin, injectCardSkinStyles, renderMiniPreview };
});
