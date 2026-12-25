const express = require('express');
const axios = require('axios');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use('/videos', express.static(path.join(__dirname, 'public', 'videos'), {
    maxAge: '7d',
    acceptRanges: true,
    setHeaders: (res) => {
        res.setHeader('Cache-Control', 'public, max-age=604800');
    }
}));
app.use(express.static('public'));

// -------------------------------------------------------------
// 1. CẤU HÌNH MONGODB ATLAS & SCHEMAS (LƯU TÀI KHOẢN BỀN VỮNG)
// -------------------------------------------------------------
const MONGO_URI = process.env.MONGO_URI || '';
let isMongoConnected = false;

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    balance: { type: Number, default: 0.00 }, // Mặc định 0.00 VNĐ khi đăng ký mới (người chơi nhận tiền qua Giftcode)
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    vipLevel: { type: Number, default: 0 },
    maxVipLevel: { type: Number, default: 0 },
    svipLevel: { type: Number, default: 0 },
    avatar: { type: String, default: '' },
    equippedFrame: { type: String, default: 'none' },
    unlockedFrames: [{ type: String }],
    equippedCardSkin: { type: String, default: 'classic_red' },
    unlockedCardSkins: [{ type: String }],
    equippedTitle: { type: String, default: '' },
    unlockedTitles: [{ type: String }],
    isBanned: { type: Boolean, default: false },
    bannedReason: { type: String, default: '' },
    bannedAt: { type: Date, default: null },
    lastCheckinDate: { type: String, default: '' },
    checkinStreak: { type: Number, default: 0 },
    lastRescueAt: { type: Date, default: null },
    rescueCount: { type: Number, default: 0 },
    referredBy: { type: String, default: '' },
    referralCount: { type: Number, default: 0 },
    referralEarnings: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
    lastLogin: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Schema mã quà tặng Gift Code
const giftCodeSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    reward: { type: Number, required: true }, // Số credit (1.00 credit = 1,000 VNĐ)
    rewardVND: { type: String, default: '' },
    maxUses: { type: Number, default: 100 },
    usedCount: { type: Number, default: 0 },
    usedBy: [{ type: String }], // Danh sách username đã nhập mã
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

const GiftCode = mongoose.model('GiftCode', giftCodeSchema);

// File JSON dự phòng khi chưa cấu hình MONGO_URI hoặc mất mạng
const USERS_FILE = path.join(__dirname, 'users.json');
const STATE_FILE = path.join(__dirname, 'state.json');
const GIFTCODES_FILE = path.join(__dirname, 'giftcodes.json');
const PORTAL_DATA_FILE = path.join(__dirname, 'portal_data.json');

// Hệ thống VIP 1 - 10 (+1% tới +10% tiền thưởng khi nhập Giftcode)
// Mốc số dư tự động tính theo credits (1 credit = 1.000 đ)
const VIP_THRESHOLDS = [0, 500, 1500, 3000, 6000, 12000, 25000, 50000, 100000, 200000, 500000];
const MAX_BALANCE = 100000000; // Giới hạn tối đa: 100 Tỷ VND (100.000.000 Token)

const RARITY_META = {
    common:    { key: 'common',    label: 'Bình Thường',   order: 1, color: '#475569' },
    rare:      { key: 'rare',      label: 'Hiếm',          order: 2, color: '#1d4ed8' },
    epic:      { key: 'epic',      label: 'Sử Thi',        order: 3, color: '#6d28d9' },
    legendary: { key: 'legendary', label: 'Huyền Thoại',   order: 4, color: '#b45309' },
    special:   { key: 'special',   label: 'Đặc Biệt',      order: 5, color: '#be123c' },
    svip:      { key: 'svip',      label: 'SVIP',          order: 6, color: '#38bdf8' },
    mythic:    { key: 'mythic',    label: 'Siêu Cấp',      order: 7, color: '#fde047' },
    supreme:   { key: 'supreme',   label: '👑 Tối Thượng', order: 8, color: '#ffffff' }
};

const CardSkinCatalog = require('./public/card-skins-catalog');
const TitleCatalog = require('./public/titles-catalog');
const SvipCatalog = require('./public/svip-catalog');
const { registerLiveTables } = require('./live-tables');
const DEFAULT_FRAMES = [
    // BÌNH THƯỜNG (common - vòng tĩnh / sticker đơn giản)
    { id: 'none', name: 'Mặc Định', icon: '', rarity: 'common', minVip: 0, exclusive: false, colors: ['#94a3b8', '#64748b'] },
    { id: 'super_corgi', name: 'Corgi Vàng', icon: '🐶', rarity: 'common', minVip: 0, exclusive: false, colors: ['#f59e0b', '#fb923c'] },
    { id: 'super_sakura', name: 'Hoa Anh Đào', icon: '🌸', rarity: 'common', minVip: 0, exclusive: false, colors: ['#f9a8d4', '#fbcfe8'] },
    { id: 'vip_bronze', name: 'Đồng VIP 1', icon: '🥉', rarity: 'common', minVip: 1, exclusive: false, colors: ['#cd7f32', '#92400e'] },
    { id: 'super_sky_ribbon', name: 'Dải Băng Xanh', icon: '🎀', rarity: 'common', minVip: 1, exclusive: false, colors: ['#38bdf8', '#fde68a'] },
    { id: 'super_party', name: 'Tiệc Sinh Nhật', icon: '🎉', rarity: 'common', minVip: 1, exclusive: false, colors: ['#f43f5e', '#facc15'] },
    { id: 'super_pastel_heart', name: 'Trái Tim Mộng Mơ', icon: '💖', rarity: 'common', minVip: 2, exclusive: false, colors: ['#f472b6', '#c084fc'] },
    { id: 'vip_silver', name: 'Bạc VIP 3', icon: '🥈', rarity: 'common', minVip: 3, exclusive: false, colors: ['#e2e8f0', '#64748b'] },
    // HIẾM (rare - SVG có cánh nhỏ / sao / vương miện đơn)
    { id: 'super_galaxy', name: 'Thiên Hà Hành Tinh', icon: '🪐', rarity: 'rare', minVip: 3, exclusive: false, colors: ['#38bdf8', '#a855f7'] },
    { id: 'super_angel_wings', name: 'Cánh Thiên Thần', icon: '🪽', rarity: 'rare', minVip: 4, exclusive: false, colors: ['#f8fafc', '#facc15'] },
    { id: 'vip_gold', name: 'Vàng VIP 5', icon: '🥇', rarity: 'rare', minVip: 5, exclusive: false, colors: ['#fde047', '#d97706'] },
    { id: 'vip_emerald', name: 'Lục Bảo VIP 7', icon: '💎', rarity: 'rare', minVip: 7, exclusive: false, colors: ['#34d399', '#047857'] },
    { id: 'super_frost_crystal', name: 'Băng Tinh Thạch', icon: '❄️', rarity: 'rare', minVip: 7, exclusive: false, colors: ['#38bdf8', '#c084fc'] },
    // SỬ THI (epic - SVG cánh đôi / PNG 3D tĩnh cơ bản)
    { id: 'super_sun_wings', name: 'Cánh Vàng Mặt Trời', icon: '☀️', rarity: 'epic', minVip: 5, exclusive: false, colors: ['#fef08a', '#d97706'] },
    { id: 'super_valkyrie_blue', name: 'Thánh Kiếm Hoàng Kim', icon: '⚔️', rarity: 'epic', minVip: 6, exclusive: false, colors: ['#2563eb', '#facc15'] },
    { id: 'super_amethyst_wing', name: 'Chiến Thần Tím', icon: '🔮', rarity: 'epic', minVip: 8, exclusive: false, colors: ['#facc15', '#9333ea'] },
    { id: 'vip_diamond', name: 'Kim Cương VIP 9', icon: '👑', rarity: 'epic', minVip: 9, exclusive: false, colors: ['#38bdf8', '#a855f7'] },
    // HUYỀN THOẠI (legendary - PNG 3D tĩnh cao cấp)
    { id: 'super_royal_wing_crown', name: 'Đế Vương Cánh Trắng', icon: '👑', rarity: 'legendary', minVip: 9, exclusive: false, colors: ['#fde047', '#7c3aed'] },
    { id: 'super_golden_dragon', name: 'Rồng Vàng Cửu Thiên', icon: '🐉', rarity: 'legendary', minVip: 10, exclusive: false, colors: ['#fef08a', '#dc2626'] },
    { id: 'excl_cyber', name: 'Cyber Neon', icon: '⚡', rarity: 'legendary', minVip: 99, exclusive: true, colors: ['#06b6d4', '#ec4899'] },
    { id: 'excl_crown', name: 'Hoàng Gia', icon: '♛', rarity: 'legendary', minVip: 99, exclusive: true, colors: ['#fbbf24', '#7c3aed'] },
    { id: 'excl_phoenix', name: 'Phượng Hoàng', icon: '🔥', rarity: 'legendary', minVip: 99, exclusive: true, colors: ['#fb923c', '#e11d48'] },
    // ĐẶC BIỆT (special - Admin cấp độc quyền cao cấp)
    { id: 'excl_dragon', name: 'Hỏa Long', icon: '🐉', rarity: 'special', minVip: 99, exclusive: true, colors: ['#ef4444', '#facc15'] },
    { id: 'super_crimson_emperor', name: 'Vương Miện Huyết Ngọc', icon: '👑', rarity: 'special', minVip: 99, exclusive: true, colors: ['#ef4444', '#facc15'] },
    { id: 'super_celestial_crown', name: 'Bạch Kim Hoàng Đế', icon: '✨', rarity: 'special', minVip: 99, exclusive: true, colors: ['#e0f2fe', '#facc15'] },
    // SIÊU CẤP (mythic - Khung cánh vỗ 3D 60fps tầm trung)
    { id: 'shop_seraphim_wings', name: 'Thiên Sứ Thánh Dực', icon: '🪽', rarity: 'mythic', minVip: 99, exclusive: true, shopOnly: true, price: 1000000, colors: ['#fef08a', '#f59e0b'] },
    { id: 'shop_phoenix_inferno', name: 'Phượng Hoàng Niết Bàn', icon: '🔥', rarity: 'mythic', minVip: 99, exclusive: true, shopOnly: true, price: 3000000, colors: ['#f97316', '#dc2626'] },
    // TỐI THƯỢNG (supreme - Khung cánh vỗ 3D 60fps đỉnh cao)
    { id: 'shop_cosmic_emperor', name: 'Chí Tôn Ngân Hà', icon: '🌌', rarity: 'supreme', minVip: 99, exclusive: true, shopOnly: true, price: 8000000, colors: ['#38bdf8', '#c084fc'] },
    { id: 'shop_supreme_overlord', name: 'Đế Vương Vô Địch', icon: '👑', rarity: 'supreme', minVip: 99, exclusive: true, shopOnly: true, price: 20000000, colors: ['#fde047', '#dc2626'] },
    // SVIP 1–10 (1–4: svip, 5–7: mythic, 8–10: supreme)
    ...SvipCatalog.TIERS.map(t => ({
        id: t.frameId,
        name: `SVIP ${t.level} • ${t.shortName}`,
        icon: t.icon,
        rarity: t.rarity || 'svip',
        minVip: 99,
        exclusive: true,
        svipOnly: true,
        minSvip: t.level,
        colors: t.colors
    }))
];

function vipFromBalance(balance) {
    const bal = Math.max(0, Number(balance) || 0);
    let autoVip = 0;
    for (let i = 1; i <= 10; i++) {
        if (bal >= VIP_THRESHOLDS[i]) autoVip = i;
    }
    return autoVip;
}

function computeEffectiveVip(user) {
    if (!user) return 0;
    const manual = Math.min(10, Math.max(0, Math.floor(Number(user.vipLevel) || 0)));
    const peak = Math.min(10, Math.max(0, Math.floor(Number(user.maxVipLevel) || 0)));
    return Math.min(10, Math.max(manual, peak, vipFromBalance(user.balance)));
}

function defaultPortalData() {
    const now = new Date().toISOString();
    return {
        announcements: [
            {
                id: 'ann_welcome',
                title: 'Chào Mừng Đến Với GAMEVUI 24H!',
                content: 'Đã ra mắt hệ thống VIP 1–10 (nhập Giftcode cộng thêm +1% đến +10% tiền thưởng), đổi ảnh đại diện & khung độc quyền, cùng 37 game đa thể loại!',
                isPopup: false,
                isActive: true,
                createdAt: now
            }
        ],
        events: [
            {
                id: 'ev_vip_bonus',
                title: 'Thưởng Thêm VIP Khi Nhập Giftcode',
                reward: '+1% đến +10%',
                tag: 'VIP',
                endDate: '2026-12-31',
                description: 'Nâng cấp hạng VIP 1 đến VIP 10 để nhận tự động +1% tới +10% tiền thưởng mỗi khi nhập mã Giftcode từ Admin.',
                isActive: true,
                createdAt: now
            }
        ],
        tournaments: [
            {
                id: 'tr_grand_opening',
                title: 'Giải Đấu Tài Phú Tháng 12',
                prizePool: '5.000.000 đ + Khung Hỏa Long',
                featuredGame: 'Tất cả 37 Game',
                endDate: '2026-12-31',
                status: 'live',
                participants: ['demo1'],
                createdAt: now
            }
        ],
        customFrames: [],
        transfers: []
    };
}

function loadPortalData() {
    try {
        if (!fs.existsSync(PORTAL_DATA_FILE)) {
            const init = defaultPortalData();
            fs.writeFileSync(PORTAL_DATA_FILE, JSON.stringify(init, null, 2));
            return init;
        }
        const parsed = JSON.parse(fs.readFileSync(PORTAL_DATA_FILE, 'utf8'));
        return {
            announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
            events: Array.isArray(parsed.events) ? parsed.events : [],
            tournaments: Array.isArray(parsed.tournaments) ? parsed.tournaments : [],
            customFrames: Array.isArray(parsed.customFrames) ? parsed.customFrames : [],
            transfers: Array.isArray(parsed.transfers) ? parsed.transfers : [],
            liveBroadcast: parsed.liveBroadcast || null
        };
    } catch (e) {
        return defaultPortalData();
    }
}

