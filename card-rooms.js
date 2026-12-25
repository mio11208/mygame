const express = require('express');

// =============================================================
// MULTIPLAYER CARD ROOM ENGINE
// 1. Tiến Lên Miền Nam (4 người, Đếm Lá + Chặt Heo + Thối + Tới Trắng)
// 2. Xì Dách Việt Nam (2–10 người, Chủ phòng hoặc Bot làm Cái)
// =============================================================

const SUIT_SYMBOLS = ['♠', '♣', '♦', '♥'];
const RANK_LABELS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];

function makeTLMNDeck() {
    const deck = [];
    for (let id = 0; id < 52; id++) {
        deck.push({
            id,
            rank: Math.floor(id / 4), // 0='3' .. 11='A', 12='2'
            suit: id % 4,             // 0=♠, 1=♣, 2=♦, 3=♥
            label: RANK_LABELS[Math.floor(id / 4)],
            suitSym: SUIT_SYMBOLS[id % 4],
            red: (id % 4) >= 2
        });
    }
    return shuffle(deck);
}

function makeStandardDeck(numDecks = 1) {
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const deck = [];
    let seq = 1;
    for (let d = 0; d < numDecks; d++) {
        for (let s = 0; s < 4; s++) {
            for (const r of ranks) {
                deck.push({
                    id: seq++,
                    rank: r,
                    suit: s,
                    label: r,
                    suitSym: SUIT_SYMBOLS[s],
                    red: s >= 2
                });
            }
        }
    }
    return shuffle(deck);
}

function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
}

// ---------- TIẾN LÊN MIỀN NAM RULES ----------
function sortCards(cards) {
    return cards.slice().sort((a, b) => a.id - b.id);
}

function isConsecutiveRanks(ranks) {
    for (let i = 1; i < ranks.length; i++) {
        if (ranks[i] !== ranks[i - 1] + 1) return false;
    }
    return true;
}

function classifyTLMNHand(cards) {
    if (!cards || cards.length === 0) return null;
    const sorted = sortCards(cards);
    const n = sorted.length;
    const highId = sorted[n - 1].id;
    const ranks = sorted.map(c => c.rank);

    if (n === 1) return { type: 'single', len: 1, highId, highRank: sorted[0].rank, cards: sorted };
    if (n === 2 && ranks[0] === ranks[1]) {
        return { type: 'pair', len: 2, highId, highRank: ranks[0], cards: sorted };
    }
    if (n === 3 && ranks[0] === ranks[1] && ranks[1] === ranks[2]) {
        return { type: 'triple', len: 3, highId, highRank: ranks[0], cards: sorted };
    }
    if (n === 4 && ranks.every(r => r === ranks[0])) {
        return { type: 'four_kind', len: 4, highId, highRank: ranks[0], cards: sorted };
    }
    // Straight: >= 3 cards, no '2' (rank 12)
    if (n >= 3 && !ranks.includes(12) && isConsecutiveRanks(ranks)) {
        return { type: 'straight', len: n, highId, highRank: ranks[n - 1], cards: sorted };
    }
    // Sequence of pairs (đôi thông): 3+ pairs (6, 8, 10 cards), no '2'
    if (n >= 6 && n % 2 === 0 && !ranks.includes(12)) {
        let ok = true;
        const pairRanks = [];
        for (let i = 0; i < n; i += 2) {
            if (ranks[i] !== ranks[i + 1]) { ok = false; break; }
            pairRanks.push(ranks[i]);
        }
        if (ok && isConsecutiveRanks(pairRanks)) {
            return { type: 'seq_pairs', pairs: pairRanks.length, len: n, highId, highRank: pairRanks[pairRanks.length - 1], cards: sorted };
        }
    }
    return null;
}

function canBeatTLMN(table, next) {
    if (!next) return false;
    if (!table) return true;

    // Special cuts (Chặt Heo / Chặt Chồng)
    if (table.type === 'single' && table.highRank === 12) {
        if ((next.type === 'seq_pairs' && next.pairs >= 3) || next.type === 'four_kind') return true;
    }
    if (table.type === 'pair' && table.highRank === 12) {
        if (next.type === 'four_kind' || (next.type === 'seq_pairs' && next.pairs >= 4)) return true;
    }
    if (table.type === 'seq_pairs' && table.pairs === 3) {
        if (next.type === 'four_kind' || (next.type === 'seq_pairs' && next.pairs >= 4)) return true;
        if (next.type === 'seq_pairs' && next.pairs === 3) return next.highId > table.highId;
    }
    if (table.type === 'four_kind') {
        if (next.type === 'seq_pairs' && next.pairs >= 4) return true;
        if (next.type === 'four_kind') return next.highId > table.highId;
    }
    if (table.type === 'seq_pairs' && table.pairs >= 4) {
        if (next.type === 'seq_pairs' && next.pairs === table.pairs) return next.highId > table.highId;
        if (next.type === 'seq_pairs' && next.pairs > table.pairs) return true;
    }

    if (table.type !== next.type || table.len !== next.len) return false;
    return next.highId > table.highId;
}

function isChopMove(table, next) {
    if (!table || !next) return false;
    if (table.type === 'single' && table.highRank === 12 && next.type !== 'single') return true;
    if (table.type === 'pair' && table.highRank === 12 && next.type !== 'pair') return true;
    if (table.type === 'seq_pairs' && table.pairs === 3 && (next.type === 'four_kind' || (next.type === 'seq_pairs' && next.pairs >= 4))) return true;
    if (table.type === 'four_kind' && next.type === 'seq_pairs' && next.pairs >= 4) return true;
    return false;
}

function calcChopPenaltyMult(table) {
    if (!table) return 0;
    if (table.type === 'single' && table.highRank === 12) return table.cards[0].red ? 6 : 3;
    if (table.type === 'pair' && table.highRank === 12) {
        const reds = table.cards.filter(c => c.red).length;
        return reds === 2 ? 12 : (reds === 1 ? 9 : 6);
    }
    if (table.type === 'seq_pairs' && table.pairs === 3) return 6;
    if (table.type === 'four_kind') return 8;
    if (table.type === 'seq_pairs' && table.pairs >= 4) return 10;
    return 0;
}

function calcThoiPenaltyMult(cards) {
    if (!cards || !cards.length) return { mult: 0, labels: [] };
    let mult = 0;
    const labels = [];
    const byRank = {};
    for (const c of cards) {
        byRank[c.rank] = byRank[c.rank] || [];
        byRank[c.rank].push(c);
    }
    // Heo (rank 12)
    if (byRank[12]) {
        for (const h of byRank[12]) {
            if (h.red) { mult += 6; labels.push('Heo đỏ'); }
            else { mult += 3; labels.push('Heo đen'); }
        }
    }
    // Tứ quý (non-2)
    for (let r = 0; r < 12; r++) {
        if (byRank[r] && byRank[r].length === 4) {
            mult += 8;
            labels.push('Tứ quý ' + RANK_LABELS[r]);
        }
    }
    // 3 or 4 đôi thông
    const pairRanks = [];
    for (let r = 0; r < 12; r++) {
        if (byRank[r] && byRank[r].length >= 2) pairRanks.push(r);
    }
    let run = [];
    for (let i = 0; i < pairRanks.length; i++) {
        if (run.length === 0 || pairRanks[i] === run[run.length - 1] + 1) run.push(pairRanks[i]);
        else {
            if (run.length >= 4) { mult += 10; labels.push('4 đôi thông'); }
            else if (run.length === 3) { mult += 6; labels.push('3 đôi thông'); }
            run = [pairRanks[i]];
        }
    }
    if (run.length >= 4) { mult += 10; labels.push('4 đôi thông'); }
    else if (run.length === 3) { mult += 6; labels.push('3 đôi thông'); }
    return { mult, labels };
}

function checkToiTrang(hand) {
    const byRank = {};
    for (const c of hand) {
        byRank[c.rank] = (byRank[c.rank] || 0) + 1;
    }
    if (byRank[12] === 4) return 'Tứ quý Heo';
    // Sảnh rồng 3 -> A
    let hasAll = true;
    for (let r = 0; r <= 11; r++) if (!byRank[r]) { hasAll = false; break; }
    if (hasAll) return 'Sảnh Rồng';
    // 6 đôi
    let pairCount = 0;
    for (const cnt of Object.values(byRank)) pairCount += Math.floor(cnt / 2);
    if (pairCount >= 6) return '6 Đôi';
    // 5 đôi thông
    const pr = Object.keys(byRank).map(Number).filter(r => r < 12 && byRank[r] >= 2).sort((a, b) => a - b);
    let run = 1;
    for (let i = 1; i < pr.length; i++) {
        run = pr[i] === pr[i - 1] + 1 ? run + 1 : 1;
        if (run >= 5) return '5 Đôi Thông';
    }
    return null;
}

