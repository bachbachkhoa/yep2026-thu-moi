# Thư mời YEP 2026 – Minh Anh Group

**Nội bộ:** gửi chung link `…/noi-bo/`, kính mời “Đại gia đình Minh Anh Group”, lịch 15:30–22:00. Giữ các nút trên giao diện; bấm chỉ hiện lời cảm ơn, **không gửi hoặc lưu phản hồi**.

**Đối tác:** mỗi khách nhận một link riêng (`…/m/Z3HW6P/`), chỉ hiện danh xưng và họ tên, lịch 18:00–22:00. Khách bấm **Xác nhận tham dự** hoặc **Cảm ơn, hẹn dịp khác**, không nhập lại thông tin. Google Sheet ghi **✓ / ✗** kèm thời gian; khách được đổi lựa chọn. Hai mẫu giữ thiết kế đã duyệt, bỏ tiền tố số 01–05.

**Bản thử công khai chỉ dùng khách giả** từ `data/khach-moi-demo.csv`. Hai file Excel khách thật ở máy BTC không đưa lên GitHub. Danh sách đối tác chính thức có 65 người sau khi gộp một dòng Nguyễn Thị Hồng Hạnh bị nhập trùng; lấy cách ghi tên từ cột “Tên trên thư mời”, không tái sử dụng link Claude cũ. Trước khi dùng danh sách thật, chuyển sang repo công ty riêng tư và cấu hình Sheet/Apps Script của công ty. Các trang Pages vẫn công khai với người có link.

Chạy bản thử trên Windows:

```powershell
py tools/build.py data/khach-moi-demo.csv --preview
py -m http.server 8000 --bind 127.0.0.1 -d docs
```

Mở `http://localhost:8000/noi-bo/`, `http://localhost:8000/m/Z3HW6P/` và `http://localhost:8000/m/M4TB8R/` (tên dài). `--preview` vẫn ghi phản hồi đối tác nếu API hợp lệ; dùng Sheet thử nghiệm. Mã demo phải tồn tại trên Sheet thử nghiệm để kiểm tra thực tế.

```
Google Sheet (danh sách khách, cột Xác nhận)
   │  Tải về CSV
   ▼
tools/build.py ──► docs/  ──► GitHub Pages (trang thư mời của từng khách)
               └─► out/   ──► danh sách link để gửi email / Zalo / in QR
Khách bấm nút trên thư mời ──► Google Apps Script ──► ghi ✓/✗ vào Google Sheet
```

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `template/invite.html`, `template/internal.html` | Mẫu đối tác và nội bộ đã duyệt |
| `template/landing.html` | Trang hiện ra khi mở link sai, link đã huỷ hoặc trang chủ |
| `template/assets/` | Logo, ảnh xem trước, key visual, CSS và JavaScript chung; không chứa danh sách khách |
| `template/og/og-image.html` | Nguồn để vẽ lại `og.png` nếu cần sửa |
| `apps-script/Code.gs` | Mã dán vào Google Apps Script |
| `data/khach-moi-demo.csv` | Danh sách khách giả, dùng làm tiêu đề cột cho Google Sheet |
| `tools/build.py` | Sinh trang thư mời và danh sách gửi |
| `mau-tin-nhan/` | Mẫu email nội bộ và tin nhắn Zalo cho đối tác |
| `config.json` | Link GitHub Pages, link Apps Script, hotline BTC, hạn xác nhận |
| `docs/` | Kết quả build. **Đây là thư mục GitHub Pages phát hành.** |
| `out/` | Kết quả build: danh sách gửi. **Không đưa lên GitHub.** |

---

## A. Chuẩn bị (làm một lần)

**Tất cả tài khoản phải đứng tên email chung của BTC hoặc công ty, không dùng email cá nhân.**

1. **Tài khoản Google**: vào https://accounts.google.com/signup và chọn *"Dùng địa chỉ email hiện tại của tôi"*. Nhập email BTC (Microsoft 365), không cần tạo Gmail.
2. **Tài khoản GitHub**: đăng ký tại https://github.com/signup bằng email BTC.
   - **Tên tài khoản sẽ nằm trong link thư mời** (`<tên-tài-khoản>.github.io`), nên chọn tên gần với tên công ty, ví dụ `minhanhgroup` hoặc `minhanh-event`.
   - Nâng cấp lên **GitHub Pro** để chạy GitHub Pages từ repo riêng tư. Kiểm tra giá hiện tại tại https://github.com/pricing (khoảng 4 USD/tháng). Sau sự kiện thì huỷ gói này.