function savePortalData(data) {
    try {
        fs.writeFileSync(PORTAL_DATA_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('[PortalData Save Error]', e.message);
    }
}

function getAllFrames() {
    const p = loadPortalData();
    return [...DEFAULT_FRAMES, ...(p.customFrames || [])];
}

function userOwnsFrame(user, frameId) {
    if (!frameId || frameId === 'none') return true;
    const frame = getAllFrames().find(f => f.id === frameId);
    if (!frame) return false;
    const unlocked = Array.isArray(user.unlockedFrames) ? user.unlockedFrames : [];
    if (unlocked.includes(frameId)) return true;
    if (frame.minSvip && SvipCatalog.clampLevel(user.svipLevel) >= frame.minSvip) return true;
    if (!frame.exclusive && computeEffectiveVip(user) >= (frame.minVip || 0)) return true;
    if (user.role === 'admin') return true;
    return false;
}

function userOwnsCardSkin(user, skinId) {
    if (!skinId || skinId === 'classic_red') return true;
    const skin = CardSkinCatalog.SKINS.find(s => s.id === skinId);
    if (!skin) return false;
    const unlocked = Array.isArray(user.unlockedCardSkins) ? user.unlockedCardSkins : [];
    if (unlocked.includes(skinId)) return true;
    if (!skin.exclusive && computeEffectiveVip(user) >= (skin.minVip || 0)) return true;
    if (user.role === 'admin') return true;
    return false;
}

function userOwnsTitle(user, titleId) {
    if (!titleId) return true;
    const t = TitleCatalog.getTitle(titleId);
    if (!t) return false;
    const unlocked = Array.isArray(user.unlockedTitles) ? user.unlockedTitles : [];
    if (unlocked.includes(titleId)) return true;
    if (t.minSvip && SvipCatalog.clampLevel(user.svipLevel) >= t.minSvip) return true;
    if (user.role === 'admin') return true;
    return false;
}

function formatPublicUser(u) {
    const svipLevel = SvipCatalog.clampLevel(u.svipLevel);
    return {
        username: u.username,
        balance: Number((u.balance || 0).toFixed(2)),
        role: u.role || 'user',
        vipLevel: computeEffectiveVip(u),
        maxVipLevel: Math.min(10, Math.max(0, Math.floor(Number(u.maxVipLevel) || 0))),
        manualVipLevel: Math.min(10, Math.max(0, Math.floor(Number(u.vipLevel) || 0))),
        svipLevel,
        svipBonusPct: SvipCatalog.getBonusPct(svipLevel),
        avatar: u.avatar || '',
        equippedFrame: u.equippedFrame || 'none',
        unlockedFrames: Array.isArray(u.unlockedFrames) ? u.unlockedFrames : [],
        equippedCardSkin: u.equippedCardSkin || 'classic_red',
        unlockedCardSkins: Array.isArray(u.unlockedCardSkins) ? u.unlockedCardSkins : [],
        equippedTitle: u.equippedTitle || '',
        unlockedTitles: Array.isArray(u.unlockedTitles) ? u.unlockedTitles : []
    };
}

// Khởi tạo và đồng bộ MongoDB
async function initMongo() {
    if (!MONGO_URI) {
        console.warn('⚠️ [MongoDB Atlas] Chưa có biến môi trường process.env.MONGO_URI.');
        console.log('ℹ️ [Fallback] Hệ thống tự động kích hoạt lưu trữ bền vững users.json & state.json.');
        console.log('👉 [Hướng dẫn kết nối Atlas]: Thêm biến MONGO_URI="mongodb+srv://<user>:<password>@cluster0.../quayhu"');
        return;
    }

    try {
        console.log('🔄 [MongoDB Atlas] Đang kết nối tới cơ sở dữ liệu MongoDB Atlas...');
        await mongoose.connect(MONGO_URI, {
            serverSelectionTimeoutMS: 5000
        });
        isMongoConnected = true;
        console.log('✅ [MongoDB Atlas] Kết nối cơ sở dữ liệu MongoDB Atlas thành công!');
        await syncLocalToMongo();
        await syncGiftCodesToMongo();
    } catch (err) {
        isMongoConnected = false;
        console.error('❌ [MongoDB Atlas] Kết nối thất bại:', err.message);
        console.log('ℹ️ [Fallback] Tự động chuyển về hệ thống lưu trữ bền vững users.json làm dự phòng.');
    }
}

function loadLocalGiftCodes() {
    try {
        if (!fs.existsSync(GIFTCODES_FILE)) {
            const initial = {
                "TANTHU": {
                    code: "TANTHU",
                    reward: 500.00,
                    rewardVND: "500.000 đ",
                    maxUses: 1000,
                    usedCount: 0,
                    usedBy: [],
                    isActive: true,
                    createdAt: new Date().toISOString()
                }
            };
            fs.writeFileSync(GIFTCODES_FILE, JSON.stringify(initial, null, 2));
            return initial;
        }
        return JSON.parse(fs.readFileSync(GIFTCODES_FILE, 'utf8'));
    } catch (e) {
        return {};
    }
}

function saveLocalGiftCodes(data) {
    try {
        fs.writeFileSync(GIFTCODES_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('[GiftCode Save Error]', e.message);
    }
}

async function syncGiftCodesToMongo() {
    if (!isMongoConnected) return;
    try {
        const localCodes = loadLocalGiftCodes();
        for (const [codeKey, codeData] of Object.entries(localCodes)) {
            const exists = await GiftCode.findOne({ code: codeKey.toUpperCase() });
            if (!exists) {
                await GiftCode.create({
                    code: codeKey.toUpperCase(),
                    reward: codeData.reward,
                    rewardVND: codeData.rewardVND || ((codeData.reward * 1000).toLocaleString('vi-VN') + ' đ'),
                    maxUses: codeData.maxUses || 100,
                    usedCount: codeData.usedCount || 0,
                    usedBy: codeData.usedBy || [],
                    isActive: codeData.isActive !== false,
                    createdAt: codeData.createdAt ? new Date(codeData.createdAt) : new Date()
                });
            }
        }
    } catch (e) {
        console.error('[GiftCode Sync Error]', e.message);
    }
}

// Đồng bộ tài khoản từ users.json vào MongoDB Atlas khi kết nối thành công
async function syncLocalToMongo() {
    if (!isMongoConnected) return;
    try {
        const localData = loadLocalData();
        // Kiểm tra admin
        if (localData.admin) {
            const adminExists = await User.findOne({ username: 'admin' });
            if (!adminExists) {
                await User.create({
                    username: 'admin',
                    password: localData.admin.password || 'tambu123',
                    balance: localData.admin.balance || MAX_BALANCE,
                    role: 'admin',
                    vipLevel: 10,
                    maxVipLevel: 10,
                    avatar: localData.admin.avatar || '',
                    equippedFrame: localData.admin.equippedFrame || 'none',
                    unlockedFrames: Array.isArray(localData.admin.unlockedFrames) ? localData.admin.unlockedFrames : [],
                    equippedCardSkin: localData.admin.equippedCardSkin || 'classic_red',
                    unlockedCardSkins: Array.isArray(localData.admin.unlockedCardSkins) ? localData.admin.unlockedCardSkins : [],
                    createdAt: new Date()
                });
                console.log('✅ [MongoDB Atlas] Đã tạo tài khoản quản trị Admin mặc định.');
            } else {
                const mergeSet = {};
                const peak = Math.max(computeEffectiveVip(localData.admin), computeEffectiveVip(adminExists));
                const upd = { $max: { maxVipLevel: peak } };
                if (Array.isArray(localData.admin.unlockedFrames) && localData.admin.unlockedFrames.length) {
                    upd.$addToSet = upd.$addToSet || {};
                    upd.$addToSet.unlockedFrames = { $each: localData.admin.unlockedFrames };
                }
                if (Array.isArray(localData.admin.unlockedCardSkins) && localData.admin.unlockedCardSkins.length) {
                    upd.$addToSet = upd.$addToSet || {};
                    upd.$addToSet.unlockedCardSkins = { $each: localData.admin.unlockedCardSkins };
                }
                if (Object.keys(mergeSet).length) upd.$set = mergeSet;
                await User.updateOne({ username: 'admin' }, upd);
            }
        }
        // Kiểm tra users
        if (localData.users) {
            for (const [uName, uData] of Object.entries(localData.users)) {
                const uExists = await User.findOne({ username: uName });
                const localPeak = computeEffectiveVip(uData);
                if (!uExists) {
                    await User.create({
                        username: uName,
                        password: uData.password || '123',
                        balance: typeof uData.balance === 'number' ? uData.balance : 0.00,
                        role: uData.role || 'user',
                        vipLevel: Math.min(10, Math.max(0, Math.floor(Number(uData.vipLevel) || 0))),
                        maxVipLevel: localPeak,
                        svipLevel: SvipCatalog.clampLevel(uData.svipLevel),
                        avatar: uData.avatar || '',
                        equippedFrame: uData.equippedFrame || 'none',
                        unlockedFrames: Array.isArray(uData.unlockedFrames) ? uData.unlockedFrames : [],
                        equippedCardSkin: uData.equippedCardSkin || 'classic_red',
                        unlockedCardSkins: Array.isArray(uData.unlockedCardSkins) ? uData.unlockedCardSkins : [],
                        lastCheckinDate: uData.lastCheckinDate || '',
                        checkinStreak: Number(uData.checkinStreak) || 0,
                        isBanned: Boolean(uData.isBanned),
                        bannedReason: uData.bannedReason || '',
                        createdAt: uData.createdAt ? new Date(uData.createdAt) : new Date(),
                        lastLogin: uData.lastLogin ? new Date(uData.lastLogin) : new Date()
                    });
                    console.log(`✅ [MongoDB Atlas] Đã đồng bộ tài khoản [${uName}] sang MongoDB.`);
                } else {
                    const targetPeak = Math.max(localPeak, computeEffectiveVip(uExists));
                    const upd = { $max: { maxVipLevel: targetPeak } };
                    if (Array.isArray(uData.unlockedFrames) && uData.unlockedFrames.length) {
                        upd.$addToSet = upd.$addToSet || {};
                        upd.$addToSet.unlockedFrames = { $each: uData.unlockedFrames };
                    }
                    if (Array.isArray(uData.unlockedCardSkins) && uData.unlockedCardSkins.length) {
                        upd.$addToSet = upd.$addToSet || {};
                        upd.$addToSet.unlockedCardSkins = { $each: uData.unlockedCardSkins };
                    }
                    await User.updateOne({ username: uName }, upd);
                }
            }
        }
    } catch (e) {
        console.error('[MongoDB Sync Error]', e.message);
    }
}

// In-memory cache số dư để phục vụ cực nhanh cho game client
const balanceCache = {};

const USERS_BACKUP_FILE = USERS_FILE + '.bak';
let lastGoodLocalData = null;

function loadLocalData() {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            if (fs.existsSync(USERS_BACKUP_FILE)) {
                const bak = JSON.parse(fs.readFileSync(USERS_BACKUP_FILE, 'utf8'));
                if (bak && typeof bak === 'object' && bak.users) {
                    lastGoodLocalData = bak;
                    return bak;
                }
            }
            const initial = {
                admin: { username: 'admin', password: 'tambu123', role: 'admin', balance: MAX_BALANCE, createdAt: new Date().toISOString() },
                users: {}
            };
            saveLocalData(initial);
            return initial;
        }
        const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
        if (parsed && typeof parsed === 'object' && parsed.users) {
            lastGoodLocalData = parsed;
            return parsed;
        }
        throw new Error('Invalid users.json structure');
    } catch (e) {
        console.error('[Local DB Read Error - recovering]', e.message);
        try {
            if (fs.existsSync(USERS_BACKUP_FILE)) {
                const bak = JSON.parse(fs.readFileSync(USERS_BACKUP_FILE, 'utf8'));
                if (bak && typeof bak === 'object' && bak.users) {
                    lastGoodLocalData = bak;
                    return bak;
                }
            }
        } catch (bakErr) {}
        if (lastGoodLocalData && lastGoodLocalData.users) {
            return JSON.parse(JSON.stringify(lastGoodLocalData));
        }
        return { admin: { username: 'admin', password: 'tambu123', role: 'admin', balance: MAX_BALANCE }, users: {} };
    }
}

function saveLocalData(data) {
    try {
        if (!data || typeof data !== 'object' || !data.users || typeof data.users !== 'object') {
            console.error('[Local DB Guard] Refused to save invalid data object.');
            return;
        }
        const prevCount = (lastGoodLocalData && lastGoodLocalData.users) ? Object.keys(lastGoodLocalData.users).length : 0;
        const nextCount = Object.keys(data.users).length;
        if (prevCount >= 1 && nextCount === 0) {
            console.error('[Local DB Guard] Refused to wipe users.json (prevCount=' + prevCount + ', nextCount=0).');
            return;
        }
        const serialized = JSON.stringify(data, null, 2);
        const tmpFile = `${USERS_FILE}.tmp.${process.pid}`;
        fs.writeFileSync(tmpFile, serialized, 'utf8');
        try {
            fs.renameSync(tmpFile, USERS_FILE);
        } catch (renErr) {
            fs.writeFileSync(USERS_FILE, serialized, 'utf8');
            try { fs.unlinkSync(tmpFile); } catch (uErr) {}
        }
        try {
            fs.writeFileSync(USERS_BACKUP_FILE, serialized, 'utf8');
        } catch (bErr) {}
        lastGoodLocalData = data;
    } catch (e) {
        console.error('[Local DB Error]', e.message);
    }
}

// --- CÁC HÀM TRUY VẤN DỮ LIỆU ĐỒNG BỘ VÀO MONGODB & FALLBACK ---

async function dbFindUser(username) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!cleanUser) return null;

    if (isMongoConnected) {
        try {
            const doc = await User.findOne({ username: cleanUser }).lean();
            if (doc) return doc;
        } catch (e) {
            console.error('[MongoDB findOne Error]', e.message);
        }
    }

    // Fallback JSON
    const data = loadLocalData();
    if (data.admin && data.admin.username === cleanUser) return data.admin;
    if (data.users && data.users[cleanUser]) return data.users[cleanUser];
    return null;
}

async function dbGetUserBalance(username) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (balanceCache[cleanUser] !== undefined) {
        return balanceCache[cleanUser];
    }
    const user = await dbFindUser(cleanUser);
    const bal = (user && typeof user.balance === 'number') ? user.balance : 0;
    balanceCache[cleanUser] = bal;
    return bal;
}

// Cung cấp hàm đồng bộ để các filter proxy game gọi ngay lập tức
function getCachedUserBalance(username) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (balanceCache[cleanUser] !== undefined) {
        return balanceCache[cleanUser];
    }
    const data = loadLocalData();
    if (data.admin && data.admin.username === cleanUser) return data.admin.balance;
    if (data.users && data.users[cleanUser]) return data.users[cleanUser].balance;
    return 0;
}

async function dbSetUserBalance(username, balance) {
    const cleanUser = String(username || '').trim().toLowerCase();
    let cleanVal = Number(balance);
    if (!Number.isFinite(cleanVal) || cleanVal < 0) cleanVal = 0;
    cleanVal = Math.min(MAX_BALANCE, Number(cleanVal.toFixed(2)));

    balanceCache[cleanUser] = cleanVal;
    const earnedVip = vipFromBalance(cleanVal);

    // Cập nhật MongoDB nếu đang kết nối (VIP vĩnh viễn: $max giữ mốc VIP cao nhất từng đạt)
    if (isMongoConnected) {
        try {
            await User.findOneAndUpdate(
                { username: cleanUser },
                { $set: { balance: cleanVal }, $max: { maxVipLevel: earnedVip } }
            );
        } catch (e) {
            console.error('[MongoDB updateBalance Error]', e.message);
        }
    }

    // Luôn ghi dự phòng vào users.json & state.json
    const data = loadLocalData();
    if (data.admin && data.admin.username === cleanUser) {
        data.admin.balance = cleanVal;
        data.admin.maxVipLevel = Math.max(Number(data.admin.maxVipLevel) || 0, Number(data.admin.vipLevel) || 0, earnedVip);
    } else if (data.users && data.users[cleanUser]) {
        data.users[cleanUser].balance = cleanVal;
        data.users[cleanUser].maxVipLevel = Math.max(Number(data.users[cleanUser].maxVipLevel) || 0, Number(data.users[cleanUser].vipLevel) || 0, earnedVip);
    } else {
        if (!data.users) data.users = {};
        data.users[cleanUser] = { username: cleanUser, balance: cleanVal, role: 'user', maxVipLevel: earnedVip };
    }
    saveLocalData(data);

    try {
        fs.writeFileSync(STATE_FILE, JSON.stringify({ balance: cleanVal }, null, 2));
    } catch(e) {}

    return cleanVal;
}

async function dbCreateUser(username, password, balance = 500.00, role = 'user', referredBy = '') {
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanRef = String(referredBy || '').trim().toLowerCase();
    let cleanBal = Number(balance);
    if (!Number.isFinite(cleanBal) || cleanBal < 0) cleanBal = 500.00;
    cleanBal = Number(cleanBal.toFixed(2));

    let createdUser = null;

    if (isMongoConnected) {
        try {
            const doc = await User.create({
                username: cleanUser,
                password: password,
                balance: cleanBal,
                role: role,
                isBanned: false,
                bannedReason: '',
                lastCheckinDate: '',
                checkinStreak: 0,
                referredBy: cleanRef,
                referralCount: 0,
                referralEarnings: 0,
                createdAt: new Date(),
                lastLogin: new Date()
            });
            createdUser = doc.toObject();
        } catch (e) {
            console.error('[MongoDB CreateUser Error]', e.message);
        }
    }

    // Fallback JSON
    const data = loadLocalData();
    const newUser = {
        username: cleanUser,
        password: password,
        balance: cleanBal,
        role: role,
        isBanned: false,
        bannedReason: '',
        lastCheckinDate: '',
        checkinStreak: 0,
        referredBy: cleanRef,
        referralCount: 0,
        referralEarnings: 0,
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString()
    };
    if (!data.users) data.users = {};
    data.users[cleanUser] = newUser;
    saveLocalData(data);

    balanceCache[cleanUser] = cleanBal;
    return createdUser || newUser;
}

function getTodayVN(offsetDays = 0) {
    const now = new Date(Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 86400000);
    return now.toISOString().slice(0, 10);
}

async function dbRewardReferrer(referrerUsername, amount = 50.00) {
    const cleanRef = String(referrerUsername || '').trim().toLowerCase();
    if (!cleanRef) return false;
    const refUser = await dbFindUser(cleanRef);
    if (!refUser || refUser.isBanned) return false;

    const curBal = await dbGetUserBalance(cleanRef);
    const newBal = Number((curBal + amount).toFixed(2));
    await dbSetUserBalance(cleanRef, newBal);

    if (isMongoConnected) {
        try {
            await User.findOneAndUpdate(
                { username: cleanRef },
                { $inc: { referralCount: 1, referralEarnings: amount } }
            );
        } catch (e) {
            console.error('[MongoDB Referral Update Error]', e.message);
        }
    }

    const data = loadLocalData();
    if (data.admin && data.admin.username === cleanRef) {
        data.admin.referralCount = (data.admin.referralCount || 0) + 1;
        data.admin.referralEarnings = Number(((data.admin.referralEarnings || 0) + amount).toFixed(2));
        saveLocalData(data);
    } else if (data.users && data.users[cleanRef]) {
        data.users[cleanRef].referralCount = (data.users[cleanRef].referralCount || 0) + 1;
        data.users[cleanRef].referralEarnings = Number(((data.users[cleanRef].referralEarnings || 0) + amount).toFixed(2));
        saveLocalData(data);
    }

    console.log(`[Referral] 🎉 [${cleanRef}] nhận thưởng mời bạn +${amount} (${(amount * 1000).toLocaleString('vi-VN')} đ)`);
    return true;
}

async function dbGetAllUsers() {
    if (isMongoConnected) {
        try {
            const docs = await User.find({ role: 'user' }).sort({ createdAt: -1 }).lean();
            return docs.map(d => ({
                username: d.username,
                balance: d.balance,
                role: d.role,
                vipLevel: computeEffectiveVip(d),
                maxVipLevel: Math.min(10, Math.max(0, Math.floor(Number(d.maxVipLevel) || 0))),
                manualVipLevel: Math.min(10, Math.max(0, Math.floor(Number(d.vipLevel) || 0))),
                svipLevel: SvipCatalog.clampLevel(d.svipLevel),
                svipBonusPct: SvipCatalog.getBonusPct(d.svipLevel),
                avatar: d.avatar || '',
                equippedFrame: d.equippedFrame || 'none',
                unlockedFrames: Array.isArray(d.unlockedFrames) ? d.unlockedFrames : [],
                equippedCardSkin: d.equippedCardSkin || 'classic_red',
                unlockedCardSkins: Array.isArray(d.unlockedCardSkins) ? d.unlockedCardSkins : [],
                equippedTitle: d.equippedTitle || '',
                unlockedTitles: Array.isArray(d.unlockedTitles) ? d.unlockedTitles : [],
                isBanned: Boolean(d.isBanned),
                bannedReason: d.bannedReason || '',
                bannedAt: d.bannedAt,
                createdAt: d.createdAt,
                lastLogin: d.lastLogin
            }));
        } catch (e) {
            console.error('[MongoDB GetAllUsers Error]', e.message);
        }
    }

    const data = loadLocalData();
    return Object.values(data.users || {}).map(u => ({
        username: u.username,
        balance: u.balance,
        role: u.role,
        vipLevel: computeEffectiveVip(u),
        maxVipLevel: Math.min(10, Math.max(0, Math.floor(Number(u.maxVipLevel) || 0))),
        manualVipLevel: Math.min(10, Math.max(0, Math.floor(Number(u.vipLevel) || 0))),
        svipLevel: SvipCatalog.clampLevel(u.svipLevel),
        svipBonusPct: SvipCatalog.getBonusPct(u.svipLevel),
        avatar: u.avatar || '',
        equippedFrame: u.equippedFrame || 'none',
        unlockedFrames: Array.isArray(u.unlockedFrames) ? u.unlockedFrames : [],
        equippedCardSkin: u.equippedCardSkin || 'classic_red',
        unlockedCardSkins: Array.isArray(u.unlockedCardSkins) ? u.unlockedCardSkins : [],
        equippedTitle: u.equippedTitle || '',
        unlockedTitles: Array.isArray(u.unlockedTitles) ? u.unlockedTitles : [],
        isBanned: Boolean(u.isBanned),
        bannedReason: u.bannedReason || '',
        bannedAt: u.bannedAt,
        createdAt: u.createdAt,
        lastLogin: u.lastLogin
    }));
}

