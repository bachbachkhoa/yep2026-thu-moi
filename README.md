# Thư mời YEP 2026 – Minh Anh Group

Mỗi khách nhận một link riêng (`…/m/K7Q2X9/`). Thư mời hiển thị đúng tên và cách xưng hô của khách. Khách bấm **Tham dự** hoặc **Không tham dự** ngay trên thư mời, và Google Sheet tự ghi **✓ / ✗** kèm thời gian.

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
| `template/invite.html` | Mẫu thư mời, dựa trên thiết kế gốc |
| `template/landing.html` | Trang hiện ra khi mở link sai, link đã huỷ hoặc trang chủ |
| `template/assets/` | `logo.png`, `og.png` (ảnh xem trước khi dán link) |
| `template/og/og-image.html` | Nguồn để vẽ lại `og.png` nếu cần sửa |
| `apps-script/Code.gs` | Mã dán vào Google Apps Script |
| `data/khach-moi-mau.csv` | Danh sách mẫu, dùng làm tiêu đề cột cho Google Sheet |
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
2. Chọn *File → Import → Upload* và chọn `data/khach-moi-mau.csv`, với tuỳ chọn *Replace current sheet*. Sau đó **xoá 3 dòng mẫu**, chỉ giữ dòng tiêu đề.
3. Điền danh sách khách. Quy ước các cột:

   | Cột | Ghi chú |
   |---|---|
   | Mã | **Để trống.** Script tự sinh ở bước 6. Không sửa mã đã có. |
   | Danh xưng | `Anh`, `Chị`, `Ông`, `Bà`… (viết hoa chữ đầu), hiện trước tên |
   | Đại từ | `anh`, `chị`, `ông`, `bà`… (viết thường), dùng trong câu cảm ơn. Bỏ trống thì lấy theo Danh xưng. |
   | Họ tên | Bắt buộc |
   | Loại | Đúng một trong hai: `Nội bộ` hoặc `Đối tác` |
   | Chức vụ, Công ty | Chỉ hiển thị với đối tác: "Giám đốc – Công ty ABC" |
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
   Muốn xem thử khi chưa có config đầy đủ: `python tools/build.py data/khach-moi-mau.csv --preview`, rồi mở `docs/m/Z3HW6P/index.html` bằng trình duyệt.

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

- [ ] Tên, danh xưng và câu cảm ơn đúng người; đối tác có dòng chức vụ – công ty và lịch trình đối tác (18:00)
- [ ] Dán link vào Zalo và Outlook thấy ảnh xem trước cùng tiêu đề "Kính gửi …"; không bị cảnh báo link lạ
- [ ] Bấm **Tham dự**: Google Sheet có ✓ cùng thời gian, tab *Thống kê* cập nhật
- [ ] Bấm **Không tham dự**: ✓ đổi thành ✗; mở lại thư mời thấy đúng trạng thái đã chọn
- [ ] Mở một link sai (đổi một ký tự trong mã): hiện trang "Thư mời được gửi riêng…"
- [ ] Bộ đếm ngược chạy; nút "Thêm vào lịch" và "Chỉ đường" hoạt động
- [ ] **Người phụ trách phía Minh Anh duyệt nội dung trước khi gửi chính thức**

## F. Gửi chính thức (trước 24/12)

**Nội bộ: email hàng loạt từ Outlook** (dùng `out/email-noi-bo.csv` và `mau-tin-nhan/email-noi-bo.txt`)
1. Mở Word, chọn *Mailings → Start Mail Merge → E-mail Messages*, rồi dán nội dung mẫu email.
2. *Select Recipients → Use an Existing List* và chọn `out/email-noi-bo.csv`. Nếu Word hỏi bảng mã thì chọn *Unicode (UTF-8)*.
3. Thay các chỗ `«DanhXung»`, `«HoTen»`, `«DaiTu»`, `«Link»` bằng *Insert Merge Field* tương ứng.
4. *Finish & Merge → Send E-mail Messages*: chọn *To* = `Email`, điền tiêu đề, *Format* = HTML.
5. Gửi thử cho chính mình trước. Lưu ý: theo hiểu biết hiện tại, tính năng này cần **Outlook bản classic trên Windows** làm ứng dụng thư mặc định, còn Outlook bản mới chưa hỗ trợ. Hãy thử trên máy BTC trong đợt gửi thử.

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
- Ai có link thư mời của khách thì xem và bấm xác nhận được thay khách. Đây là đánh đổi để không bắt khách đăng nhập. Mã có 6 ký tự ngẫu nhiên (khoảng 1 tỷ khả năng) nên không đoán được.
- Không gắn công cụ theo dõi hay analytics. Trang chỉ tải font từ Google Fonts và gọi Apps Script.
