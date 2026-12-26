# TAMBU999 (`QuayHu`) — Project Context

> Tài liệu ngữ cảnh tổng hợp cho AI agent / Anti Cloud Remote. **Không lưu mật khẩu, API key, token hay `MONGO_URI` vào file này** (repo là **PUBLIC**).

---

## 1. Mục tiêu & Tổng quan dự án
- **Tên cổng game:** **TAMBU999** (tên cũ `GAMEVUI 24H` còn xuất hiện ở một vài chỗ phụ).
- **Production URL:** `https://tambu999.onrender.com` (Render Free, tự động deploy từ GitHub `main`).
- **GitHub Repo:** `https://github.com/mio11208/mygame` — nhánh `main` — **BẮT BUỘC giữ chế độ `PUBLIC`** (chuyển sang Private từng làm Render lỗi không kéo được code).
- **HEAD tham chiếu lúc tạo tài liệu:** `f8dd347fa63cef1324734a720c0060f8d7b48019`.
- **Database:** MongoDB Atlas (`Project 0` → `Cluster0`, database `quayhu`, AWS `AP_SOUTHEAST_1`), kết nối qua biến môi trường `MONGO_URI` trên Render. Đã dọn `sample_mflix`, dung lượng sử dụng hiện rất nhỏ (~0.3 MB / 512 MB). Khi không có `MONGO_URI` (local), hệ thống tự fallback sang file JSON (`users.json`, `state.json`, `giftcodes.json`, `portal_data.json`).
- **Đơn vị tiền tệ:** `1` token trong ví = `1.000 VNĐ`. Hiển thị gọn ở sảnh dạng số thuần (không ghi suffix `TK`).
- **Giới hạn số dư tối đa:** `MAX_BALANCE = 100000000` (**100 Tỷ VNĐ**).

---

## 2. Quy tắc bắt buộc (Constraints & Conventions)
1. **Giữ repo `PUBLIC`:** Tuyệt đối không chuyển `mio11208/mygame` sang Private.
2. **Không dùng cụm từ `"Nổ Hũ"`:** Luôn thay bằng `"Vòng Quay"` (hoặc `"Thắng Lớn"` / `"Trúng Lớn"`).
3. **Bảo mật thông tin:** Không commit, không ghi ra tài liệu/chat các giá trị bí mật (`MONGO_URI`, `GH_TOKEN`, mật khẩu admin/user, API keys).
4. **Không sao chép mã nguồn thương mại / vượt chống debug từ web thứ ba:** Không rip HTML/JS game có bản quyền hoặc vượt `debugger;`. Với tính năng riêng như Mua Bonus/slot tuỳ chỉnh, luôn tự dựng sạch hoặc dùng game demo công khai chính chủ.
5. **Tôn trọng cache-busting:** Khi sửa các catalog JS, luôn tăng query version `?v=...` ở các file HTML (`index.html`, `admin.html`, `tien-len.html`, `xi-dach.html`). Hiện tại:
   - `/frames-catalog.js?v=svip2`
   - `/card-skins-catalog.js?v=svip2`
   - `/titles-catalog.js?v=svip3`
   - `/svip-catalog.js?v=3`
   - `/presence-client.js?v=1`
6. **Link quay về sảnh trong helper game nhúng:** Các game có thẻ `<base href="...">` trỏ ra domain ngoài (PG Soft, BGaming, Pixmove...), nên **tuyệt đối không dùng `href="/"`** — luôn dùng `${REAL_ORIGIN}/` hoặc `${window.location.origin}/`.

---