async function dbUpdateUserProfile(username, { avatar, equippedFrame, equippedCardSkin, equippedTitle }) {
    const cleanUser = String(username || '').trim().toLowerCase();
    const user = await dbFindUser(cleanUser);
    if (!user) return { ok: false, msg: 'Không tìm thấy tài khoản!' };

    const updateObj = {};
    if (typeof avatar === 'string') {
        if (avatar === '' || /^preset:[a-z0-9_-]{1,24}$/i.test(avatar)) {
            updateObj.avatar = avatar;
        } else if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) {
            if (avatar.length > 380000) {
                return { ok: false, msg: 'Ảnh đại diện quá lớn (tối đa ~280KB)!' };
            }
            updateObj.avatar = avatar;
        } else {
            return { ok: false, msg: 'Định dạng ảnh đại diện không hợp lệ!' };
        }
    }

    if (typeof equippedFrame === 'string') {
        const fid = equippedFrame.trim();
        if (!userOwnsFrame(user, fid)) {
            return { ok: false, msg: 'Bạn chưa mở khóa khung này!' };
        }
        updateObj.equippedFrame = fid;
    }

    if (typeof equippedCardSkin === 'string') {
        const sid = equippedCardSkin.trim();
        if (!userOwnsCardSkin(user, sid)) {
            return { ok: false, msg: 'Bạn chưa mở khóa skin bộ bài này!' };
        }
        updateObj.equippedCardSkin = sid;
    }

    if (typeof equippedTitle === 'string') {
        const tid = equippedTitle.trim();
        if (tid && !userOwnsTitle(user, tid)) {
            return { ok: false, msg: 'Bạn chưa sở hữu danh hiệu này!' };
        }
        updateObj.equippedTitle = tid;
    }

    if (isMongoConnected) {
        try {
            await User.findOneAndUpdate({ username: cleanUser }, { $set: updateObj });
        } catch (e) {
            console.error('[MongoDB UpdateProfile Error]', e.message);
        }
    }

    const data = loadLocalData();
    if (cleanUser === 'admin' && data.admin) {
        Object.assign(data.admin, updateObj);
        saveLocalData(data);
    } else if (data.users && data.users[cleanUser]) {
        Object.assign(data.users[cleanUser], updateObj);
        saveLocalData(data);
    }

    const updated = await dbFindUser(cleanUser);
    return { ok: true, user: formatPublicUser(updated) };
}

async function dbSetUserVip(username, vipLevel) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!cleanUser) return { ok: false, msg: 'Thiếu tên tài khoản!' };
    const existing = await dbFindUser(cleanUser);
    if (!existing) return { ok: false, msg: 'Không tìm thấy tài khoản!' };
    const lvl = Math.min(10, Math.max(0, Math.floor(Number(vipLevel) || 0)));

    if (isMongoConnected) {
        try {
            await User.findOneAndUpdate({ username: cleanUser }, { $set: { vipLevel: lvl, maxVipLevel: lvl } });
        } catch (e) {
            console.error('[MongoDB SetVip Error]', e.message);
        }
    }

    const data = loadLocalData();
    if (cleanUser === 'admin' && data.admin) {
        data.admin.vipLevel = lvl;
        data.admin.maxVipLevel = lvl;
        saveLocalData(data);
    } else if (data.users && data.users[cleanUser]) {
        data.users[cleanUser].vipLevel = lvl;
        data.users[cleanUser].maxVipLevel = lvl;
        saveLocalData(data);
    }

    const updated = await dbFindUser(cleanUser);
    return { ok: true, username: cleanUser, vipLevel: computeEffectiveVip(updated), manualVipLevel: lvl, maxVipLevel: updated ? (updated.maxVipLevel || lvl) : lvl };
}

async function dbSetUserSvip(username, svipLevel) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!cleanUser) return { ok: false, msg: 'Thiếu tên tài khoản!' };
    const existing = await dbFindUser(cleanUser);
    if (!existing) return { ok: false, msg: 'Không tìm thấy tài khoản!' };
    const lvl = SvipCatalog.clampLevel(svipLevel);
    const frameIds = SvipCatalog.getUnlockedFrameIds(lvl);
    const titleIds = SvipCatalog.getUnlockedTitleIds(lvl);

    if (isMongoConnected) {
        try {
            const upd = { $set: { svipLevel: lvl } };
            if (frameIds.length || titleIds.length) {
                upd.$addToSet = {};
                if (frameIds.length) upd.$addToSet.unlockedFrames = { $each: frameIds };
                if (titleIds.length) upd.$addToSet.unlockedTitles = { $each: titleIds };
            }
            await User.findOneAndUpdate({ username: cleanUser }, upd);
        } catch (e) {
            console.error('[MongoDB SetSvip Error]', e.message);
        }
    }

    const data = loadLocalData();
    const target = (cleanUser === 'admin' && data.admin) ? data.admin : (data.users && data.users[cleanUser]);
    if (target) {
        target.svipLevel = lvl;
        const fSet = new Set(Array.isArray(target.unlockedFrames) ? target.unlockedFrames : []);
        frameIds.forEach(id => fSet.add(id));
        target.unlockedFrames = Array.from(fSet);
        const tSet = new Set(Array.isArray(target.unlockedTitles) ? target.unlockedTitles : []);
        titleIds.forEach(id => tSet.add(id));
        target.unlockedTitles = Array.from(tSet);
        saveLocalData(data);
    }

    const updated = await dbFindUser(cleanUser);
    const finalLvl = updated ? SvipCatalog.clampLevel(updated.svipLevel) : lvl;
    return {
        ok: true,
        username: cleanUser,
        svipLevel: finalLvl,
        svipBonusPct: SvipCatalog.getBonusPct(finalLvl),
        unlockedFrames: (updated && Array.isArray(updated.unlockedFrames)) ? updated.unlockedFrames : [],
        unlockedTitles: (updated && Array.isArray(updated.unlockedTitles)) ? updated.unlockedTitles : []
    };
}

async function dbUpdateUserFrames(username, frameId, action = 'grant') {
    const cleanUser = String(username || '').trim().toLowerCase();
    const fid = String(frameId || '').trim();
    if (!cleanUser || !fid) return { ok: false, msg: 'Thiếu thông tin người chơi hoặc khung!' };

    const exists = getAllFrames().some(f => f.id === fid);
    if (!exists) return { ok: false, msg: 'Khung không tồn tại!' };

    const existing = await dbFindUser(cleanUser);
    if (!existing) return { ok: false, msg: 'Không tìm thấy tài khoản!' };

    if (isMongoConnected) {
        try {
            const mongoUpdate = action === 'revoke'
                ? { $pull: { unlockedFrames: fid } }
                : { $addToSet: { unlockedFrames: fid } };
            await User.findOneAndUpdate({ username: cleanUser }, mongoUpdate);
            if (action === 'revoke' && existing.equippedFrame === fid) {
                await User.findOneAndUpdate({ username: cleanUser, equippedFrame: fid }, { $set: { equippedFrame: 'none' } });
            }
        } catch (e) {
            console.error('[MongoDB UpdateFrames Error]', e.message);
        }
    }

    const data = loadLocalData();
    const target = cleanUser === 'admin' ? data.admin : (data.users && data.users[cleanUser]);
    if (target) {
        const cur = new Set(Array.isArray(target.unlockedFrames) ? target.unlockedFrames : []);
        if (action === 'revoke') {
            cur.delete(fid);
            if (target.equippedFrame === fid) target.equippedFrame = 'none';
        } else {
            cur.add(fid);
        }
        target.unlockedFrames = Array.from(cur);
        saveLocalData(data);
    }

    const updated = await dbFindUser(cleanUser);
    return {
        ok: true,
        username: cleanUser,
        frameId: fid,
        action,
        unlockedFrames: (updated && Array.isArray(updated.unlockedFrames)) ? updated.unlockedFrames : []
    };
}

async function dbUpdateUserCardSkins(username, skinId, action = 'grant') {
    const cleanUser = String(username || '').trim().toLowerCase();
    const sid = String(skinId || '').trim();
    if (!cleanUser || !sid) return { ok: false, msg: 'Thiếu thông tin người chơi hoặc skin bài!' };

    const exists = CardSkinCatalog.SKINS.some(s => s.id === sid);
    if (!exists) return { ok: false, msg: 'Skin bộ bài không tồn tại!' };

    const existing = await dbFindUser(cleanUser);
    if (!existing) return { ok: false, msg: 'Không tìm thấy tài khoản!' };

    if (isMongoConnected) {
        try {
            const mongoUpdate = action === 'revoke'
                ? { $pull: { unlockedCardSkins: sid } }
                : { $addToSet: { unlockedCardSkins: sid } };
            await User.findOneAndUpdate({ username: cleanUser }, mongoUpdate);
            if (action === 'revoke' && existing.equippedCardSkin === sid) {
                await User.findOneAndUpdate({ username: cleanUser, equippedCardSkin: sid }, { $set: { equippedCardSkin: 'classic_red' } });
            }
        } catch (e) {
            console.error('[MongoDB UpdateCardSkins Error]', e.message);
        }
    }

    const data = loadLocalData();
    const target = cleanUser === 'admin' ? data.admin : (data.users && data.users[cleanUser]);
    if (target) {
        const cur = new Set(Array.isArray(target.unlockedCardSkins) ? target.unlockedCardSkins : []);
        if (action === 'revoke') {
            cur.delete(sid);
            if (target.equippedCardSkin === sid) target.equippedCardSkin = 'classic_red';
        } else {
            cur.add(sid);
        }
        target.unlockedCardSkins = Array.from(cur);
        saveLocalData(data);
    }

    const updated = await dbFindUser(cleanUser);
    return {
        ok: true,
        username: cleanUser,
        skinId: sid,
        action,
        unlockedCardSkins: (updated && Array.isArray(updated.unlockedCardSkins)) ? updated.unlockedCardSkins : []
    };
}

// Khóa hoặc mở khóa tài khoản
async function dbSetUserBan(username, isBanned, reason = '') {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!cleanUser || cleanUser === 'admin') return false;

    const banBool = Boolean(isBanned);
    const bannedAtDate = banBool ? new Date() : null;

    if (isMongoConnected) {
        try {
            await User.findOneAndUpdate(
                { username: cleanUser },
                { isBanned: banBool, bannedReason: reason || '', bannedAt: bannedAtDate }
            );
        } catch (e) {
            console.error('[MongoDB SetUserBan Error]', e.message);
        }
    }

    const data = loadLocalData();
    if (data.users && data.users[cleanUser]) {
        data.users[cleanUser].isBanned = banBool;
        data.users[cleanUser].bannedReason = reason || '';
        if (banBool) data.users[cleanUser].bannedAt = new Date().toISOString();
        else delete data.users[cleanUser].bannedAt;
        saveLocalData(data);
    }

    // Nếu khóa tài khoản: lập tức hủy bỏ toàn bộ phiên đăng nhập đang hoạt động
    if (banBool) {
        for (const [tok, s] of Object.entries(sessions)) {
            if (s && s.username === cleanUser) {
                delete sessions[tok];
            }
        }
    }

    return true;
}

// Lấy danh sách bảng xếp hạng top người chơi có số dư cao nhất
async function dbGetLeaderboard(limit = 20) {
    let users = [];
    if (isMongoConnected) {
        try {
            users = await User.find({ role: 'user', isBanned: { $ne: true } })
                .sort({ balance: -1 })
                .limit(limit)
                .lean();
        } catch (e) {
            console.error('[MongoDB GetLeaderboard Error]', e.message);
        }
    }

    if (!users || users.length === 0) {
        const data = loadLocalData();
        users = Object.values(data.users || {})
            .filter(u => u.role === 'user' && !u.isBanned)
            .sort((a, b) => (b.balance || 0) - (a.balance || 0))
            .slice(0, limit);
    }

    return users.map((u, index) => ({
        rank: index + 1,
        username: u.username,
        balance: Number((u.balance || 0).toFixed(2)),
        balanceVND: (Math.max(0, u.balance || 0) * 1000).toLocaleString('vi-VN') + ' đ',
        vipLevel: computeEffectiveVip(u),
        svipLevel: SvipCatalog.clampLevel(u.svipLevel),
        avatar: u.avatar || '',
        equippedFrame: u.equippedFrame || 'none',
        equippedTitle: u.equippedTitle || ''
    }));
}

// --- CÁC HÀM XỬ LÝ GIFT CODE (MÃ QUÀ TẶNG DO ADMIN BAN HÀNH) ---

async function dbGetAllGiftCodes() {
    if (isMongoConnected) {
        try {
            const docs = await GiftCode.find().sort({ createdAt: -1 }).lean();
            if (docs && docs.length > 0) {
                return docs.map(d => ({
                    code: d.code,
                    reward: d.reward,
                    rewardVND: d.rewardVND || ((d.reward * 1000).toLocaleString('vi-VN') + ' đ'),
                    maxUses: d.maxUses || 100,
                    usedCount: d.usedCount || 0,
                    usedBy: d.usedBy || [],
                    isActive: d.isActive !== false,
                    createdAt: d.createdAt
                }));
            }
        } catch (e) {
            console.error('[MongoDB GetAllGiftCodes Error]', e.message);
        }
    }

    const localCodes = loadLocalGiftCodes();
    return Object.values(localCodes).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function dbCreateGiftCode(code, amount, maxUses = 100) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode || cleanCode.length < 3) {
        return { ok: false, msg: 'Mã Giftcode tối thiểu 3 ký tự!' };
    }

    let parsedAmount = Number(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return { ok: false, msg: 'Số tiền thưởng không hợp lệ!' };
    }

    // Quy đổi: 500,000 VNĐ = 500.00 credit. Nếu nhập >= 10,000 thì chia 1000
    let rewardCredits = parsedAmount >= 10000 ? (parsedAmount / 1000) : parsedAmount;
    rewardCredits = Number(rewardCredits.toFixed(2));
    const rewardVND = (rewardCredits * 1000).toLocaleString('vi-VN') + ' đ';
    const uses = Math.max(1, parseInt(maxUses) || 100);

    // Kiểm tra trùng mã
    if (isMongoConnected) {
        try {
            const exists = await GiftCode.findOne({ code: cleanCode });
            if (exists) {
                return { ok: false, msg: `Mã Giftcode [${cleanCode}] đã tồn tại!` };
            }
            await GiftCode.create({
                code: cleanCode,
                reward: rewardCredits,
                rewardVND: rewardVND,
                maxUses: uses,
                usedCount: 0,
                usedBy: [],
                isActive: true,
                createdAt: new Date()
            });
        } catch (e) {
            console.error('[MongoDB CreateGiftCode Error]', e.message);
        }
    }

    // Lưu vào JSON fallback
    const local = loadLocalGiftCodes();
    if (local[cleanCode]) {
        return { ok: false, msg: `Mã Giftcode [${cleanCode}] đã tồn tại!` };
    }
    local[cleanCode] = {
        code: cleanCode,
        reward: rewardCredits,
        rewardVND: rewardVND,
        maxUses: uses,
        usedCount: 0,
        usedBy: [],
        isActive: true,
        createdAt: new Date().toISOString()
    };
    saveLocalGiftCodes(local);

    console.log(`[GiftCode Created] Admin tạo mã [${cleanCode}] | Thưởng: ${rewardVND} (${rewardCredits} credits) | Tối đa: ${uses} lượt`);
    return { ok: true, giftCode: local[cleanCode] };
}

async function dbDeleteGiftCode(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return false;

    if (isMongoConnected) {
        try {
            await GiftCode.findOneAndDelete({ code: cleanCode });
        } catch (e) {
            console.error('[MongoDB DeleteGiftCode Error]', e.message);
        }
    }

    const local = loadLocalGiftCodes();
    if (local[cleanCode]) {
        delete local[cleanCode];
        saveLocalGiftCodes(local);
    }
    console.log(`[GiftCode Deleted] Đã xóa mã Giftcode [${cleanCode}]`);
    return true;
}

