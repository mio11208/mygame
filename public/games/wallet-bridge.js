(function () {
  if (window.GameWallet) return;

  const params = new URLSearchParams(window.location.search);
  const urlUser = params.get('user');
  const urlToken = params.get('token') || params.get('authToken');
  if (urlToken) {
    try { localStorage.setItem('game_token', urlToken); } catch (e) {}
  }

  let storedUser = '';
  try {
    const raw = localStorage.getItem('user_session') || localStorage.getItem('currentUser');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username) storedUser = parsed.username;
    }
  } catch (e) {}

  const username = (urlUser || storedUser || 'demo1').trim();
  const token = urlToken || (function () {
    try { return localStorage.getItem('game_token') || ''; } catch (e) { return ''; }
  })();

  let currentBalance = 0;
  let initialized = false;
  let muted = false;
  let inFlightCount = 0;
  let mutationChain = Promise.resolve();
  let onBalanceCb = null;
  let audioCtx = null;
  let lastMoneySfxAt = 0;

  try {
    muted = localStorage.getItem('gw_muted') === '1';
  } catch (e) {}

  function formatVND(units) {
    const safe = Math.max(0, Number(units) || 0);
    return Math.round(safe * 1000).toLocaleString('vi-VN') + ' đ';
  }

  function formatShort(units) {
    const safe = Math.max(0, Number(units) || 0);
    const vnd = Math.round(safe * 1000);
    if (vnd >= 1e9) {
      const b = vnd / 1e9;
      return (Number.isInteger(b) ? b : b.toFixed(2)) + 'B';
    }
    if (vnd >= 1000000) {
      const m = vnd / 1000000;
      return (Number.isInteger(m) ? m : m.toFixed(1)) + 'M';
    }
    if (vnd >= 1000) {
      const k = vnd / 1000;
      return (Number.isInteger(k) ? k : k.toFixed(1)) + 'K';
    }
    return String(vnd);
  }

  function authHeaders(extra) {
    const h = Object.assign({ 'Content-Type': 'application/json' }, extra || {});
    if (token) h['x-auth-token'] = token;
    return h;
  }

  function updateHudBalance(bal) {
    const el = document.getElementById('gwBalance');
    if (el) {
      el.textContent = formatVND(bal);
    }
  }

  function flashBalance(isWin) {
    const pill = document.getElementById('gwBalPill');
    if (!pill) return;
    pill.classList.remove('gw-flash-win', 'gw-flash-bet');
    void pill.offsetWidth;
    pill.classList.add(isWin ? 'gw-flash-win' : 'gw-flash-bet');
  }

  function notifyBalance(bal) {
    currentBalance = Math.max(0, Number(Number(bal).toFixed(2)) || 0);
    updateHudBalance(currentBalance);
    if (typeof onBalanceCb === 'function') {
      try { onBalanceCb(currentBalance); } catch (e) {}
    }
  }

  function injectHud(gameName) {
    if (document.getElementById('gwTopHud')) return;

    const style = document.createElement('style');
    style.textContent = `
      .gw-top-hud {
        position: fixed;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        width: 100%;
        max-width: 480px;
        height: 48px;
        padding: 0 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        background: linear-gradient(180deg, rgba(10, 15, 28, 0.96), rgba(15, 23, 42, 0.9));
        border-bottom: 1px solid rgba(250, 204, 21, 0.28);
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        z-index: 9999;
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
      }
      .gw-back-btn {
        height: 32px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.22);
        background: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        text-decoration: none;
        flex-shrink: 0;
        transition: transform 0.12s, background 0.15s;
      }
      .gw-back-btn:active { transform: scale(0.95); background: rgba(255, 255, 255, 0.2); }
      .gw-title {
        flex: 1;
        min-width: 0;
        color: #fde68a;
        font-size: 13px;
        font-weight: 800;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        letter-spacing: 0.2px;
      }
      .gw-right {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .gw-bal-pill {
        height: 30px;
        padding: 0 9px;
        border-radius: 999px;
        background: linear-gradient(180deg, rgba(16, 185, 129, 0.22), rgba(5, 150, 105, 0.28));
        border: 1px solid rgba(52, 211, 153, 0.55);
        color: #a7f3d0;
        font-size: 11.5px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .gw-bal-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34d399;
        box-shadow: 0 0 6px #34d399;
        flex-shrink: 0;
      }
      .gw-bal-pill.gw-flash-win {
        transform: scale(1.08);
        border-color: #facc15;
        color: #fef08a;
        box-shadow: 0 0 12px rgba(250, 204, 21, 0.6);
      }
      .gw-bal-pill.gw-flash-bet {
        transform: scale(0.95);
        border-color: #fb7185;
        color: #fecdd3;
      }
      .gw-sound-btn {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.08);
        color: #fff;
        font-size: 14px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        flex-shrink: 0;
      }
      .gw-toast {
        position: fixed;
        top: 56px;
        left: 50%;
        transform: translateX(-50%) translateY(-10px);
        max-width: min(92vw, 420px);
        padding: 8px 14px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.94);
        border: 1px solid rgba(250, 204, 21, 0.45);
        color: #fef08a;
        font-size: 12px;
        font-weight: 700;
        z-index: 10000;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s, transform 0.2s;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
      }
      .gw-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .gw-toast.error {
        border-color: rgba(248, 113, 113, 0.7);
        color: #fecaca;
      }
      .gw-toast.win {
        border-color: rgba(52, 211, 153, 0.75);
        color: #6ee7b7;
      }
      @keyframes gwCoinFloatUp {
        0% { opacity: 0; transform: translate(-50%, 6px) scale(0.82); }
        18% { opacity: 1; transform: translate(-50%, -4px) scale(1.08); }
        70% { opacity: 1; transform: translate(-50%, -26px) scale(1); }
        100% { opacity: 0; transform: translate(-50%, -42px) scale(0.92); }
      }
      .gw-coin-float {
        position: fixed;
        z-index: 10002;
        pointer-events: none;
        padding: 3px 9px;
        border-radius: 999px;
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.96), rgba(245, 158, 11, 0.96));
        color: #451a03;
        font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
        font-size: 11.5px;
        font-weight: 900;
        white-space: nowrap;
        box-shadow: 0 4px 14px rgba(245, 158, 11, 0.55);
        animation: gwCoinFloatUp 0.95s ease-out forwards;
      }
    `;
    document.head.appendChild(style);

    const hud = document.createElement('div');
    hud.id = 'gwTopHud';
    hud.className = 'gw-top-hud';
    hud.innerHTML = `
      <a class="gw-back-btn" href="/" id="gwBackBtn">← Sảnh</a>
      <div class="gw-title" id="gwGameTitle"></div>
      <div class="gw-right">
        <div class="gw-bal-pill" id="gwBalPill"><span class="gw-bal-dot"></span><span id="gwBalance">...</span></div>
        <button class="gw-sound-btn" id="gwSoundBtn" type="button" title="Âm thanh">${muted ? '🔇' : '🔊'}</button>
      </div>
    `;
    document.body.prepend(hud);
    const titleEl = document.getElementById('gwGameTitle');
    if (titleEl) titleEl.textContent = gameName || 'GAMEVUI 24H';

    const soundBtn = document.getElementById('gwSoundBtn');
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        muted = !muted;
        try { localStorage.setItem('gw_muted', muted ? '1' : '0'); } catch (e) {}
        soundBtn.textContent = muted ? '🔇' : '🔊';
        if (!muted) playTone('bet');
      });
    }

    const toast = document.createElement('div');
    toast.id = 'gwToast';
    toast.className = 'gw-toast';
    document.body.appendChild(toast);
  }

  let toastTimer = null;
  function showToast(msg, kind) {
    const el = document.getElementById('gwToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'gw-toast show' + (kind ? ' ' + kind : '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  function ensureAudio() {
    if (muted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function spawnFloatingGain(deltaUnits) {
    try {
      const safe = Number(deltaUnits) || 0;
      if (safe <= 0.005) return;
      const pill = document.getElementById('gwBalPill');
      const rect = pill ? pill.getBoundingClientRect() : null;
      const el = document.createElement('div');
      el.className = 'gw-coin-float';
      el.textContent = '+' + formatVND(safe);
      if (rect && rect.width > 0) {
        el.style.left = Math.min(window.innerWidth - 60, Math.max(60, rect.left + rect.width / 2)) + 'px';
        el.style.top = Math.max(10, rect.bottom + 4) + 'px';
      } else {
        el.style.left = '50%';
        el.style.top = '52px';
      }
      document.body.appendChild(el);
      setTimeout(function () { el.remove(); }, 1000);
    } catch (e) {}
  }

  function playMoneySound(amountUnits) {
    const nowMs = Date.now();
    if (nowMs - lastMoneySfxAt < 160) return;
    lastMoneySfxAt = nowMs;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const tone = function (freq, dur, vol, wave, offset, endFreq) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = now + (offset || 0);
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(vol || 0.09, t0 + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.025);
      };

      const big = Number(amountUnits) >= 50; // >= 50.000 đ
      if (big) {
        const notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0];
        notes.forEach(function (f, i) {
          const off = i * 0.065;
          tone(f, 0.24, 0.09, 'sine', off);
          tone(f * 2, 0.14, 0.032, 'triangle', off + 0.01);
        });
        // Warm shimmer finish
        tone(1568.0, 0.38, 0.045, 'triangle', 0.30, 1572.0);
        tone(2093.0, 0.42, 0.05, 'sine', 0.34, 2098.0);
      } else {
        // Crisp metallic two-coin "keng-ting!" chime
        tone(1318.5, 0.16, 0.085, 'sine', 0);
        tone(2637.0, 0.09, 0.028, 'triangle', 0.005);
        tone(1760.0, 0.19, 0.085, 'sine', 0.065);
        tone(2093.0, 0.26, 0.095, 'sine', 0.12);
        tone(4186.0, 0.12, 0.022, 'triangle', 0.125);
      }
    } catch (e) {}
  }

  function playNoiseBurst(ctx, dur, filterFreq, q, vol, offset) {
    try {
      const sampleRate = ctx.sampleRate || 44100;
      const len = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq || 1400, ctx.currentTime + (offset || 0));
      filter.Q.setValueAtTime(q || 1.1, ctx.currentTime + (offset || 0));
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + (offset || 0);
      gain.gain.setValueAtTime(vol || 0.14, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.015);
    } catch (e) {}
  }

  function playTone(type) {
    if (type === 'money' || type === 'coin') {
      playMoneySound(10);
      return;
    }
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const playBeep = function (freq, endFreq, dur, vol, wave, offset) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = wave || 'sine';
        osc.frequency.setValueAtTime(freq, now + (offset || 0));
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + (offset || 0) + dur);
        }
        gain.gain.setValueAtTime(vol || 0.08, now + (offset || 0));
        gain.gain.exponentialRampToValueAtTime(0.001, now + (offset || 0) + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + (offset || 0));
        osc.stop(now + (offset || 0) + dur + 0.02);
      };
      if (type === 'shoot') {
        playBeep(620, 210, 0.075, 0.045, 'triangle', 0);
      } else if (type === 'hit') {
        playBeep(360, 180, 0.045, 0.03, 'square', 0);
      } else if (type === 'bet') {
        playBeep(520, 740, 0.07, 0.06, 'sine', 0);
      } else if (type === 'card_select') {
        playNoiseBurst(ctx, 0.028, 2800, 1.8, 0.11, 0);
        playBeep(880, 1120, 0.032, 0.035, 'sine', 0);
      } else if (type === 'card' || type === 'card_play') {
        playNoiseBurst(ctx, 0.062, 1400, 1.0, 0.22, 0);
        playBeep(185, 85, 0.075, 0.12, 'triangle', 0);
      } else if (type === 'card_chop') {
        playNoiseBurst(ctx, 0.075, 1150, 0.85, 0.28, 0);
        playBeep(140, 52, 0.14, 0.2, 'triangle', 0);
        playNoiseBurst(ctx, 0.055, 1900, 1.2, 0.18, 0.045);
        playBeep(1046.5, 1046.5, 0.16, 0.065, 'triangle', 0.03);
        playBeep(1568.0, 1568.0, 0.22, 0.06, 'sine', 0.06);
      } else if (type === 'card_pass') {
        playBeep(240, 140, 0.065, 0.07, 'sine', 0);
      } else if (type === 'card_deal') {
        [0, 0.055, 0.11, 0.165].forEach(function (off, i) {
          playNoiseBurst(ctx, 0.036, 1750 + i * 220, 1.4, 0.15, off);
        });
      } else if (type === 'card_shuffle') {
        [0, 0.028, 0.056, 0.084, 0.112, 0.14, 0.17, 0.21].forEach(function (off, i) {
          playNoiseBurst(ctx, 0.024, 1500 + i * 160, 1.6, 0.11, off);
        });
        playBeep(260, 130, 0.05, 0.06, 'triangle', 0.24);
      } else if (type === 'card_deal_tick') {
        playNoiseBurst(ctx, 0.024, 2100 + Math.random() * 500, 1.7, 0.085, 0);
        playBeep(520, 290, 0.028, 0.03, 'sine', 0.008);
      } else if (type === 'card_fan') {
        [0, 0.045, 0.09].forEach(function (off, i) {
          playNoiseBurst(ctx, 0.03, 1900 + i * 520, 1.7, 0.12, off);
        });
        playBeep(660, 990, 0.08, 0.035, 'triangle', 0.02);
      } else if (type === 'card_heo') {
        playNoiseBurst(ctx, 0.09, 900, 0.75, 0.24, 0);
        playBeep(110, 48, 0.28, 0.22, 'triangle', 0);
        playBeep(220, 165, 0.24, 0.11, 'sawtooth', 0.01);
        playBeep(523.25, 523.25, 0.18, 0.06, 'triangle', 0.04);
      } else if (type === 'card_combo') {
        playNoiseBurst(ctx, 0.06, 1500, 1.0, 0.18, 0);
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          playBeep(f, f * 1.02, 0.14, 0.075, 'triangle', i * 0.045);
        });
      } else if (type === 'slot_spin') {
        playNoiseBurst(ctx, 0.18, 1200, 0.7, 0.14, 0);
        playBeep(130, 62, 0.14, 0.14, 'sine', 0);
        playBeep(260, 520, 0.12, 0.06, 'triangle', 0.03);
      } else if (type === 'slot_stop') {
        playBeep(140, 58, 0.065, 0.09, 'triangle', 0);
        playNoiseBurst(ctx, 0.028, 800, 1.2, 0.08, 0);
      } else if (type === 'slot_cascade') {
        playBeep(440, 880, 0.09, 0.08, 'triangle', 0);
        playBeep(660, 1320, 0.11, 0.065, 'sine', 0.05);
        playNoiseBurst(ctx, 0.045, 2400, 1.5, 0.09, 0.01);
      } else if (type === 'slot_bonus') {
        playBeep(110, 55, 0.3, 0.18, 'sawtooth', 0);
        playNoiseBurst(ctx, 0.22, 1600, 0.8, 0.14, 0);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          playBeep(f, f, 0.28, 0.08, 'triangle', 0.08 + i * 0.055);
        });
      } else if (type === 'jackpot') {
        playBeep(130.81, 65.4, 0.35, 0.18, 'triangle', 0);
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0, 2093.0].forEach(function (f, i) {
          playBeep(f, f * 1.005, 0.32, 0.085, i % 2 === 0 ? 'triangle' : 'sine', i * 0.075);
        });
      } else if (type === 'dice') {
        playBeep(260, 190, 0.05, 0.05, 'square', 0);
        playBeep(310, 220, 0.05, 0.04, 'square', 0.08);
        playBeep(290, 160, 0.05, 0.04, 'square', 0.16);
      } else if (type === 'win') {
        playBeep(523.25, 523.25, 0.12, 0.08, 'triangle', 0);
        playBeep(659.25, 659.25, 0.12, 0.08, 'triangle', 0.09);
        playBeep(783.99, 1046.5, 0.24, 0.09, 'triangle', 0.18);
      } else if (type === 'lose') {
        playBeep(300, 170, 0.22, 0.06, 'sawtooth', 0);
      }
    } catch (e) {}
  }

  async function fetchBalance() {
    if (inFlightCount > 0) return currentBalance;
    try {
      const res = await fetch('/api/user/balance?user=' + encodeURIComponent(username), {
        method: 'GET',
        headers: authHeaders()
      });
      if (!res.ok) return currentBalance;
      const data = await res.json();
      if (data && typeof data.balance === 'number' && inFlightCount === 0) {
        const prevBal = currentBalance;
        notifyBalance(data.balance);
        if (initialized && data.balance > prevBal + 0.005) {
          const diff = data.balance - prevBal;
          flashBalance(true);
          playMoneySound(diff);
          spawnFloatingGain(diff);
        }
      }
    } catch (e) {}
    return currentBalance;
  }

  function applyDelta(delta) {
    const safeDelta = Number(Number(delta).toFixed(2));
    if (!Number.isFinite(safeDelta) || safeDelta === 0) {
      return Promise.resolve({ ok: true, balance: currentBalance, delta: 0 });
    }

    const task = mutationChain.then(async function () {
      if (safeDelta < 0 && currentBalance + safeDelta < -0.001) {
        return { ok: false, reason: 'INSUFFICIENT', balance: currentBalance };
      }
      inFlightCount++;
      try {
        const res = await fetch('/api/user/balance', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ username: username, delta: safeDelta })
        });
        if (!res.ok) {
          return { ok: false, reason: 'HTTP_' + res.status, balance: currentBalance };
        }
        const data = await res.json();
        if (data && data.ok && typeof data.balance === 'number') {
          notifyBalance(data.balance);
          flashBalance(safeDelta > 0);
          if (safeDelta > 0) {
            playMoneySound(safeDelta);
            spawnFloatingGain(safeDelta);
          }
          return { ok: true, balance: currentBalance, delta: safeDelta };
        }
        return { ok: false, reason: 'BAD_RESPONSE', balance: currentBalance };
      } catch (e) {
        return { ok: false, reason: 'NETWORK', balance: currentBalance };
      } finally {
        inFlightCount = Math.max(0, inFlightCount - 1);
      }
    });

    mutationChain = task.catch(function () {});
    return task;
  }

  let pollTimer = null;
  async function init(opts) {
    opts = opts || {};
    onBalanceCb = typeof opts.onBalance === 'function' ? opts.onBalance : null;
    if (document.readyState === 'loading') {
      await new Promise(function (resolve) { document.addEventListener('DOMContentLoaded', resolve, { once: true }); });
    }
    injectHud(opts.gameName || 'GAMEVUI 24H');
    document.addEventListener('pointerdown', ensureAudio, { once: true, passive: true });
    document.addEventListener('touchstart', ensureAudio, { once: true, passive: true });
    document.addEventListener('keydown', ensureAudio, { once: true, passive: true });
    await fetchBalance();
    initialized = true;
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(fetchBalance, 4000);
    // Start real-time presence heartbeat & live admin broadcast banner
    try {
      const m = (window.location.pathname || '').match(/\/games\/([^/.]+)\.html/i);
      const gid = m ? m[1].toLowerCase() : 'game';
      const gname = opts.gameName || gid;
      const startPres = function () {
        if (window.GamePresence) {
          window.GamePresence.start({
            origin: window.location.origin,
            username: username,
            token: token,
            gameId: gid,
            gameName: gname,
            category: (gid === 'tien-len' || gid === 'xi-dach' || gid === 'blackjack' || gid === 'rong-ho') ? 'Game Bài' : (gid === 'ban-ca' ? 'Bắn Cá' : 'Casino')
          });
        }
      };
      if (window.GamePresence) {
        startPres();
      } else {
        const ps = document.createElement('script');
        ps.src = window.location.origin + '/presence-client.js?v=1';
        ps.onload = startPres;
        (document.head || document.documentElement).appendChild(ps);
      }
    } catch (e) {}
    return currentBalance;
  }

  window.GameWallet = {
    username: username,
    token: token,
    init: init,
    fetchBalance: fetchBalance,
    applyDelta: applyDelta,
    getBalance: function () { return currentBalance; },
    isReady: function () { return initialized; },
    isMuted: function () { return muted; },
    formatVND: formatVND,
    formatShort: formatShort,
    showToast: showToast,
    playTone: playTone,
    playMoney: playMoneySound
  };
})();
