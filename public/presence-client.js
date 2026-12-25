(function () {
  if (window.GamePresence) return;

  let timer = null;
  let cfg = null;
  let lastSeenId = '';

  function getSessionKey(id) {
    return 'tambu_seen_bc_' + id;
  }

  function hasSeen(id) {
    if (!id) return true;
    if (lastSeenId === id) return true;
    try { return sessionStorage.getItem(getSessionKey(id)) === '1'; } catch (e) { return false; }
  }

  function markSeen(id) {
    lastSeenId = id;
    try { sessionStorage.setItem(getSessionKey(id), '1'); } catch (e) {}
  }

  function playAlertChime() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      if (ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      [660, 880, 1046.5].forEach(function (freq, idx) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.05, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.2);
      });
    } catch (e) {}
  }

  function showBroadcastBanner(bc) {
    if (!bc || !bc.id || !bc.content) return;
    if (hasSeen(bc.id)) return;
    markSeen(bc.id);

    const existing = document.getElementById('tambu-live-broadcast');
    if (existing) existing.remove();

    const lvl = bc.level || 'info';
    const palettes = {
      promo: { bg: 'linear-gradient(135deg, rgba(120,53,15,0.96), rgba(180,83,9,0.96))', border: '#fde047', badge: '🎁 PHÁT QUÀ / KHUYẾN MÃI', badgeBg: '#facc15', badgeColor: '#1c1917' },
      urgent: { bg: 'linear-gradient(135deg, rgba(127,29,29,0.97), rgba(185,28,28,0.96))', border: '#fca5a5', badge: '🚨 THÔNG BÁO KHẨN', badgeBg: '#fef08a', badgeColor: '#7f1d1d' },
      info: { bg: 'linear-gradient(135deg, rgba(15,23,42,0.97), rgba(30,58,138,0.96))', border: '#38bdf8', badge: '📢 THÔNG BÁO SERVER', badgeBg: '#38bdf8', badgeColor: '#082f49' }
    };
    const pal = palettes[lvl] || palettes.info;

    const el = document.createElement('div');
    el.id = 'tambu-live-broadcast';
    el.style.cssText = [
      'position:fixed',
      'top:54px',
      'left:50%',
      'transform:translateX(-50%) translateY(-16px)',
      'width:min(94vw,440px)',
      'z-index:2147483640',
      'background:' + pal.bg,
      'border:1.5px solid ' + pal.border,
      'border-radius:14px',
      'padding:10px 12px',
      'color:#fff',
      'font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,sans-serif',
      'box-shadow:0 12px 32px rgba(0,0,0,0.58),0 0 18px rgba(250,204,21,0.22)',
      'opacity:0',
      'transition:opacity 0.28s ease,transform 0.28s ease',
      'pointer-events:auto'
    ].join(';');

    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;';

    const tag = document.createElement('span');
    tag.style.cssText = 'display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:9.5px;font-weight:900;letter-spacing:0.3px;background:' + pal.badgeBg + ';color:' + pal.badgeColor + ';';
    tag.textContent = bc.title ? ('📢 ' + bc.title) : pal.badge;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = 'width:22px;height:22px;border-radius:50%;border:1px solid rgba(255,255,255,0.35);background:rgba(0,0,0,0.25);color:#fff;font-size:11px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;flex-shrink:0;';

    const body = document.createElement('div');
    body.style.cssText = 'font-size:12.5px;font-weight:700;line-height:1.38;color:#f8fafc;word-break:break-word;';
    body.textContent = bc.content;

    topRow.appendChild(tag);
    topRow.appendChild(closeBtn);
    el.appendChild(topRow);
    el.appendChild(body);
    (document.body || document.documentElement).appendChild(el);

    requestAnimationFrame(function () {
      el.style.opacity = '1';
      el.style.transform = 'translateX(-50%) translateY(0)';
    });

    let hideTimer = setTimeout(dismiss, 14000);
    function dismiss() {
      clearTimeout(hideTimer);
      el.style.opacity = '0';
      el.style.transform = 'translateX(-50%) translateY(-16px)';
      setTimeout(function () { if (el.parentNode) el.remove(); }, 300);
    }
    closeBtn.addEventListener('click', dismiss);
    el.addEventListener('click', function (ev) { if (ev.target === body) dismiss(); });
    playAlertChime();
  }

  function buildUrl() {
    const base = (cfg && cfg.origin) ? cfg.origin : window.location.origin;
    return base.replace(/\/$/, '') + '/api/presence';
  }

  async function ping(offline) {
    if (!cfg || !cfg.username) return;
    const payload = offline
      ? { username: cfg.username, offline: true }
      : {
          username: cfg.username,
          gameId: cfg.gameId || 'lobby',
          gameName: cfg.gameName || '🏠 Sảnh Chính',
          category: cfg.category || 'Sảnh'
        };
    const url = buildUrl();
    if (offline) {
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon(url, new Blob([JSON.stringify(payload)], { type: 'text/plain' }));
          return;
        }
      } catch (e) {}
    }
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (cfg.token) headers['Authorization'] = 'Bearer ' + cfg.token;
      const res = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload),
        keepalive: Boolean(offline)
      });
      if (!offline && res.ok) {
        const d = await res.json();
        if (d && d.broadcast) showBroadcastBanner(d.broadcast);
      }
    } catch (e) {}
  }

  function onVis() {
    if (document.visibilityState === 'visible' && cfg) ping(false);
  }

  function onHide() {
    if (cfg) ping(true);
  }

  function start(opts) {
    if (!opts || !opts.username) return;
    cfg = {
      origin: opts.origin || window.location.origin,
      username: String(opts.username).trim().toLowerCase(),
      token: opts.token || '',
      gameId: opts.gameId || 'lobby',
      gameName: opts.gameName || '🏠 Sảnh Chính',
      category: opts.category || 'Sảnh'
    };
    if (!cfg.username) return;
    ping(false);
    if (timer) clearInterval(timer);
    timer = setInterval(function () { ping(false); }, 15000);
    document.removeEventListener('visibilitychange', onVis);
    document.addEventListener('visibilitychange', onVis);
    window.removeEventListener('pagehide', onHide);
    window.addEventListener('pagehide', onHide);
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (cfg) ping(true);
    cfg = null;
  }

  window.GamePresence = {
    start: start,
    stop: stop,
    ping: function () { return ping(false); },
    showBroadcast: showBroadcastBanner
  };
})();