async function dbRedeemGiftCode(codeStr, username) {
    const cleanCode = String(codeStr || '').trim().toUpperCase();
    const cleanUser = String(username || '').trim().toLowerCase();

    if (!cleanUser) {
        return { ok: false, msg: 'Vui lòng đăng nhập tài khoản để nhận Giftcode!' };
    }
    if (!cleanCode) {
        return { ok: false, msg: 'Vui lòng nhập mã Giftcode!' };
    }

    const user = await dbFindUser(cleanUser);
    if (!user) {
        return { ok: false, msg: 'Không tìm thấy tài khoản người chơi!' };
    }
    if (user.isBanned) {
        return { ok: false, msg: '🚫 Tài khoản của bạn đã bị khóa bởi Quản trị viên!' };
    }

    let codeDoc = null;
    if (isMongoConnected) {
        try {
            codeDoc = await GiftCode.findOne({ code: cleanCode });
        } catch (e) {
            console.error('[MongoDB FindGiftCode Error]', e.message);
        }
    }

    if (!codeDoc) {
        const local = loadLocalGiftCodes();
        codeDoc = local[cleanCode];
    }

    if (!codeDoc || codeDoc.isActive === false) {
        return { ok: false, msg: '❌ Mã Giftcode không tồn tại hoặc đã hết hạn!' };
    }

    if (codeDoc.maxUses && codeDoc.usedCount >= codeDoc.maxUses) {
        return { ok: false, msg: '❌ Mã Giftcode này đã hết lượt sử dụng!' };
    }

    const usedByList = codeDoc.usedBy || [];
    if (usedByList.includes(cleanUser)) {
        return { ok: false, msg: '⚠️ Bạn đã từng nhập mã Giftcode này rồi! Mỗi tài khoản chỉ được nhập 1 lần.' };
    }

    // Cộng thưởng vào tài khoản (SVIP 1-10: +15% đến +60%, VIP 1-10: +1% đến +10%, lấy mức cao nhất)
    const baseReward = Number(codeDoc.reward) || 0;
    const vipLevel = computeEffectiveVip(user);
    const svipLevel = SvipCatalog.clampLevel(user.svipLevel);
    const svipPct = SvipCatalog.getBonusPct(svipLevel);
    const useSvip = svipLevel > 0 && svipPct >= vipLevel;
    const bonusPct = useSvip ? svipPct : vipLevel;
    const bonusLabel = useSvip ? `SVIP ${svipLevel} +${bonusPct}%` : `VIP ${vipLevel} +${bonusPct}%`;
    const vipBonus = Number((baseReward * (bonusPct / 100)).toFixed(2));
    const reward = Number((baseReward + vipBonus).toFixed(2));
    const rewardVND = (reward * 1000).toLocaleString('vi-VN') + ' đ';
    const baseVND = (baseReward * 1000).toLocaleString('vi-VN') + ' đ';
    const bonusVND = (vipBonus * 1000).toLocaleString('vi-VN') + ' đ';
    const curBalance = await dbGetUserBalance(cleanUser);
    const newBalance = Math.min(MAX_BALANCE, Number((curBalance + reward).toFixed(2)));
    await dbSetUserBalance(cleanUser, newBalance);

    // Cập nhật lượt dùng
    if (isMongoConnected) {
        try {
            await GiftCode.findOneAndUpdate(
                { code: cleanCode },
                {
                    $inc: { usedCount: 1 },
                    $push: { usedBy: cleanUser }
                }
            );
        } catch (e) {
            console.error('[MongoDB UpdateGiftCode Error]', e.message);
        }
    }

    const local = loadLocalGiftCodes();
    if (local[cleanCode]) {
        if (!local[cleanCode].usedBy) local[cleanCode].usedBy = [];
        local[cleanCode].usedBy.push(cleanUser);
        local[cleanCode].usedCount = (local[cleanCode].usedCount || 0) + 1;
        saveLocalGiftCodes(local);
    }

    const msg = bonusPct > 0
        ? `🎉 Nhập mã [${cleanCode}] thành công! Nhận ${baseVND} + ${bonusVND} (thưởng ${bonusLabel}) = +${rewardVND}!`
        : `🎉 Nhập mã [${cleanCode}] thành công! Bạn nhận được +${rewardVND} vào ví!`;

    console.log(`[GiftCode Redeemed] [${cleanUser}] (${bonusLabel}) nhập [${cleanCode}] | Gốc: ${baseReward} + Bonus: ${vipBonus} = ${reward} | Số dư mới: ${newBalance}`);
    return {
        ok: true,
        code: cleanCode,
        baseReward,
        vipLevel,
        svipLevel,
        bonusPct,
        bonusLabel,
        vipBonus,
        reward,
        rewardVND,
        newBalance,
        newBalanceVND: (newBalance * 1000).toLocaleString('vi-VN') + ' đ',
        msg
    };
}

// Khởi chạy kết nối MongoDB
initMongo();

// In-memory sessions token map: token => { username, role }
const sessions = {};

function createSession(user) {
    const token = 'tok_' + user.username + '_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    sessions[token] = {
        username: user.username,
        role: user.role,
        createdAt: Date.now()
    };
    return token;
}

function getSessionUser(req) {
    const authHeader = req.headers['authorization'];
    let token = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
    } else if (req.query && req.query.token) {
        token = req.query.token;
    }

    if (token && sessions[token]) {
        return sessions[token];
    }
    return null;
}

// -------------------------------------------------------------
// 2. API XÁC THỰC MONGODB (REGISTER, LOGIN, ME, LOGOUT)
// -------------------------------------------------------------
app.post('/api/auth/register', express.json(), async (req, res) => {
    try {
        const { username, password, ref } = req.body || {};
        if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tài khoản và mật khẩu hợp lệ!' });
        }
        const cleanUser = username.trim().toLowerCase();
        if (cleanUser.length < 3) {
            return res.status(400).json({ ok: false, msg: 'Tên tài khoản tối thiểu 3 ký tự!' });
        }
        if (password.length < 3) {
            return res.status(400).json({ ok: false, msg: 'Mật khẩu tối thiểu 3 ký tự!' });
        }

        const existing = await dbFindUser(cleanUser);
        if (existing) {
            return res.status(400).json({ ok: false, msg: 'Tên tài khoản đã tồn tại trên hệ thống!' });
        }

        // Kiểm tra mã người giới thiệu (Referral)
        let validRef = '';
        if (ref && typeof ref === 'string') {
            const cleanRef = ref.trim().toLowerCase();
            if (cleanRef && cleanRef !== cleanUser) {
                const refDoc = await dbFindUser(cleanRef);
                if (refDoc && !refDoc.isBanned) {
                    validRef = cleanRef;
                }
            }
        }

        // Số dư ban đầu 0.00 VNĐ - Người chơi nhập Giftcode từ Admin để nhận thưởng
        const newUser = await dbCreateUser(cleanUser, password, 0.00, 'user', validRef);
        if (validRef) {
            await dbRewardReferrer(validRef, 50.00);
        }
        const token = createSession(newUser);

        console.log(`[Auth Register] Đăng ký thành công tài khoản [${cleanUser}] | Số dư ban đầu: 0 VNĐ${validRef ? ' | Giới thiệu bởi: ' + validRef : ''}`);
        res.json({
            ok: true,
            token,
            user: { username: cleanUser, balance: 0.00, role: 'user' }
        });
    } catch (err) {
        console.error('[Register Error]', err.message);
        res.status(500).json({ ok: false, msg: 'Lỗi đăng ký tài khoản: ' + err.message });
    }
});

app.post('/api/auth/login', express.json(), async (req, res) => {
    try {
        const { username, password } = req.body || {};
        if (!username || !password) {
            return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tài khoản và mật khẩu!' });
        }
        const cleanUser = username.trim().toLowerCase();
        const user = await dbFindUser(cleanUser);

        if (!user || user.password !== password) {
            return res.status(401).json({ ok: false, msg: 'Tài khoản hoặc mật khẩu không chính xác!' });
        }

        // KIỂM TRA TÀI KHOẢN CÓ BỊ KHÓA HAY KHÔNG
        if (user.isBanned) {
            console.warn(`[Auth Login] Chặn đăng nhập tài khoản bị khóa: [${cleanUser}]`);
            return res.status(403).json({
                ok: false,
                isBanned: true,
                msg: '🚫 Tài khoản của bạn đã bị khóa bởi Quản trị viên (Admin). Vui lòng liên hệ Admin để được hỗ trợ!'
            });
        }

        // Cập nhật lastLogin
        if (isMongoConnected) {
            await User.findOneAndUpdate({ username: cleanUser }, { lastLogin: new Date() }).catch(() => {});
        }

        const token = createSession(user);
        console.log(`[Auth Login] Đăng nhập thành công: [${cleanUser}] (Role: ${user.role})`);
        res.json({
            ok: true,
            token,
            user: formatPublicUser(user)
        });
    } catch (err) {
        console.error('[Login Error]', err.message);
        res.status(500).json({ ok: false, msg: 'Lỗi đăng nhập: ' + err.message });
    }
});

app.get('/api/auth/me', async (req, res) => {
    const session = getSessionUser(req);
    if (!session) {
        return res.status(401).json({ ok: false, msg: 'Chưa đăng nhập!' });
    }
    const user = await dbFindUser(session.username);
    if (!user) {
        return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });
    }
    if (user.isBanned) {
        return res.status(403).json({
            ok: false,
            isBanned: true,
            msg: '🚫 Tài khoản này đã bị khóa bởi Quản trị viên!'
        });
    }
    res.json({
        ok: true,
        user: formatPublicUser(user)
    });
});

app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        delete sessions[token];
    }
    res.json({ ok: true });
});

// -------------------------------------------------------------
// 3. API SỐ DƯ & TRẠNG THÁI LIÊN KẾT MONGODB (STATE & BALANCE)
// -------------------------------------------------------------
app.get('/api/state', async (req, res) => {
    const session = getSessionUser(req);
    const username = req.query.user || (session ? session.username : 'demo1');
    const uDoc = await dbFindUser(username);
    if (uDoc && uDoc.isBanned) {
        return res.status(403).json({ ok: false, isBanned: true, msg: 'Tài khoản của bạn đã bị khóa!' });
    }
    const bal = await dbGetUserBalance(username);
    res.json({ ok: true, username, balance: bal, balanceVND: (bal * 1000).toLocaleString('vi-VN') + ' đ' });
});

app.post('/api/state', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    const username = req.body.username || (session ? session.username : 'demo1');
    const uDoc = await dbFindUser(username);
    if (uDoc && uDoc.isBanned) {
        return res.status(403).json({ ok: false, isBanned: true, msg: 'Tài khoản của bạn đã bị khóa!' });
    }
    let { balance, add, delta } = req.body || {};

    let current = await dbGetUserBalance(username);

    if (typeof balance === 'number') {
        current = balance;
    } else if (typeof add === 'number') {
        current += add;
    } else if (typeof delta === 'number') {
        current += delta;
    }

    current = Math.min(MAX_BALANCE, Math.max(0, Number(Number(current).toFixed(2))));
    await dbSetUserBalance(username, current);
    res.json({ ok: true, username, balance: current, balanceVND: (current * 1000).toLocaleString('vi-VN') + ' đ' });
});

app.get('/api/user/balance', async (req, res) => {
    const session = getSessionUser(req);
    const username = req.query.user || (session ? session.username : 'demo1');
    const bal = await dbGetUserBalance(username);
    res.json({ username, balance: bal });
});

app.post('/api/user/balance', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    const username = req.body.username || (session ? session.username : 'demo1');
    let { balance, delta } = req.body || {};

    let current = await dbGetUserBalance(username);
    if (typeof balance === 'number') {
        current = balance;
    } else if (typeof delta === 'number') {
        current += delta;
    }

    current = Math.min(MAX_BALANCE, Math.max(0, Number(Number(current).toFixed(2))));
    await dbSetUserBalance(username, current);
    res.json({ ok: true, username, balance: current });
});

// -------------------------------------------------------------
// 4. API QUẢN TRỊ ADMIN (DANH SÁCH & ĐIỀU CHỈNH SỐ DƯ MONGODB)
// -------------------------------------------------------------
app.get('/api/admin/users', async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền truy cập!' });
    }
    const list = await dbGetAllUsers();
    res.json({ ok: true, users: list });
});

app.post('/api/admin/user/balance', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền truy cập!' });
    }

    let { targetUsername, balance, add } = req.body || {};
    if (!targetUsername) {
        return res.status(400).json({ ok: false, msg: 'Thiếu tên tài khoản cần chỉnh!' });
    }
    targetUsername = targetUsername.trim().toLowerCase();

    let cur = await dbGetUserBalance(targetUsername);
    if (typeof balance === 'number' && Number.isFinite(balance)) {
        cur = balance;
    }
    if (typeof add === 'number' && Number.isFinite(add)) {
        cur += add;
    }

    cur = Math.min(MAX_BALANCE, Math.max(0, Number(Number(cur).toFixed(2))));
    await dbSetUserBalance(targetUsername, cur);
    console.log(`[Admin Update] Đã chỉnh số dư của [${targetUsername}] => ${cur} (${(cur * 1000).toLocaleString('vi-VN')} VNĐ)`);
    res.json({ ok: true, username: targetUsername, balance: cur });
});

// API Khóa / Mở khóa tài khoản người chơi (Ban / Unban Account)
app.post('/api/admin/user/ban', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền thực hiện thao tác này!' });
    }

    let { targetUsername, isBanned, reason } = req.body || {};
    if (!targetUsername) {
        return res.status(400).json({ ok: false, msg: 'Thiếu tên tài khoản cần xử lý!' });
    }
    targetUsername = targetUsername.trim().toLowerCase();
    if (targetUsername === 'admin') {
        return res.status(400).json({ ok: false, msg: 'Không thể khóa tài khoản Admin tối cao!' });
    }

    const success = await dbSetUserBan(targetUsername, isBanned, reason);
    if (!success) {
        return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản để xử lý!' });
    }

    console.log(`[Admin Ban] ${isBanned ? '🔒 ĐÃ KHÓA' : '🔓 ĐÃ MỞ KHÓA'} tài khoản [${targetUsername}] | Lý do: ${reason || 'Không có'}`);
    res.json({ ok: true, username: targetUsername, isBanned: Boolean(isBanned) });
});

// API Bảng Xếp Hạng người chơi có nhiều tiền nhất (Leaderboard)
app.get('/api/leaderboard', async (req, res) => {
    try {
        const topUsers = await dbGetLeaderboard(20);
        const session = getSessionUser(req);
        let currentUserRank = null;

        if (session && session.username) {
            const u = await dbFindUser(session.username);
            if (u) {
                const all = await dbGetLeaderboard(100);
                const foundIdx = all.findIndex(x => x.username === session.username);
                currentUserRank = {
                    username: session.username,
                    balance: u.balance,
                    balanceVND: (Math.max(0, u.balance) * 1000).toLocaleString('vi-VN') + ' đ',
                    rank: foundIdx !== -1 ? (foundIdx + 1) : '>100'
                };
            }
        }

        res.json({ ok: true, topUsers, currentUserRank });
    } catch (err) {
        console.error('[Leaderboard Error]', err.message);
        res.status(500).json({ ok: false, msg: 'Lỗi tải bảng xếp hạng: ' + err.message });
    }
});

// -------------------------------------------------------------
// 4.2. API VIP, HỒ SƠ CÁ NHÂN, KHUNG ĐỘC QUYỀN, SỰ KIỆN, GIẢI ĐẤU & THÔNG BÁO
// -------------------------------------------------------------
app.get('/api/portal/public', async (req, res) => {
    try {
        const portal = loadPortalData();
        const allUsers = await dbGetAllUsers();
        const userMap = {};
        for (const u of allUsers) userMap[u.username] = u;

        const tournaments = (portal.tournaments || []).map(t => {
            const pNames = Array.isArray(t.participants) ? t.participants : [];
            const topParticipants = pNames
                .map(name => userMap[name])
                .filter(Boolean)
                .sort((a, b) => (b.balance || 0) - (a.balance || 0))
                .slice(0, 5)
                .map((u, idx) => ({
                    rank: idx + 1,
                    username: u.username,
                    balanceVND: (Math.max(0, u.balance || 0) * 1000).toLocaleString('vi-VN') + ' đ',
                    vipLevel: u.vipLevel || 0,
                    avatar: u.avatar || '',
                    equippedFrame: u.equippedFrame || 'none'
                }));
            return {
                id: t.id,
                title: t.title,
                prizePool: t.prizePool,
                featuredGame: t.featuredGame,
                endDate: t.endDate,
                status: t.status || 'live',
                participantCount: pNames.length,
                participants: pNames,
                topParticipants
            };
        });

        res.json({
            ok: true,
            announcements: (portal.announcements || []).filter(a => a.isActive !== false),
            events: (portal.events || []).filter(e => e.isActive !== false),
            tournaments,
            frames: getAllFrames(),
            cardSkins: CardSkinCatalog.SKINS,
            titles: TitleCatalog.TITLES,
            rarityMeta: RARITY_META,
            vipThresholds: VIP_THRESHOLDS
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: err.message });
    }
});

// -------------------------------------------------------------
// 4.3. API CỬA HÀNG SIÊU CẤP (SHOP KHUNG CÁNH, SKIN BÀI & DANH HIỆU >= 1 TỶ VND)
// -------------------------------------------------------------
function getShopCatalog() {
    const frames = DEFAULT_FRAMES.filter(f => f.shopOnly && Number(f.price) >= 1000000).map(f => ({
        id: f.id, type: 'frame', name: f.name, icon: f.icon, rarity: f.rarity, price: f.price, colors: f.colors
    }));
    const cardSkins = CardSkinCatalog.SKINS.filter(s => s.shopOnly && Number(s.price) >= 1000000).map(s => ({
        id: s.id, type: 'skin', name: s.name, rarity: s.rarity, price: s.price, animMode: s.animMode
    }));
    const titles = TitleCatalog.TITLES.filter(t => t.shopOnly && Number(t.price) >= 1000000).map(t => ({
        id: t.id, type: 'title', name: t.name, icon: t.icon, rarity: t.rarity, price: t.price, cls: t.cls
    }));
    return { frames, cardSkins, titles, svipTiers: SvipCatalog.TIERS };
}

app.get('/api/shop/catalog', (req, res) => {
    res.json({ ok: true, ...getShopCatalog() });
});

