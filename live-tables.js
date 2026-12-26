const express = require('express');
const fs = require('fs');
const path = require('path');
// Live Multiplayer Global Tables for Tài Xỉu & Xóc Đĩa (TAMBU999)
// Synchronized rounds with animated dealer lines, live totals, Soi Cầu & table chat.

const MAX_BALANCE = 100000000;
const BETTING_SECONDS = 25;
const SHAKING_SECONDS = 4;
const RESULT_SECONDS = 7;

function hasTableVideos(game) {
  try {
    return fs.existsSync(path.join(__dirname, 'public', 'videos', game, 'idle.mp4'));
  } catch (e) {
    return false;
  }
}

const DEALER_LINES = {
  taixiu: {
    bettingStart: 'Chào mừng đại gia! Bàn mới đã mở, mời anh em đặt cửa nhé!',
    bettingMid: 'Nhanh tay chọn cửa nào anh em ơi, cầu đang rất đẹp!',
    bettingClose: 'Sắp đóng cược rồi, ai All-in thì vào lẹ nha!',
    shaking: 'Bắt đầu lắc đây... Hồi hộp quá anh em ơi!',
    tai: (sum) => `Mở bát! ${sum} điểm — TÀI về rực rỡ! Chúc mừng anh em theo Tài!`,
    xiu: (sum) => `Mở bát! ${sum} điểm — XỈU về chuẩn bài! Chúc mừng hội Xỉu!`,
    bao: (sum) => `BÃO LỚN ${sum} ĐIỂM!! Trúng x30 quá đỉnh anh em ơi!!`
  },
  xocdia: {
    bettingStart: 'Mời anh em vào bàn Xóc Đĩa Hoàng Gia! Đặt cược mạnh tay nào!',
    bettingMid: 'Chẵn hay Lẻ đây anh em? Cầu này dễ ăn lắm nha!',
    bettingClose: 'Còn vài giây cuối, chốt cửa ngay kẻo lỡ!',
    shaking: 'Xóc đều tay nào... Chuẩn bị mở bát nhé!',
    chan: (r) => `Mở bát! ${r} Đỏ ${4 - r} Trắng — CHẴN về đẹp!`,
    le: (r) => `Mở bát! ${r} Đỏ ${4 - r} Trắng — LẺ về giòn!`,
    quad: (r) => (r === 4 ? 'TỨ TỬ ĐỎ x14!! Chúc mừng đại gia húp đậm!' : 'TỨ TỬ TRẮNG x14!! Quá cháy anh em ơi!')
  }
};