## 3. Cấu trúc thư mục chính
```text
d:\QuayHu\
├── server.js                  # Express backend, MongoDB/JSON fallback, API auth/VIP/SVIP/shop/presence/broadcast/transfer/rescue, proxy PG/BGaming/Pragmatic
├── live-tables.js             # Engine Live Multiplayer toàn server cho Tài Xỉu & Xóc Đĩa (Dealer, Soi Cầu, Chat kèm SVIP)
├── card-rooms.js              # Engine phòng chơi multiplayer Tiến Lên Miền Nam (4 người) & Xì Dách Pro (tối đa 10 người, turn timer 25s/30s, moveSeq)
├── package.json               # Node dependencies: express, axios, cors, mongoose
├── users.json / state.json / giftcodes.json / portal_data.json  # Fallback JSON cục bộ
├── PROJECT_CONTEXT.md         # File ngữ cảnh này
└── public/
    ├── index.html             # Sảnh chính TAMBU999 (8 bậc độ hiếm tách SVIP / Siêu Cấp / 👑 Tối Thượng; SVIP thay thế badge VIP thường và giữ nguyên danh hiệu khi mua/đeo)
    ├── admin.html             # Trang quản trị (/admin): Thanh phát thông báo nhanh toàn server, tab Trực Tuyến & Thống Kê (tổng tiền trừ Admin, user online + game đang chơi), tab Thành Viên & SVIP (SVIP thay thế badge VIP), 8 bậc lọc khung
    ├── svip-catalog.js        # Catalog SVIP 1–10 mua tuần tự (100M → 10 Tỷ VNĐ, +15% → +60% Giftcode & Điểm Danh; SVIP 1–4: svip, 5–7: mythic, 8–10: supreme)
    ├── presence-client.js     # Heartbeat 15s + sendBeacon offline + banner thông báo nhanh toàn server trên Sảnh & 62 game
    ├── frames-catalog.js      # Catalog khung avatar 3D/SVG theo 8 bậc độ hiếm (mask cắt rỗng tâm, hào quang dịu, tách SVIP / Siêu Cấp / 👑 Tối Thượng)
    ├── card-skins-catalog.js  # Catalog skin bộ bài (shop_obsidian_gold: Siêu Cấp; shop_galaxy_prism & shop_supreme_dragon: 👑 Tối Thượng)
    ├── titles-catalog.js      # Catalog danh hiệu động (SVIP 1–4: svip, 5–7: mythic, title_thien_de/title_vo_dich/SVIP 8–10: 👑 Tối Thượng)
    ├── test-helper.js         # Helper PG Soft (Cocos wallet sync, giữ nút ⬅ Sảnh gọn trái, đã bỏ pill số tiền góc phải, tích hợp presence)
    ├── bgaming-helper.js      # Helper BGaming (đồng bộ ví MongoDB, link ⬅ Sảnh tuyệt đối, tích hợp presence)
    ├── pp-helper.js           # Helper cũ cho Pragmatic Play (hiện Pragmatic dùng iframe shell sạch kèm presence trong server.js)
    ├── avia-helper.js         # Helper Avia Masters (kèm presence)
    ├── pickaxe-helper.js      # Helper Falling Pickaxe (kèm presence)
    ├── games/
    │   ├── wallet-bridge.js   # Cầu nối ví + HUD + âm thanh WebAudio + presence dùng chung cho game tự host
    │   ├── tai-xiu.html       # Tài Xỉu Live chung bàn toàn server (Dealer Minh Quân video 16:9 5 trạng thái, tương tác SVIP/Bão, nút Live/Ảnh, nhập tiền cược bằng bàn phím)
    │   ├── xoc-dia.html       # Xóc Đĩa Live chung bàn toàn server (Dealer Gia Huy video 16:9 5 trạng thái, tương tác SVIP/Tứ Tử x14, nút Live/Ảnh, nhập tiền cược bằng bàn phím)
    │   ├── tien-len.html      # Tiến Lên Miền Nam Pro phòng riêng (bàn nỉ gỗ gụ, vòng đếm ngược SVG, bài bay & hiệu ứng Chặt Heo, vuốt chọn bài, Chat gáy, badge SVIP)
    │   ├── xi-dach.html       # Xì Dách Pro phòng riêng (tối đa 10 người, bàn nỉ gỗ gụ + ngai Nhà Cái, vòng đếm ngược SVG, bài bay, VFX Xì Bàn/Xì Dách/Ngũ Linh/Quắc, Chat gáy, badge SVIP)
    │   ├── ban-ca.html        # Bắn cá tự host
    │   ├── blackjack.html     # Blackjack solo
    │   └── rong-ho.html       # Rồng Hổ solo
    ├── videos/
    │   ├── taixiu/            # 5 clip MP4 không tiếng (854x480, H.264 baseline, +faststart, ~1.3 MB tổng): idle, shake, win_tai, win_xiu, vip_react
    │   └── xocdia/            # 5 clip MP4 không tiếng (854x480, H.264 baseline, +faststart, ~908 KB tổng): idle, shake, win_chan, win_le, vip_react
    └── images/
        ├── dealer_taixiu.jpg  # Chân dung Dealer cũ (dự phòng)
        ├── dealer_taixiu_live.jpg # Poster đồng bộ khung đầu Dealer Minh Quân (854x480) cho chế độ Ảnh tĩnh & chờ video
        ├── dealer_xocdia.jpg  # Chân dung Dealer Xóc Đĩa cũ (dự phòng)
        ├── dealer_xocdia_live.jpg # Poster đồng bộ khung đầu Dealer Gia Huy (854x480) cho chế độ Ảnh tĩnh & chờ video
        ├── hero_banner_1.jpg / hero_banner_2.jpg
        └── frames/            # PNG gốc 256x256 + PNG tách 3 lớp (ring/wing_l/wing_r) cho 4 khung Siêu Cấp & svip/ (SVIP 1–10, SVIP 5–10 tách 3 lớp cánh)
```