app.post('/api/shop/buy', express.json(), async (req, res) => {
    try {
        const session = getSessionUser(req);
        if (!session) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để mua vật phẩm!' });
        const { type, itemId } = req.body || {};
        const cleanType = String(type || '').trim();
        const cleanId = String(itemId || '').trim();
        const catalog = getShopCatalog();

        // Sequential SVIP 1–10 bundle upgrade
        if (cleanType === 'svip') {
            const targetLevel = Number(cleanId.replace(/^svip_/, ''));
            const tier = SvipCatalog.getTier(targetLevel);
            if (!tier || targetLevel !== tier.level) {
                return res.status(404).json({ ok: false, msg: 'Cấp SVIP không hợp lệ!' });
            }
            const username = session.username;
            const user = await dbFindUser(username);
            if (!user) return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });

            const curSvip = SvipCatalog.clampLevel(user.svipLevel);
            if (targetLevel <= curSvip) {
                return res.status(400).json({ ok: false, alreadyOwned: true, msg: `Bạn đã đạt SVIP ${curSvip} rồi!` });
            }
            if (targetLevel !== curSvip + 1) {
                return res.status(400).json({ ok: false, msg: `Vui lòng nâng cấp tuần tự lên SVIP ${curSvip + 1} trước!` });
            }

            const curBal = await dbGetUserBalance(username);
            const price = Number(tier.price) || 0;
            if (curBal < price) {
                const needMore = Number((price - curBal).toFixed(2)).toLocaleString('vi-VN');
                return res.status(400).json({
                    ok: false,
                    msg: `Số dư không đủ để lên SVIP ${targetLevel}! Cần ${price.toLocaleString('vi-VN')} (thiếu ${needMore}).`
                });
            }

            const newBal = Number((curBal - price).toFixed(2));
            await dbSetUserBalance(username, newBal);

            const unlockFrameIds = SvipCatalog.getUnlockedFrameIds(targetLevel);
            const unlockTitleIds = SvipCatalog.getUnlockedTitleIds(targetLevel);

            if (isMongoConnected) {
                try {
                    await User.findOneAndUpdate(
                        { username },
                        {
                            $set: {
                                svipLevel: targetLevel,
                                equippedFrame: tier.frameId
                            },
                            $addToSet: {
                                unlockedFrames: { $each: unlockFrameIds },
                                unlockedTitles: { $each: unlockTitleIds }
                            }
                        }
                    );
                } catch (e) {
                    console.error('[MongoDB SvipBuy Error]', e.message);
                }
            }

            const data = loadLocalData();
            const target = (username === 'admin' && data.admin) ? data.admin : (data.users && data.users[username]);
            if (target) {
                target.svipLevel = targetLevel;
                const fSet = new Set(Array.isArray(target.unlockedFrames) ? target.unlockedFrames : []);
                unlockFrameIds.forEach(id => fSet.add(id));
                target.unlockedFrames = Array.from(fSet);
                const tSet = new Set(Array.isArray(target.unlockedTitles) ? target.unlockedTitles : []);
                unlockTitleIds.forEach(id => tSet.add(id));
                target.unlockedTitles = Array.from(tSet);
                target.equippedFrame = tier.frameId;
                saveLocalData(data);
            }

            const updated = await dbFindUser(username);
            console.log(`[Shop SVIP] 👑 [${username}] nâng SVIP ${curSvip} -> SVIP ${targetLevel} giá ${price} => Số dư mới: ${newBal}`);
            return res.json({
                ok: true,
                msg: `👑 Chúc mừng thăng hạng SVIP ${targetLevel} • ${tier.shortName}! (+${tier.bonusPct}% Giftcode & Điểm Danh, đã tự động đeo Khung 3D — danh hiệu hiện tại được giữ nguyên!)`,
                user: formatPublicUser(updated)
            });
        }

        let item = null;
        let unlockField = '';
        let equipField = '';
        if (cleanType === 'frame') {
            item = catalog.frames.find(x => x.id === cleanId);
            unlockField = 'unlockedFrames';
            equipField = 'equippedFrame';
        } else if (cleanType === 'skin') {
            item = catalog.cardSkins.find(x => x.id === cleanId);
            unlockField = 'unlockedCardSkins';
            equipField = 'equippedCardSkin';
        } else if (cleanType === 'title') {
            item = catalog.titles.find(x => x.id === cleanId);
            unlockField = 'unlockedTitles';
            equipField = 'equippedTitle';
        }
        if (!item) return res.status(404).json({ ok: false, msg: 'Vật phẩm không tồn tại trong Cửa Hàng!' });

        const username = session.username;
        const user = await dbFindUser(username);
        if (!user) return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });

        const alreadyUnlocked = Array.isArray(user[unlockField]) && user[unlockField].includes(cleanId);
        if (alreadyUnlocked) {
            return res.status(400).json({ ok: false, alreadyOwned: true, msg: 'Bạn đã sở hữu vật phẩm này rồi!' });
        }

        const curBal = await dbGetUserBalance(username);
        const price = Number(item.price) || 0;
        if (curBal < price) {
            const needMore = Number((price - curBal).toFixed(2)).toLocaleString('vi-VN');
            return res.status(400).json({
                ok: false,
                msg: `Số dư không đủ! Cần ${price.toLocaleString('vi-VN')} (thiếu ${needMore}).`
            });
        }

        const newBal = Number((curBal - price).toFixed(2));
        await dbSetUserBalance(username, newBal);

        if (isMongoConnected) {
            try {
                await User.findOneAndUpdate(
                    { username },
                    { $addToSet: { [unlockField]: cleanId }, $set: { [equipField]: cleanId } }
                );
            } catch (e) {
                console.error('[MongoDB ShopBuy Error]', e.message);
            }
        }

        const data = loadLocalData();
        const target = (username === 'admin' && data.admin) ? data.admin : (data.users && data.users[username]);
        if (target) {
            const cur = new Set(Array.isArray(target[unlockField]) ? target[unlockField] : []);
            cur.add(cleanId);
            target[unlockField] = Array.from(cur);
            target[equipField] = cleanId;
            saveLocalData(data);
        }

        const updated = await dbFindUser(username);
        console.log(`[Shop] ✅ [${username}] mua ${cleanType}:${cleanId} giá ${price} => Số dư mới: ${newBal}`);
        res.json({
            ok: true,
            msg: `🎉 Mua thành công [${item.name}]! Đã tự động trang bị vào hồ sơ của bạn.`,
            user: formatPublicUser(updated)
        });
    } catch (err) {
        console.error('[ShopBuy Error]', err.message);
        res.status(500).json({ ok: false, msg: 'Lỗi giao dịch Cửa Hàng: ' + err.message });
    }
});

app.post('/api/user/profile', express.json({ limit: '600kb' }), async (req, res) => {
    const session = getSessionUser(req);
    if (!session) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });
    const result = await dbUpdateUserProfile(session.username, req.body || {});
    if (!result.ok) return res.status(400).json(result);
    res.json(result);
});

app.post('/api/tournaments/:id/join', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    if (!session) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để tham gia giải đấu!' });
    const portal = loadPortalData();
    const tr = (portal.tournaments || []).find(t => t.id === req.params.id);
    if (!tr) return res.status(404).json({ ok: false, msg: 'Không tìm thấy giải đấu!' });
    if (tr.status === 'ended') return res.status(400).json({ ok: false, msg: 'Giải đấu này đã kết thúc!' });
    if (!Array.isArray(tr.participants)) tr.participants = [];
    if (!tr.participants.includes(session.username)) {
        tr.participants.push(session.username);
        savePortalData(portal);
    }
    res.json({ ok: true, msg: `🏆 Đã ghi danh thành công vào [${tr.title}]!`, participantCount: tr.participants.length });
});

function requireAdmin(req, res) {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền truy cập!' });
        return null;
    }
    return session;
}

app.get('/api/admin/portal', (req, res) => {
    if (!requireAdmin(req, res)) return;
    const portal = loadPortalData();
    res.json({ ok: true, ...portal, defaultFrames: DEFAULT_FRAMES, allFrames: getAllFrames(), cardSkins: CardSkinCatalog.SKINS, rarityMeta: RARITY_META, vipThresholds: VIP_THRESHOLDS });
});

app.post('/api/admin/user/vip', express.json(), async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { username, vipLevel } = req.body || {};
    const r = await dbSetUserVip(username, vipLevel);
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
});

app.post('/api/admin/user/svip', express.json(), async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { username, svipLevel } = req.body || {};
    const r = await dbSetUserSvip(username, svipLevel);
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
});

// -------------------------------------------------------------
// REAL-TIME ONLINE PRESENCE & QUICK SERVER-WIDE BROADCAST
// -------------------------------------------------------------
const ONLINE_TTL_MS = 45000;
const onlinePresence = new Map();
let liveBroadcast = (function () {
    try {
        const p = loadPortalData();
        if (p.liveBroadcast && p.liveBroadcast.expiresAt > Date.now()) return p.liveBroadcast;
    } catch (e) {}
    return null;
})();

function pruneOnlinePresence(now = Date.now()) {
    for (const [k, v] of onlinePresence.entries()) {
        if (!v || now - (v.updatedAt || 0) > ONLINE_TTL_MS) {
            onlinePresence.delete(k);
        }
    }
}

app.post('/api/presence', express.json(), express.text({ type: 'text/plain' }), (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') {
            try { body = JSON.parse(body); } catch (e) { body = {}; }
        }
        body = body || {};
        const session = getSessionUser(req);
        const rawUser = (session && session.username) ? session.username : body.username;
        const username = String(rawUser || '').trim().toLowerCase();
        if (!username || username === 'guest') {
            return res.json({ ok: true, broadcast: (liveBroadcast && liveBroadcast.expiresAt > Date.now()) ? liveBroadcast : null });
        }

        if (body.offline === true) {
            onlinePresence.delete(username);
            return res.json({ ok: true });
        }

        const now = Date.now();
        const gameId = String(body.gameId || 'lobby').trim().slice(0, 64) || 'lobby';
        const gameName = String(body.gameName || '🏠 Sảnh Chính').trim().slice(0, 100) || '🏠 Sảnh Chính';
        const category = String(body.category || (gameId === 'lobby' ? 'Sảnh' : 'Game')).trim().slice(0, 40) || 'Game';
        const prev = onlinePresence.get(username);
        const startedAt = (prev && prev.gameId === gameId) ? prev.startedAt : now;

        onlinePresence.set(username, {
            username,
            gameId,
            gameName,
            category,
            startedAt,
            updatedAt: now
        });

        if (onlinePresence.size > 40) pruneOnlinePresence(now);
        const activeBc = (liveBroadcast && liveBroadcast.expiresAt > now) ? liveBroadcast : null;
        res.json({ ok: true, broadcast: activeBc });
    } catch (e) {
        res.json({ ok: true, broadcast: null });
    }
});

app.get('/api/admin/stats', async (req, res) => {
    if (!requireAdmin(req, res)) return;
    try {
        const now = Date.now();
        pruneOnlinePresence(now);
        const allUsers = await dbGetAllUsers();
        const allGiftCodes = await dbGetAllGiftCodes();

        const userMap = {};
        let totalBalance = 0;
        let activeBalance = 0;
        let bannedUsers = 0;
        let svipUsersCount = 0;
        const svipBreakdown = {};
        for (let i = 1; i <= 10; i++) svipBreakdown[i] = 0;

        for (const u of allUsers) {
            userMap[u.username] = u;
            const bal = Math.max(0, Number(u.balance) || 0);
            totalBalance += bal;
            if (u.isBanned) bannedUsers++;
            else activeBalance += bal;
            const sv = SvipCatalog.clampLevel(u.svipLevel);
            if (sv >= 1) {
                svipUsersCount++;
                svipBreakdown[sv] = (svipBreakdown[sv] || 0) + 1;
            }
        }
        totalBalance = Number(totalBalance.toFixed(2));
        activeBalance = Number(activeBalance.toFixed(2));

        const topRichest = allUsers
            .filter(u => !u.isBanned)
            .slice()
            .sort((a, b) => (b.balance || 0) - (a.balance || 0))
            .slice(0, 5)
            .map((u, idx) => {
                const bal = Math.max(0, Number(u.balance) || 0);
                return {
                    rank: idx + 1,
                    username: u.username,
                    balance: Number(bal.toFixed(2)),
                    balanceVND: (bal * 1000).toLocaleString('vi-VN') + ' đ',
                    sharePct: activeBalance > 0 ? Number(((bal / activeBalance) * 100).toFixed(1)) : 0,
                    vipLevel: u.vipLevel || 0,
                    svipLevel: SvipCatalog.clampLevel(u.svipLevel)
                };
            });

        const onlineUsers = [];
        const breakdownMap = new Map();
        let inGameCount = 0;

        for (const entry of onlinePresence.values()) {
            const u = userMap[entry.username];
            const isAdminEntry = entry.username === 'admin';
            if (isAdminEntry && !u) continue; // Keep player telemetry focused; skip admin unless tracked
            const isPlayingGame = entry.gameId && entry.gameId !== 'lobby';
            if (isPlayingGame) inGameCount++;
            onlineUsers.push({
                username: entry.username,
                gameId: entry.gameId,
                gameName: entry.gameName,
                category: entry.category,
                isPlayingGame,
                activeForSec: Math.max(0, Math.floor((now - entry.startedAt) / 1000)),
                lastSeenSecAgo: Math.max(0, Math.floor((now - entry.updatedAt) / 1000)),
                balance: u ? Number((u.balance || 0).toFixed(2)) : 0,
                vipLevel: u ? (u.vipLevel || 0) : 0,
                svipLevel: u ? SvipCatalog.clampLevel(u.svipLevel) : 0,
                isBanned: u ? Boolean(u.isBanned) : false
            });

            const key = entry.gameId || 'lobby';
            if (!breakdownMap.has(key)) {
                breakdownMap.set(key, {
                    gameId: key,
                    gameName: entry.gameName,
                    category: entry.category,
                    count: 0,
                    users: []
                });
            }
            const g = breakdownMap.get(key);
            g.count++;
            g.users.push(entry.username);
        }

        onlineUsers.sort((a, b) => (b.isPlayingGame - a.isPlayingGame) || (a.lastSeenSecAgo - b.lastSeenSecAgo));
        const gameBreakdown = Array.from(breakdownMap.values()).sort((a, b) => b.count - a.count);
        const activeBroadcast = (liveBroadcast && liveBroadcast.expiresAt > now) ? liveBroadcast : null;

        res.json({
            ok: true,
            serverNow: now,
            stats: {
                totalUsers: allUsers.length,
                activeUsers: allUsers.length - bannedUsers,
                bannedUsers,
                totalBalance,
                activeBalance,
                activeGiftcodes: allGiftCodes.filter(c => c.isActive !== false).length,
                svipUsersCount,
                svipBreakdown,
                onlineCount: onlineUsers.length,
                inGameCount,
                lobbyCount: onlineUsers.length - inGameCount
            },
            onlineUsers,
            gameBreakdown,
            topRichest,
            activeBroadcast
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi thống kê: ' + err.message });
    }
});

app.post('/api/admin/broadcast/quick', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { title, content, level, isPopup, persistToAnnouncements } = req.body || {};
    const cleanContent = String(content || '').trim();
    if (!cleanContent) {
        return res.status(400).json({ ok: false, msg: 'Vui lòng nhập nội dung thông báo!' });
    }
    const cleanLevel = ['info', 'promo', 'urgent'].includes(level) ? level : 'promo';
    const cleanTitle = String(title || 'Thông Báo Từ Admin').trim().slice(0, 80);
    const now = Date.now();
    const bc = {
        id: 'bc_' + now,
        title: cleanTitle,
        content: cleanContent.slice(0, 400),
        level: cleanLevel,
        isPopup: Boolean(isPopup),
        createdAt: new Date(now).toISOString(),
        expiresAt: now + 15 * 60 * 1000
    };
    liveBroadcast = bc;
    const portal = loadPortalData();
    portal.liveBroadcast = bc;
    if (persistToAnnouncements !== false) {
        portal.announcements.unshift({
            id: 'ann_' + now,
            title: cleanTitle,
            content: cleanContent.slice(0, 400),
            isPopup: Boolean(isPopup),
            isActive: true,
            createdAt: bc.createdAt
        });
    }
    savePortalData(portal);
    console.log(`[Admin Broadcast] 📢 [${cleanLevel}] ${cleanTitle}: ${cleanContent}`);
    res.json({ ok: true, broadcast: bc });
});

app.post('/api/admin/broadcast/clear', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    liveBroadcast = null;
    const portal = loadPortalData();
    portal.liveBroadcast = null;
    savePortalData(portal);
    res.json({ ok: true });
});

app.post('/api/admin/user/frame', express.json(), async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { username, frameId, action } = req.body || {};
    const r = await dbUpdateUserFrames(username, frameId, action || 'grant');
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
});

app.post('/api/admin/user/card-skin', express.json(), async (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { username, skinId, action } = req.body || {};
    const r = await dbUpdateUserCardSkins(username, skinId, action || 'grant');
    if (!r.ok) return res.status(400).json(r);
    res.json(r);
});

// Admin Announcements
app.post('/api/admin/announcement/create', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { title, content, isPopup } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ ok: false, msg: 'Vui lòng nhập nội dung thông báo!' });
    const portal = loadPortalData();
    const item = {
        id: 'ann_' + Date.now(),
        title: String(title || 'Thông Báo Server').trim(),
        content: String(content).trim(),
        isPopup: Boolean(isPopup),
        isActive: true,
        createdAt: new Date().toISOString()
    };
    portal.announcements.unshift(item);
    savePortalData(portal);
    res.json({ ok: true, announcement: item });
});

app.post('/api/admin/announcement/toggle', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    const item = portal.announcements.find(a => a.id === id);
    if (!item) return res.status(404).json({ ok: false, msg: 'Không tìm thấy thông báo!' });
    item.isActive = !item.isActive;
    savePortalData(portal);
    res.json({ ok: true, announcement: item });
});

app.post('/api/admin/announcement/delete', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    portal.announcements = portal.announcements.filter(a => a.id !== id);
    savePortalData(portal);
    res.json({ ok: true });
});

// Admin Events
app.post('/api/admin/event/create', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { title, reward, tag, endDate, description } = req.body || {};
    if (!title || !String(title).trim()) return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tên sự kiện!' });
    const portal = loadPortalData();
    const item = {
        id: 'ev_' + Date.now(),
        title: String(title).trim(),
        reward: String(reward || 'Phần thưởng hấp dẫn').trim(),
        tag: String(tag || 'HOT').trim().toUpperCase(),
        endDate: String(endDate || '').trim(),
        description: String(description || '').trim(),
        isActive: true,
        createdAt: new Date().toISOString()
    };
    portal.events.unshift(item);
    savePortalData(portal);
    res.json({ ok: true, event: item });
});

app.post('/api/admin/event/toggle', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    const item = portal.events.find(e => e.id === id);
    if (!item) return res.status(404).json({ ok: false, msg: 'Không tìm thấy sự kiện!' });
    item.isActive = !item.isActive;
    savePortalData(portal);
    res.json({ ok: true, event: item });
});

app.post('/api/admin/event/delete', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    portal.events = portal.events.filter(e => e.id !== id);
    savePortalData(portal);
    res.json({ ok: true });
});

// Admin Tournaments
app.post('/api/admin/tournament/create', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { title, prizePool, featuredGame, endDate, status } = req.body || {};
    if (!title || !String(title).trim()) return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tên giải đấu!' });
    const portal = loadPortalData();
    const item = {
        id: 'tr_' + Date.now(),
        title: String(title).trim(),
        prizePool: String(prizePool || '1.000.000 đ').trim(),
        featuredGame: String(featuredGame || 'Tất cả Game').trim(),
        endDate: String(endDate || '').trim(),
        status: ['upcoming', 'live', 'ended'].includes(status) ? status : 'live',
        participants: [],
        createdAt: new Date().toISOString()
    };
    portal.tournaments.unshift(item);
    savePortalData(portal);
    res.json({ ok: true, tournament: item });
});

app.post('/api/admin/tournament/status', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id, status } = req.body || {};
    if (!['upcoming', 'live', 'ended'].includes(status)) return res.status(400).json({ ok: false, msg: 'Trạng thái không hợp lệ!' });
    const portal = loadPortalData();
    const item = portal.tournaments.find(t => t.id === id);
    if (!item) return res.status(404).json({ ok: false, msg: 'Không tìm thấy giải đấu!' });
    item.status = status;
    savePortalData(portal);
    res.json({ ok: true, tournament: item });
});

