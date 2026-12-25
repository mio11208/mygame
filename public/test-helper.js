(function() {
    if (window.__QA_HELPER_LOADED__) return;
    window.__QA_HELPER_LOADED__ = true;

    const REAL_LOCATION = window.location;
    const REAL_ORIGIN = REAL_LOCATION.origin;

    const fakeLoc = {
        get href() { return 'https://m.pg-demo.com' + REAL_LOCATION.pathname + REAL_LOCATION.search + REAL_LOCATION.hash; },
        set href(v) { REAL_LOCATION.href = v; },
        get origin() { return 'https://m.pg-demo.com'; },
        get protocol() { return 'https:'; },
        get host() { return 'm.pg-demo.com'; },
        get hostname() { return 'm.pg-demo.com'; },
        get port() { return ''; },
        get pathname() { return REAL_LOCATION.pathname; },
        get search() { return REAL_LOCATION.search; },
        get hash() { return REAL_LOCATION.hash; },
        get ancestorOrigins() { return REAL_LOCATION.ancestorOrigins; },
        reload() { return REAL_LOCATION.reload(); },
        replace(u) { return REAL_LOCATION.replace(u); },
        assign(u) { return REAL_LOCATION.assign(u); },
        toString() { return this.href; }
    };
    window.__PG_FAKE_LOC__ = fakeLoc;

    try {
        Object.defineProperty(Document.prototype, 'URL', { get: () => fakeLoc.href, configurable: true });
        Object.defineProperty(Document.prototype, 'documentURI', { get: () => fakeLoc.href, configurable: true });
        Object.defineProperty(Document.prototype, 'domain', { get: () => 'm.pg-demo.com', set: () => {}, configurable: true });
        Object.defineProperty(Document.prototype, 'referrer', { get: () => 'https://m.pg-demo.com/', configurable: true });
    } catch (e) {}

    // Guard Cocos cc.Node.prototype methods (e.g. setScale / dispatchEvent) against PG anti-tamper stub overwrites
    try {
        const rawDefineProp = Object.defineProperty;
        function guardNodeProto(Node) {
            if (!Node || !Node.prototype || Node.prototype.__pgNodeGuarded) return;
            Node.prototype.__pgNodeGuarded = true;
            for (const prop of ['setScale', 'dispatchEvent']) {
                let realFn = Node.prototype[prop];
                rawDefineProp.call(Object, Node.prototype, prop, {
                    configurable: true,
                    enumerable: true,
                    get() { return realFn; },
                    set(v) {
                        if (typeof v !== 'function') return;
                        if (v.length === 0) return;
                        if (prop === 'setScale' && v.length < 1) return;
                        realFn = v;
                    }
                });
            }
        }
        let _ccObj = window.cc;
        function attachCcGuard(v) {
            if (!v || typeof v !== 'object' || v.__pgCcGuarded) return;
            try { v.__pgCcGuarded = true; } catch (e) {}
            let _Node = v.Node;
            if (_Node) guardNodeProto(_Node);
            try {
                rawDefineProp.call(Object, v, 'Node', {
                    configurable: true,
                    enumerable: true,
                    get() { return _Node; },
                    set(n) { _Node = n; guardNodeProto(n); }
                });
            } catch (e) {}
        }
        if (_ccObj) attachCcGuard(_ccObj);
        rawDefineProp.call(Object, window, 'cc', {
            configurable: true,
            enumerable: true,
            get() { return _ccObj; },
            set(v) { _ccObj = v; attachCcGuard(v); }
        });
    } catch (e) {}

    const boundFnCache = new WeakMap();
    const fakeWin = new Proxy({}, {
        get(target, prop) {
            if (prop === Symbol.toStringTag) return 'Window';
            if (prop === 'location') return fakeLoc;
            if (prop === 'window' || prop === 'self' || prop === 'globalThis' || prop === 'top' || prop === 'parent' || prop === 'frames') return fakeWin;
            if (prop === '__PG_WIN__') return fakeWin;
            if (prop === '__PG_FAKE_LOC__') return fakeLoc;
            const val = window[prop];
            if (typeof val === 'function') {
                if (prop === 'eval') return val;
                if (val.prototype || (typeof prop === 'string' && /^[A-Z]/.test(prop))) {
                    return val;
                }
                let bound = boundFnCache.get(val);
                if (!bound) {
                    bound = val.bind(window);
                    boundFnCache.set(val, bound);
                }
                return bound;
            }
            return val;
        },
        set(target, prop, value) {
            if (prop === 'location') {
                REAL_LOCATION.href = value;
                return true;
            }
            window[prop] = value;
            return true;
        },
        has(target, prop) {
            return prop in window;
        },
        deleteProperty(target, prop) {
            return delete window[prop];
        },
        defineProperty(target, prop, descriptor) {
            if (prop === 'location') return true;
            const ok = Reflect.defineProperty(window, prop, descriptor);
            if (ok && descriptor && descriptor.configurable === false) {
                try { Reflect.defineProperty(target, prop, descriptor); } catch (e) {}
            }
            return ok;
        },
        getPrototypeOf() {
            return Object.getPrototypeOf(window);
        },
        ownKeys(target) {
            const set = new Set(Reflect.ownKeys(window));
            for (const k of Reflect.ownKeys(target)) set.add(k);
            return Array.from(set);
        },
        getOwnPropertyDescriptor(target, prop) {
            const own = Object.getOwnPropertyDescriptor(target, prop);
            if (own && own.configurable === false) return own;
            const desc = Object.getOwnPropertyDescriptor(window, prop);
            if (!desc) return undefined;
            if (prop === 'location') return { value: fakeLoc, writable: false, enumerable: true, configurable: true };
            return Object.assign({}, desc, { configurable: true });
        }
    });
    window.__PG_WIN__ = fakeWin;

    const scopeKeys = new Set(['window', 'self', 'globalThis', 'location', 'top', 'parent', 'frames']);
    window.__PG_SCOPE__ = new Proxy(Object.create(null), {
        has(target, prop) {
            return scopeKeys.has(prop);
        },
        get(target, prop) {
            if (prop === Symbol.unscopables) return undefined;
            return prop === 'location' ? fakeLoc : fakeWin;
        },
        set(target, prop, value) {
            if (prop === 'location') {
                REAL_LOCATION.href = value;
                return true;
            }
            window[prop] = value;
            return true;
        }
    });

    const origEval = window.eval;
    const pgScopedEval = function(code) {
        if (typeof code === 'string' && code.trim().replace(/;+$/, '') === 'this') {
            return fakeWin;
        }
        return origEval(code);
    };
    const fakeWinWithEval = new Proxy(fakeWin, {
        get(target, prop) {
            if (prop === 'eval') return pgScopedEval;
            return target[prop];
        }
    });
    const scopeEvalKeys = new Set(['window', 'self', 'globalThis', 'location', 'top', 'parent', 'frames', 'eval']);
    window.__PG_SCOPE_EVAL__ = new Proxy(Object.create(null), {
        has(target, prop) {
            return scopeEvalKeys.has(prop);
        },
        get(target, prop) {
            if (prop === Symbol.unscopables) return undefined;
            if (prop === 'eval') return pgScopedEval;
            return prop === 'location' ? fakeLoc : fakeWinWithEval;
        },
        set(target, prop, value) {
            if (prop === 'location') {
                REAL_LOCATION.href = value;
                return true;
            }
            window[prop] = value;
            return true;
        }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const currentUser = (window.__GAME_USER__ && window.__GAME_USER__.username)
        ? window.__GAME_USER__.username
        : (urlParams.get('user') || 'demo1');

    console.log(`%c[QA Helper] Tài khoản: [${currentUser}] (Cocos Wallet Sync Mode)`, 'color: #38bdf8; font-weight: bold; font-size: 14px;');

    const _constructor = Function.prototype.constructor;
    Function.prototype.constructor = function(...args) {
        if (args.length > 0 && typeof args[args.length - 1] === 'string' && args[args.length - 1].includes('debugger')) {
            args[args.length - 1] = args[args.length - 1].replace(/debugger;?/g, '');
        }
        return _constructor.apply(this, args);
    };

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register = () => Promise.resolve();
    }

    const rawFetch = window.fetch.bind(window);
    let customBalance = (window.__GAME_USER__ && typeof window.__GAME_USER__.balance === 'number')
        ? window.__GAME_USER__.balance
        : 500.00;
    let baseRemoteVal = null;
    let latestRemoteVal = null;
    let commitTimer = null;
    let isCommitting = false;
    let lastLocalUpdateTs = 0;
    let rawOriginalLabelSet = null;
    window.__qaBalanceLabels = new Set();

    try {
        const origReplaceState = window.history.replaceState.bind(window.history);
        const origPushState = window.history.pushState.bind(window.history);
        const safeHistUrl = (u) => typeof u === 'string' ? u.replace(/^https:\/\/m\.pg-demo\.com/i, REAL_ORIGIN) : u;
        window.history.replaceState = function(st, title, url) {
            return origReplaceState(st, title, safeHistUrl(url));
        };
        window.history.pushState = function(st, title, url) {
            return origPushState(st, title, safeHistUrl(url));
        };
    } catch (e) {}

    function formatGameCurrency(val) {
        const num = Math.max(0, Number(val) || 0);
        return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function formatVNDShort(val) {
        return Math.round(Math.max(0, Number(val) || 0) * 1000).toLocaleString('vi-VN') + ' đ';
    }

    function injectFloatingWalletBar() {
        if (document.getElementById('pg-top-pill')) return;
        const bar = document.createElement('div');
        bar.id = 'pg-top-pill';
        bar.style.cssText = `
            position: fixed;
            top: 6px; left: 8px;
            display: flex;
            align-items: center;
            pointer-events: none;
            z-index: 9999998;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        `;
        bar.innerHTML = `
            <a href="${REAL_ORIGIN}/" style="pointer-events:auto; display:inline-flex; align-items:center; gap:5px; background:rgba(15, 23, 42, 0.82); backdrop-filter:blur(6px); border:1px solid rgba(255,255,255,0.2); color:#fff; padding:5px 11px; border-radius:999px; font-size:11px; font-weight:700; text-decoration:none; box-shadow:0 3px 10px rgba(0,0,0,0.4);">
                ⬅ Sảnh
            </a>
        `;
        (document.body || document.documentElement).appendChild(bar);
    }

    function updateFloatingPillBalance(bal) {
        const el = document.getElementById('pgLiveVndBal');
        if (el) el.textContent = formatVNDShort(bal);
    }

    function checkZeroBalanceAlert(bal) {
        let alertEl = document.getElementById('qa-zero-balance-alert');
        if (bal <= 0) {
            if (!alertEl && document.body) {
                alertEl = document.createElement('div');
                alertEl.id = 'qa-zero-balance-alert';
                alertEl.style.cssText = `
                    position: fixed;
                    top: 48px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: linear-gradient(135deg, #ef4444, #b91c1c);
                    color: #ffffff;
                    padding: 12px 18px;
                    border-radius: 12px;
                    box-shadow: 0 10px 25px rgba(239, 68, 68, 0.6);
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                    font-size: 13px;
                    font-weight: 700;
                    text-align: center;
                    z-index: 9999999;
                    pointer-events: auto;
                    border: 2px solid #fecaca;
                    max-width: 90%;
                `;
                alertEl.innerHTML = `
                    <div style="font-size: 15px; margin-bottom: 4px;">⚠️ HẾT SỐ DƯ (0 VNĐ)</div>
                    <div style="font-size: 12px; opacity: 0.95; font-weight: 500;">Bạn đã sử dụng hết số dư. Vui lòng liên hệ Admin hoặc nhập Giftcode để tiếp tục vòng quay!</div>
                    <button onclick="window.location.href='${REAL_ORIGIN}/'" style="margin-top: 8px; background: #ffffff; color: #b91c1c; border: none; padding: 5px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer;">Trở về Trang Chủ</button>
                `;
                document.body.appendChild(alertEl);
            }
        } else if (alertEl) {
            alertEl.remove();
        }
    }

    function getLiveDisplayBalance() {
        if (latestRemoteVal !== null && baseRemoteVal !== null) {
            const delta = latestRemoteVal - baseRemoteVal;
            return Math.max(0, Number((customBalance + delta).toFixed(2)));
        }
        return Math.max(0, Number(customBalance.toFixed(2)));
    }

    function scheduleCommitBalance() {
        clearTimeout(commitTimer);
        commitTimer = setTimeout(() => {
            if (latestRemoteVal !== null && baseRemoteVal !== null && Math.abs(latestRemoteVal - baseRemoteVal) > 0.001) {
                const delta = Number((latestRemoteVal - baseRemoteVal).toFixed(2));
                const newBalance = Math.min(100000000, Math.max(0, Number((customBalance + delta).toFixed(2))));

                console.log(`%c[QA Helper] [${currentUser}] Spin hoàn tất: Delta = ${delta > 0 ? '+' : ''}${delta} => Số dư mới: ${newBalance}`, 'color: #10b981; font-weight: bold;');

                customBalance = newBalance;
                baseRemoteVal = latestRemoteVal;
                lastLocalUpdateTs = Date.now();
                checkZeroBalanceAlert(customBalance);
                updateFloatingPillBalance(customBalance);

                isCommitting = true;
                rawFetch(REAL_ORIGIN + '/api/user/balance', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: currentUser, balance: newBalance })
                }).then(() => {
                    lastLocalUpdateTs = Date.now();
                    setTimeout(() => { isCommitting = false; }, 600);
                }).catch(() => {
                    isCommitting = false;
                });
            }
        }, 350);
    }

    function isExcludedNode(nodeName, parentName) {
        const rx = /bet|cuoc|prize|win|rollover|jackpot|max/i;
        return rx.test(String(nodeName || '')) || rx.test(String(parentName || ''));
    }

    function transformBalanceValue(val, nodeName, parentName) {
        if (val == null) return val;
        const strVal = String(val);
        const trimmed = strVal.trim();
        const cleanStr = trimmed.replace(/,/g, '');
        const num = parseFloat(cleanStr);
        if (isNaN(num) || isExcludedNode(nodeName, parentName)) return strVal;

        if (num >= 1000 && num <= 100000000) {
            const nameRx = /balance|wallet|cash|sodu|tien|credit|money|coin/i;
            const isBalanceNode = nameRx.test(String(nodeName || ''))
                || nameRx.test(String(parentName || ''))
                || /^\d{1,3}(?:,\d{3})+\.\d{2}$/.test(trimmed);
            if (isBalanceNode) {
                if (baseRemoteVal === null) {
                    baseRemoteVal = num;
                }
                latestRemoteVal = num;

                const delta = num - baseRemoteVal;
                const targetVal = Math.min(100000000, Math.max(0, Number((customBalance + delta).toFixed(2))));
                const formatted = formatGameCurrency(targetVal);

                updateFloatingPillBalance(targetVal);
                lastLocalUpdateTs = Date.now();
                scheduleCommitBalance();

                return formatted;
            }
        }
        return strVal;
    }

    function hookLabelProto(proto) {
        if (!proto || proto.__qaHooked) return;
        proto.__qaHooked = true;
        const originalDesc = Object.getOwnPropertyDescriptor(proto, 'string');
        if (originalDesc && originalDesc.set) {
            const originalSet = originalDesc.set;
            const originalGet = originalDesc.get;
            if (!rawOriginalLabelSet) rawOriginalLabelSet = originalSet;

            Object.defineProperty(proto, 'string', {
                configurable: true,
                enumerable: true,
                get: function() {
                    return originalGet.call(this);
                },
                set: function(val) {
                    if (!this || this.__isSettingCustomString) {
                        return originalSet.call(this, val);
                    }
                    try {
                        this.__qaOrigSet = originalSet;
                        const node = (this.node && this.node.isValid) ? this.node : null;
                        const nodeName = (node && node.name) ? node.name : '';
                        const parentName = (node && node.parent && node.parent.name) ? node.parent.name : '';

                        if (node && !isExcludedNode(nodeName, parentName)) {
                            const nameRx = /balance|wallet|cash|sodu|tien|credit|money|coin/i;
                            const strTrim = String(val == null ? '' : val).trim();
                            if (nameRx.test(nodeName) || nameRx.test(parentName) || /^\d{1,3}(?:,\d{3})+\.\d{2}$/.test(strTrim)) {
                                window.__qaBalanceLabels.add(this);
                            }
                        }

                        const transformed = transformBalanceValue(val, nodeName, parentName);
                        this.__isSettingCustomString = true;
                        try {
                            return originalSet.call(this, transformed);
                        } finally {
                            this.__isSettingCustomString = false;
                        }
                    } catch (e) {
                        if (this) this.__isSettingCustomString = false;
                        return originalSet.call(this, val);
                    }
                }
            });
        }
    }

    function updateAllBalanceLabels() {
        const currentTarget = Math.max(0, getLiveDisplayBalance());
        const formatted = formatGameCurrency(currentTarget);

        window.__qaBalanceLabels.forEach(lbl => {
            try {
                if (lbl && lbl.node && lbl.node.isValid) {
                    const origSet = lbl.__qaOrigSet || rawOriginalLabelSet;
                    lbl.__isSettingCustomString = true;
                    try {
                        if (origSet) {
                            origSet.call(lbl, formatted);
                        } else {
                            lbl.string = formatted;
                        }
                    } finally {
                        lbl.__isSettingCustomString = false;
                    }
                }
            } catch (e) {}
        });
    }

    let hookTimer = null;
    function setupCocosHook() {
        if (!window.cc || !window.cc.Label || !window.cc.Label.prototype) return;
        hookLabelProto(window.cc.Label.prototype);
        if (hookTimer) {
            clearInterval(hookTimer);
            hookTimer = null;
        }
    }

    async function syncBalance() {
        if (isCommitting || (Date.now() - lastLocalUpdateTs < 2500)) return;
        try {
            const res = await rawFetch(REAL_ORIGIN + `/api/user/balance?user=${encodeURIComponent(currentUser)}`);
            const data = await res.json();
            if (typeof data.balance === 'number' && !isNaN(data.balance)) {
                const safeBal = Math.max(0, data.balance);
                if (Math.abs(customBalance - safeBal) > 0.01) {
                    customBalance = safeBal;
                    if (latestRemoteVal !== null) {
                        baseRemoteVal = latestRemoteVal;
                    }
                    updateAllBalanceLabels();
                }
                checkZeroBalanceAlert(safeBal);
                updateFloatingPillBalance(safeBal);
            }
        } catch (e) {}
    }

    function rewriteUrl(url) {
        if (typeof url !== 'string') return url;
        if (url.startsWith('http://static.pg-demo.com/')) {
            url = 'https://' + url.slice('http://'.length);
        }
        if (url.startsWith('http://') || url.startsWith('https://')) {
            if (!url.startsWith(REAL_ORIGIN) && !url.includes('google-analytics.com') && !url.includes('googletagmanager.com')) {
                const cleanUrl = url.replace(/^https?:\/\//i, '');
                const isApiOrMain = /^(api\.|m\.pg-demo\.com)/i.test(cleanUrl);
                const isStaticJs = /^static\.pg-demo\.com\/shared\//i.test(cleanUrl)
                    && !cleanUrl.includes('/shared/c03a2652ad/')
                    && /\.(js|mjs)(\?|$)/i.test(cleanUrl);
                if (isApiOrMain || isStaticJs) {
                    const proto = (url.startsWith('https://') || /^static\.pg-demo\.com/i.test(cleanUrl)) ? 'https' : 'http';
                    return REAL_ORIGIN + '/__ext/' + proto + '/' + cleanUrl;
                }
            }
        }
        return url;
    }

    hookTimer = setInterval(setupCocosHook, 150);
    setInterval(syncBalance, 1500);
    syncBalance();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectFloatingWalletBar);
    } else {
        injectFloatingWalletBar();
    }

    const rawOpen = XMLHttpRequest.prototype.open;
    const rawSend = XMLHttpRequest.prototype.send;
    const rawSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

    XMLHttpRequest.prototype.open = function(method, url, ...rest) {
        this._origUrl = url;
        this._url = rewriteUrl(url);
        this._headers = {};
        return rawOpen.call(this, method, this._url, ...rest);
    };

    XMLHttpRequest.prototype.setRequestHeader = function(header, value) {
        if (!this._headers) this._headers = {};
        this._headers[header.toLowerCase()] = value;
        return rawSetRequestHeader.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function(...args) {
        if (this._url && this._url.includes('/Spin')) {
            if (customBalance <= 0) {
                console.warn('[QA Helper] Đã chặn gửi request Spin vì số dư = 0!');
                checkZeroBalanceAlert(0);
            }
        }
        return rawSend.apply(this, args);
    };

    window.fetch = async function(input, init) {
        const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        const safeInit = init ? Object.assign({}, init) : {};

        if (urlStr && !urlStr.includes('/api/')) {
            const newUrl = rewriteUrl(urlStr);
            if (typeof input === 'string') {
                input = newUrl;
            } else if (input && input.url && newUrl !== urlStr) {
                input = new Request(newUrl, input);
            }
        }

        return await rawFetch(input, safeInit);
    };

    try {
        const origSrcDesc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src');
        if (origSrcDesc && origSrcDesc.set) {
            Object.defineProperty(HTMLScriptElement.prototype, 'src', {
                configurable: true,
                enumerable: true,
                get() { return origSrcDesc.get.call(this); },
                set(val) { return origSrcDesc.set.call(this, rewriteUrl(val)); }
            });
        }
        const origSetAttr = Element.prototype.setAttribute;
        Element.prototype.setAttribute = function(name, value) {
            if (this.tagName === 'SCRIPT' && String(name).toLowerCase() === 'src') {
                value = rewriteUrl(value);
            }
            return origSetAttr.call(this, name, value);
        };
    } catch (e) {}

    // Real-time online presence & admin quick broadcast banner (uses REAL_ORIGIN to bypass <base href>)
    (function startPgPresence() {
        const gid = (window.__GAME_USER__ && window.__GAME_USER__.gameId) ? ('pg_' + window.__GAME_USER__.gameId) : 'pg_slot';
        const gname = (window.__GAME_USER__ && window.__GAME_USER__.gameName) ? ('🎰 ' + window.__GAME_USER__.gameName) : '🎰 PG Soft';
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
            el.style.cssText = 'position:fixed;top:46px;left:50%;transform:translateX(-50%);width:min(92vw,420px);z-index:2147483640;background:' + bg + ';border:1.5px solid ' + bd + ';border-radius:12px;padding:9px 12px;color:#fff;font-family:-apple-system,Segoe UI,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,0.6);';
            el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:10px;font-weight:900;color:#fde047;margin-bottom:2px;"><span></span><button type="button" style="border:0;background:rgba(0,0,0,0.3);color:#fff;border-radius:50%;width:20px;height:20px;cursor:pointer;">✕</button></div><div style="font-size:12px;font-weight:700;line-height:1.35;"></div>';
            el.querySelector('span').textContent = '📢 ' + (bc.title || 'Thông Báo Server');
            el.querySelectorAll('div')[1].textContent = bc.content;
            el.querySelector('button').onclick = () => el.remove();
            (document.body || document.documentElement).appendChild(el);
            setTimeout(() => { if (el.parentNode) el.remove(); }, 14000);
        }
        function ping(offline) {
            const url = REAL_ORIGIN + '/api/presence';
            const body = JSON.stringify(offline ? { username: currentUser, offline: true } : { username: currentUser, gameId: gid, gameName: gname, category: 'PG Soft' });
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