function findTLMNPlays(hand, tableCombo, mustInclude3S) {
    const sorted = sortCards(hand);
    const candidates = [];
    const byRank = {};
    for (const c of sorted) {
        byRank[c.rank] = byRank[c.rank] || [];
        byRank[c.rank].push(c);
    }

    const pushIfValid = (cards) => {
        if (mustInclude3S && !cards.some(c => c.id === 0)) return;
        const cls = classifyTLMNHand(cards);
        if (cls && canBeatTLMN(tableCombo, cls)) candidates.push(cls);
    };

    // Singles
    for (const c of sorted) pushIfValid([c]);
    // Pairs, triples, four_kind
    for (const list of Object.values(byRank)) {
        if (list.length >= 2) pushIfValid(list.slice(-2));
        if (list.length >= 3) pushIfValid(list.slice(-3));
        if (list.length === 4) pushIfValid(list);
    }
    // Straights (length 3..12)
    const nonTwoRanks = Object.keys(byRank).map(Number).filter(r => r < 12).sort((a, b) => a - b);
    for (let i = 0; i < nonTwoRanks.length; i++) {
        const seq = [nonTwoRanks[i]];
        for (let j = i + 1; j < nonTwoRanks.length; j++) {
            if (nonTwoRanks[j] !== seq[seq.length - 1] + 1) break;
            seq.push(nonTwoRanks[j]);
            if (seq.length >= 3) {
                const cards = seq.map((r, idx) => idx === seq.length - 1 ? byRank[r][byRank[r].length - 1] : byRank[r][0]);
                if (mustInclude3S && seq[0] === 0) cards[0] = byRank[0][0];
                pushIfValid(cards);
            }
        }
    }
    // Đôi thông (3 or 4 pairs)
    const pairRanks = nonTwoRanks.filter(r => byRank[r].length >= 2);
    for (let i = 0; i < pairRanks.length; i++) {
        const seq = [pairRanks[i]];
        for (let j = i + 1; j < pairRanks.length; j++) {
            if (pairRanks[j] !== seq[seq.length - 1] + 1) break;
            seq.push(pairRanks[j]);
            if (seq.length === 3 || seq.length === 4) {
                const cards = [];
                for (const r of seq) cards.push(byRank[r][0], byRank[r][byRank[r].length - 1]);
                pushIfValid(cards);
            }
        }
    }

    candidates.sort((a, b) => (a.len - b.len) || (a.highId - b.highId));
    return candidates;
}

function getTLMNComboLabel(combo) {
    if (!combo || !combo.cards || !combo.cards.length) return '';
    if (combo.type === 'single') {
        const c = combo.cards[0];
        if (combo.highRank === 12) return c.red ? 'Heo Đỏ' : 'Heo Đen';
        return 'Lẻ ' + c.label + c.suitSym;
    }
    if (combo.type === 'pair') {
        if (combo.highRank === 12) return 'Đôi Heo';
        return 'Đôi ' + combo.cards[0].label;
    }
    if (combo.type === 'triple') return 'Sám Cô ' + combo.cards[0].label;
    if (combo.type === 'four_kind') return 'Tứ Quý ' + combo.cards[0].label;
    if (combo.type === 'straight') return 'Sảnh ' + combo.len + ' lá';
    if (combo.type === 'seq_pairs') return combo.pairs + ' Đôi Thông';
    return '';
}

function chooseBestTLMNBotPlay(hand, tableCombo, mustInclude3S) {
    const plays = findTLMNPlays(hand, tableCombo, mustInclude3S);
    if (!plays.length) return null;

    // Always finish immediately if possible
    const winningPlay = plays.find(p => p.cards.length === hand.length);
    if (winningPlay) return winningPlay;

    const isBomb = (p) => p.type === 'four_kind' || p.type === 'seq_pairs';
    const hasNonBomb = plays.some(p => !isBomb(p));

    if (!tableCombo) {
        // Leading: strongly prefer multi-card combos (straight > triple > pair > single)
        // Play low ranks first, and save 2s / bombs unless there's no alternative
        let best = plays[0];
        let bestScore = -Infinity;
        for (const p of plays) {
            const highRank = Math.floor(p.highId / 4);
            let score = p.cards.length * 100 - highRank * 6;
            if (p.type === 'straight') score += 35;
            else if (p.type === 'triple') score += 20;
            else if (p.type === 'pair') score += 15;
            if (isBomb(p)) score -= 140;
            if (highRank === 12) score -= 110; // save Heo (2)
            if (p.cards.some(c => Math.floor(c.id / 4) === 12) && p.type !== 'single') score -= 40;
            // Small bonus for shedding smaller cards on ties
            score -= (p.highId / 100);
            if (score > bestScore) {
                bestScore = score;
                best = p;
            }
        }
        return best;
    }

    // Following: prefer non-bomb legal moves unless chopping a Heo (2)
    const tableIsHeo = tableCombo.type === 'single' && Math.floor(tableCombo.highId / 4) === 12;
    const pool = (hasNonBomb && !tableIsHeo) ? plays.filter(p => !isBomb(p)) : plays;
    pool.sort((a, b) => a.highId - b.highId);
    return pool[0];
}

// ---------- XÌ DÁCH VIỆT NAM RULES ----------
function evaluateXiDach(hand, isDealer = false) {
    const n = hand.length;
    if (n === 2) {
        const aces = hand.filter(c => c.rank === 'A').length;
        const tens = hand.filter(c => ['10', 'J', 'Q', 'K'].includes(c.rank)).length;
        if (aces === 2) return { cat: 'xi_ban', rank: 5, mult: 2, score: 21, label: 'XÌ BÀN' };
        if (aces === 1 && tens === 1) return { cat: 'xi_dach', rank: 4, mult: 2, score: 21, label: 'XÌ DÁCH' };
    }

    let total = 0;
    let aces = 0;
    for (const c of hand) {
        if (c.rank === 'A') { aces++; total += 11; }
        else if (['J', 'Q', 'K'].includes(c.rank)) total += 10;
        else total += Number(c.rank);
    }
    while (total > 21 && aces > 0) {
        if (n >= 4 && total - 10 > 21) { total -= 10; }
        else { total -= 10; }
        aces--;
    }

    if (total > 21) return { cat: 'quac', rank: 0, mult: 1, score: total, label: 'QUẮC (' + total + ')' };
    if (n === 5) return { cat: 'ngu_linh', rank: 3, mult: 2, score: total, label: 'NGŨ LINH (' + total + ')' };
    const minValid = isDealer ? 15 : 16;
    if (total < minValid) return { cat: 'non', rank: 1, mult: 1, score: total, label: total + ' (NON)' };
    return { cat: 'normal', rank: 2, mult: 1, score: total, label: total + ' điểm' };
}

// Return { winner: 'dealer' | 'player' | 'tie', mult }
function compareXiDach(dealerHand, playerHand) {
    const d = evaluateXiDach(dealerHand, true);
    const p = evaluateXiDach(playerHand, false);

    if (d.cat === 'quac' && p.cat === 'quac') return { winner: 'tie', mult: 0, d, p };
    if (d.cat === 'quac') return { winner: 'player', mult: p.cat === 'non' ? 0 : p.mult, d, p };
    if (p.cat === 'quac') return { winner: 'dealer', mult: d.mult, d, p };

    if (d.rank > p.rank) return { winner: 'dealer', mult: d.mult, d, p };
    if (p.rank > d.rank) return { winner: 'player', mult: p.mult, d, p };

    if (d.cat === 'ngu_linh' && p.cat === 'ngu_linh') {
        if (d.score < p.score) return { winner: 'dealer', mult: 2, d, p };
        if (p.score < d.score) return { winner: 'player', mult: 2, d, p };
        return { winner: 'tie', mult: 0, d, p };
    }
    if (d.cat === 'normal' || d.cat === 'non') {
        if (d.score > p.score) return { winner: 'dealer', mult: 1, d, p };
        if (p.score > d.score) return { winner: 'player', mult: 1, d, p };
        return { winner: 'tie', mult: 0, d, p };
    }
    return { winner: 'tie', mult: 0, d, p };
}