app.post('/api/admin/tournament/delete', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    portal.tournaments = portal.tournaments.filter(t => t.id !== id);
    savePortalData(portal);
    res.json({ ok: true });
});

// Admin Exclusive Frames
app.post('/api/admin/frame/create', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { name, icon, color1, color2, rarity } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tên khung!' });
    const safeColor = c => /^#[0-9a-fA-F]{6}$/.test(c) ? c : '#f59e0b';
    const safeRarity = RARITY_META[rarity] ? rarity : 'special';
    const portal = loadPortalData();
    const item = {
        id: 'custom_' + Date.now(),
        name: String(name).trim(),
        icon: String(icon || '✨').trim().slice(0, 4),
        rarity: safeRarity,
        minVip: 99,
        exclusive: true,
        custom: true,
        colors: [safeColor(color1), safeColor(color2 || '#ef4444')],
        createdAt: new Date().toISOString()
    };
    portal.customFrames.unshift(item);
    savePortalData(portal);
    res.json({ ok: true, frame: item });
});

app.post('/api/admin/frame/delete', express.json(), (req, res) => {
    if (!requireAdmin(req, res)) return;
    const { id } = req.body || {};
    const portal = loadPortalData();
    portal.customFrames = (portal.customFrames || []).filter(f => f.id !== id);
    savePortalData(portal);
    res.json({ ok: true });
});

// -------------------------------------------------------------
// 4.4. API ĐIỂM DANH HOÀN TRẢ HÀNG NGÀY & MỜI BẠN BÈ (REFERRAL)
// -------------------------------------------------------------
app.get('/api/referral/info', async (req, res) => {
    try {
        const session = getSessionUser(req);
        const targetUser = (session && session.username) || (req.query.user ? String(req.query.user).trim().toLowerCase() : '');
        if (!targetUser) {
            return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để xem thông tin giới thiệu!' });
        }
        const user = await dbFindUser(targetUser);
        if (!user) {
            return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });
        }
        const count = Number(user.referralCount || 0);
        const earnings = Number((user.referralEarnings || 0).toFixed(2));
        res.json({
            ok: true,
            username: user.username,
            referralCount: count,
            referralEarnings: earnings,
            referralEarningsVND: (earnings * 1000).toLocaleString('vi-VN') + ' đ',
            rewardPerInviteVND: '50.000 đ'
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi tải thông tin giới thiệu: ' + err.message });
    }
});

app.get('/api/checkin/status', async (req, res) => {
    try {
        const session = getSessionUser(req);
        const targetUser = (session && session.username) || (req.query.user ? String(req.query.user).trim().toLowerCase() : '');
        if (!targetUser) {
            return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });
        }
        const user = await dbFindUser(targetUser);
        if (!user) {
            return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });
        }
        const today = getTodayVN(0);
        const yesterday = getTodayVN(-1);
        const claimedToday = user.lastCheckinDate === today;
        let streak = Number(user.checkinStreak || 0);
        if (!claimedToday && user.lastCheckinDate && user.lastCheckinDate !== yesterday) {
            streak = 0;
        }
        const nextStreak = claimedToday ? streak : streak + 1;
        const baseNextReward = 20 + Math.min(Math.max(nextStreak - 1, 0), 6) * 5;
        const svipLevel = SvipCatalog.clampLevel(user.svipLevel);
        const svipBonusPct = SvipCatalog.getBonusPct(svipLevel);
        const svipBonus = Number((baseNextReward * (svipBonusPct / 100)).toFixed(2));
        const nextReward = Number((baseNextReward + svipBonus).toFixed(2));
        res.json({
            ok: true,
            claimedToday,
            streak,
            baseNextReward,
            svipLevel,
            svipBonusPct,
            svipBonus,
            nextReward,
            nextRewardVND: (nextReward * 1000).toLocaleString('vi-VN') + ' đ',
            today
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi tải trạng thái điểm danh: ' + err.message });
    }
});

app.post('/api/checkin/claim', express.json(), async (req, res) => {
    try {
        const session = getSessionUser(req);
        const targetUser = (session && session.username) || (req.body && req.body.username ? String(req.body.username).trim().toLowerCase() : '');
        if (!targetUser) {
            return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để Điểm Danh Nhận Thưởng!' });
        }
        const user = await dbFindUser(targetUser);
        if (!user) {
            return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });
        }
        if (user.isBanned) {
            return res.status(403).json({ ok: false, msg: '🚫 Tài khoản của bạn đã bị khóa!' });
        }

        const today = getTodayVN(0);
        const yesterday = getTodayVN(-1);
        if (user.lastCheckinDate === today) {
            return res.status(400).json({ ok: false, msg: '⚠️ Hôm nay bạn đã Điểm Danh Nhận Thưởng rồi! Hãy quay lại vào ngày mai.' });
        }

        let newStreak = 1;
        if (user.lastCheckinDate === yesterday) {
            newStreak = Number(user.checkinStreak || 0) + 1;
        }
        const dayInCycle = ((newStreak - 1) % 7) + 1;
        const hitDay7 = (dayInCycle === 7);
        const baseReward = 20 + (dayInCycle - 1) * 5;
        const svipLevel = SvipCatalog.clampLevel(user.svipLevel);
        const svipBonusPct = SvipCatalog.getBonusPct(svipLevel);
        const svipBonus = Number((baseReward * (svipBonusPct / 100)).toFixed(2));
        const reward = Number((baseReward + svipBonus).toFixed(2));
        const rewardVND = (reward * 1000).toLocaleString('vi-VN') + ' đ';

        const curBal = await dbGetUserBalance(targetUser);
        const newBalance = Math.min(MAX_BALANCE, Number((curBal + reward).toFixed(2)));
        await dbSetUserBalance(targetUser, newBalance);

        const nextVipBase = Math.max(Number(user.vipLevel) || 0, hitDay7 ? 7 : 0);
        const nextMaxVip = Math.max(Number(user.maxVipLevel) || 0, hitDay7 ? 7 : 0);

        if (isMongoConnected) {
            try {
                const mongoUpdate = { $set: { lastCheckinDate: today, checkinStreak: newStreak } };
                if (hitDay7) {
                    mongoUpdate.$max = { vipLevel: 7, maxVipLevel: 7 };
                }
                await User.findOneAndUpdate({ username: targetUser }, mongoUpdate);
            } catch (e) {
                console.error('[MongoDB Checkin Error]', e.message);
            }
        }

        const data = loadLocalData();
        if (data.admin && data.admin.username === targetUser) {
            data.admin.lastCheckinDate = today;
            data.admin.checkinStreak = newStreak;
            if (hitDay7) {
                data.admin.vipLevel = Math.max(Number(data.admin.vipLevel) || 0, 7);
                data.admin.maxVipLevel = Math.max(Number(data.admin.maxVipLevel) || 0, 7);
            }
            saveLocalData(data);
        } else if (data.users && data.users[targetUser]) {
            data.users[targetUser].lastCheckinDate = today;
            data.users[targetUser].checkinStreak = newStreak;
            if (hitDay7) {
                data.users[targetUser].vipLevel = Math.max(Number(data.users[targetUser].vipLevel) || 0, 7);
                data.users[targetUser].maxVipLevel = Math.max(Number(data.users[targetUser].maxVipLevel) || 0, 7);
            }
            saveLocalData(data);
        }

        const finalVip = Math.max(computeEffectiveVip({ ...user, vipLevel: nextVipBase, maxVipLevel: nextMaxVip, balance: newBalance }), hitDay7 ? 7 : 0);
        const bonusTxt = svipLevel > 0 ? ` (gốc ${baseReward} + SVIP ${svipLevel} +${svipBonusPct}% = +${svipBonus})` : '';
        const msg = hitDay7
            ? `👑 Hoàn thành Điểm Danh 7 Ngày! Nhận ngay +${reward}${bonusTxt} & TẶNG VĨNH VIỄN VIP 7!`
            : `🎉 Điểm danh Ngày ${dayInCycle} thành công! Nhận ngay +${reward}${bonusTxt} vào ví!`;

        console.log(`[Checkin] ✅ [${targetUser}] Điểm Danh ngày ${dayInCycle} (chuỗi ${newStreak}): +${rewardVND}${svipLevel > 0 ? ` [SVIP ${svipLevel} +${svipBonusPct}%]` : ''}${hitDay7 ? ' + TẶNG VIP 7!' : ''} => Số dư: ${newBalance}`);
        res.json({
            ok: true,
            baseReward,
            svipLevel,
            svipBonusPct,
            svipBonus,
            reward,
            rewardVND,
            newBalance,
            newBalanceVND: (newBalance * 1000).toLocaleString('vi-VN') + ' đ',
            streak: newStreak,
            dayInCycle,
            vipGranted: hitDay7,
            vipLevel: finalVip,
            maxVipLevel: Math.max(nextMaxVip, finalVip),
            msg
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi nhận thưởng điểm danh: ' + err.message });
    }
});

// -------------------------------------------------------------
// LIVE MULTIPLAYER TABLES (Tài Xỉu & Xóc Đĩa)
// -------------------------------------------------------------
registerLiveTables(app, {
    dbGetUserBalance,
    dbSetUserBalance,
    getUserPublicInfo: async (username) => {
        const u = await dbFindUser(username);
        if (!u) return { vipLevel: 0, svipLevel: 0, equippedTitle: '' };
        return { vipLevel: computeEffectiveVip(u), svipLevel: SvipCatalog.clampLevel(u.svipLevel), equippedTitle: u.equippedTitle || '' };
    }
});

// -------------------------------------------------------------
// CHUYỂN TIỀN CỨU NHAU (P2P TRANSFER) & CỨU TRỢ CHÁY TÚI (RESCUE)
// -------------------------------------------------------------
const RESCUE_THRESHOLD = 5;          // Dưới 5 token (5.000đ)
const RESCUE_REWARD = 50;            // Tặng 50 token (50.000đ)
const RESCUE_COOLDOWN_MS = 3600000;  // 60 phút

app.post('/api/wallet/transfer', express.json(), async (req, res) => {
    try {
        const session = getSessionUser(req);
        const body = req.body || {};
        const fromUser = String((session && session.username) || body.fromUser || '').trim().toLowerCase();
        const toUser = String(body.toUser || '').trim().toLowerCase();
        const amount = Number(Number(body.amount).toFixed(2));
        const note = String(body.note || '').replace(/\s+/g, ' ').trim().slice(0, 60);

        if (!fromUser) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập để chuyển tiền!' });
        if (!toUser) return res.status(400).json({ ok: false, msg: 'Vui lòng nhập tên người nhận!' });
        if (fromUser === toUser) return res.status(400).json({ ok: false, msg: 'Không thể tự chuyển tiền cho chính mình!' });
        if (!Number.isFinite(amount) || amount < 10) return res.status(400).json({ ok: false, msg: 'Số tiền chuyển tối thiểu là 10 (10.000đ)!' });
        if (amount > 50000000) return res.status(400).json({ ok: false, msg: 'Mỗi lần chuyển tối đa 50.000.000 (50 Tỷ đ)!' });

        const sender = await dbFindUser(fromUser);
        const receiver = await dbFindUser(toUser);
        if (!sender) return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản gửi!' });
        if (!receiver) return res.status(404).json({ ok: false, msg: `Không tìm thấy người chơi "${toUser}"!` });
        if (sender.isBanned) return res.status(403).json({ ok: false, msg: '🚫 Tài khoản của bạn đã bị khóa!' });
        if (receiver.isBanned) return res.status(403).json({ ok: false, msg: '🚫 Tài khoản người nhận đang bị khóa!' });

        const senderBal = await dbGetUserBalance(fromUser);
        if (senderBal < amount) {
            return res.status(400).json({ ok: false, msg: `Số dư không đủ! Hiện có ${senderBal.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}.` });
        }
        const receiverBal = await dbGetUserBalance(toUser);
        if (receiverBal + amount > MAX_BALANCE) {
            return res.status(400).json({ ok: false, msg: 'Ví người nhận đã đạt giới hạn tối đa 100 Tỷ!' });
        }

        const newSenderBal = Number((senderBal - amount).toFixed(2));
        const newReceiverBal = Math.min(MAX_BALANCE, Number((receiverBal + amount).toFixed(2)));

        await dbSetUserBalance(fromUser, newSenderBal);
        await dbSetUserBalance(toUser, newReceiverBal);

        const transfer = {
            id: 'tf_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            from: fromUser,
            to: toUser,
            amount,
            note,
            createdAt: new Date().toISOString()
        };

        const pData = loadPortalData();
        pData.transfers = Array.isArray(pData.transfers) ? pData.transfers : [];
        pData.transfers.unshift(transfer);
        if (pData.transfers.length > 200) pData.transfers = pData.transfers.slice(0, 200);
        savePortalData(pData);

        console.log(`[Transfer] ✅ ${fromUser} -> ${toUser}: ${amount} | ${note}`);
        res.json({
            ok: true,
            balance: newSenderBal,
            transfer,
            msg: `💸 Đã chuyển ${amount.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} cho ${toUser}!`
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi chuyển tiền: ' + err.message });
    }
});

app.get('/api/wallet/transfers', async (req, res) => {
    try {
        const session = getSessionUser(req);
        const username = String((session && session.username) || req.query.username || req.query.user || '').trim().toLowerCase();
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });

        const pData = loadPortalData();
        const list = (Array.isArray(pData.transfers) ? pData.transfers : [])
            .filter(t => t && (t.from === username || t.to === username))
            .slice(0, 20);
        res.json({ ok: true, transfers: list });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi tải lịch sử chuyển tiền: ' + err.message });
    }
});

app.get('/api/wallet/rescue/status', async (req, res) => {
    try {
        const session = getSessionUser(req);
        const username = String((session && session.username) || req.query.username || req.query.user || '').trim().toLowerCase();
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });

        const user = await dbFindUser(username);
        if (!user) return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });

        const balance = await dbGetUserBalance(username);
        const lastMs = user.lastRescueAt ? new Date(user.lastRescueAt).getTime() : 0;
        const elapsed = Date.now() - lastMs;
        const remainingMs = lastMs > 0 ? Math.max(0, RESCUE_COOLDOWN_MS - elapsed) : 0;
        const eligible = balance < RESCUE_THRESHOLD && remainingMs === 0 && !user.isBanned;

        res.json({
            ok: true,
            eligible,
            balance,
            threshold: RESCUE_THRESHOLD,
            reward: RESCUE_REWARD,
            remainingMs,
            rescueCount: Number(user.rescueCount || 0)
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi kiểm tra cứu trợ: ' + err.message });
    }
});

app.post('/api/wallet/rescue/claim', express.json(), async (req, res) => {
    try {
        const session = getSessionUser(req);
        const username = String((session && session.username) || (req.body && req.body.username) || '').trim().toLowerCase();
        if (!username) return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập!' });

        const user = await dbFindUser(username);
        if (!user) return res.status(404).json({ ok: false, msg: 'Không tìm thấy tài khoản!' });
        if (user.isBanned) return res.status(403).json({ ok: false, msg: '🚫 Tài khoản của bạn đã bị khóa!' });

        const balance = await dbGetUserBalance(username);
        if (balance >= RESCUE_THRESHOLD) {
            return res.status(400).json({ ok: false, msg: `Chỉ nhận cứu trợ khi số dư dưới ${RESCUE_THRESHOLD} (5.000đ)!` });
        }

        const lastMs = user.lastRescueAt ? new Date(user.lastRescueAt).getTime() : 0;
        const remainingMs = lastMs > 0 ? Math.max(0, RESCUE_COOLDOWN_MS - (Date.now() - lastMs)) : 0;
        if (remainingMs > 0) {
            const mins = Math.ceil(remainingMs / 60000);
            return res.status(400).json({ ok: false, msg: `Vui lòng chờ ${mins} phút nữa để nhận lượt cứu trợ tiếp theo!` });
        }

        const nowDate = new Date();
        const newBalance = Math.min(MAX_BALANCE, Number((balance + RESCUE_REWARD).toFixed(2)));
        await dbSetUserBalance(username, newBalance);

        if (isMongoConnected) {
            try {
                await User.findOneAndUpdate(
                    { username },
                    { $set: { lastRescueAt: nowDate }, $inc: { rescueCount: 1 } }
                );
            } catch (e) {
                console.error('[MongoDB Rescue Error]', e.message);
            }
        }

        const data = loadLocalData();
        if (data.admin && data.admin.username === username) {
            data.admin.lastRescueAt = nowDate.toISOString();
            data.admin.rescueCount = Number(data.admin.rescueCount || 0) + 1;
            saveLocalData(data);
        } else if (data.users && data.users[username]) {
            data.users[username].lastRescueAt = nowDate.toISOString();
            data.users[username].rescueCount = Number(data.users[username].rescueCount || 0) + 1;
            saveLocalData(data);
        }

        console.log(`[Rescue] 🆘 [${username}] nhận cứu trợ +${RESCUE_REWARD} => ${newBalance}`);
        res.json({
            ok: true,
            balance: newBalance,
            reward: RESCUE_REWARD,
            remainingMs: RESCUE_COOLDOWN_MS,
            msg: `🆘 Cứu trợ thành công! Nhận ngay +${RESCUE_REWARD} (50.000đ) để gỡ gạc!`
        });
    } catch (err) {
        res.status(500).json({ ok: false, msg: 'Lỗi nhận cứu trợ: ' + err.message });
    }
});

// -------------------------------------------------------------
// 4.5. API GIFT CODE (MÃ QUÀ TẶNG DO ADMIN BAN HÀNH & USER NHẬP)
// -------------------------------------------------------------

// API Người chơi nhập Giftcode nhận thưởng vào ví
app.post('/api/giftcode/redeem', express.json(), async (req, res) => {
    try {
        const session = getSessionUser(req);
        let { code, username } = req.body || {};
        const targetUser = (session && session.username) || username;
        if (!targetUser) {
            return res.status(401).json({ ok: false, msg: 'Vui lòng đăng nhập tài khoản trước khi nhập Giftcode!' });
        }

        const result = await dbRedeemGiftCode(code, targetUser);
        if (!result.ok) {
            return res.status(400).json(result);
        }
        res.json(result);
    } catch (err) {
        console.error('[Redeem Error]', err.message);
        res.status(500).json({ ok: false, msg: 'Lỗi xử lý Giftcode: ' + err.message });
    }
});

