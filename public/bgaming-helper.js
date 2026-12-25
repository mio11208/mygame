(function () {
    if (window.__BGAMING_HELPER_LOADED__) return;
    window.__BGAMING_HELPER_LOADED__ = true;

    const meta = window.__GAME_USER__ || {};
    const urlParams = new URLSearchParams(window.location.search);
    const currentUser = meta.username || urlParams.get('user') || 'demo1';
    const gameSlug = meta.gameSlug || '';
    const gameName = meta.gameName || gameSlug || 'BGaming';
    const gameBadge = meta.gameBadge || 'DEMO';

    let customBalance = typeof meta.balance === 'number' ? meta.balance : 500.00;
    let lastRemoteTotal = null;
    let isCommitting = false;
    let commitChain = Promise.resolve();

    function formatVND(num) {
        return (Math.max(0, Number(num) || 0) * 1000).toLocaleString('vi-VN') + ' đ';
    }

    function injectTopBar() {
        if (document.getElementById('bg-top-bar')) return;
        const topBar = document.createElement('div');
        topBar.id = 'bg-top-bar';
        topBar.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0;
            height: 44px;
            background: linear-gradient(180deg, rgba(12, 21, 39, 0.98) 0%, rgba(8, 14, 26, 0.95) 100%);
            border-bottom: 1px solid rgba(255, 255, 255, 0.14);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            padding: 0 8px;
            z-index: 99999999;
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            box-shadow: 0 4px 15px rgba(0,0,0,0.5);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            box-sizing: border-box;
        `;
        topBar.innerHTML = `
            <a href="${window.location.origin}/" style="display:inline-flex; align-items:center; gap:4px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.18); color:#f3f4f6; padding:5px 10px; border-radius:8px; font-size:11.5px; font-weight:700; text-decoration:none; white-space:nowrap; flex-shrink:0;">
                ← Sảnh
            </a>
            <div style="display:flex; align-items:center; gap:5px; min-width:0; flex:1; justify-content:center;">
                <span style="font-size:12px; font-weight:800; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${gameName}</span>
                <span style="background:rgba(245, 158, 11, 0.2); color:#fbbf24; border:1px solid rgba(245, 158, 11, 0.45); font-size:9px; font-weight:800; padding:1px 5px; border-radius:4px; white-space:nowrap; flex-shrink:0;">${gameBadge}</span>
            </div>
            <div style="display:inline-flex; align-items:center; gap:5px; background:rgba(16, 185, 129, 0.14); border:1px solid rgba(16, 185, 129, 0.38); padding:4px 9px; border-radius:999px; white-space:nowrap; flex-shrink:0;">
                <div style="width:6px; height:6px; border-radius:50%; background:#10b981; box-shadow:0 0 8px #10b981;"></div>
                <span id="bgLiveBal" style="font-size:11.5px; font-weight:800; color:#38bdf8; font-variant-numeric:tabular-nums;">${formatVND(customBalance)}</span>
            </div>
        `;
        document.documentElement.appendChild(topBar);

        const style = document.createElement('style');
        style.textContent = `body { padding-top: 44px !important; box-sizing: border-box !important; }`;
        document.documentElement.appendChild(style);
    }

    function checkZeroBalanceAlert(bal) {
        let alertEl = document.getElementById('bg-zero-alert');
        if (bal <= 0) {
            if (!alertEl) {
                alertEl = document.createElement('div');
                alertEl.id = 'bg-zero-alert';
                alertEl.style.cssText = `
                    position: fixed;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.85);
                    backdrop-filter: blur(6px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 999999999;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                `;
                alertEl.innerHTML = `
                    <div style="background:#131f38; border:1px solid rgba(239, 68, 68, 0.45); border-radius:16px; padding:24px 20px; max-width:360px; width:90%; text-align:center; box-shadow:0 20px 50px rgba(0,0,0,0.8); color:#fff;">
                        <div style="font-size:36px; margin-bottom:8px;">⚠️</div>
                        <h3 style="color:#ef4444; font-size:18px; margin-bottom:8px; font-weight:800;">Số Dư Đã Hết (0 đ)</h3>
                        <p style="color:#cbd5e1; font-size:13px; line-height:1.5; margin-bottom:18px;">Bạn đã sử dụng hết tiền trong ví.<br>Vui lòng quay lại sảnh hoặc nhập Giftcode để tiếp tục chơi!</p>
                        <a href="${window.location.origin}/" style="background:linear-gradient(180deg, #f59e0b 0%, #d97706 100%); color:#000; font-weight:800; padding:10px 24px; border-radius:8px; font-size:14px; text-decoration:none; display:inline-block;">Về Sảnh Chờ</a>
                    </div>
                `;
                document.documentElement.appendChild(alertEl);
            }
        } else if (alertEl) {
            alertEl.remove();
        }
    }

    function updateLiveDisplay(bal) {
        const el = document.getElementById('bgLiveBal');
        if (el) el.textContent = formatVND(bal);
        checkZeroBalanceAlert(bal);
    }

    const rawFetch = window.fetch.bind(window);

    function commitDelta(delta) {
        if (!delta || Math.abs(delta) < 0.005) return;
        const task = commitChain.then(async () => {
            isCommitting = true;
            try {
                const res = await rawFetch(window.location.origin + '/api/state', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: currentUser, delta: delta })
                });
                const data = await res.json();
                if (data && typeof data.balance === 'number') {
                    customBalance = Math.max(0, Number(data.balance.toFixed(2)));
                    updateLiveDisplay(customBalance);
                }
            } catch (e) {
                console.error('[BGaming Helper Commit Error]', e);
            } finally {
                isCommitting = false;
            }
        });
        commitChain = task.catch(() => {});
    }

    const WAGER_CMDS = new Set(['spin', 'bet', 'play', 'deal', 'flip', 'roll', 'start', 'place_bet']);
    const SAFE_CMDS = new Set(['init', 'cashout', 'collect', 'stand', 'finish', 'hit', 'open', 'state']);

    window.fetch = async function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        const optApi = (window.__OPTIONS__ && window.__OPTIONS__.api) ? window.__OPTIONS__.api : '';
        const isBgamingApi = (optApi && url.includes(optApi)) || (gameSlug && url.includes('/api/' + gameSlug + '/'));

        if (isBgamingApi && init && init.body) {
            let reqBody = null;
            try {
                reqBody = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
            } catch (e) {}

            const command = reqBody && reqBody.command ? String(reqBody.command).toLowerCase() : '';

            if (command && WAGER_CMDS.has(command) && !SAFE_CMDS.has(command) && customBalance <= 0) {
                checkZeroBalanceAlert(customBalance);
                return new Response(JSON.stringify({
                    errors: [{ code: 1001, desc: 'Số dư ví đã hết (0 đ). Vui lòng quay lại sảnh hoặc nhập Giftcode!' }]
                }), {
                    status: 422,
                    headers: { 'Content-Type': 'application/json' }
                });
            }

            const response = await rawFetch(input, init);
            try {
                const clone = response.clone();
                const json = await clone.json();

                if (json && json.balance && typeof json.balance.wallet === 'number') {
                    const gameSub = typeof json.balance.game === 'number' ? json.balance.game : 0;

                    if (command === 'init') {
                        lastRemoteTotal = json.balance.wallet + gameSub;
                        json.balance.wallet = Math.max(0, Math.round(customBalance * 100) - gameSub);
                        if (json.options && json.options.currency) {
                            json.options.currency.symbol = 'đ';
                        }
                        updateLiveDisplay(customBalance);
                        return new Response(JSON.stringify(json), {
                            status: response.status,
                            statusText: response.statusText,
                            headers: response.headers
                        });
                    }

                    const newRemoteTotal = json.balance.wallet + gameSub;
                    if (lastRemoteTotal !== null) {
                        const delta = Number(((newRemoteTotal - lastRemoteTotal) / 100).toFixed(2));
                        lastRemoteTotal = newRemoteTotal;
                        if (Math.abs(delta) >= 0.01) {
                            customBalance = Math.max(0, Number((customBalance + delta).toFixed(2)));
                            updateLiveDisplay(customBalance);
                            commitDelta(delta);
                        }
                    } else {
                        lastRemoteTotal = newRemoteTotal;
                    }

                    json.balance.wallet = Math.max(0, Math.round(customBalance * 100) - gameSub);
                    return new Response(JSON.stringify(json), {
                        status: response.status,
                        statusText: response.statusText,
                        headers: response.headers
                    });
                }
            } catch (e) {
                return response;
            }
            return response;
        }

        return await rawFetch(input, init);
    };

    async function syncWalletFromAdmin() {
        if (isCommitting) return;
        try {
            const res = await rawFetch(window.location.origin + '/api/state?user=' + encodeURIComponent(currentUser));
            const data = await res.json();
            if (typeof data.balance === 'number' && !isNaN(data.balance)) {
                const safeBal = Math.max(0, data.balance);
                if (!isCommitting && Math.abs(customBalance - safeBal) > 0.01) {
                    customBalance = safeBal;
                    updateLiveDisplay(customBalance);
                }
            }
        } catch (e) {}
    }

    setInterval(syncWalletFromAdmin, 2000);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectTopBar);
    } else {
        injectTopBar();
    }

    (function startBgPresence() {
        const origin = window.location.origin;
        const gid = 'bg_' + (gameSlug || 'game');
        const gname = (window.__GAME_USER__ && window.__GAME_USER__.gameName) ? window.__GAME_USER__.gameName : ('🎮 ' + (gameSlug || 'BGaming'));
        let seenId = '';
        function showBc(bc) {
            if (!bc || !bc.id || !bc.content || seenId === bc.id) return;
            try { if (sessionStorage.getItem('tambu_seen_bc_' + bc.id) === '1') return; sessionStorage.setItem('tambu_seen_bc_' + bc.id, '1'); } catch (e) {}
            seenId = bc.id;
            const old = document.getElementById('tambu-live-broadcast');
            if (old) old.remove();
            const el = document.createElement('div');
            el.id = 'tambu-live-broadcast';
            const bg = bc.level === 'urgent' ? 'rgba(153,27,27,0.96)' : (bc.level === 'info' ? 'rgba(15,23,42,0.96)' : 'rgba(146,64,14,0.96)');
            const bd = bc.level === 'urgent' ? '#fca5a5' : (bc.level === 'info' ? '#38bdf8' : '#fde047');
            el.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);width:min(92vw,420px);z-index:2147483640;background:' + bg + ';border:1.5px solid ' + bd + ';border-radius:12px;padding:9px 12px;color:#fff;font-family:-apple-system,Segoe UI,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.6);';
            el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:10px;font-weight:900;color:#fde047;margin-bottom:2px;"><span></span><button type="button" style="border:0;background:rgba(0,0,0,0.3);color:#fff;border-radius:50%;width:20px;height:20px;cursor:pointer;">✕</button></div><div style="font-size:12px;font-weight:700;line-height:1.35;"></div>';
            el.querySelector('span').textContent = '📢 ' + (bc.title || 'Thông Báo Server');
            el.querySelectorAll('div')[1].textContent = bc.content;
            el.querySelector('button').onclick = () => el.remove();
            (document.body || document.documentElement).appendChild(el);
            setTimeout(() => { if (el.parentNode) el.remove(); }, 14000);
        }
        function ping(offline) {
            const url = origin + '/api/presence';
            const body = JSON.stringify(offline ? { username: currentUser, offline: true } : { username: currentUser, gameId: gid, gameName: gname, category: 'BGaming' });
            if (offline && navigator.sendBeacon) {
                try { navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' })); return; } catch (e) {}
            }
            rawFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }).then(r => r.json()).then(d => {
                if (d && d.broadcast) showBc(d.broadcast);
            }).catch(() => {});
        }
        ping(false);
        setInterval(() => ping(false), 15000);
        window.addEventListener('pagehide', () => ping(true));
    })();
})();