// ---------- ROOM MANAGER ----------
function registerCardRoomRoutes(app, deps) {
    const { getSessionUser, dbFindUser, dbGetUserBalance, dbSetUserBalance, computeEffectiveVip } = deps;
    const rooms = new Map();
    const botTimers = new Map();
    const turnTimers = new Map();
    const nextRoundTimers = new Map();
    const xidachTurnTimers = new Map();
    const TURN_MS = 15000;
    const XIDACH_PLAYER_TURN_MS = 25000;
    const XIDACH_DEALER_TURN_MS = 30000;
    const NEXT_ROUND_MS = 8000;
    const BOT_NAMES = ['Bot Hùng', 'Bot Linh', 'Bot Minh', 'Bot Thảo', 'Bot Khoa', 'Bot Vy', 'Bot Tuấn', 'Bot Ngọc', 'Bot Bảo'];

    function clearBotTimer(code) {
        const t = botTimers.get(code);
        if (t) { clearTimeout(t); botTimers.delete(code); }
    }
    function clearTurnTimer(code) {
        const t = turnTimers.get(code);
        if (t) { clearTimeout(t); turnTimers.delete(code); }
    }
    function clearNextRoundTimer(code) {
        const t = nextRoundTimers.get(code);
        if (t) { clearTimeout(t); nextRoundTimers.delete(code); }
    }
    function clearXiDachTurnTimer(code) {
        const t = xidachTurnTimers.get(code);
        if (t) { clearTimeout(t); xidachTurnTimers.delete(code); }
    }
    function clearAllRoomTimers(code) {
        clearBotTimer(code);
        clearTurnTimer(code);
        clearNextRoundTimer(code);
        clearXiDachTurnTimer(code);
    }

    function scheduleXiDachTurnTimer(room) {
        clearXiDachTurnTimer(room.code);
        if (room.gameType !== 'xidach' || room.status !== 'playing') {
            room.turnDeadline = null;
            return;
        }
        const cur = room.players[room.turnIdx];
        if (!cur || cur.isBot) {
            room.turnDeadline = null;
            return;
        }
        const expectedTurn = room.turnIdx;
        const expectedPhase = room.phase;
        const expectedRound = room.roundId || 0;
        const ms = expectedPhase === 'dealer_turn' ? XIDACH_DEALER_TURN_MS : XIDACH_PLAYER_TURN_MS;
        room.turnDeadline = Date.now() + ms;
        const t = setTimeout(async () => {
            try {
                if (!rooms.has(room.code) || room.status !== 'playing') return;
                if (room.phase !== expectedPhase || room.turnIdx !== expectedTurn || (room.roundId || 0) !== expectedRound) return;
                const pl = room.players[expectedTurn];
                if (!pl) return;
                if (expectedPhase === 'players_turn') {
                    let guard = 0;
                    while (evaluateXiDach(pl.hand, false).cat === 'non' && pl.hand.length < 5 && guard < 3) {
                        pl.hand.push(room.deck.pop());
                        guard++;
                    }
                    const ev = evaluateXiDach(pl.hand, false);
                    pl.status = ev.cat === 'quac' ? 'Quắc!' : (pl.hand.length === 5 ? 'Đủ 5 lá' : 'Đã dằn');
                    pl.eval = ev;
                    room.moveSeq = (room.moveSeq || 0) + 1;
                    room.lastMove = { seq: room.moveSeq, kind: 'stand', playerIdx: expectedTurn, at: Date.now() };
                    room.log = `⏱ Hết giờ! ${pl.displayName} tự động hoàn tất lượt.`;
                    advanceXiDachTurn(room);
                } else if (expectedPhase === 'dealer_turn') {
                    let guard = 0;
                    while (evaluateXiDach(pl.hand, true).cat === 'non' && pl.hand.length < 5 && guard < 3) {
                        pl.hand.push(room.deck.pop());
                        guard++;
                    }
                    for (let i = 0; i < room.players.length; i++) {
                        if (i !== room.dealerIdx && !room.players[i].checked) {
                            await settleXiDachPair(room, i);
                        }
                    }
                }
            } catch (e) {
                console.error('[XiDach TurnTimeout Error]', e.message);
            }
        }, ms);
        xidachTurnTimers.set(room.code, t);
    }

    function scheduleTurnTimer(room, extraDelayMs = 0) {
        clearTurnTimer(room.code);
        if (room.gameType !== 'tlmn' || room.status !== 'playing') {
            room.turnDeadline = null;
            return;
        }
        const expectedTurn = room.turnIdx;
        const expectedRound = room.roundId || 0;
        const waitMs = TURN_MS + Math.max(0, Number(extraDelayMs) || 0);
        room.turnDeadline = Date.now() + waitMs;
        const t = setTimeout(async () => {
            try {
                if (!rooms.has(room.code) || room.status !== 'playing') return;
                if (room.turnIdx !== expectedTurn || (room.roundId || 0) !== expectedRound) return;
                const cur = room.players[room.turnIdx];
                if (!cur || cur.finishRank > 0) return;
                if (room.tableCombo) {
                    doTLMNPass(room, room.turnIdx);
                } else {
                    const plays = findTLMNPlays(cur.hand, null, room.mustInclude3S);
                    if (plays.length > 0) {
                        await doTLMNPlay(room, room.turnIdx, plays[0].cards.map(c => c.id));
                    }
                }
            } catch (e) {
                console.error('[TLMN TurnTimer Error]', e.message);
            }
        }, waitMs);
        turnTimers.set(room.code, t);
    }

    function scheduleNextRoundTimer(room) {
        clearNextRoundTimer(room.code);
        clearTurnTimer(room.code);
        clearBotTimer(room.code);
        room.turnDeadline = null;
        if (room.gameType !== 'tlmn' || room.status !== 'ended') {
            room.nextRoundDeadline = null;
            return;
        }
        if (room.players.length !== 4 || !room.players.some(p => !p.isBot)) {
            room.nextRoundDeadline = null;
            return;
        }
        room.nextRoundDeadline = Date.now() + NEXT_ROUND_MS;
        const t = setTimeout(async () => {
            try {
                if (!rooms.has(room.code) || room.status !== 'ended') return;
                if (room.players.length !== 4 || !room.players.some(p => !p.isBot)) return;
                await startTLMNRound(room);
            } catch (e) {
                console.error('[TLMN NextRound Error]', e.message);
            }
        }, NEXT_ROUND_MS);
        nextRoundTimers.set(room.code, t);
    }

    async function startTLMNRound(room) {
        clearAllRoomTimers(room.code);
        room.nextRoundDeadline = null;
        room.turnDeadline = null;
        for (const p of room.players) {
            if (!p.isBot) p.balance = await dbGetUserBalance(p.username);
            p.delta = 0; p.passed = false; p.finishRank = 0; p.checked = false; p.hand = []; p.status = 'playing'; p.eval = null;
        }
        room.roundId = (room.roundId || 0) + 1;
        room.finishOrder = [];
        room.deck = makeTLMNDeck();
        for (let i = 0; i < 4; i++) {
            room.players[i].hand = sortCards(room.deck.slice(i * 13, (i + 1) * 13));
        }
        room.status = 'playing';
        room.phase = 'playing';
        room.tableCombo = null;
        room.prevTableCombo = null;
        room.lastMove = null;
        room.moveSeq = room.moveSeq || 0;
        room.emotes = room.emotes || [];
        room.lastPlayerIdx = null;
        room.chopStackMult = 0;
        room.settlement = null;

        for (let i = 0; i < 4; i++) {
            const tt = checkToiTrang(room.players[i].hand);
            if (tt) {
                await settleTLMN(room, i, `🔥 ${room.players[i].displayName} TỚI TRẮNG (${tt})!`);
                return;
            }
        }

        let startIdx = room.lastWinner ? room.players.findIndex(p => p.username === room.lastWinner) : -1;
        if (startIdx === -1) {
            startIdx = room.players.findIndex(p => p.hand.some(c => c.id === 0));
            room.mustInclude3S = true;
        } else {
            room.mustInclude3S = false;
        }
        room.turnIdx = Math.max(0, startIdx);
        room.log = `Ván #${room.roundId}! Lượt đi đầu: ${room.players[room.turnIdx].displayName}${room.mustInclude3S ? ' (có 3♠)' : ''}`;
        room.updatedAt = Date.now();
        scheduleTurnTimer(room, 1900);
        scheduleBotIfNeeded(room, 1850);
    }

    function genCode() {
        let c;
        do { c = String(100000 + Math.floor(Math.random() * 900000)); } while (rooms.has(c));
        return c;
    }

    async function makePlayerObj(username, isBot = false, botIdx = 0) {
        if (isBot) {
            return {
                username: 'bot_' + Date.now().toString(36) + '_' + botIdx + '_' + Math.floor(Math.random() * 999),
                displayName: BOT_NAMES[botIdx % BOT_NAMES.length],
                isBot: true,
                balance: 99999,
                vipLevel: (botIdx % 5) + 1,
                svipLevel: 0,
                avatar: ['preset:tiger', 'preset:cat', 'preset:dragon', 'preset:rocket', 'preset:diamond'][botIdx % 5],
                equippedFrame: ['vip_bronze', 'vip_silver', 'vip_gold', 'super_corgi', 'super_sakura'][botIdx % 5],
                equippedCardSkin: 'classic_red',
                equippedTitle: '',
                hand: [],
                passed: false,
                finishRank: 0,
                status: 'waiting',
                checked: false,
                delta: 0
            };
        }
        const u = await dbFindUser(username);
        const bal = await dbGetUserBalance(username);
        return {
            username: username,
            displayName: username,
            isBot: false,
            balance: bal,
            vipLevel: u ? computeEffectiveVip(u) : 0,
            svipLevel: u ? Math.min(10, Math.max(0, Math.floor(Number(u.svipLevel) || 0))) : 0,
            avatar: (u && u.avatar) || '',
            equippedFrame: (u && u.equippedFrame) || 'none',
            equippedCardSkin: (u && u.equippedCardSkin) || 'classic_red',
            equippedTitle: (u && u.equippedTitle) || '',
            hand: [],
            passed: false,
            finishRank: 0,
            status: 'waiting',
            checked: false,
            delta: 0,
            customBet: null,
            pendingBet: null,
            lastSeen: Date.now()
        };
    }

    async function applyWalletDelta(player, delta) {
        const safe = Number(Number(delta).toFixed(2));
        if (!safe) return 0;
        if (player.isBot) {
            player.balance = Math.max(0, Number((player.balance + safe).toFixed(2)));
            return safe;
        }
        const cur = await dbGetUserBalance(player.username);
        const next = Math.max(0, Number((cur + safe).toFixed(2)));
        await dbSetUserBalance(player.username, next);
        player.balance = next;
        return Number((next - cur).toFixed(2));
    }

    async function settleTLMN(room, winnerIdx, reasonText) {
        clearBotTimer(room.code);
        const winner = room.players[winnerIdx];
        const bet = room.betAmount;
        let totalWon = 0;
        const summary = [];

        for (let i = 0; i < room.players.length; i++) {
            const p = room.players[i];
            if (i === winnerIdx) continue;
            const rem = p.hand.length;
            const isCong = rem === 13;
            let wantPay = 0;
            let thoi = { mult: 0, labels: [] };
            if (room.betMode === 'nhat_nhi_ba_tu') {
                wantPay = Number(bet.toFixed(2));
            } else {
                const baseMult = isCong ? 26 : rem;
                thoi = calcThoiPenaltyMult(p.hand);
                const totalMult = baseMult + thoi.mult;
                wantPay = Number((totalMult * bet).toFixed(2));
            }

            let actualPay = wantPay;
            if (!p.isBot) {
                const cur = await dbGetUserBalance(p.username);
                actualPay = Math.min(cur, wantPay);
            }
            actualPay = Number(actualPay.toFixed(2));
            await applyWalletDelta(p, -actualPay);
            p.delta = Number(((p.delta || 0) - actualPay).toFixed(2));
            totalWon += actualPay;
            summary.push({
                username: p.username,
                displayName: p.displayName,
                remaining: rem,
                isCong,
                thoi: thoi.labels,
                delta: p.delta,
                hand: p.hand
            });
        }

        await applyWalletDelta(winner, totalWon);
        winner.delta = Number(((winner.delta || 0) + totalWon).toFixed(2));
        summary.unshift({
            username: winner.username,
            displayName: winner.displayName,
            remaining: 0,
            isWinner: true,
            thoi: [],
            delta: winner.delta,
            hand: []
        });

        room.status = 'ended';
        room.lastWinner = winner.username;
        room.log = reasonText || `🎉 ${winner.displayName} về nhất! Nhận +${(totalWon * 1000).toLocaleString('vi-VN')} đ`;
        room.settlement = { winner: winner.displayName, reason: room.log, betMode: room.betMode || 'dem_la', rows: summary };
        room.updatedAt = Date.now();
        scheduleNextRoundTimer(room);
    }

    async function settleTLMNByRank(room) {
        clearBotTimer(room.code);
        const order = (room.finishOrder || []).slice();
        for (let i = 0; i < room.players.length; i++) {
            if (!order.includes(i)) order.push(i);
        }
        const [i1, i2, i3, i4] = order;
        const bet = Number(room.betAmount) || 1;
        const halfBet = Number((bet / 2).toFixed(2));
        const rankLabels = ['🥇 Nhất', '🥈 Nhì', '🥉 Ba', '💀 Tư'];

        order.forEach((pIdx, rankIdx) => {
            if (room.players[pIdx]) room.players[pIdx].finishRank = rankIdx + 1;
        });

        // Pair 1: 4th pays 100% bet to 1st
        const p1 = room.players[i1];
        const p4 = room.players[i4];
        let pay14 = bet;
        if (!p4.isBot) pay14 = Math.min(await dbGetUserBalance(p4.username), bet);
        pay14 = Number(pay14.toFixed(2));
        await applyWalletDelta(p4, -pay14);
        await applyWalletDelta(p1, pay14);
        p4.delta = Number(((p4.delta || 0) - pay14).toFixed(2));
        p1.delta = Number(((p1.delta || 0) + pay14).toFixed(2));

        // Pair 2: 3rd pays 50% bet to 2nd
        const p2 = room.players[i2];
        const p3 = room.players[i3];
        let pay23 = halfBet;
        if (!p3.isBot) pay23 = Math.min(await dbGetUserBalance(p3.username), halfBet);
        pay23 = Number(pay23.toFixed(2));
        await applyWalletDelta(p3, -pay23);
        await applyWalletDelta(p2, pay23);
        p3.delta = Number(((p3.delta || 0) - pay23).toFixed(2));
        p2.delta = Number(((p2.delta || 0) + pay23).toFixed(2));

        const summary = order.map((pIdx, rankIdx) => {
            const p = room.players[pIdx];
            return {
                username: p.username,
                displayName: p.displayName,
                finishRank: rankIdx + 1,
                rankLabel: rankLabels[rankIdx] || `#${rankIdx + 1}`,
                remaining: p.hand.length,
                isWinner: rankIdx === 0,
                isCong: false,
                thoi: [],
                delta: p.delta,
                hand: p.hand
            };
        });

        room.status = 'ended';
        room.lastWinner = p1.username;
        room.log = `🏆 Kết thúc! ${p1.displayName} Nhất (+${(pay14 * 1000).toLocaleString('vi-VN')} đ) • ${p2.displayName} Nhì (+${(pay23 * 1000).toLocaleString('vi-VN')} đ)`;
        room.settlement = { winner: p1.displayName, reason: room.log, betMode: 'nhat_nhi_ba_tu', rows: summary };
        room.updatedAt = Date.now();
        scheduleNextRoundTimer(room);
    }

    async function doTLMNPlay(room, playerIdx, cardIds) {
        const p = room.players[playerIdx];
        const cards = cardIds.map(id => p.hand.find(c => c.id === id)).filter(Boolean);
        if (cards.length !== cardIds.length) return { ok: false, msg: 'Lá bài không hợp lệ!' };
        const combo = classifyTLMNHand(cards);
        if (!combo) return { ok: false, msg: 'Bộ bài đánh ra không đúng luật!' };
        if (room.mustInclude3S && !cards.some(c => c.id === 0)) {
            return { ok: false, msg: 'Ván đầu tiên phải đánh có lá 3♠!' };
        }
        if (!canBeatTLMN(room.tableCombo, combo)) {
            return { ok: false, msg: 'Bài của bạn chưa đủ lớn để đè!' };
        }

        // Handle Chặt Heo / Chặt Chồng instant penalty
        let wasChop = false;
        let victimIdx = null;
        let chopPaid = 0;
        if (isChopMove(room.tableCombo, combo) && room.lastPlayerIdx !== null && room.lastPlayerIdx !== playerIdx) {
            wasChop = true;
            victimIdx = room.lastPlayerIdx;
            const victim = room.players[victimIdx];
            const chopMult = calcChopPenaltyMult(room.tableCombo) + (room.chopStackMult || 0);
            const pen = room.betMode === 'nhat_nhi_ba_tu'
                ? Number((Math.max(0.5, chopMult / 6) * room.betAmount).toFixed(2))
                : Number((chopMult * room.betAmount).toFixed(2));
            let paid = pen;
            if (!victim.isBot) paid = Math.min(await dbGetUserBalance(victim.username), pen);
            chopPaid = Number(paid.toFixed(2));
            await applyWalletDelta(victim, -paid);
            await applyWalletDelta(p, paid);
            victim.delta = Number(((victim.delta || 0) - paid).toFixed(2));
            p.delta = Number(((p.delta || 0) + paid).toFixed(2));
            room.chopStackMult = chopMult;
            room.log = `💥 ${p.displayName} CHẶT ${victim.displayName} (+${(paid * 1000).toLocaleString('vi-VN')} đ)!`;
        } else {
            room.chopStackMult = 0;
            room.log = `${p.displayName} đánh ${combo.cards.map(c => c.label + c.suitSym).join(' ')}`;
        }

        room.prevTableCombo = room.tableCombo ? { cards: room.tableCombo.cards, ownerSkin: room.tableCombo.ownerSkin || 'classic_red' } : null;
        p.hand = p.hand.filter(c => !cardIds.includes(c.id));
        room.mustInclude3S = false;
        room.tableCombo = { ...combo, ownerSkin: p.equippedCardSkin || 'classic_red', ownerName: p.displayName };
        room.moveSeq = (room.moveSeq || 0) + 1;
        room.lastMove = {
            seq: room.moveSeq,
            kind: wasChop ? 'chop' : 'play',
            playerIdx,
            victimIdx,
            comboType: combo.type,
            comboLen: combo.len,
            comboPairs: combo.pairs || 0,
            comboLabel: getTLMNComboLabel(combo),
            isHeo: combo.highRank === 12,
            chopDelta: wasChop ? chopPaid : 0,
            cards: combo.cards,
            at: Date.now()
        };
        room.lastPlayerIdx = playerIdx;
        room.updatedAt = Date.now();

        if (p.hand.length === 0) {
            if (room.betMode === 'nhat_nhi_ba_tu') {
                if (!room.finishOrder) room.finishOrder = [];
                if (!room.finishOrder.includes(playerIdx)) {
                    room.finishOrder.push(playerIdx);
                    p.finishRank = room.finishOrder.length;
                }
                const medal = p.finishRank === 1 ? '🥇 NHẤT' : (p.finishRank === 2 ? '🥈 NHÌ' : '🥉 BA');
                room.log = `${medal}: ${p.displayName} hết bài!`;
                if (room.finishOrder.length >= room.players.length - 1) {
                    await settleTLMNByRank(room);
                    return { ok: true };
                }
                advanceTLMNTurn(room);
                return { ok: true };
            }
            await settleTLMN(room, playerIdx);
            return { ok: true };
        }

        advanceTLMNTurn(room);
        return { ok: true };
    }

    function doTLMNPass(room, playerIdx) {
        if (!room.tableCombo) return { ok: false, msg: 'Bạn đang đi đầu vòng, không thể bỏ lượt!' };
        const p = room.players[playerIdx];
        p.passed = true;
        room.moveSeq = (room.moveSeq || 0) + 1;
        room.lastMove = { seq: room.moveSeq, kind: 'pass', playerIdx, at: Date.now() };
        room.log = `${p.displayName} bỏ lượt`;
        room.updatedAt = Date.now();
        advanceTLMNTurn(room);
        return { ok: true };
    }

    function advanceTLMNTurn(room) {
        const n = room.players.length;
        const activeCount = room.players.filter(pl => !(pl.finishRank > 0)).length;
        if (activeCount <= 1 && room.betMode === 'nhat_nhi_ba_tu') return;

        let nextIdx = (room.turnIdx + 1) % n;
        for (let step = 0; step < n * 2; step++) {
            if (nextIdx === room.lastPlayerIdx) {
                // Everyone else passed -> new free round!
                room.tableCombo = null;
                room.prevTableCombo = null;
                room.newRoundSeq = (room.newRoundSeq || 0) + 1;
                room.chopStackMult = 0;
                for (const pl of room.players) {
                    if (!(pl.finishRank > 0)) pl.passed = false;
                }
                if (room.players[nextIdx] && room.players[nextIdx].finishRank > 0) {
                    // "Hưởng cái": pass lead to first active player clockwise
                    let lead = (nextIdx + 1) % n;
                    for (let k = 0; k < n; k++) {
                        if (!(room.players[lead].finishRank > 0)) {
                            nextIdx = lead;
                            break;
                        }
                        lead = (lead + 1) % n;
                    }
                }
                room.turnIdx = nextIdx;
                scheduleTurnTimer(room);
                scheduleBotIfNeeded(room);
                return;
            }
            const cand = room.players[nextIdx];
            if (cand && !(cand.finishRank > 0) && !cand.passed) {
                room.turnIdx = nextIdx;
                scheduleTurnTimer(room);
                scheduleBotIfNeeded(room);
                return;
            }
            nextIdx = (nextIdx + 1) % n;
        }
    }

    async function settleXiDachPair(room, playerIdx) {
        const dealer = room.players[room.dealerIdx];
        const p = room.players[playerIdx];
        if (!p || p.checked || playerIdx === room.dealerIdx) return;
        const cmp = compareXiDach(dealer.hand, p.hand);
        p.checked = true;
        p.eval = cmp.p;
        const bet = (typeof p.customBet === 'number' && p.customBet >= 1) ? p.customBet : room.betAmount;
        let rawDelta = 0;
        if (cmp.winner === 'player') rawDelta = Number((bet * cmp.mult).toFixed(2));
        else if (cmp.winner === 'dealer') rawDelta = -Number((bet * cmp.mult).toFixed(2));

        let actual = rawDelta;
        if (rawDelta > 0) {
            if (!dealer.isBot) {
                const dBal = await dbGetUserBalance(dealer.username);
                actual = Math.min(dBal, rawDelta);
            }
            await applyWalletDelta(dealer, -actual);
            await applyWalletDelta(p, actual);
            dealer.delta = Number(((dealer.delta || 0) - actual).toFixed(2));
            p.delta = Number(((p.delta || 0) + actual).toFixed(2));
            p.status = `Thắng +${(actual * 1000).toLocaleString('vi-VN')} đ`;
        } else if (rawDelta < 0) {
            const need = Math.abs(rawDelta);
            let paid = need;
            if (!p.isBot) paid = Math.min(await dbGetUserBalance(p.username), need);
            await applyWalletDelta(p, -paid);
            await applyWalletDelta(dealer, paid);
            p.delta = Number(((p.delta || 0) - paid).toFixed(2));
            dealer.delta = Number(((dealer.delta || 0) + paid).toFixed(2));
            p.status = `Thua -${(paid * 1000).toLocaleString('vi-VN')} đ`;
        } else {
            p.status = 'Hòa (0 đ)';
        }

        // If all players checked -> end round
        const remaining = room.players.filter((pl, idx) => idx !== room.dealerIdx && !pl.checked);
        if (remaining.length === 0) {
            dealer.eval = evaluateXiDach(dealer.hand, true);
            room.phase = 'ended';
            room.status = 'ended';
            room.turnDeadline = null;
            room.moveSeq = (room.moveSeq || 0) + 1;
            room.lastMove = { seq: room.moveSeq, kind: 'end', playerIdx: room.dealerIdx, at: Date.now() };
            room.log = `✅ Kết thúc ván! Nhà Cái ${dealer.displayName}: ${dealer.eval.label}`;
            clearBotTimer(room.code);
            clearXiDachTurnTimer(room.code);
        }
        room.updatedAt = Date.now();
    }

    function advanceXiDachTurn(room) {
        for (let i = 0; i < room.players.length; i++) {
            const idx = (room.turnIdx + 1 + i) % room.players.length;
            if (idx === room.dealerIdx) continue;
            const p = room.players[idx];
            if (p.status === 'playing' && !p.checked) {
                room.turnIdx = idx;
                scheduleBotIfNeeded(room);
                scheduleXiDachTurnTimer(room);
                return;
            }
        }
        // All players done -> Dealer turn
        room.phase = 'dealer_turn';
        room.turnIdx = room.dealerIdx;
        room.log = `Đến lượt Nhà Cái (${room.players[room.dealerIdx].displayName}) rút & xét bài!`;
        scheduleBotIfNeeded(room);
        scheduleXiDachTurnTimer(room);
    }

    function scheduleBotIfNeeded(room, extraDelayMs = 0) {
        clearBotTimer(room.code);
        if (room.status !== 'playing') return;
        const cur = room.players[room.turnIdx];
        if (!cur || !cur.isBot || cur.finishRank > 0) return;

        const botDelay = 900 + Math.max(0, Number(extraDelayMs) || 0);
        const timer = setTimeout(async () => {
            try {
                if (room.status !== 'playing') return;
                if (room.gameType === 'tlmn') {
                    const chosen = chooseBestTLMNBotPlay(cur.hand, room.tableCombo, room.mustInclude3S);
                    if (chosen) {
                        await doTLMNPlay(room, room.turnIdx, chosen.cards.map(c => c.id));
                    } else {
                        doTLMNPass(room, room.turnIdx);
                    }
                } else if (room.gameType === 'xidach') {
                    if (room.phase === 'players_turn') {
                        const ev = evaluateXiDach(cur.hand, false);
                        if (ev.cat === 'non' || (ev.cat === 'normal' && ev.score < 17 && cur.hand.length < 5)) {
                            cur.hand.push(room.deck.pop());
                            room.moveSeq = (room.moveSeq || 0) + 1;
                            room.lastMove = { seq: room.moveSeq, kind: 'hit', playerIdx: room.turnIdx, at: Date.now() };
                            const after = evaluateXiDach(cur.hand, false);
                            if (after.cat === 'quac' || cur.hand.length === 5) {
                                cur.status = after.cat === 'quac' ? 'Quắc!' : 'Đủ 5 lá';
                                cur.eval = after;
                                advanceXiDachTurn(room);
                            } else {
                                scheduleBotIfNeeded(room);
                            }
                        } else {
                            cur.status = 'Đã dằn';
                            cur.eval = ev;
                            room.moveSeq = (room.moveSeq || 0) + 1;
                            room.lastMove = { seq: room.moveSeq, kind: 'stand', playerIdx: room.turnIdx, at: Date.now() };
                            advanceXiDachTurn(room);
                        }
                    } else if (room.phase === 'dealer_turn') {
                        const ev = evaluateXiDach(cur.hand, true);
                        if (ev.cat === 'non' || (ev.cat === 'normal' && ev.score < 17 && cur.hand.length < 5)) {
                            cur.hand.push(room.deck.pop());
                            room.moveSeq = (room.moveSeq || 0) + 1;
                            room.lastMove = { seq: room.moveSeq, kind: 'hit', playerIdx: room.dealerIdx, at: Date.now() };
                            room.updatedAt = Date.now();
                            scheduleBotIfNeeded(room);
                        } else {
                            for (let i = 0; i < room.players.length; i++) {
                                if (i !== room.dealerIdx && !room.players[i].checked) {
                                    await settleXiDachPair(room, i);
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.error('[CardRoom Bot Error]', e.message);
            }
        }, botDelay);
        botTimers.set(room.code, timer);
    }

    function sanitizeRoom(room, viewerName) {
        const isEnded = room.status === 'ended';
        const viewerIdx = room.players.findIndex(p => p.username === viewerName);
        const players = room.players.map((p, idx) => {
            const isSelf = p.username === viewerName;
            const revealHand = isSelf || isEnded || (room.gameType === 'xidach' && (p.checked || (idx === room.dealerIdx && room.phase === 'ended')));
            const isHiddenOutcome = room.gameType === 'xidach' && !isSelf && !isEnded && !p.checked;
            const maskedStatus = (isHiddenOutcome && ['Quắc!', 'Đã dằn', 'Đủ 5 lá'].includes(p.status))
                ? 'Đã xong'
                : p.status;
            const effectiveBet = (typeof p.customBet === 'number' && p.customBet >= 1) ? p.customBet : room.betAmount;
            return {
                username: p.username,
                displayName: p.displayName,
                isBot: p.isBot,
                isHost: p.username === room.host,
                isDealer: room.gameType === 'xidach' && idx === room.dealerIdx,
                balance: p.balance,
                vipLevel: p.vipLevel,
                svipLevel: p.svipLevel || 0,
                avatar: p.avatar,
                equippedFrame: p.equippedFrame,
                equippedCardSkin: p.equippedCardSkin || 'classic_red',
                equippedTitle: p.equippedTitle || '',
                cardCount: p.hand.length,
                hand: revealHand ? p.hand : [],
                eval: revealHand ? (room.gameType === 'xidach' ? evaluateXiDach(p.hand, idx === room.dealerIdx) : null) : null,
                passed: p.passed,
                finishRank: p.finishRank || 0,
                status: maskedStatus,
                checked: p.checked,
                delta: p.delta || 0,
                customBet: typeof p.customBet === 'number' ? p.customBet : null,
                pendingBet: typeof p.pendingBet === 'number' ? p.pendingBet : null,
                effectiveBet
            };
        });

        return {
            code: room.code,
            gameType: room.gameType,
            host: room.host,
            maxPlayers: room.maxPlayers,
            betAmount: room.betAmount,
            betMode: room.betMode || 'dem_la',
            roundId: room.roundId || 0,
            serverNow: Date.now(),
            turnDeadline: room.turnDeadline || null,
            nextRoundDeadline: room.nextRoundDeadline || null,
            botDealer: Boolean(room.botDealer),
            status: room.status,
            phase: room.phase || room.status,
            turnIdx: room.turnIdx,
            dealerIdx: room.dealerIdx,
            mustInclude3S: Boolean(room.mustInclude3S),
            tableCombo: room.tableCombo,
            prevTableCombo: room.prevTableCombo || null,
            moveSeq: room.moveSeq || 0,
            lastMove: room.lastMove || null,
            emotes: (room.emotes || []).filter(e => Date.now() - e.at <= 4500),
            log: room.log || '',
            settlement: room.settlement || null,
            viewerIdx,
            players
        };
    }

    const STALE_HUMAN_MS = 25 * 1000;

    function hasActiveHuman(room, nowMs = Date.now()) {
        return room.players.some(p => !p.isBot && (nowMs - (p.lastSeen || room.updatedAt || 0) <= STALE_HUMAN_MS));
    }

    function touchHuman(room, username) {
        if (!room || !username) return;
        const p = room.players.find(pl => !pl.isBot && pl.username === username);
        if (p) p.lastSeen = Date.now();
    }

    function removeHumanFromRoom(room, username) {
        if (!room || !username) return;
        room.players = room.players.filter(p => p.username !== username);
        const humanLeft = room.players.filter(p => !p.isBot);
        if (humanLeft.length === 0) {
            clearAllRoomTimers(room.code);
            rooms.delete(room.code);
            return;
        }
        if (room.gameType === 'tlmn' && room.players.length < 4) {
            clearNextRoundTimer(room.code);
            room.nextRoundDeadline = null;
        }
        if (room.host === username) {
            room.host = humanLeft[0].username;
        }
        room.updatedAt = Date.now();
    }

    // Periodic cleanup of ghost/abandoned rooms (no active human poll for 25s)
    setInterval(() => {
        const now = Date.now();
        for (const [code, r] of rooms.entries()) {
            if (!hasActiveHuman(r, now)) {
                clearAllRoomTimers(code);
                rooms.delete(code);
            }
        }
    }, 10 * 1000);

    function authUser(req) {
        const session = getSessionUser(req);
        if (session && session.username) return session.username;
        const bodyU = req.body && typeof req.body === 'object' ? req.body.username : null;
        const qU = req.query && req.query.user;
        return String(bodyU || qU || '').trim().toLowerCase() || null;
    }

    // ---------- REST ROUTES ----------
    app.get('/api/rooms/list', (req, res) => {
        const gt = req.query.gameType;
        const now = Date.now();
        const list = Array.from(rooms.values())
            .filter(r => (!gt || r.gameType === gt) && hasActiveHuman(r, now))
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, 30)
            .map(r => ({
                code: r.code,
                gameType: r.gameType,
                host: r.host,
                betAmount: r.betAmount,
                betMode: r.betMode || 'dem_la',
                botDealer: Boolean(r.botDealer),
                playerCount: r.players.filter(p => !(r.gameType === 'xidach' && r.botDealer && p.isBot && p.username.startsWith('bot_dealer_'))).length,
                maxPlayers: r.maxPlayers,
                status: r.status
            }));
        res.json({ ok: true, rooms: list });
    });

    app.post('/api/rooms/create', express.json(), async (req, res) => {
        const username = authUser(req);
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });
        const gameType = req.body.gameType === 'xidach' ? 'xidach' : 'tlmn';
        const betAmount = Math.max(1, Math.min(500, Number(req.body.betAmount) || 5));
        const betMode = gameType === 'tlmn' && req.body.betMode === 'nhat_nhi_ba_tu' ? 'nhat_nhi_ba_tu' : 'dem_la';
        const botDealer = gameType === 'xidach' ? Boolean(req.body.botDealer) : false;

        // Clean up any other abandoned room this user was still occupying
        for (const existingRoom of Array.from(rooms.values())) {
            if (existingRoom.players.some(p => !p.isBot && p.username === username)) {
                removeHumanFromRoom(existingRoom, username);
            }
        }

        const code = genCode();
        const hostObj = await makePlayerObj(username, false, 0);
        const room = {
            code,
            gameType,
            host: username,
            maxPlayers: gameType === 'tlmn' ? 4 : 10,
            betAmount,
            betMode,
            roundId: 0,
            finishOrder: [],
            botDealer,
            status: 'waiting',
            phase: 'waiting',
            players: [hostObj],
            deck: [],
            turnIdx: 0,
            dealerIdx: 0,
            lastPlayerIdx: null,
            lastWinner: null,
            tableCombo: null,
            prevTableCombo: null,
            moveSeq: 0,
            lastMove: null,
            emotes: [],
            mustInclude3S: false,
            chopStackMult: 0,
            log: `Phòng ${code} đã tạo! Cược: ${(betAmount * 1000).toLocaleString('vi-VN')} đ`,
            settlement: null,
            updatedAt: Date.now()
        };
        rooms.set(code, room);
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/join', express.json(), async (req, res) => {
        const username = authUser(req);
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });
        const code = String(req.body.roomCode || '').trim();
        const room = rooms.get(code);
        if (!room) return res.status(404).json({ ok: false, msg: `Không tìm thấy phòng mã [${code}]!` });

        const existing = room.players.find(p => p.username === username);
        if (existing) return res.json({ ok: true, room: sanitizeRoom(room, username) });

        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Phòng đang chơi dở ván, vui lòng đợi ván sau!' });
        if (room.players.length >= room.maxPlayers) return res.status(400).json({ ok: false, msg: 'Phòng đã đủ người!' });

        room.players.push(await makePlayerObj(username, false, 0));
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.get('/api/rooms/:code', (req, res) => {
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        const viewer = authUser(req) || '';
        touchHuman(room, viewer);
        res.json({ ok: true, room: sanitizeRoom(room, viewer) });
    });

    app.post('/api/rooms/:code/config', express.json(), (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ chủ phòng mới được chỉnh cài đặt!' });
        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Không thể đổi cược khi đang chơi!' });
        touchHuman(room, username);
        if (req.body.betAmount !== undefined) {
            room.betAmount = Math.max(1, Math.min(500, Number(req.body.betAmount) || room.betAmount));
        }
        if (room.gameType === 'tlmn' && (req.body.betMode === 'dem_la' || req.body.betMode === 'nhat_nhi_ba_tu')) {
            room.betMode = req.body.betMode;
        }
        if (room.gameType === 'xidach' && typeof req.body.botDealer === 'boolean') {
            room.botDealer = req.body.botDealer;
        }
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/bet-request', express.json(), (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.gameType !== 'xidach') return res.status(400).json({ ok: false, msg: 'Chỉ áp dụng cho Xì Dách!' });
        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Không thể đổi cược khi ván đang diễn ra!' });
        const pIdx = room.players.findIndex(pl => pl.username === username);
        if (pIdx === -1) return res.status(403).json({ ok: false, msg: 'Bạn không ở trong phòng này!' });
        if (!room.botDealer && pIdx === room.dealerIdx) return res.status(400).json({ ok: false, msg: 'Nhà Cái không tự xin đổi cược!' });
        touchHuman(room, username);
        const p = room.players[pIdx];
        const amount = Math.max(1, Math.min(5000, Math.round(Number(req.body.amount) || 0)));
        if (room.botDealer) {
            p.customBet = amount;
            p.pendingBet = null;
            room.log = `✅ ${p.displayName} đổi mức cược riêng thành ${amount}K!`;
        } else {
            p.pendingBet = amount;
            room.log = `💬 ${p.displayName} xin cược ${amount}K — chờ Nhà Cái duyệt!`;
        }
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/bet-approve', express.json(), (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.gameType !== 'xidach') return res.status(400).json({ ok: false, msg: 'Chỉ áp dụng cho Xì Dách!' });
        if (room.botDealer || room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ Nhà Cái mới có quyền duyệt cược!' });
        touchHuman(room, username);
        const targetUsername = String(req.body.targetUsername || '').trim().toLowerCase();
        const target = room.players.find(pl => pl.username.toLowerCase() === targetUsername);
        if (!target || !(target.pendingBet > 0)) {
            return res.status(400).json({ ok: false, msg: 'Không có yêu cầu đổi cược đang chờ!' });
        }
        if (req.body.approve === true) {
            target.customBet = target.pendingBet;
            target.pendingBet = null;
            room.log = `✅ Nhà Cái duyệt cược ${target.customBet}K cho ${target.displayName}!`;
        } else {
            target.pendingBet = null;
            const kept = (typeof target.customBet === 'number' && target.customBet >= 1) ? target.customBet : room.betAmount;
            room.log = `❌ Nhà Cái từ chối tăng cược của ${target.displayName} (giữ ${kept}K).`;
        }
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/add-bot', express.json(), async (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ chủ phòng mới thêm được Bot!' });
        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Không thể thêm Bot khi đang chơi!' });
        if (room.players.length >= room.maxPlayers) return res.status(400).json({ ok: false, msg: 'Phòng đã đầy!' });
        touchHuman(room, username);
        const botIdx = room.players.filter(p => p.isBot).length;
        room.players.push(await makePlayerObj('', true, botIdx));
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/remove-bot', express.json(), (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ chủ phòng!' });
        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Đang trong ván!' });
        const botName = req.body.botUsername;
        const idx = room.players.findIndex(p => p.isBot && (!botName || p.username === botName));
        if (idx !== -1) room.players.splice(idx, 1);
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/kick', express.json(), (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ chủ phòng mới có quyền kick!' });
        if (room.status === 'playing') return res.status(400).json({ ok: false, msg: 'Không thể kick khi ván đang diễn ra!' });
        touchHuman(room, username);
        const targetUsername = String((req.body && req.body.targetUsername) || '').trim().toLowerCase();
        if (!targetUsername) return res.status(400).json({ ok: false, msg: 'Thiếu người cần kick!' });
        if (targetUsername === username) return res.status(400).json({ ok: false, msg: 'Không thể tự kick chính mình!' });
        const idx = room.players.findIndex(p => p.username.toLowerCase() === targetUsername);
        if (idx === -1) return res.status(404).json({ ok: false, msg: 'Người chơi không có trong phòng!' });
        const removed = room.players[idx];
        room.players.splice(idx, 1);
        if (room.gameType === 'tlmn' && room.players.length < 4) {
            clearNextRoundTimer(room.code);
            room.nextRoundDeadline = null;
        }
        room.log = `👢 Chủ phòng đã mời ${removed.displayName} ra khỏi phòng!`;
        room.updatedAt = Date.now();
        res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/leave', express.text({ type: ['text/plain', 'application/json', '*/*'], limit: '16kb' }), (req, res) => {
        let parsed = {};
        if (typeof req.body === 'string' && req.body.trim()) {
            try { parsed = JSON.parse(req.body); } catch (e) {}
        } else if (req.body && typeof req.body === 'object') {
            parsed = req.body;
        }
        const session = getSessionUser(req);
        const username = (session && session.username) || String(parsed.username || (req.query && req.query.user) || '').trim().toLowerCase();
        const room = rooms.get(req.params.code);
        if (!room) return res.json({ ok: true });
        removeHumanFromRoom(room, username);
        res.json({ ok: true });
    });

    app.post('/api/rooms/:code/start', express.json(), async (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.host !== username) return res.status(403).json({ ok: false, msg: 'Chỉ chủ phòng mới bắt đầu được ván!' });

        if (room.gameType === 'tlmn') {
            if (room.players.length !== 4) {
                return res.status(400).json({ ok: false, msg: 'Tiến Lên Miền Nam cần đủ 4 người (bấm Thêm Bot nếu thiếu)!' });
            }
            await startTLMNRound(room);
            return res.json({ ok: true, room: sanitizeRoom(room, username) });
        }

        // Refresh human balances for Xì Dách
        for (const p of room.players) {
            if (!p.isBot) p.balance = await dbGetUserBalance(p.username);
            p.delta = 0; p.passed = false; p.finishRank = 0; p.checked = false; p.hand = []; p.status = 'playing'; p.eval = null;
        }

        // Xì Dách (2-10 players)
        // If botDealer is enabled, ensure there is a dedicated Bot Dealer seat
        room.players = room.players.filter(p => !p.username.startsWith('bot_dealer_'));
        if (room.botDealer) {
            if (room.players.length < 1) return res.status(400).json({ ok: false, msg: 'Cần ít nhất 1 người chơi!' });
            const dealerBot = await makePlayerObj('', true, 0);
            dealerBot.username = 'bot_dealer_' + room.code;
            dealerBot.displayName = 'Nhà Cái (Bot)';
            dealerBot.avatar = 'preset:crown';
            dealerBot.equippedFrame = 'super_crimson_emperor';
            room.players.unshift(dealerBot);
            room.dealerIdx = 0;
        } else {
            if (room.players.length < 2) return res.status(400).json({ ok: false, msg: 'Xì Dách cần ít nhất 2 người (bấm Thêm Bot nếu thiếu)!' });
            const hostIdx = room.players.findIndex(p => p.username === room.host);
            room.dealerIdx = Math.max(0, hostIdx);
        }

        room.deck = makeStandardDeck(room.players.length > 6 ? 2 : 1);
        for (const p of room.players) p.hand = [room.deck.pop(), room.deck.pop()];
        room.status = 'playing';
        room.phase = 'players_turn';
        room.roundId = (room.roundId || 0) + 1;
        room.settlement = null;
        room.moveSeq = (room.moveSeq || 0) + 1;
        room.lastMove = { seq: room.moveSeq, kind: 'deal', playerIdx: room.dealerIdx, at: Date.now() };
        clearXiDachTurnTimer(room.code);

        // Immediate Xì Bàn / Xì Dách check on Dealer
        const dEval = evaluateXiDach(room.players[room.dealerIdx].hand, true);
        if (dEval.cat === 'xi_ban' || dEval.cat === 'xi_dach') {
            for (let i = 0; i < room.players.length; i++) {
                if (i !== room.dealerIdx) await settleXiDachPair(room, i);
            }
            return res.json({ ok: true, room: sanitizeRoom(room, username) });
        }

        // First non-dealer player
        room.turnIdx = -1;
        advanceXiDachTurn(room);
        room.log = `Đã chia bài! Đến lượt ${room.players[room.turnIdx].displayName}`;
        return res.json({ ok: true, room: sanitizeRoom(room, username) });
    });

    app.post('/api/rooms/:code/action', express.json(), async (req, res) => {
        const username = authUser(req);
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        if (room.status !== 'playing') return res.status(400).json({ ok: false, msg: 'Ván chưa bắt đầu!' });

        const pIdx = room.players.findIndex(p => p.username === username);
        if (pIdx === -1) return res.status(403).json({ ok: false, msg: 'Bạn không ở trong phòng này!' });
        const { action, cardIds, targetUsername } = req.body || {};

        if (room.gameType === 'tlmn') {
            if (action === 'hint') {
                const plays = findTLMNPlays(room.players[pIdx].hand, room.tableCombo, room.mustInclude3S);
                return res.json({ ok: true, hint: plays.length ? plays[0].cards.map(c => c.id) : [] });
            }
            if (room.turnIdx !== pIdx) return res.status(400).json({ ok: false, msg: 'Chưa đến lượt của bạn!' });
            if (action === 'pass') {
                const r = doTLMNPass(room, pIdx);
                if (!r.ok) return res.status(400).json(r);
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
            if (action === 'play') {
                const r = await doTLMNPlay(room, pIdx, Array.isArray(cardIds) ? cardIds.map(Number) : []);
                if (!r.ok) return res.status(400).json(r);
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
            return res.status(400).json({ ok: false, msg: 'Hành động không hợp lệ!' });
        }

        // Xì Dách actions
        const p = room.players[pIdx];
        if (room.phase === 'players_turn') {
            if (room.turnIdx !== pIdx) return res.status(400).json({ ok: false, msg: 'Chưa đến lượt bạn!' });
            if (action === 'hit') {
                if (p.hand.length >= 5) return res.status(400).json({ ok: false, msg: 'Đã đủ 5 lá!' });
                p.hand.push(room.deck.pop());
                room.moveSeq = (room.moveSeq || 0) + 1;
                room.lastMove = { seq: room.moveSeq, kind: 'hit', playerIdx: pIdx, at: Date.now() };
                const ev = evaluateXiDach(p.hand, false);
                if (ev.cat === 'quac' || p.hand.length === 5) {
                    p.status = ev.cat === 'quac' ? 'Quắc!' : 'Đủ 5 lá';
                    p.eval = ev;
                    advanceXiDachTurn(room);
                } else {
                    scheduleXiDachTurnTimer(room);
                }
                room.updatedAt = Date.now();
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
            if (action === 'stand') {
                const ev = evaluateXiDach(p.hand, false);
                if (ev.cat === 'non' && p.hand.length < 5) {
                    return res.status(400).json({ ok: false, msg: 'Dưới 16 điểm (NON), bắt buộc phải rút thêm!' });
                }
                p.status = 'Đã dằn';
                p.eval = ev;
                room.moveSeq = (room.moveSeq || 0) + 1;
                room.lastMove = { seq: room.moveSeq, kind: 'stand', playerIdx: pIdx, at: Date.now() };
                advanceXiDachTurn(room);
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
        } else if (room.phase === 'dealer_turn') {
            if (pIdx !== room.dealerIdx) return res.status(400).json({ ok: false, msg: 'Đang là lượt Nhà Cái!' });
            if (action === 'dealer_hit') {
                if (p.hand.length >= 5) return res.status(400).json({ ok: false, msg: 'Đã đủ 5 lá!' });
                p.hand.push(room.deck.pop());
                room.moveSeq = (room.moveSeq || 0) + 1;
                room.lastMove = { seq: room.moveSeq, kind: 'hit', playerIdx: pIdx, at: Date.now() };
                const ev = evaluateXiDach(p.hand, true);
                if (ev.cat === 'quac' || p.hand.length === 5) {
                    for (let i = 0; i < room.players.length; i++) {
                        if (i !== room.dealerIdx && !room.players[i].checked) await settleXiDachPair(room, i);
                    }
                } else {
                    scheduleXiDachTurnTimer(room);
                }
                room.updatedAt = Date.now();
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
            if (action === 'dealer_check' || action === 'dealer_check_all') {
                const ev = evaluateXiDach(p.hand, true);
                if (ev.cat === 'non' && p.hand.length < 5) {
                    return res.status(400).json({ ok: false, msg: 'Nhà Cái dưới 15 điểm, phải rút thêm trước khi xét!' });
                }
                if (action === 'dealer_check') {
                    const tIdx = room.players.findIndex(pl => pl.username === targetUsername);
                    if (tIdx === -1 || tIdx === room.dealerIdx) return res.status(400).json({ ok: false, msg: 'Nhà con không hợp lệ!' });
                    room.moveSeq = (room.moveSeq || 0) + 1;
                    room.lastMove = { seq: room.moveSeq, kind: 'check', playerIdx: tIdx, at: Date.now() };
                    await settleXiDachPair(room, tIdx);
                } else {
                    room.moveSeq = (room.moveSeq || 0) + 1;
                    room.lastMove = { seq: room.moveSeq, kind: 'check', playerIdx: room.dealerIdx, at: Date.now() };
                    for (let i = 0; i < room.players.length; i++) {
                        if (i !== room.dealerIdx && !room.players[i].checked) await settleXiDachPair(room, i);
                    }
                }
                return res.json({ ok: true, room: sanitizeRoom(room, username) });
            }
        }
        return res.status(400).json({ ok: false, msg: 'Thao tác không hợp lệ lúc này!' });
    });

    app.post('/api/rooms/:code/emote', express.json(), (req, res) => {
        const username = authUser(req);
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });
        const room = rooms.get(req.params.code);
        if (!room) return res.status(404).json({ ok: false, msg: 'Phòng không tồn tại!' });
        const pIdx = room.players.findIndex(pl => pl.username === username);
        if (pIdx === -1) return res.status(403).json({ ok: false, msg: 'Bạn không ở trong phòng này!' });
        touchHuman(room, username);
        const rawText = String((req.body && req.body.text) || '').trim().slice(0, 28);
        if (!rawText) return res.status(400).json({ ok: false, msg: 'Nội dung trống!' });
        if (!Array.isArray(room.emotes)) room.emotes = [];
        room.emotes.push({
            id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            playerIdx: pIdx,
            username,
            text: rawText,
            at: Date.now()
        });
        if (room.emotes.length > 8) room.emotes = room.emotes.slice(-8);
        room.updatedAt = Date.now();
        return res.json({ ok: true, room: sanitizeRoom(room, username) });
    });
}

module.exports = { registerCardRoomRoutes };