// API Lấy danh sách toàn bộ Gift Code (Dành riêng cho Admin)
app.get('/api/admin/giftcodes', async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền truy cập danh sách Giftcode!' });
    }
    const list = await dbGetAllGiftCodes();
    res.json({ ok: true, giftCodes: list });
});

// API Admin tạo mã Giftcode mới
app.post('/api/admin/giftcode/create', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền tạo Giftcode!' });
    }
    const { code, amount, maxUses } = req.body || {};
    const result = await dbCreateGiftCode(code, amount, maxUses);
    if (!result.ok) {
        return res.status(400).json(result);
    }
    res.json(result);
});

// API Admin xóa mã Giftcode
app.post('/api/admin/giftcode/delete', express.json(), async (req, res) => {
    const session = getSessionUser(req);
    if (!session || session.role !== 'admin') {
        return res.status(403).json({ ok: false, msg: 'Chỉ Admin mới có quyền xóa Giftcode!' });
    }
    const { code } = req.body || {};
    await dbDeleteGiftCode(code);
    res.json({ ok: true, msg: `Đã xóa mã Giftcode [${code}] thành công!` });
});

app.post('/api/log', express.json(), (req, res) => {
    const { tag, data } = req.body || {};
    console.log(`[CLIENT-LOG] [${tag}]`, typeof data === 'object' ? JSON.stringify(data) : data);
    res.json({ ok: true });
});

// -------------------------------------------------------------
// 5. PHỤC VỤ TRANG GIAO DIỆN CHÍNH (PORTAL / LOBBY) & ADMIN
// -------------------------------------------------------------
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// -------------------------------------------------------------
// 6. TÍCH HỢP 2 TRÒ CHƠI MỚI VÀO SẢNH & LIÊN KẾT SỐ DƯ
// -------------------------------------------------------------

// -------------------------------------------------------------
// 6. TÍCH HỢP 2 TRÒ CHƠI MỚI VÀO SẢNH & LIÊN KẾT SỐ DƯ 100%
// -------------------------------------------------------------

// Proxy endpoint cho bộ điều phối Socket Balancer của Falling Pickaxe
app.get('/api/balancer/nodes/get_config', async (req, res) => {
    try {
        const targetUrl = 'https://geo-demo.pixmove-geo.vip/api/balancer/nodes/get_config?token=KrihrfWXpba7VWVD63aBPHhb8&host=geo-demo.pixmove-geo.vip&lang=en';
        const r = await axios.get(targetUrl, {
            headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0' },
            timeout: 8000
        });
        res.json(r.data);
    } catch (e) {
        // Fallback cấu hình socket node chính của Pixmove
        res.json({
            status: 'success',
            data: {
                host: 'games-sgp-1.pixmove.co/transport',
                port: 443,
                type: 'io',
                prefix: 'pix-server',
                protocol: 'wss',
                isReconnect: true,
                reconnectTime: 1000,
                requestTimeout: 15000
            },
            serverTime: Date.now(),
            duration: 100
        });
    }
});

