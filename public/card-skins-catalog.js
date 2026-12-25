(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CardSkinCatalog = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const SKINS = [
    {
      id: 'classic_red', name: 'Đỏ Cổ Điển', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#ffffff 0%,#f1f5f9 100%);border-color:#475569;color:#0f172a;box-shadow:0 3px 8px rgba(0,0,0,0.38);',
      frontRedColor: '#dc2626',
      backCss: 'background:repeating-linear-gradient(45deg,#b91c1c,#b91c1c 4px,#7f1d1d 4px,#7f1d1d 8px);border-color:#fde047;color:#fff;',
      animMode: 'none'
    },
    {
      id: 'ocean_blue', name: 'Xanh Đại Dương', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#f8fbff 0%,#dbeafe 100%);border-color:#0284c7;color:#0c4a6e;box-shadow:0 3px 9px rgba(2,132,199,0.35);',
      frontRedColor: '#e11d48',
      backCss: 'background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 4px,#0c4a6e 4px,#0c4a6e 8px);border-color:#bae6fd;color:#fff;',
      animMode: 'none'
    },
    {
      id: 'emerald_vip', name: 'Ngọc Lục Bảo', rarity: 'common', minVip: 0, exclusive: false,
      frontCss: 'background:linear-gradient(180deg,#f7fefb 0%,#d1fae5 100%);border-color:#059669;color:#064e3b;box-shadow:0 3px 9px rgba(5,150,105,0.35);',
      frontRedColor: '#dc2626',
      backCss: 'background:repeating-linear-gradient(45deg,#047857,#047857 4px,#064e3b 4px,#064e3b 8px);border-color:#6ee7b7;color:#fff;',
      animMode: 'none'
    },
    {
      id: 'sakura_pink', name: 'Hoa Anh Đào', rarity: 'rare', minVip: 1, exclusive: false,
      frontCss: 'background:linear-gradient(160deg,#fff5f7 0%,#fce7f3 55%,#fbcfe8 100%);border-color:#ec4899;color:#831843;box-shadow:0 0 10px rgba(236,72,153,0.45);',
      frontRedColor: '#db2777',
      backCss: 'background:linear-gradient(135deg,#f472b6,#ec4899 45%,#be185d,#f9a8d4);background-size:220% 220%;border-color:#fbcfe8;color:#fff;box-shadow:0 0 10px rgba(236,72,153,0.55);',
      animMode: 'shimmer'
    },
    {
      id: 'midnight_gold', name: 'Hắc Kim Huyền Bí', rarity: 'rare', minVip: 2, exclusive: false,
      frontCss: 'background:linear-gradient(160deg,#1e293b 0%,#0f172a 60%,#1c1917 100%);border-color:#eab308;color:#fde047;text-shadow:0 0 6px rgba(250,204,21,0.55);box-shadow:0 0 12px rgba(234,179,8,0.48);',
      frontRedColor: '#fb7185',
      backCss: 'background:linear-gradient(135deg,#0f172a,#451a03 50%,#78350f,#0f172a);background-size:220% 220%;border-color:#facc15;color:#fef08a;box-shadow:0 0 12px rgba(250,204,21,0.55);',
      animMode: 'shimmer'
    },
    {
      id: 'cyber_neon', name: 'Cyber Neon', rarity: 'epic', minVip: 4, exclusive: false,
      frontCss: 'background:linear-gradient(150deg,#0f172a 0%,#1e1b4b 50%,#082f49 100%);background-size:200% 200%;border-color:#22d3ee;color:#67e8f9;text-shadow:0 0 8px rgba(34,211,238,0.75);',
      frontRedColor: '#f472b6',
      backCss: 'background:linear-gradient(135deg,#06b6d4,#6366f1,#ec4899,#22d3ee);background-size:260% 260%;border-color:#67e8f9;color:#fff;',
      animMode: 'neon'
    },
    {
      id: 'royal_velvet', name: 'Nhung Hoàng Gia', rarity: 'epic', minVip: 6, exclusive: false,
      frontCss: 'background:linear-gradient(150deg,#fdf4ff 0%,#e9d5ff 50%,#fef3c7 100%);background-size:200% 200%;border-color:#9333ea;color:#3b0764;text-shadow:0 0 4px rgba(147,51,234,0.35);',
      frontRedColor: '#be123c',
      backCss: 'background:linear-gradient(135deg,#581c87,#7c3aed,#f59e0b,#3b0764);background-size:260% 260%;border-color:#facc15;color:#fef08a;',
      animMode: 'royal'
    },
    {
      id: 'golden_dragon', name: 'Hoàng Kim Chân Long', rarity: 'legendary', minVip: 8, exclusive: false,
      frontCss: 'background:linear-gradient(135deg,#fefce8 0%,#fde047 38%,#f59e0b 65%,#fef9c3 100%);background-size:240% 240%;border-color:#b45309;color:#451a03;text-shadow:0 1px 0 rgba(255,255,255,0.65);',
      frontRedColor: '#b91c1c',
      backCss: 'background:linear-gradient(135deg,#fef08a,#f59e0b,#dc2626,#facc15,#78350f);background-size:260% 260%;border-color:#fef9c3;color:#fef08a;',
      animMode: 'gold'
    },
    {
      id: 'phoenix_flame', name: 'Phượng Hoàng Lửa', rarity: 'legendary', minVip: 9, exclusive: false,
      frontCss: 'background:linear-gradient(135deg,#fff7ed 0%,#fed7aa 38%,#fb923c 70%,#fef08a 100%);background-size:240% 240%;border-color:#dc2626;color:#431407;',
      frontRedColor: '#b91c1c',
      backCss: 'background:linear-gradient(135deg,#991b1b,#dc2626,#f97316,#facc15,#991b1b);background-size:260% 260%;border-color:#fef08a;color:#fff;',
      animMode: 'fire'
    },
    {
      id: 'celestial_emperor', name: 'Thiên Đế Kim Cương', rarity: 'special', minVip: 0, exclusive: true,
      frontCss: 'background:linear-gradient(135deg,#e0f2fe 0%,#ede9fe 28%,#fce7f3 56%,#fef9c3 82%,#e0f2fe 100%);background-size:300% 300%;border-color:#38bdf8;color:#1e1b4b;text-shadow:0 0 6px rgba(139,92,246,0.45);',
      frontRedColor: '#e11d48',
      backCss: 'background:linear-gradient(135deg,#0ea5e9,#8b5cf6,#ec4899,#facc15,#06b6d4);background-size:300% 300%;border-color:#ffffff;color:#fff;',
      animMode: 'holo'
    },
    {
      id: 'jade_imperial', name: 'Ngọc Tỷ Hoàng Đế', rarity: 'special', minVip: 0, exclusive: true,
      frontCss: 'background:linear-gradient(135deg,#064e3b 0%,#047857 35%,#022c22 65%,#065f46 100%);background-size:260% 260%;border-color:#facc15;color:#fef08a;text-shadow:0 0 8px rgba(250,204,21,0.7);',
      frontRedColor: '#fda4af',
      backCss: 'background:linear-gradient(135deg,#10b981,#f59e0b,#047857,#fde047,#10b981);background-size:300% 300%;border-color:#fef08a;color:#fff;',
      animMode: 'jade'
    },
    {
      id: 'shop_obsidian_gold', name: 'Hắc Kim Đế Vương', rarity: 'mythic', minVip: 0, exclusive: true, shopOnly: true, price: 1000000,
      frontCss: 'background:linear-gradient(135deg,#0f172a 0%,#1e1b4b 35%,#451a03 70%,#0f172a 100%);background-size:260% 260%;border-color:#fde047;color:#fef08a;text-shadow:0 0 8px rgba(250,204,21,0.85);',
      frontRedColor: '#fb7185',
      backCss: 'background:linear-gradient(135deg,#0f172a,#f59e0b,#fef08a,#78350f,#0f172a);background-size:280% 280%;border-color:#fde047;color:#fef08a;',
      animMode: 'gold'
    },
    {
      id: 'shop_galaxy_prism', name: 'Ngân Hà Cầu Vồng', rarity: 'supreme', minVip: 0, exclusive: true, shopOnly: true, price: 2500000,
      frontCss: 'background:linear-gradient(135deg,#0ea5e9 0%,#6366f1 30%,#ec4899 60%,#facc15 85%,#22d3ee 100%);background-size:320% 320%;border-color:#ffffff;color:#ffffff;text-shadow:0 1px 4px rgba(0,0,0,0.65);',
      frontRedColor: '#fef08a',
      backCss: 'background:linear-gradient(135deg,#06b6d4,#8b5cf6,#ec4899,#f59e0b,#10b981,#0ea5e9);background-size:320% 320%;border-color:#fef08a;color:#fff;',
      animMode: 'holo'
    },
    {
      id: 'shop_supreme_dragon', name: 'Thần Long Vô Địch', rarity: 'supreme', minVip: 0, exclusive: true, shopOnly: true, price: 5000000,
      frontCss: 'background:linear-gradient(135deg,#450a0a 0%,#991b1b 32%,#d97706 65%,#fef08a 100%);background-size:280% 280%;border-color:#fde047;color:#fef08a;text-shadow:0 0 8px rgba(239,68,68,0.85);',
      frontRedColor: '#fecaca',
      backCss: 'background:linear-gradient(135deg,#7f1d1d,#ef4444,#f59e0b,#fde047,#dc2626,#450a0a);background-size:300% 300%;border-color:#fef08a;color:#fff;',
      animMode: 'fire'
    }
  ];

  const MAP = {};
  SKINS.forEach(s => { MAP[s.id] = s; });

  function getSkin(id) {
    return MAP[id] || MAP.classic_red;
  }

  function injectCardSkinStyles() {
    if (typeof document === 'undefined') return;
    const prev = document.getElementById('card-skins-styles');
    if (prev) prev.remove();
    let css = `
      @keyframes csShimmer {
        0% { transform: translateX(-160%) rotate(22deg); opacity: 0; }
        25% { opacity: 0.72; }
        65% { transform: translateX(220%) rotate(22deg); opacity: 0; }
        100% { transform: translateX(220%) rotate(22deg); opacity: 0; }
      }
      @keyframes csGradFlow {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      @keyframes csNeonPulse {
        0%, 100% { box-shadow: 0 0 8px rgba(34,211,238,0.65), 0 0 16px rgba(236,72,153,0.35); border-color: #22d3ee; }
        50% { box-shadow: 0 0 14px rgba(236,72,153,0.85), 0 0 22px rgba(34,211,238,0.55); border-color: #f472b6; }
      }
      @keyframes csRoyalPulse {
        0%, 100% { box-shadow: 0 0 8px rgba(147,51,234,0.55), 0 0 14px rgba(250,204,21,0.3); border-color: #a855f7; }
        50% { box-shadow: 0 0 14px rgba(250,204,21,0.75), 0 0 20px rgba(147,51,234,0.55); border-color: #facc15; }
      }
      @keyframes csGoldPulse {
        0%, 100% { box-shadow: 0 0 10px rgba(250,204,21,0.65), 0 0 18px rgba(217,119,6,0.4); }
        50% { box-shadow: 0 0 16px rgba(254,240,138,0.95), 0 0 26px rgba(245,158,11,0.7); }
      }
      @keyframes csFirePulse {
        0%, 100% { box-shadow: 0 0 10px rgba(239,68,68,0.65), 0 0 18px rgba(249,115,22,0.45); }
        50% { box-shadow: 0 0 16px rgba(250,204,21,0.9), 0 0 26px rgba(220,38,38,0.75); }
      }
      @keyframes csHoloGlow {
        0%, 100% { box-shadow: 0 0 12px rgba(56,189,248,0.8), 0 0 22px rgba(139,92,246,0.55); filter: hue-rotate(0deg); }
        50% { box-shadow: 0 0 16px rgba(236,72,153,0.9), 0 0 26px rgba(250,204,21,0.65); filter: hue-rotate(28deg); }
      }
      @keyframes csJadeGlow {
        0%, 100% { box-shadow: 0 0 12px rgba(16,185,129,0.75), 0 0 20px rgba(250,204,21,0.4); border-color: #facc15; }
        50% { box-shadow: 0 0 18px rgba(52,211,153,0.95), 0 0 26px rgba(254,240,138,0.75); border-color: #fef08a; }
      }
      .cs-fx-wrap {
        position: relative;
        overflow: hidden !important;
      }
      .cs-fx-wrap::after {
        content: '';
        position: absolute;
        top: -25%;
        left: 0;
        width: 55%;
        height: 150%;
        pointer-events: none;
        background: linear-gradient(90deg, transparent, rgba(255,255,255,0.68), transparent);
        animation: csShimmer 3.2s ease-in-out infinite;
        z-index: 2;
      }
    `;
    SKINS.forEach(s => {
      const fSelArr = [
        `.hand-card.cskin-front-${s.id}`,
        `.pcard.cskin-front-${s.id}`,
        `.bcard.cskin-front-${s.id}`,
        `.mcard.cskin-front-${s.id}`,
        `.cskin-front-${s.id}`
      ];
      const bSelArr = [
        `.card-back-badge.cskin-back-${s.id}`,
        `.mcard.back.cskin-back-${s.id}`,
        `.bcard.back.cskin-back-${s.id}`,
        `.deal-deck.cskin-back-${s.id}`,
        `.deal-fly-card.cskin-back-${s.id}`,
        `.opp-stack-card.cskin-back-${s.id}`,
        `.cskin-back-${s.id}`
      ];
      const fSel = fSelArr.join(', ');
      const rSel = fSelArr.map(x => `${x}.red`).join(', ');
      const bSel = bSelArr.join(', ');
      const afterSel = [...fSelArr, ...bSelArr].map(x => `${x}::after`).join(', ');

      let extraAnim = '';
      let shimmerRule = '';
      if (s.animMode === 'shimmer') {
        extraAnim = 'position:relative;overflow:hidden;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:50%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.6),transparent); animation:csShimmer 3.6s ease-in-out infinite; }`;
      } else if (s.animMode === 'neon') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 3.5s ease infinite, csNeonPulse 2.2s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:45%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(103,232,249,0.55),transparent); animation:csShimmer 2.8s ease-in-out infinite; }`;
      } else if (s.animMode === 'royal') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 4s ease infinite, csRoyalPulse 2.4s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:48%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(254,240,138,0.62),transparent); animation:csShimmer 3s ease-in-out infinite; }`;
      } else if (s.animMode === 'gold') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 3s ease infinite, csGoldPulse 2.1s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:55%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.8),transparent); animation:csShimmer 2.6s ease-in-out infinite; }`;
      } else if (s.animMode === 'fire') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 2.6s ease infinite, csFirePulse 1.8s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:55%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(254,240,138,0.75),transparent); animation:csShimmer 2.3s ease-in-out infinite; }`;
      } else if (s.animMode === 'holo') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 2.8s linear infinite, csHoloGlow 3.2s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-30%; left:0; width:60%; height:160%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.88),rgba(236,72,153,0.35),transparent); animation:csShimmer 2.2s ease-in-out infinite; }`;
      } else if (s.animMode === 'jade') {
        extraAnim = 'position:relative;overflow:hidden;animation:csGradFlow 3.2s ease infinite, csJadeGlow 2.2s ease-in-out infinite;';
        shimmerRule = `${afterSel} { content:''; position:absolute; top:-25%; left:0; width:55%; height:150%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(254,240,138,0.72),rgba(110,231,183,0.4),transparent); animation:csShimmer 2.5s ease-in-out infinite; }`;
      }

      css += `
        ${fSel} { ${s.frontCss} ${extraAnim} }
        ${rSel} { color: ${s.frontRedColor} !important; }
        ${bSel} { ${s.backCss} ${extraAnim} }
        ${shimmerRule}
      `;
    });
    const st = document.createElement('style');
    st.id = 'card-skins-styles';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function renderMiniPreview(skinId) {
    const s = getSkin(skinId);
    return `<div style="display:flex;align-items:center;justify-content:center;gap:5px;height:52px;padding:2px;">
      <div class="cskin-front-${s.id} red" style="width:30px;height:44px;border-radius:5px;border:1.5px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;font-weight:900;line-height:1;"><span>A</span><span>♥</span></div>
      <div class="cskin-back-${s.id}" style="width:30px;height:44px;border-radius:5px;border:1.5px solid;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;">✦</div>
    </div>`;
  }

  if (typeof document !== 'undefined') {
    if (document.head) injectCardSkinStyles();
    else document.addEventListener('DOMContentLoaded', injectCardSkinStyles, { once: true });
  }

  return { SKINS, getSkin, injectCardSkinStyles, renderMiniPreview };
});