---

## 4. Hệ thống game hiện có (62 thẻ game ngoài sảnh)
| Nhóm | Số lượng | Kết nối ví | Ghi chú |
|---|---:|---|---|
| **PG Soft** (`PG_GAMES`) | 28 | Đồng bộ ví MongoDB qua `test-helper.js` | Chạy qua proxy `m.pg-demo.com`. Bản demo gốc **không bật** Feature Buy và giới hạn mức cược tối đa server (vd `180.00`). |
| **BGaming** (`BGAMING_GAMES`) | 18 | Đồng bộ ví MongoDB qua `bgaming-helper.js` | **4 game có sẵn Mua Bonus + tab lọc `MUA BONUS`:** `BonanzaBillion`, `AztecMagicBonanza`, `DiceBonanza`, `GoldRushWithJohnny`. |
| **Pragmatic Play** (`PRAGMATIC_GAMES`) | 7 | **`DEMO • MUA BONUS` (chưa trừ ví MongoDB)** | Chạy qua **iframe shell sạch** trỏ thẳng `demogamesfree.pragmaticplay.net/gs2c/openGame.do` để tránh crash `build.js:3989` dưới domain proxy. |
| **Live Multiplayer** (`live-tables.js`) | 2 | Đồng bộ ví MongoDB 100% | `tai-xiu` (Dealer Minh Quân) & `xoc-dia` (Dealer Gia Huy) — cả 2 đều có video 5 trạng thái (`videoReady` tự nhận diện), 25s cược → 4s lắc/xóc → 7s mở, sự kiện SVIP/cược lớn/Bão/Tứ Tử x14, nhập tiền cược bàn phím. |
| **Phòng Bài** (`card-rooms.js`) | 2 | Đồng bộ ví MongoDB 100% | `tien-len` (4 người, Pro felt UI, bài bay, chặt heo VFX, emote, timer SVG) & `xi-dach` (10 người, giấu bài quắc, duyệt cược riêng). |
| **Game tự host & Arcade khác** | 5 | Đồng bộ ví MongoDB 100% | Bắn cá, Blackjack, Rồng Hổ, Falling Pickaxe, Aviamasters. |

---

## 5. Các tính năng nền tảng đã hoàn thiện
- **VIP 1–10 vĩnh viễn:** Dùng `$max` trên `maxVipLevel` nên khi số dư giảm **không bị tụt VIP**. Hiện đang cộng thêm `+1% → +10%` khi nhập Giftcode.
- **Điểm Danh Nhận Thưởng (7 ngày):** Đổi tên từ `Hoàn Trả`; ngày thứ 7 của mỗi chu kỳ **tặng vĩnh viễn VIP 7**.
- **Cửa Hàng Siêu Cấp (`#shopModal`, giá ≥ 1 Tỷ VNĐ = `1.000.000` token):**
  - 4 khung cánh 3D thần thoại (`shop_seraphim_wings` 1B, `shop_phoenix_inferno` 3B, `shop_cosmic_emperor` 8B, `shop_supreme_overlord` 20B).
  - 3 skin bài siêu cấp (`shop_obsidian_gold`, `shop_galaxy_prism`, `shop_supreme_dragon`).
  - 6 danh hiệu động (`titles-catalog.js`, 1B–15B), hiển thị ở Hồ Sơ, BXH, Tiến Lên & Xì Dách.