// Proxy toàn bộ tài nguyên (JS, CSS, Font, Image) của Falling Pickaxe để bypass triệt để lỗi CORS Font
app.use('/falling_pickaxe', async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        return res.status(200).end();
    }

    // Nếu đã có file patch tối ưu hóa cục bộ (ví dụ: bundle.f6e25587e7eb6b9b.js)
    const localFilePath = path.join(__dirname, 'public', 'falling_pickaxe', req.path);
    if (fs.existsSync(localFilePath) && fs.statSync(localFilePath).isFile()) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        if (req.path.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        else if (req.path.endsWith('.css')) res.setHeader('Content-Type', 'text/css');
        return res.sendFile(localFilePath);
    }

    try {
        const targetUrl = 'https://geo-demo.pixmove-geo.vip/falling_pickaxe' + req.url;
        const safeAllowHeaders = new Set(['user-agent', 'accept', 'accept-language', 'content-type', 'authorization', 'range', 'x-client-trace-id', 'x-app-trace-id', 'x-app-deployment']);
        const forwardHeaders = {};
        for (const [k, v] of Object.entries(req.headers)) {
            const lower = k.toLowerCase();
            if (safeAllowHeaders.has(lower)) {
                forwardHeaders[lower] = v;
            }
        }
        forwardHeaders['accept-encoding'] = 'gzip, deflate';
        forwardHeaders['referer'] = 'https://geo-demo.pixmove-geo.vip/falling_pickaxe/';
        forwardHeaders['origin'] = 'https://geo-demo.pixmove-geo.vip';

        const resp = await axios({
            method: req.method,
            url: targetUrl,
            responseType: 'arraybuffer',
            headers: forwardHeaders,
            validateStatus: () => true,
            timeout: 30000
        });

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        if (resp.headers['content-type']) {
            res.setHeader('Content-Type', resp.headers['content-type']);
        }
        res.status(resp.status).send(resp.data);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

function renderBannedPage(username) {
    return `
    <!DOCTYPE html>
    <html lang="vi">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Tài Khoản Đã Bị Khóa</title>
        <style>
            body { background: #0a0e1a; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
            .ban-card { background: #131f38; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 20px; padding: 40px 28px; max-width: 420px; width: 100%; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.8); }
            .ban-icon { font-size: 56px; margin-bottom: 12px; }
            h2 { color: #ef4444; font-size: 22px; font-weight: 800; margin-bottom: 10px; }
            p { color: #cbd5e1; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
            a { background: linear-gradient(180deg, #f59e0b, #d97706); color: #000; font-weight: 800; padding: 12px 28px; border-radius: 10px; text-decoration: none; display: inline-block; font-size: 14px; }
        </style>
    </head>
    <body>
        <div class="ban-card">
            <div class="ban-icon">🚫</div>
            <h2>TÀI KHOẢN ĐÃ BỊ KHÓA</h2>
            <p>Tài khoản <strong>${username}</strong> đã bị Quản Trị Viên (Admin) tạm khóa do vi phạm chính sách hoặc yêu cầu bảo mật.<br>Vui lòng liên hệ Admin để được hỗ trợ mở khóa!</p>
            <a href="/">⬅ Quay Lại Sảnh Chờ</a>
        </div>
    </body>
    </html>
    `;
}

// ROUTE 1: Game Falling Pickaxe (Arcade / Đào Kho Báu - Đồng bộ 100% ví)
app.get('/game/falling-pickaxe', async (req, res) => {
    try {
        // Tự động bảo vệ demo token của Pixmove để tránh lỗi InvalidToken
        if (!req.query.token || req.query.token.startsWith('tok_')) {
            const q = new URLSearchParams(req.query);
            if (q.get('token') && q.get('token').startsWith('tok_')) {
                q.set('authToken', q.get('token'));
            }
            q.set('token', 'KrihrfWXpba7VWVD63aBPHhb8');
            if (!q.has('lang')) q.set('lang', 'en');
            return res.redirect(`/game/falling-pickaxe?${q.toString()}`);
        }

        const session = getSessionUser(req);
        const username = req.query.user || (session ? session.username : 'demo1');
        
        // Kiểm tra tài khoản bị khóa
        const userDoc = await dbFindUser(username);
        if (userDoc && userDoc.isBanned) {
            return res.status(403).send(renderBannedPage(username));
        }

        const balance = await dbGetUserBalance(username);

        console.log(`[Falling Pickaxe] Khởi động game cho [${username}] | Số dư ví: ${balance}`);

        const targetUrl = 'https://geo-demo.pixmove-geo.vip/falling_pickaxe/?token=KrihrfWXpba7VWVD63aBPHhb8&lang=en';
        const response = await axios.get(targetUrl, {
            headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 10000
        });
        let html = response.data;

        // Tiêm script đồng bộ ví và base href nội bộ same-origin (loại bỏ hoàn toàn lỗi CORS font)
        const injectTags = `
        <script>
        window.__GAME_USER__ = { username: "${username}", balance: ${balance} };
        </script>
        <script src="/pickaxe-helper.js"></script>
        <base href="/falling_pickaxe/">
        `;
        html = html.replace('<head>', '<head>' + injectTags);

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (err) {
        console.error('[Falling Pickaxe Error]', err.message);
        res.status(500).send('Lỗi tải Falling Pickaxe: ' + err.message);
    }
});

// ROUTE 2: Game Aviamasters 2 (Bay Lượn / Crash - Đồng bộ 100% ví)
app.get('/game/aviamasters2', async (req, res) => {
    try {
        const session = getSessionUser(req);
        const username = req.query.user || (session ? session.username : 'demo1');

        // Kiểm tra tài khoản bị khóa
        const userDoc = await dbFindUser(username);
        if (userDoc && userDoc.isBanned) {
            return res.status(403).send(renderBannedPage(username));
        }

        const balance = await dbGetUserBalance(username);

        // Lấy link khởi chạy hợp lệ không bị hết hạn token từ BGaming
        const playUrl = 'https://demo.bgaming-network.com/play/Aviamasters2/FUN?server=demo';
        const launchResp = await axios.get(playUrl, {
            headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            maxRedirects: 5,
            timeout: 10000,
            validateStatus: () => true
        });

        let targetUrl = launchResp.request && launchResp.request.res && launchResp.request.res.responseUrl
            ? launchResp.request.res.responseUrl
            : 'https://demo.bgaming-network.com/games/Aviamasters2/FUN';

        console.log(`[Aviamasters 2] Khởi động game cho [${username}] | Số dư ví: ${balance}`);

        // Tải mã HTML gốc của Aviamasters 2
        let html = '';
        if (typeof launchResp.data === 'string' && launchResp.data.includes('Aviamasters')) {
            html = launchResp.data;
        } else {
            const gamePageResp = await axios.get(targetUrl, {
                headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0' },
                timeout: 10000
            });
            html = gamePageResp.data;
        }

        // Tiêm script đồng bộ ví avia-helper.js trước các script của game
        const injectTags = `
        <script>
        window.__GAME_USER__ = { username: "${username}", balance: ${balance} };
        </script>
        <script src="/avia-helper.js?v=${Date.now()}"></script>
        <base href="https://demo.bgaming-network.com/games/Aviamasters2/">
        `;
        html = html.replace('<head>', '<head>' + injectTags);

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (err) {
        console.error('[Aviamasters 2 Error]', err.message);
        res.status(500).send('Lỗi tải Aviamasters 2: ' + err.message);
    }
});

// -------------------------------------------------------------
// 6b. ROUTE HỆ THỐNG GAME BGAMING ĐA THỂ LOẠI (ĐỒNG BỘ VÍ)
// -------------------------------------------------------------
const BGAMING_GAMES = {
    FishingClub: { name: '🎣 Câu Cá Hoàng Kim', badge: 'BẮN CÁ' },
    SpaceXY: { name: '🚀 Tàu Vũ Trụ XY', badge: 'CRASH' },
    Aviamasters: { name: '✈️ Aviamasters', badge: 'CRASH' },
    Plinko2: { name: '🟢 Plinko 2', badge: 'ARCADE' },
    MinesweeperXY: { name: '💣 Dò Mìn XY', badge: 'ARCADE' },
    HeadsTailsXY: { name: '🪙 Sấp Ngửa XY', badge: 'ARCADE' },
    ScratchDice: { name: '🎟️ Cào Xí Ngầu', badge: 'ARCADE' },
    EuropeanRoulette: { name: '🎡 Roulette Châu Âu', badge: 'CASINO' },
    RocketDiceXY: { name: '🎲 Xúc Xắc Tên Lửa', badge: 'CASINO' },
    MultihandBlackjack: { name: '🃏 Blackjack Đa Tay', badge: 'GAME BÀI' },
    PlinkoXY: { name: '🟣 Plinko XY', badge: 'ARCADE' },
    EasterPlinko: { name: '🥚 Plinko Phục Sinh', badge: 'ARCADE' },
    FrenchRoulette: { name: '🎡 Roulette Pháp', badge: 'CASINO' },
    AmericanRoulette: { name: '🎡 Roulette Mỹ', badge: 'CASINO' },
    BonanzaBillion: { name: '💎 Kho Báu Tỷ Phú', badge: 'VÒNG QUAY' },
    AztecMagicBonanza: { name: '🗿 Phép Thuật Aztec', badge: 'VÒNG QUAY' },
    DiceBonanza: { name: '🎲 Xúc Xắc Bonanza', badge: 'VÒNG QUAY' },
    GoldRushWithJohnny: { name: '⛏️ Cơn Sốt Vàng', badge: 'VÒNG QUAY' }
};

app.get('/game/bgaming/:slug', async (req, res) => {
    try {
        const slug = req.params.slug;
        const info = BGAMING_GAMES[slug];
        if (!info) {
            return res.status(404).send('Game BGaming không tồn tại: ' + slug);
        }

        const session = getSessionUser(req);
        const username = req.query.user || (session ? session.username : 'demo1');

        const userDoc = await dbFindUser(username);
        if (userDoc && userDoc.isBanned) {
            return res.status(403).send(renderBannedPage(username));
        }

        const balance = await dbGetUserBalance(username);
        const playUrl = `https://demo.bgaming-network.com/play/${slug}/FUN?server=demo`;
        const launchResp = await axios.get(playUrl, {
            headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36' },
            maxRedirects: 5,
            timeout: 12000,
            validateStatus: () => true
        });

        const targetUrl = launchResp.request && launchResp.request.res && launchResp.request.res.responseUrl
            ? launchResp.request.res.responseUrl
            : `https://demo.bgaming-network.com/games/${slug}/FUN`;

        let html = '';
        if (typeof launchResp.data === 'string' && launchResp.data.includes('__OPTIONS__')) {
            html = launchResp.data;
        } else {
            const gamePageResp = await axios.get(targetUrl, {
                headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0' },
                timeout: 12000
            });
            html = gamePageResp.data;
        }

        const safeUser = JSON.stringify(username);
        const safeName = JSON.stringify(info.name);
        const safeBadge = JSON.stringify(info.badge);
        const safeSlug = JSON.stringify(slug);
        const injectTags = `
        <script>
        window.__GAME_USER__ = { username: ${safeUser}, balance: ${balance}, gameSlug: ${safeSlug}, gameName: ${safeName}, gameBadge: ${safeBadge} };
        </script>
        <script src="/bgaming-helper.js?v=${Date.now()}"></script>
        <base href="https://demo.bgaming-network.com/games/${slug}/">
        `;
        html = html.replace('<head>', '<head>' + injectTags);

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (err) {
        console.error('[BGaming Error]', err.message);
        res.status(500).send('Lỗi tải game BGaming: ' + err.message);
    }
});

// -------------------------------------------------------------
// 6B. ROUTE PRAGMATIC PLAY DEMO (DJ MÈO / DJ NEKO)
// -------------------------------------------------------------
const PRAGMATIC_GAMES = {
    vs10djneko: { name: '🎧 DJ Mèo (DJ Neko)', badge: 'PRAGMATIC' },
    vs10bbbonanza: { name: '🎣 Câu Cá Big Bass', badge: 'BẮN CÁ' },
    vs10bxmasbnza: { name: '🎄 Câu Cá Giáng Sinh', badge: 'BẮN CÁ' },
    vs20olympgate: { name: '⚡ Cổng Olympus', badge: 'VÒNG QUAY' },
    vs20fruitsw: { name: '🍭 Kẹo Ngọt Sweet Bonanza', badge: 'VÒNG QUAY' },
    vs20starlight: { name: '🌟 Công Chúa Ánh Sao', badge: 'VÒNG QUAY' },
    vs20sugarrush: { name: '🍬 Cơn Sốt Kẹo Đường', badge: 'VÒNG QUAY' }
};

app.get('/game/pragmatic/:symbol', async (req, res) => {
    try {
        const symbol = req.params.symbol;
        const info = PRAGMATIC_GAMES[symbol];
        if (!info) {
            return res.status(404).send('Game Pragmatic không tồn tại: ' + symbol);
        }

        const session = getSessionUser(req);
        const username = req.query.user || (session ? session.username : 'demo1');

        const userDoc = await dbFindUser(username);
        if (userDoc && userDoc.isBanned) {
            return res.status(403).send(renderBannedPage(username));
        }

        const balance = await dbGetUserBalance(username);
        const openUrl = `https://demogamesfree.pragmaticplay.net/gs2c/openGame.do?gameSymbol=${encodeURIComponent(symbol)}&websiteUrl=https%3A%2F%2Fdemogamesfree.pragmaticplay.net&jurisdiction=99&lobby_url=https%3A%2F%2Fwww.pragmaticplay.com%2Fen%2F&lang=VI&cur=VND`;

        // Serve clean fullscreen iframe shell directly pointing at Pragmatic's official demo launcher
        // (avoids build.js:3989 TypeError under proxied <base>/origin and enables native Buy Bonus on mobile & desktop).
        const escHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        const balVnd = (Math.max(0, Number(balance) || 0) * 1000).toLocaleString('vi-VN') + ' đ';
        const shellHtml = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <title>${escHtml(info.name)} - TAMBU999</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #07060d; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    #pp-top-bar {
      position: fixed; top: 0; left: 0; right: 0; height: 44px;
      background: linear-gradient(180deg, rgba(18, 12, 34, 0.98), rgba(10, 8, 22, 0.95));
      border-bottom: 1px solid rgba(249, 115, 22, 0.4);
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      padding: 0 8px; z-index: 99;
    }
    .pp-back {
      display: inline-flex; align-items: center;
      background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
      color: #fff; padding: 5px 10px; border-radius: 8px; font-size: 11.5px;
      font-weight: 700; text-decoration: none; white-space: nowrap; flex-shrink: 0;
    }
    .pp-title { display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1; justify-content: center; }
    .pp-name { font-size: 12px; font-weight: 800; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pp-tag {
      background: rgba(249,115,22,0.22); color: #fdba74; border: 1px solid rgba(249,115,22,0.5);
      font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 4px; flex-shrink: 0;
    }
    .pp-bal-wrap {
      display: inline-flex; align-items: center; gap: 5px;
      background: rgba(16,185,129,0.14); border: 1px solid rgba(16,185,129,0.38);
      padding: 4px 9px; border-radius: 999px; white-space: nowrap; flex-shrink: 0;
    }
    .pp-dot { width: 6px; height: 6px; border-radius: 50%; background: #10b981; }
    .pp-bal { font-size: 11.5px; font-weight: 800; color: #38bdf8; font-variant-numeric: tabular-nums; }
    iframe#ppFrame {
      position: fixed; top: 44px; left: 0; width: 100%; height: calc(100% - 44px);
      border: 0; background: #000;
    }
  </style>
</head>
<body>
  <div id="pp-top-bar">
    <a class="pp-back" href="/">← Sảnh</a>
    <div class="pp-title">
      <span class="pp-name">${escHtml(info.name)}</span>
      <span class="pp-tag">DEMO • MUA BONUS</span>
    </div>
    <div class="pp-bal-wrap">
      <span class="pp-dot"></span>
      <span class="pp-bal" id="ppLiveBal">${escHtml(balVnd)}</span>
    </div>
  </div>
  <iframe id="ppFrame" src="${openUrl}" allow="autoplay; fullscreen; screen-wake-lock" allowfullscreen referrerpolicy="no-referrer"></iframe>
  <script src="/presence-client.js?v=1"></script>
  <script>
    (function () {
      var u = ${JSON.stringify(username)};
      if (window.GamePresence) {
        window.GamePresence.start({
          origin: window.location.origin,
          username: u,
          gameId: ${JSON.stringify('pp_' + symbol)},
          gameName: ${JSON.stringify(info.name)},
          category: 'Pragmatic'
        });
      }
      setInterval(async function () {
        try {
          var r = await fetch('/api/state?user=' + encodeURIComponent(u));
          var d = await r.json();
          if (typeof d.balance === 'number') {
            var el = document.getElementById('ppLiveBal');
            if (el) el.textContent = (Math.max(0, Number(d.balance) || 0) * 1000).toLocaleString('vi-VN') + ' đ';
          }
        } catch (e) {}
      }, 4000);
    })();
  </script>
</body>
</html>`;

        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(shellHtml);
    } catch (err) {
        console.error('[Pragmatic Error]', err.message);
        res.status(500).send('Lỗi tải game Pragmatic: ' + err.message);
    }
});

// -------------------------------------------------------------
// 7. ROUTE HỆ THỐNG GAME VÒNG QUAY PG SOFT (ĐA TRÒ CHƠI ĐỒNG BỘ VÍ)
// -------------------------------------------------------------
const GAME_QUERY = '?ot=ca7094186b309ee149c55c8822e7ecf2&l=vi&btt=2&ao=22wle%3Db26tvvy7y%3Dyki&or=11deletn%3Dar-opxz%3Dnzx&__hv=2fMEUCIQDF0iJq%2BNIQQsoh5fQlEkTmrEv4vgZV4bYuMaUcrzI0PwIgMDpsistP9y0FOI7VYtjdVPc17nZdpgfPM4LtReWZ9Es%3D&__sv=010501HSlD3JHtvMhHjGea7u3RdvQg6W6L5QG99dNPORhxcGY';

const PG_GAMES = {
    '135': 'Quyết Chiến Giành Tiền Thưởng',
    '87': 'Kho Báu Aztec',
    '74': 'Đường Mạt Chược 2',
    '65': 'Đường Mạt Chược',
    '89': 'Neko May Mắn',
    '1312883': 'Năm Mới Lộ Lộ Phát',
    '126': 'Hổ May Mắn',
    '98': 'Trâu May Mắn',
    '1543462': 'Thỏ May Mắn',
    '1695365': 'Rồng May Mắn',
    '1738001': 'Gà Chạy Thoát',
    '63': 'Rồng Hổ PG',
    '71': 'Thần Tài Gõ Cửa',
    '57': 'Ấp Trứng Rồng',
    '67': 'Bóng Đá Thiếu Lâm',
    '70': 'Kẹo Ngọt Bùng Nổ',
    '104': 'Kẻ Cướp Mexico',
    '124': 'Đấu Trường Sinh Tử',
    '53': 'Chim Cánh Cụt Băng',
    '130': 'Heo Vàng May Mắn',
    '1420892': 'DJ Vàng Sôi Động (Rave Party)',
    '117': 'Đêm Cocktail',
    '68': 'Chuột May Mắn (Fortune Mouse)',
    '54': 'Kho Báu Thuyền Trưởng',
    '75': 'Thần Voi May Mắn (Ganesha)',
    '48': 'Song Hỷ Lâm Môn (Double Fortune)',
    '100': 'Kẹo Ngọt Siêu Thắng',
    '39': 'Heo Vàng Tài Lộc (Piggy Gold)'
};

app.get('/:gameId/index.html', async (req, res, next) => {
    const gameId = req.params.gameId;
    if (!PG_GAMES[gameId]) {
        return next();
    }

    try {
        const targetUser = req.query.user ? req.query.user.trim().toLowerCase() : 'demo1';
        const token = req.query.token || '';

        // Tự động gắn đầy đủ query PG Soft nếu thiếu
        if (!req.originalUrl.includes('ot=')) {
            return res.redirect(`/${gameId}/index.html${GAME_QUERY}&user=${encodeURIComponent(targetUser)}&token=${encodeURIComponent(token)}`);
        }

        // Kiểm tra tài khoản bị khóa
        const userDoc = await dbFindUser(targetUser);
        if (userDoc && userDoc.isBanned) {
            return res.status(403).send(renderBannedPage(targetUser));
        }

        const userBal = await dbGetUserBalance(targetUser);
        const gameName = PG_GAMES[gameId];
        console.log(`[PG Soft #${gameId} - ${gameName}] Khởi động đồng bộ ví cho [${targetUser}] | Số dư: ${userBal}`);

        const targetUrl = `https://m.pg-demo.com/${gameId}/index.html` + GAME_QUERY;
        const response = await axios.get(targetUrl, {
            headers: { 'User-Agent': req.headers['user-agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 20000
        });
        let html = response.data;

        let testHelperContent = '';
        try {
            testHelperContent = fs.readFileSync(path.join(__dirname, 'public', 'test-helper.js'), 'utf8');
        } catch (e) {}

        const injectTags = `
        <script>
        window.__GAME_USER__ = { username: "${targetUser}", balance: ${userBal}, gameId: "${gameId}", gameName: "${gameName}" };
        ${testHelperContent}
        </script>
        <base href="https://m.pg-demo.com/${gameId}/">
        `;
        html = html.replace('<head>', '<head>' + injectTags);
        html = html.replace(/(<script[^>]*id=["']main-script["'][^>]*>)([\s\S]*?)(<\/script>)/i, (all, open, body, close) => {
            const patchedBody = body.replace(/document\.location/g, 'window.__PG_FAKE_LOC__');
            return `${open}with(window.__PG_SCOPE__||window){\n${patchedBody}\n}${close}`;
        });
        if (response.headers['date']) {
            res.sendDate = false;
            res.setHeader('Date', response.headers['date']);
        }
        res.setHeader('Access-Control-Expose-Headers', 'Date');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
    } catch (err) {
        console.error(`[PG Soft #${gameId} Error]`, err.message);
        res.status(500).send('Lỗi tải ứng dụng: ' + err.message);
    }
});

// -------------------------------------------------------------
// 8. REVERSE PROXY & SIMULATION ENGINE CHO PG SOFT
// -------------------------------------------------------------
const cookieJars = {};
const pgTokenMap = {};
app.set('trust proxy', true);

function pgSessionJar(key) {
    if (!cookieJars[key]) {
        const keys = Object.keys(cookieJars);
        if (keys.length > 2000) {
            keys.slice(0, 500).forEach(k => { delete cookieJars[k]; delete pgTokenMap[k]; });
        }
        cookieJars[key] = {};
    }
    return cookieJars[key];
}

const { registerCardRoomRoutes } = require('./card-rooms');
registerCardRoomRoutes(app, { getSessionUser, dbFindUser, dbGetUserBalance, dbSetUserBalance, computeEffectiveVip });

app.use(express.raw({ type: '*/*', limit: '10mb' }), async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        return res.status(200).end();
    }

    try {
        let targetUrl = '';
        if (req.originalUrl.startsWith('/__ext/')) {
            const afterExt = req.originalUrl.slice('/__ext/'.length);
            const firstSlash = afterExt.indexOf('/');
            const proto = afterExt.slice(0, firstSlash);
            const rest = afterExt.slice(firstSlash + 1);
            targetUrl = `${proto}://${rest}`;
        } else if (req.originalUrl.startsWith('/__proxy/')) {
            const encodedPart = req.originalUrl.replace('/__proxy/', '');
            const qIndex = encodedPart.indexOf('?');
            if (qIndex !== -1 && !encodedPart.substring(0, qIndex).includes('%3F')) {
                targetUrl = decodeURIComponent(encodedPart.substring(0, qIndex)) + encodedPart.substring(qIndex);
            } else {
                targetUrl = decodeURIComponent(encodedPart);
            }
        } else if (req.originalUrl.startsWith('/gs2c/')) {
            targetUrl = 'https://demogamesfree.pragmaticplay.net' + req.originalUrl;
        } else if (req.originalUrl.startsWith('/shared/')) {
            targetUrl = 'https://static.pg-demo.com' + req.originalUrl;
        } else {
            targetUrl = 'https://m.pg-demo.com' + req.originalUrl;
        }

        if (targetUrl.includes('m.pg-demo.com/shared/')) {
            targetUrl = targetUrl.replace('https://m.pg-demo.com/shared/', 'https://static.pg-demo.com/shared/').replace('http://m.pg-demo.com/shared/', 'https://static.pg-demo.com/shared/');
        }
        if (targetUrl.startsWith('http://static.pg-demo.com/')) {
            targetUrl = targetUrl.replace('http://static.pg-demo.com/', 'https://static.pg-demo.com/');
        }

        // Nhận diện người chơi từ referer query (?user=...)
        let requestUser = 'demo1';
        try {
            const referer = req.headers['referer'] || '';
            const match = referer.match(/[?&]user=([^&#]+)/);
            if (match) requestUser = decodeURIComponent(match[1]);
        } catch(e) {}

        // KIỂM TRA ĐIỀU KIỆN: CHẶN QUAY KHI HẾT TIỀN (Số dư <= 0)
        if (targetUrl.includes('/Spin') && req.method === 'POST') {
            const curBal = getCachedUserBalance(requestUser);
            if (curBal <= 0) {
                console.warn(`[CHẶN QUAY] Người chơi [${requestUser}] đã hết số dư (${curBal}). Từ chối vòng quay!`);
                const errorResp = {
                    "dt": null,
                    "err": {
                        "cd": "1001",
                        "msg": "Số dư không đủ! Bạn đã sử dụng hết tiền. Vui lòng liên hệ Admin để nạp thêm để tiếp tục chơi!"
                    }
                };
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.setHeader('Access-Control-Allow-Origin', '*');
                return res.status(200).send(Buffer.from(JSON.stringify(errorResp)));
            }
        }

        const safeAllowHeaders = new Set(['user-agent', 'accept', 'accept-language', 'content-type', 'authorization', 'range', 'x-client-trace-id', 'x-app-trace-id', 'x-app-deployment']);
        const forwardHeaders = {};
        for (const [k, v] of Object.entries(req.headers)) {
            const lower = k.toLowerCase();
            if (safeAllowHeaders.has(lower)) {
                forwardHeaders[lower] = v;
            }
        }
        forwardHeaders['accept-encoding'] = 'gzip, deflate';
        let refGameId = '135';
        try {
            const refMatch = (req.headers['referer'] || '').match(/\/(\d+)\/index\.html/);
            if (refMatch && PG_GAMES[refMatch[1]]) refGameId = refMatch[1];
        } catch (e) {}
        if (targetUrl.includes('pg-demo.com')) {
            forwardHeaders['origin'] = 'https://m.pg-demo.com';
            forwardHeaders['referer'] = `https://m.pg-demo.com/${refGameId}/index.html`;
        } else if (targetUrl.includes('pragmaticplay.net')) {
            forwardHeaders['origin'] = 'https://demogamesfree.pragmaticplay.net';
            forwardHeaders['referer'] = 'https://demogamesfree.pragmaticplay.net/gs2c/html5Game.do';
        } else {
            try {
                const uObj = new URL(targetUrl);
                forwardHeaders['origin'] = uObj.origin;
                forwardHeaders['referer'] = uObj.origin + '/';
            } catch (e) {}
        }

        const isPgApi = targetUrl.includes('/web-api/') || targetUrl.includes('/game-api/');
        const sessionKey = `${requestUser}:${refGameId}:${req.ip || ''}:${(req.headers['user-agent'] || '').length}`;
        const jar = pgSessionJar(sessionKey);

        if (isPgApi) {
            const cookieEntries = Object.entries(jar);
            if (cookieEntries.length > 0) {
                const cookieStr = cookieEntries.map(([k, v]) => `${k}=${v}`).join('; ');
                forwardHeaders['cookie'] = cookieStr;
            }
            if (!targetUrl.includes('verifySession') && pgTokenMap[sessionKey] && !forwardHeaders['authorization']) {
                forwardHeaders['authorization'] = `Bearer ${pgTokenMap[sessionKey]}`;
            }
        }

        const bodyData = ['POST', 'PUT', 'PATCH'].includes(req.method) && req.body && Buffer.isBuffer(req.body) && req.body.length > 0
            ? req.body
            : undefined;

        let finalBodyData = bodyData;
        if (finalBodyData && targetUrl.includes('Resources/GetByResourcesTypeIds')) {
            const bodyStr = finalBodyData.toString('utf8');
            if (bodyStr.includes('du=')) {
                finalBodyData = Buffer.from(bodyStr.replace(/du=[^&]*/g, 'du=https%3A%2F%2Fm.pg-demo.com'), 'utf8');
            }
        }

        const maxAttempts = (isPgApi || req.method === 'GET') ? 3 : 1;
        let response;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                response = await axios({
                    method: req.method,
                    url: targetUrl,
                    data: finalBodyData,
                    responseType: 'arraybuffer',
                    headers: forwardHeaders,
                    validateStatus: () => true,
                    timeout: 30000
                });
                if (![502, 503, 504].includes(response.status) || attempt === maxAttempts) {
                    break;
                }
            } catch (reqErr) {
                const retryable = ['ECONNRESET', 'ETIMEDOUT', 'ECONNABORTED'].includes(reqErr.code);
                if (!retryable || attempt === maxAttempts) {
                    throw reqErr;
                }
            }
            await new Promise(r => setTimeout(r, 300));
        }

        if (isPgApi) {
            console.log(`[PG-API] ${req.method} ${targetUrl.split('?')[0]} -> ${response.status}`);
        }
        if (response.status >= 400) {
            console.warn(`[PG-PROXY ${response.status}] ${targetUrl.slice(0, 140)}`);
        }

        if (targetUrl.includes('pragmaticplay.net') && targetUrl.includes('/regulation/process.do') && response.status === 455) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Headers', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            return res.status(200).send('{}');
        }

        if (isPgApi && response.headers['set-cookie']) {
            const list = Array.isArray(response.headers['set-cookie']) ? response.headers['set-cookie'] : [response.headers['set-cookie']];
            list.forEach(c => {
                const part = c.split(';')[0];
                const eq = part.indexOf('=');
                if (eq !== -1) {
                    jar[part.slice(0, eq).trim()] = part.slice(eq + 1).trim();
                }
            });
        }

        if (isPgApi && targetUrl.includes('verifySession')) {
            try {
                const fullText = Buffer.from(response.data).toString('utf8');
                if (fullText && fullText.trim().startsWith('{')) {
                    const json = JSON.parse(fullText);
                    const realToken = (json && json.dt && json.dt.trd && json.dt.trd.at)
                        ? json.dt.trd.at
                        : (json && json.dt && json.dt.tk ? json.dt.tk : '');
                    if (realToken) {
                        pgTokenMap[sessionKey] = realToken;
                    }
                }
            } catch (e) {}
        }

        // BƯỚC FALLBACK MOCK: Nếu GameInfo/Get bị 401
        if (response.status === 401 && targetUrl.includes('GameInfo/Get')) {
            const curBal = await dbGetUserBalance(requestUser);
            const mockGameInfo = {
                "dt": {
                    "c": "VND",
                    "cs": "₫",
                    "ml": [1, 2, 3, 5, 10],
                    "csList": [0.05, 0.5, 2.5, 10.0],
                    "in": 0,
                    "p": Number(refGameId),
                    "gci": {
                        "p": Number(refGameId),
                        "sn": PG_GAMES[refGameId] || "Vòng Quay May Mắn",
                        "bm": 1,
                        "df": 0
                    },
                    "fb": null,
                    "ls": {
                        "si": {
                            "wp": null,
                            "lw": null,
                            "sn": [1, 2, 3, 4, 5, 6],
                            "tw": 0,
                            "bl": curBal,
                            "blb": curBal,
                            "bla": curBal
                        }
                    }
                },
                "err": null
            };
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Headers', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            return res.status(200).send(Buffer.from(JSON.stringify(mockGameInfo)));
        }

        const isPgJs = response.status === 200
            && (
                /m\.pg-demo\.com\/loader\//i.test(targetUrl)
                || (/static\.pg-demo\.com\/shared\//i.test(targetUrl) && !targetUrl.includes('/shared/c03a2652ad/'))
            )
            && /\.(js|mjs)(\?|$)/i.test(targetUrl);
        if (isPgJs) {
            let jsText = Buffer.from(response.data).toString('utf8');
            jsText = jsText.replace(/document\.location/g, 'window.__PG_FAKE_LOC__');
            const isBootstrap = /\/loader\//i.test(targetUrl) || /\/shared\/984721902a\//i.test(targetUrl);
            const scopeName = isBootstrap ? 'window.__PG_SCOPE__' : 'window.__PG_SCOPE_EVAL__';
            const wrapped = `with(${scopeName}||window){\n${jsText}\n}`;
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            if (response.headers['date']) {
                res.sendDate = false;
                res.setHeader('Date', response.headers['date']);
            }
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Headers', '*');
            res.setHeader('Access-Control-Expose-Headers', 'Date');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            return res.status(200).send(Buffer.from(wrapped, 'utf8'));
        }

        if (response.headers['date']) {
            res.sendDate = false;
            res.setHeader('Date', response.headers['date']);
        }
        if (response.headers['content-type']) {
            res.setHeader('Content-Type', response.headers['content-type']);
        }
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Headers', '*');
        res.setHeader('Access-Control-Expose-Headers', 'Date');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.status(response.status).send(response.data);
    } catch (err) {
        console.error('[Proxy Error]', err.message);
        res.status(500).send(err.message);
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`✅ Game & Portal Server đã sẵn sàng tại port ${PORT}`);
});