const VALID_SIDES = {
  taixiu: {
    tai: { label: 'TÀI', mult: 1.98 },
    xiu: { label: 'XỈU', mult: 1.98 },
    bao: { label: 'BÃO', mult: 30 }
  },
  xocdia: {
    chan: { label: 'CHẴN', mult: 1.96 },
    le: { label: 'LẺ', mult: 1.96 },
    '4do': { label: '4 ĐỎ', mult: 14 },
    '4trang': { label: '4 TRẮNG', mult: 14 },
    '3do': { label: '3 ĐỎ', mult: 3.8 },
    '3trang': { label: '3 TRẮNG', mult: 3.8 }
  }
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function rollTaixiu() {
  const dice = [randInt(1, 6), randInt(1, 6), randInt(1, 6)];
  const sum = dice[0] + dice[1] + dice[2];
  const isTriple = dice[0] === dice[1] && dice[1] === dice[2];
  const winner = isTriple ? 'bao' : (sum >= 11 ? 'tai' : 'xiu');
  return { dice, sum, isTriple, winner };
}

function rollXocdia() {
  const coins = [randInt(0, 1), randInt(0, 1), randInt(0, 1), randInt(0, 1)];
  const redCount = coins.reduce((a, b) => a + b, 0);
  const winner = redCount % 2 === 0 ? 'chan' : 'le';
  return { coins, redCount, winner };
}

function formatShort(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'K';
  return n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
}

function createTable(game) {
  const history = [];
  for (let i = 0; i < 16; i++) {
    if (game === 'taixiu') {
      const r = rollTaixiu();
      history.push({ roundId: 1000 + i, dice: r.dice, sum: r.sum, isTriple: r.isTriple, winner: r.winner });
    } else {
      const r = rollXocdia();
      history.push({ roundId: 1000 + i, coins: r.coins, redCount: r.redCount, winner: r.winner });
    }
  }

  const sides = Object.keys(VALID_SIDES[game]);
  const totals = {};
  const counts = {};
  sides.forEach((s) => { totals[s] = 0; counts[s] = 0; });

  return {
    game,
    dealerName: game === 'taixiu' ? 'Minh Quân' : 'Gia Huy',
    dealerAvatar: game === 'taixiu' ? '/images/dealer_taixiu_live.jpg' : '/images/dealer_xocdia_live.jpg',
    roundId: 1016,
    phase: 'betting',
    timeLeft: BETTING_SECONDS,
    phaseDuration: BETTING_SECONDS,
    dealerLine: DEALER_LINES[game].bettingStart,
    totals,
    counts,
    bets: {}, // { username: { side: amount } }
    betUsersBySide: sides.reduce((acc, s) => { acc[s] = new Set(); return acc; }, {}),
    recentBets: [],
    lastResult: history[history.length - 1],
    lastPayouts: {}, // { username: { win: number, bet: number, net: number } }
    history,
    chat: [
      {
        id: 'sys_welcome',
        system: true,
        username: game === 'taixiu' ? 'Dealer Minh Quân' : 'Dealer Gia Huy',
        vipLevel: 10,
        text: game === 'taixiu'
          ? 'Chào mừng anh em đến bàn Tài Xỉu Live toàn server! Chúc cả bàn đại thắng!'
          : 'Chào mừng anh em đến bàn Xóc Đĩa Live toàn server! Xóc đâu trúng đó!',
        time: Date.now()
      }
    ],
    chatRate: new Map(),
    onlineUsers: new Map(),
    vipEvent: null,
    vipEventSeq: 0,
    vipJoinCooldown: new Map(),
    settling: false
  };
}

function resetRoundBets(table) {
  const sides = Object.keys(VALID_SIDES[table.game]);
  sides.forEach((s) => {
    table.totals[s] = 0;
    table.counts[s] = 0;
    table.betUsersBySide[s] = new Set();
  });
  table.bets = {};
  table.recentBets = [];
  table.lastPayouts = {};
}

function registerLiveTables(app, { dbGetUserBalance, dbSetUserBalance, getUserPublicInfo }) {
  const tables = {
    taixiu: createTable('taixiu'),
    xocdia: createTable('xocdia')
  };

  const VIP_EVENT_TTL_MS = 8500;
  function emitVipEvent(table, payload) {
    table.vipEventSeq += 1;
    table.vipEvent = {
      id: `ve_${table.vipEventSeq}_${Date.now()}`,
      ...payload,
      at: Date.now()
    };
    return table.vipEvent;
  }

  function getActiveVipEvent(table) {
    if (!table.vipEvent) return null;
    return (Date.now() - table.vipEvent.at) < VIP_EVENT_TTL_MS ? table.vipEvent : null;
  }

  async function settleRound(table) {
    if (table.settling) return;
    table.settling = true;
    try {
      const result = table.game === 'taixiu' ? rollTaixiu() : rollXocdia();
      table.lastResult = { roundId: table.roundId, ...result };
      table.history.push(table.lastResult);
      if (table.history.length > 30) table.history.shift();

      if (table.game === 'taixiu') {
        table.dealerLine = result.isTriple
          ? DEALER_LINES.taixiu.bao(result.sum)
          : DEALER_LINES.taixiu[result.winner](result.sum);
      } else {
        if (result.redCount === 0 || result.redCount === 4) {
          table.dealerLine = DEALER_LINES.xocdia.quad(result.redCount);
        } else {
          table.dealerLine = DEALER_LINES.xocdia[result.winner](result.redCount);
        }
      }

      const usernames = Object.keys(table.bets);
      const payoutMap = {};
      const bigWinners = [];

      for (const username of usernames) {
        const userBets = table.bets[username] || {};
        let totalBet = 0;
        let totalWin = 0;

        for (const [side, amount] of Object.entries(userBets)) {
          const amt = Number(amount) || 0;
          if (amt <= 0) continue;
          totalBet += amt;

          let won = false;
          if (table.game === 'taixiu') {
            won = side === result.winner;
          } else {
            if (side === 'chan' && result.redCount % 2 === 0) won = true;
            else if (side === 'le' && result.redCount % 2 === 1) won = true;
            else if (side === '4do' && result.redCount === 4) won = true;
            else if (side === '4trang' && result.redCount === 0) won = true;
            else if (side === '3do' && result.redCount === 3) won = true;
            else if (side === '3trang' && result.redCount === 1) won = true;
          }

          if (won) {
            totalWin += Number((amt * VALID_SIDES[table.game][side].mult).toFixed(2));
          }
        }

        if (totalWin > 0) {
          const curBal = await dbGetUserBalance(username);
          const nextBal = Math.min(MAX_BALANCE, Number((curBal + totalWin).toFixed(2)));
          await dbSetUserBalance(username, nextBal);
        }

        const net = Number((totalWin - totalBet).toFixed(2));
        payoutMap[username] = { win: Number(totalWin.toFixed(2)), bet: Number(totalBet.toFixed(2)), net };
        if (net >= 500) {
          bigWinners.push({ username, net });
        }
      }

      table.lastPayouts = payoutMap;

      let emittedSpecial = false;
      if (table.game === 'taixiu' && result.isTriple) {
        emittedSpecial = true;
        emitVipEvent(table, {
          kind: 'bao',
          username: '',
          svipLevel: 0,
          amount: 0,
          side: 'bao',
          text: `💥 BÃO LỚN ${result.dice.join('-')} (${result.sum} điểm) x30!! Cả bàn bùng sắc vàng!`
        });
      } else if (table.game === 'xocdia' && (result.redCount === 0 || result.redCount === 4)) {
        emittedSpecial = true;
        emitVipEvent(table, {
          kind: 'quad',
          username: '',
          svipLevel: 0,
          amount: 0,
          side: result.redCount === 4 ? '4do' : '4trang',
          text: result.redCount === 4
            ? '💥 TỨ TỬ ĐỎ x14!! Cả bàn bùng sắc vàng!'
            : '💥 TỨ TỬ TRẮNG x14!! Cả bàn bùng sắc vàng!'
        });
      }

      if (bigWinners.length > 0) {
        bigWinners.sort((a, b) => b.net - a.net);
        const top = bigWinners[0];
        let topSvip = 0;
        if (typeof getUserPublicInfo === 'function') {
          try {
            const info = await getUserPublicInfo(top.username);
            if (info && info.svipLevel) topSvip = info.svipLevel;
          } catch (e) {}
        }
        table.chat.push({
          id: 'win_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          system: true,
          username: 'HỆ THỐNG',
          vipLevel: 10,
          svipLevel: topSvip,
          text: `🎉 ${topSvip > 0 ? 'SVIP ' + topSvip + ' ' : ''}${top.username} vừa húp +${formatShort(top.net)} tại ván #${table.roundId}!`,
          time: Date.now()
        });
        if (table.chat.length > 30) table.chat.shift();
        if (!emittedSpecial) {
          emitVipEvent(table, {
            kind: 'big_win',
            username: top.username,
            svipLevel: topSvip,
            amount: top.net,
            side: result.winner,
            text: `🏆 ${topSvip > 0 ? 'SVIP ' + topSvip + ' ' : ''}${top.username} vừa thắng đậm +${formatShort(top.net)} tại ván #${table.roundId}!`
          });
        }
      }
    } catch (e) {
      console.error(`[LiveTable ${table.game} Settle Error]`, e.message);
    } finally {
      table.settling = false;
    }
  }

  function tickTable(table) {
    const now = Date.now();
    for (const [u, ts] of table.onlineUsers.entries()) {
      if (now - ts > 15000) table.onlineUsers.delete(u);
    }

    table.timeLeft -= 1;

    if (table.phase === 'betting') {
      if (table.timeLeft === 14) table.dealerLine = DEALER_LINES[table.game].bettingMid;
      if (table.timeLeft === 5) table.dealerLine = DEALER_LINES[table.game].bettingClose;
      if (table.timeLeft <= 0) {
        table.phase = 'shaking';
        table.timeLeft = SHAKING_SECONDS;
        table.phaseDuration = SHAKING_SECONDS;
        table.dealerLine = DEALER_LINES[table.game].shaking;
      }
    } else if (table.phase === 'shaking') {
      if (table.timeLeft <= 0) {
        table.phase = 'result';
        table.timeLeft = RESULT_SECONDS;
        table.phaseDuration = RESULT_SECONDS;
        settleRound(table);
      }
    } else if (table.phase === 'result') {
      if (table.timeLeft <= 0) {
        table.roundId += 1;
        table.phase = 'betting';
        table.timeLeft = BETTING_SECONDS;
        table.phaseDuration = BETTING_SECONDS;
        resetRoundBets(table);
        table.dealerLine = DEALER_LINES[table.game].bettingStart;
      }
    }
  }

  setInterval(() => {
    tickTable(tables.taixiu);
    tickTable(tables.xocdia);
  }, 1000);

  function sanitizeUsername(u) {
    return String(u || '').trim().toLowerCase();
  }

  app.get('/api/live/:game/state', async (req, res) => {
    const game = String(req.params.game || '').toLowerCase();
    const table = tables[game];
    if (!table) return res.status(404).json({ ok: false, msg: 'Không tìm thấy bàn!' });

    const username = sanitizeUsername(req.query.username);
    const now = Date.now();
    if (username) {
      const wasOnline = table.onlineUsers.has(username);
      table.onlineUsers.set(username, now);
      if (!wasOnline && typeof getUserPublicInfo === 'function') {
        try {
          const info = await getUserPublicInfo(username);
          const svipLevel = (info && Number(info.svipLevel)) || 0;
          const lastGreet = table.vipJoinCooldown.get(username) || 0;
          if (svipLevel >= 1 && (now - lastGreet) > 90000) {
            table.vipJoinCooldown.set(username, now);
            emitVipEvent(table, {
              kind: 'vip_enter',
              username,
              svipLevel,
              amount: 0,
              side: '',
              text: `👑 Chào đón đại gia SVIP ${svipLevel} ${username} vừa vào bàn!`
            });
            table.chat.push({
              id: 'vipin_' + now + '_' + Math.random().toString(36).slice(2, 6),
              system: true,
              username: `Dealer ${table.dealerName}`,
              vipLevel: 10,
              svipLevel,
              text: `👑 Chào đón đại gia SVIP ${svipLevel} ${username} vừa vào bàn!`,
              time: now
            });
            if (table.chat.length > 30) table.chat.shift();
          }
        } catch (e) {}
      }
    }

    let balance = null;
    if (username) {
      try {
        balance = await dbGetUserBalance(username);
      } catch (e) {}
    }

    res.json({
      ok: true,
      game: table.game,
      dealerName: table.dealerName,
      dealerAvatar: table.dealerAvatar,
      roundId: table.roundId,
      phase: table.phase,
      timeLeft: Math.max(0, table.timeLeft),
      phaseDuration: table.phaseDuration,
      dealerLine: table.dealerLine,
      totals: table.totals,
      counts: table.counts,
      recentBets: table.recentBets.slice(-12),
      lastResult: table.lastResult,
      history: table.history.slice(-28),
      chat: table.chat.slice(-24),
      onlineCount: Math.max(1, table.onlineUsers.size),
      balance,
      myBets: username ? (table.bets[username] || {}) : {},
      myLastPayout: (username && table.phase === 'result') ? (table.lastPayouts[username] || null) : null,
      vipEvent: getActiveVipEvent(table),
      videoReady: hasTableVideos(table.game)
    });
  });

  app.post('/api/live/:game/bet', express.json(), async (req, res) => {
    try {
      const game = String(req.params.game || '').toLowerCase();
      const table = tables[game];
      if (!table) return res.status(404).json({ ok: false, msg: 'Không tìm thấy bàn!' });

      const body = req.body || {};
      const username = sanitizeUsername(body.username);
      const side = String(body.side || '').toLowerCase();
      const amount = Number(Number(body.amount).toFixed(2));

      if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để đặt cược!' });
      if (table.phase !== 'betting') {
        return res.status(400).json({ ok: false, msg: 'Đã hết giờ đặt cược, vui lòng chờ ván sau!' });
      }
      if (!VALID_SIDES[game][side]) {
        return res.status(400).json({ ok: false, msg: 'Cửa cược không hợp lệ!' });
      }
      if (!Number.isFinite(amount) || amount < 1) {
        return res.status(400).json({ ok: false, msg: 'Số tiền cược tối thiểu là 1 (1.000đ)!' });
      }

      const curBal = await dbGetUserBalance(username);
      if (curBal < amount) {
        return res.status(400).json({ ok: false, msg: 'Số dư không đủ! Hãy nhận Cứu Trợ hoặc nhờ bạn bè chuyển tiền.' });
      }

      const nextBal = Number((curBal - amount).toFixed(2));
      await dbSetUserBalance(username, nextBal);

      if (!table.bets[username]) table.bets[username] = {};
      table.bets[username][side] = Number(((table.bets[username][side] || 0) + amount).toFixed(2));
      table.totals[side] = Number(((table.totals[side] || 0) + amount).toFixed(2));
      table.betUsersBySide[side].add(username);
      table.counts[side] = table.betUsersBySide[side].size;
      table.onlineUsers.set(username, Date.now());

      let svipLevel = 0;
      if (typeof getUserPublicInfo === 'function') {
        try {
          const info = await getUserPublicInfo(username);
          if (info && info.svipLevel) svipLevel = Number(info.svipLevel) || 0;
        } catch (e) {}
      }

      table.recentBets.push({
        username,
        svipLevel,
        side,
        label: VALID_SIDES[game][side].label,
        amount,
        time: Date.now()
      });
      if (table.recentBets.length > 20) table.recentBets.shift();

      if (amount >= 500 || (svipLevel >= 1 && amount >= 100)) {
        emitVipEvent(table, {
          kind: 'big_bet',
          username,
          svipLevel,
          amount,
          side,
          text: svipLevel > 0
            ? `💎 Đại gia SVIP ${svipLevel} ${username} vừa xuống tay ${formatShort(amount)} cửa ${VALID_SIDES[game][side].label}!`
            : `🔥 Tay chơi ${username} vừa mạnh tay ${formatShort(amount)} cửa ${VALID_SIDES[game][side].label}!`
        });
      }

      res.json({
        ok: true,
        balance: nextBal,
        totals: table.totals,
        counts: table.counts,
        myBets: table.bets[username],
        vipEvent: getActiveVipEvent(table)
      });
    } catch (e) {
      res.status(500).json({ ok: false, msg: 'Lỗi đặt cược: ' + e.message });
    }
  });

  app.post('/api/live/:game/chat', express.json(), async (req, res) => {
    try {
      const game = String(req.params.game || '').toLowerCase();
      const table = tables[game];
      if (!table) return res.status(404).json({ ok: false, msg: 'Không tìm thấy bàn!' });

      const body = req.body || {};
      const username = sanitizeUsername(body.username);
      const rawText = String(body.text || '').replace(/\s+/g, ' ').trim();

      if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để chat!' });
      if (!rawText) return res.status(400).json({ ok: false, msg: 'Nội dung trống!' });
      if (rawText.length > 120) return res.status(400).json({ ok: false, msg: 'Tin nhắn tối đa 120 ký tự!' });

      const now = Date.now();
      const lastTs = table.chatRate.get(username) || 0;
      if (now - lastTs < 1800) {
        return res.status(429).json({ ok: false, msg: 'Gửi chậm thôi anh em ơi!' });
      }
      table.chatRate.set(username, now);
      table.onlineUsers.set(username, now);

      let vipLevel = 0;
      let svipLevel = 0;
      if (typeof getUserPublicInfo === 'function') {
        try {
          const info = await getUserPublicInfo(username);
          if (info && info.vipLevel) vipLevel = info.vipLevel;
          if (info && info.svipLevel) svipLevel = info.svipLevel;
        } catch (e) {}
      }

      const msg = {
        id: 'c_' + now + '_' + Math.random().toString(36).slice(2, 6),
        system: false,
        username,
        vipLevel,
        svipLevel,
        text: rawText,
        time: now
      };
      table.chat.push(msg);
      if (table.chat.length > 30) table.chat.shift();

      res.json({ ok: true, message: msg, chat: table.chat.slice(-24) });
    } catch (e) {
      res.status(500).json({ ok: false, msg: 'Lỗi gửi tin nhắn: ' + e.message });
    }
  });
}

module.exports = { registerLiveTables };