3. **Máy chạy build**: cài Python 3.10 trở lên (https://www.python.org/downloads/). Nếu cần mã QR thì chạy thêm `pip install segno`.

## B. Google Sheet và Apps Script

1. Tạo một Google Sheet mới, đổi tên tab thành đúng **`Khách mời`**.
2. Chọn *File → Import → Upload* và chọn `data/khach-moi-demo.csv`, với tuỳ chọn *Replace current sheet*. Khi chuẩn bị chính thức, **xoá các dòng mẫu**, chỉ giữ dòng tiêu đề. Danh sách này chỉ quản lý đối tác; nội bộ dùng link chung, không cần nhập danh sách.
3. Điền danh sách khách. Quy ước các cột:

   | Cột | Ghi chú |
   |---|---|
   | Mã | **Để trống.** Script tự sinh ở bước 6. Không sửa mã đã có. |
   | Danh xưng | `Anh`, `Chị`, `Ông`, `Bà`… (viết hoa chữ đầu), hiện trước tên |
   | Đại từ | `anh`, `chị`, `ông`, `bà`… (viết thường), dùng trong câu cảm ơn. Bỏ trống thì lấy theo Danh xưng. |
   | Họ tên | Bắt buộc |
   | Loại | Đúng một trong hai: `Nội bộ` hoặc `Đối tác` |
   | Chức vụ, Công ty | Giữ cột để tương thích; có thể để trống, không hiển thị trên thư |
   | Email | Nội bộ có email sẽ nhận thư qua email hàng loạt |
   | SĐT/Zalo, Người phụ trách | Khách không có email (và mọi đối tác) được gom vào danh sách của người phụ trách |
   | Xác nhận, Thời gian xác nhận | **Để trống**, script tự ghi. BTC có thể tự chọn ✓/✗ nếu khách báo qua điện thoại. |

4. Chọn *Extensions → Apps Script*, xoá nội dung có sẵn, dán toàn bộ `apps-script/Code.gs` vào, rồi bấm **Save**.
5. Quay lại Google Sheet và tải lại trang (F5). Menu **YEP 2026** sẽ xuất hiện. Chọn **1. Thiết lập (chạy 1 lần)** và cấp quyền khi Google hỏi. Bước này tạo tab *Thống kê* và *Nhật ký*.
6. Chọn **YEP 2026 → 2. Sinh mã cho khách chưa có mã**. Mỗi khi thêm khách mới thì chạy lại; mã cũ được giữ nguyên.
7. Phát hành web app: trong Apps Script, chọn *Deploy → New deployment → Select type: Web app*.
   - *Execute as*: **Me**
   - *Who has access*: **Anyone** (bắt buộc, nếu chọn khác thì khách bấm sẽ không ghi được)
   - Bấm *Deploy* và copy **Web app URL** (dạng `https://script.google.com/macros/s/…/exec`).
   - Kiểm tra: mở URL đó trên trình duyệt, phải thấy `{"ok":true,"service":"yep2026-rsvp"}`.
   - Nếu sau này sửa `Code.gs`: vào *Deploy → Manage deployments → ✏️ → Version: New version → Deploy*. Làm như vậy thì URL giữ nguyên.

## C. Cấu hình và build

1. Điền `config.json`:
   ```json
   {
     "base_url": "https://minhanhgroup.github.io/yep2026/",
     "apps_script_url": "https://script.google.com/macros/s/…/exec",
     "rsvp_deadline": "05/01/2027",
     "btc_contact_name": "Chị Nguyễn Thị X",
     "btc_contact_phone": "09xx xxx xxx",
     "btc_sender_name": "Ban Tổ chức YEP 2026 – Minh Anh Group"
   }
   ```
   `base_url` có dạng `https://<tên-tài-khoản-github>.github.io/<tên-repo>/`.
2. Trên Google Sheet, chọn *File → Download → Comma-separated values (.csv)* và lưu thành `data/khach-moi.csv`.
3. Mở terminal trong thư mục này và chạy:
   ```
   python tools/build.py data/khach-moi.csv
   ```
   Thêm `--qr` nếu cần mã QR để in thiệp. Script **dừng và báo lỗi** nếu thiếu mã, sai cột Loại, trùng mã, hoặc `config.json` còn thiếu. Khi đó chưa có trang nào bị ghi đè.
   Muốn xem thử khi chưa có config đầy đủ: `py tools/build.py data/khach-moi-demo.csv --preview`, rồi mở bằng máy chủ HTTP như hướng dẫn đầu tài liệu. Link nội bộ chung được ghi trong `out/link-noi-bo.txt`.

## D. Đưa lên GitHub Pages

1. Trên GitHub, tạo repo **Private** tên `yep2026`.
2. Đẩy thư mục này lên repo bằng GitHub Desktop hoặc dòng lệnh. `.gitignore` đã chặn `data/` (trừ file mẫu) và `out/`, nên danh sách khách **không** bị đưa lên.
   ```
   git init && git add . && git commit -m "Thư mời YEP 2026"
   git branch -M main
   git remote add origin https://github.com/<tên-tài-khoản>/yep2026.git
   git push -u origin main
   ```
3. Vào repo, chọn *Settings → Pages*. Ở *Source*, chọn **Deploy from a branch**, branch `main`, thư mục **`/docs`**, rồi *Save*. Sau 1–2 phút, link `base_url` sẽ hoạt động.
4. Mỗi lần build lại thì commit và push thư mục `docs/`.

## E. Gửi thử (18–20/12) – checklist

Gửi cho 5–10 người nội bộ, đủ các trường hợp: iPhone, Android, Zalo, Outlook, Gmail, tên dài, khách đối tác.

- [ ] Đối tác đúng danh xưng và tên, không có dòng chức vụ – công ty; lịch trình từ 18:00
- [ ] Nội bộ ghi “Đại gia đình Minh Anh Group”, lịch từ 15:30; bấm nút chỉ hiện lời cảm ơn, Sheet không thay đổi
- [ ] Dán link vào Zalo và Outlook thấy ảnh xem trước cùng tiêu đề "Kính gửi …"; không bị cảnh báo link lạ
- [ ] Bấm **Tham dự**: Google Sheet có ✓ cùng thời gian, tab *Thống kê* cập nhật
- [ ] Bấm **Không tham dự**: ✓ đổi thành ✗; mở lại thư mời thấy đúng trạng thái đã chọn
- [ ] Mở một link sai (đổi một ký tự trong mã): hiện trang "Thư mời được gửi riêng…"
- [ ] Bộ đếm ngược chạy; nút "Thêm vào lịch" và "Chỉ đường" hoạt động
- [ ] **Người phụ trách phía Minh Anh duyệt nội dung trước khi gửi chính thức**

## F. Gửi chính thức (trước 24/12)

**Nội bộ:** dùng mẫu `mau-tin-nhan/email-noi-bo.txt`, thay `[LINK THƯ MỜI NỘI BỘ]` bằng link trong `out/link-noi-bo.txt`. Gửi chung qua kênh nội bộ của BTC; không cần trộn thư theo tên, không yêu cầu nhân viên nhập họ tên hoặc phòng ban. Gửi thử cho chính mình trước.

**Đối tác và khách không có email**: `out/theo-nguoi-phu-trach/<tên>.csv` gửi cho từng người phụ trách. Mỗi dòng có link và **tin nhắn soạn sẵn**, chỉ cần copy rồi gửi qua Zalo hoặc email cá nhân.

**In thiệp**: dùng `out/qr/` (khi build có `--qr`). Tên file gồm mã và tên khách.

`out/tat-ca-link.csv` là bảng tra cứu cho BTC: mã, tên khách và link.

## G. Vận hành

- **Thêm khách**: thêm dòng vào Sheet, chạy *Sinh mã*, tải CSV, build, push `docs/`, rồi gửi link cho khách mới.
- **Sửa tên sai**: sửa trên Sheet, tải CSV, build, push. **Link cũ vẫn đúng**, không cần gửi lại.
- **Huỷ một thư mời**: xoá dòng của khách trên Sheet, tải CSV, build, push. Link cũ sẽ hiện trang "Thư mời được gửi riêng…" và nút xác nhận báo không còn hiệu lực.
- **Theo dõi**: tab *Thống kê* trên Google Sheet (tổng, tham dự, không tham dự, chưa trả lời, chia theo nội bộ và đối tác). Tab *Nhật ký* ghi lại mọi lần khách bấm.
- **Khách báo qua điện thoại**: BTC tự chọn ✓/✗ ở cột *Xác nhận*.

## H. Sau sự kiện (~23/01/2027)

1. GitHub: vào *Settings → Pages → Unpublish site*, hoặc xoá hẳn repo. Sau đó huỷ GitHub Pro.
2. Apps Script: vào *Deploy → Manage deployments → Archive*. Từ đó link xác nhận ngừng hoạt động.
3. Google Sheet: lưu trữ hoặc xoá theo quy định nội bộ về dữ liệu cá nhân.

## Ghi chú bảo mật và giới hạn

- Danh sách khách chỉ nằm trên Google Sheet và máy BTC. Mỗi trang thư mời chỉ chứa thông tin của đúng một khách, không có file danh sách công khai, và trang được gắn `noindex` để công cụ tìm kiếm không lập chỉ mục.
- Link Apps Script là công khai (bắt buộc để khách bấm được). Script chỉ nhận **mã có trong danh sách**, chỉ ghi ✓/✗ và thời gian, không ghi bất kỳ chữ nào do người ngoài gửi vào.
- Ai có link thư mời của khách thì xem và bấm xác nhận được thay khách. Đây là đánh đổi để không bắt khách đăng nhập. Mã có 6 ký tự ngẫu nhiên giúp giảm khả năng đoán trúng; không thay thế xác thực người nhận.
- Không gắn công cụ theo dõi hay analytics. Trang chỉ tải font từ Google Fonts và gọi Apps Script.