- **Kho Đồ hợp nhất (Profile mobile-app 3 tab):** `Hồ Sơ` / `Kho Đồ` (3 sub-tab: Khung, Skin Bài, Danh Hiệu) / `VIP`.
- **Chuyển Tiền Cứu Nhau (P2P Transfer):** `POST /api/wallet/transfer` & `GET /api/wallet/transfers` (tối thiểu `10`, tối đa `50.000.000`, chặn tự chuyển/tài khoản khóa/vượt 100 Tỷ, lưu 200 giao dịch gần nhất trong `portal_data.json`).
- **Cứu Trợ Cháy Túi (Rescue):** `GET /api/wallet/rescue/status` & `POST /api/wallet/rescue/claim` — khi số dư `< 5` (5.000đ) được nhận **`+50` (50.000đ)** mỗi **60 phút**. Có nút đỏ nhấp nháy `🆘 Cứu` cạnh số dư.
- **Bảng xếp hạng & Thông báo server:** BXH Top 3 nổi bật, số tiền gọn, thanh thông báo marquee & modal tối–vàng.

---

## 6. Kinh nghiệm kỹ thuật & Lỗi từng gặp (Lessons Learned)
1. **Pragmatic Play không re-host HTML qua proxy được:** Khi HTML của Pragmatic chạy ngoài domain gốc `demogamesfree.pragmaticplay.net`, `build.js:3989` luôn crash `Cannot read properties of undefined (reading 'transform')` (kể cả khi tắt sạch `pp-helper.js` và đổi URL/`<base>`). Giải pháp ổn định nhất là **iframe shell sạch** (nhưng không đồng bộ ví cross-origin). Muốn game **có Mua Bonus + nối ví MongoDB**, ưu tiên nhóm **BGaming** hoặc tự dựng game riêng.
2. **PG Soft mức cược & Mua Bonus:** `m.pg-demo.com` / `api.pg-demo.com` kiểm tra `cs` & `ml` phía server trên mọi `/Spin`. Không sửa giả ở client để vượt mức tối đa `180.00` (sẽ bị từ chối cược).
3. **`::after` CSS bug trên selector nhiều phần tử:** Trong `card-skins-catalog.js`, viết `${a}, ${b}::after` chỉ gắn `::after` vào selector cuối cùng khiến các lá bài phía trước bị áp `position: absolute` và biến mất. Luôn `.map(s => s + '::after')` cho **từng** selector.
4. **Thẻ `<base href>` làm hỏng link tương đối:** Mọi link `<a href="/">` hoặc `fetch('/api/...')` bên trong trang game có `<base href="https://domain-ngoai/">` đều bị trỏ sai domain → **404**. Luôn ghép `${window.location.origin}/` hoặc `${REAL_ORIGIN}/`.
5. **Express không có `app.use(express.json())` toàn cục trong `server.js`:** Mọi route `POST` mới (hoặc module tách riêng như `live-tables.js`) phải gắn `express.json()` trực tiếp trên route đó.
6. **Push GitHub bằng PowerShell 5.1:**
   - Máy Windows hiện không có `git` CLI trong PATH; đẩy code qua `gh api` (Git Data API: blobs → tree → commit → PATCH ref).
   - **Quan trọng:** Ghi payload JSON bằng `[System.Text.Encoding]::ASCII` (tránh UTF-8 BOM của PowerShell 5.1 gây lỗi GitHub HTTP 400 `Problems parsing JSON`).
   - File `QuayHu-Deploy.zip` có thể lớn (~31 MB) vì có file phụ cục bộ — **chỉ push đúng các file mã nguồn cần thiết** lên `main`.
7. **Render Free cold start:** Cần uptime ping mỗi ~5 phút để tránh ngủ đông; giữ `MONGO_URI` cấu hình sẵn trên Render để không mất tài khoản khi restart.
8. **Quyền ghi `portal_data.json`:** `loadPortalData()` lọc từng key cố định (`announcements`, `events`, `tournaments`, `customFrames`, `transfers`). Khi thêm key mới phải cập nhật cả `defaultPortalData()` và `loadPortalData()`.

---

## 7. Hướng phát triển gợi ý tiếp theo
- **Mua VIP / Thẻ SVIP tăng `%` tiền thắng nhận được** ở server (`delta > 0`) — giải quyết nhu cầu tăng tiền thắng mà không phụ thuộc giới hạn cược `180.00` của PG Soft, đồng thời tạo chỗ tiêu tiền cho tài khoản giàu.
- **Tự dựng 1 game slot có Mua Bonus (75×) + Free Spin ×8→×1024** nối ví MongoDB và chỉnh được RTP trong `/admin`.
- **Mở rộng nhóm BGaming `MUA BONUS`** (tất cả đều nối ví MongoDB thật).
- **Giải đấu có giờ / Quỹ Jackpot chung toàn server** để tăng tương tác khi hội bạn vào cùng lúc.
