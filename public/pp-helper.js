(function () {
    if (window.__PP_HELPER_LOADED__) return;
    window.__PP_HELPER_LOADED__ = true;

    const meta = window.__GAME_USER__ || {};
    const urlParams = new URLSearchParams(window.location.search);
    const currentUser = meta.username || urlParams.get('user') || 'demo1';
    const gameName = meta.gameName || '🎧 DJ Mèo (DJ Neko)';
    let customBalance = typeof meta.balance === 'number' ? meta.balance : 500.00;
    let lastRemoteBal = null;
    let remoteScale = 1000; // Pragmatic VND mode uses raw VND (1000 đ = 1 lobby credit)
    let isCommitting = false;
    let commitChain = Promise.resolve();

    function formatVND(num) {
        return (Math.max(0, Number(num) || 0) * 1000).toLocaleString('vi-VN') + ' đ';
    }

    function injectTopBar() {
        if (document.getElementById('pp-top-bar')) return;
        const bar = document.createElement('div');
        bar.id = 'pp-top-bar';
        bar.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0;
            height: 44px;
            background: linear-gradient(180deg, rgba(18, 12, 34, 0.98), rgba(10, 8, 22, 0.95));
            border-bottom: 1px solid rgba(249, 115, 22, 0.38);
            display: flex; align-items: center; justify-content: space-between; gap: 6px;
            padding: 0 8px; z-index: 99999999;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            box-sizing: border-box;
        `;
        bar.innerHTML = `
            <a href="${window.location.origin}/" style="display:inline-flex;align-items:center;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:5px 10px;border-radius:8px;font-size:11.5px;font-weight:700;text-decoration:none;white-space:nowrap;flex-shrink:0;">← Sảnh</a>
            <div style="display:flex;align-items:center;gap:5px;min-width:0;flex:1;justify-content:center;">
                <span style="font-size:12px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${gameName}</span>
                <span style="background:rgba(249,115,22,0.22);color:#fdba74;border:1px solid rgba(249,115,22,0.5);font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;flex-shrink:0;">PRAGMATIC</span>
            </div>
            <div style="display:inline-flex;align-items:center;gap:5px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.38);padding:4px 9px;border-radius:999px;white-space:nowrap;flex-shrink:0;">
                <span style="width:6px;height:6px;border-radius:50%;background:#10b981;display:inline-block;"></span>
                <span id="ppLiveBal" style="font-size:11.5px;font-weight:800;color:#38bdf8;font-variant-numeric:tabular-nums;">${formatVND(customBalance)}</span>
            </div>
        `;
        document.documentElement.appendChild(bar);
        const st = document.createElement('style');
        st.textContent = `body { padding-top: 44px !important; box-sizing: border-box !important; }`;
        document.documentElement.appendChild(st);
    }

    function updateBalUI(bal) {
        const el = document.getElementById('ppLiveBal');
        if (el) el.textContent = formatVND(bal);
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
                    updateBalUI(customBalance);
                }
            } catch (e) {} finally {
                isCommitting = false;
            }
        });
        commitChain = task.catch(() => {});
    }

    function rewritePpUrl(url) {
        if (typeof url !== 'string') return url;
        if (url.includes('demogamesfree.pragmaticplay.net') && !url.startsWith(window.location.origin)) {
            const clean = url.replace(/^https?:\/\//i, '');
            return window.location.origin + '/__ext/https/' + clean;
        }
        if (url.startsWith('/gs2c/ge/') || url.startsWith('/gs2c/v3/')) {
            return window.location.origin + '/__ext/https/demogamesfree.pragmaticplay.net' + url;
        }
        return url;
    }

    function patchGameServiceText(txt) {
        if (typeof txt !== 'string' || !txt.includes('balance=')) return txt;
        const m = txt.match(/(?:^|&)balance=([0-9,]+(?:\.[0-9]+)?)/);
        if (!m) return txt;
        const rawRemote = parseFloat(m[1].replace(/,/g, ''));
        if (!Number.isFinite(rawRemote)) return txt;

        if (lastRemoteBal === null) {
            remoteScale = rawRemote >= 50000 ? 1000 : 1;
            lastRemoteBal = rawRemote;
        } else {
            const delta = Number(((rawRemote - lastRemoteBal) / remoteScale).toFixed(2));
            lastRemoteBal = rawRemote;
            if (Math.abs(delta) >= 0.01) {
                customBalance = Math.max(0, Number((customBalance + delta).toFixed(2)));
                updateBalUI(customBalance);
                commitDelta(delta);
            }
        }

        const displayNum = (customBalance * remoteScale).toFixed(2);
        return txt
            .replace(/(^|&)balance=[0-9,]+(?:\.[0-9]+)?/g, `$1balance=${displayNum}`)
            .replace(/(^|&)balance_cash=[0-9,]+(?:\.[0-9]+)?/g, `$1balance_cash=${displayNum}`);
    }

    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        this.__ppUrl = typeof url === 'string' ? url : '';
        return origOpen.call(this, method, rewritePpUrl(url), ...rest);
    };
    XMLHttpRequest.prototype.send = function (...args) {
        if (this.__ppUrl && this.__ppUrl.includes('gameService')) {
            this.addEventListener('readystatechange', function () {
                if (this.readyState === 4 && this.status === 200 && (!this.responseType || this.responseType === 'text')) {
                    try {
                        const patched = patchGameServiceText(this.responseText);
                        Object.defineProperty(this, 'responseText', { get: () => patched, configurable: true });
                        Object.defineProperty(this, 'response', { get: () => patched, configurable: true });
                    } catch (e) {}
                }
            });
        }
        return origSend.apply(this, args);
    };

    window.fetch = async function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        const newUrl = rewritePpUrl(url);
        if (newUrl !== url) {
            input = typeof input === 'string' ? newUrl : new Request(newUrl, input);
        }
        const resp = await rawFetch(input, init);
        if (url && url.includes('gameService')) {
            try {
                const txt = await resp.clone().text();
                const patched = patchGameServiceText(txt);
                return new Response(patched, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
            } catch (e) {}
        }
        return resp;
    };

    setInterval(async () => {
        if (isCommitting) return;
        try {
            const res = await rawFetch(window.location.origin + '/api/state?user=' + encodeURIComponent(currentUser));
            const d = await res.json();
            if (typeof d.balance === 'number' && !isCommitting && Math.abs(customBalance - d.balance) > 0.01) {
                customBalance = Math.max(0, d.balance);
                updateBalUI(customBalance);
            }
        } catch (e) {}
    }, 2500);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injectTopBar);
    else injectTopBar();
})();
