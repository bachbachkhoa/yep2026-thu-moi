"""Sinh trang thư mời riêng cho từng khách từ danh sách tải về từ Google Sheet.

Cách dùng (chạy trong thư mục yep2026-thu-moi):
    python tools/build.py data/khach-moi.csv            # build chính thức
    python tools/build.py data/khach-moi-mau.csv --preview   # xem thử, chưa cần config đầy đủ
    python tools/build.py data/khach-moi.csv --qr       # kèm mã QR (cần: pip install segno)

Kết quả:
    docs/   -> nội dung đưa lên GitHub Pages (mỗi khách một trang docs/m/<MÃ>/index.html)
    out/    -> danh sách link để gửi: email nội bộ (mail merge), danh sách theo người phụ trách, QR
Chỉ dùng thư viện chuẩn của Python (trừ tuỳ chọn --qr).
"""
from __future__ import annotations

import argparse
import csv
import html
import json
import re
import shutil
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / "template"
DOCS = ROOT / "docs"
OUT = ROOT / "out"

CODE_RE = re.compile(r"^[A-HJ-NP-Z2-9]{6}$")
APPS_SCRIPT_RE = re.compile(r"^https://script\.google\.com/macros/s/[\w-]+/exec$")
REQUIRED = ["Mã", "Danh xưng", "Đại từ", "Họ tên", "Loại", "Chức vụ", "Công ty",
            "Email", "SĐT/Zalo", "Người phụ trách"]
TYPES = {"nội bộ": "noibo", "đối tác": "doitac"}

OG_TITLE = "Thư mời Year End Party 2026 · Kính gửi {display}"
OG_DESC = "Minh Anh Group trân trọng kính mời · Thứ Bảy 16/01/2027 · Trung tâm Hội nghị Quốc gia, Hà Nội"


class Guest:
    def __init__(self, row: dict, line: int):
        g = lambda k: " ".join(str(row.get(k) or "").split())  # noqa: E731  (gộp khoảng trắng thừa)
        self.line = line
        self.code = g("Mã").upper()
        self.title = g("Danh xưng")
        self.name = g("Họ tên")
        self.type_raw = g("Loại")
        self.type = TYPES.get(self.type_raw.lower(), "")
        self.position = g("Chức vụ")
        self.company = g("Công ty")
        self.email = g("Email")
        self.phone = g("SĐT/Zalo")
        self.owner = g("Người phụ trách")
        self.pronoun = g("Đại từ") or (self.title.lower() if self.title else
                                       ("Quý đối tác" if self.type == "doitac" else "bạn"))
        self.display = f"{self.title} {self.name}".strip()
        self.sub = ""  # Mẫu đã duyệt chỉ hiển thị danh xưng và họ tên.

    def errors(self) -> list[str]:
        e = []
        if not CODE_RE.fullmatch(self.code):
            e.append(f"Mã '{self.code}' không hợp lệ (cần 6 ký tự, dùng menu 'Sinh mã' trong Google Sheet)")
        if not self.type:
            e.append(f"Loại '{self.type_raw}' phải là 'Nội bộ' hoặc 'Đối tác'")
        if len(self.display) > 80:
            e.append("Danh xưng + Họ tên dài quá 80 ký tự")
        return e


def load_guests(path: Path) -> list[Guest]:
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        header = [h.strip() for h in (reader.fieldnames or [])]
        reader.fieldnames = header
        missing = [c for c in REQUIRED if c not in header]
        if missing:
            sys.exit(f"LỖI: file CSV thiếu cột: {', '.join(missing)}")
        guests = []
        for i, row in enumerate(reader, start=2):
            if not str(row.get("Họ tên") or "").strip():
                continue  # dòng trống
            guests.append(Guest(row, i))
    return guests


def validate(guests: list[Guest]) -> None:
    problems = []
    seen: dict[str, int] = {}
    for g in guests:
        problems += [f"  dòng {g.line} ({g.display}): {e}" for e in g.errors()]
        if g.code in seen:
            problems.append(f"  dòng {g.line}: mã {g.code} trùng với dòng {seen[g.code]}")
        seen.setdefault(g.code, g.line)
    if problems:
        sys.exit("LỖI dữ liệu, chưa sinh trang nào:\n" + "\n".join(problems))


def load_config(path: Path, preview: bool) -> dict:
    cfg = json.loads(path.read_text(encoding="utf-8"))
    base = cfg.get("base_url", "").strip()
    api = cfg.get("apps_script_url", "").strip()
    if base and not base.endswith("/"):
        base += "/"
    issues = []
    if not base.startswith("https://"):
        issues.append("base_url chưa điền (ví dụ https://ten-tai-khoan.github.io/yep2026/)")
    if not APPS_SCRIPT_RE.fullmatch(api):
        issues.append("apps_script_url chưa điền hoặc sai dạng https://script.google.com/macros/s/.../exec")
    if not cfg.get("btc_contact_phone", "").strip():
        issues.append("btc_contact_phone chưa điền")
    if issues:
        msg = "\n".join("  - " + x for x in issues)
        if not preview:
            sys.exit("LỖI config.json:\n" + msg + "\n(Chạy thêm --preview nếu chỉ muốn xem thử.)")
        print("Chế độ xem thử, config còn thiếu:\n" + msg)
    cfg["base_url"], cfg["apps_script_url"] = base, (api if APPS_SCRIPT_RE.fullmatch(api) else "")
    return cfg


def script_json(obj) -> str:
    """JSON an toàn khi đặt trong thẻ <script>."""
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    return s.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")


def fill(tpl: str, values: dict) -> str:
    for k, v in values.items():
        tpl = tpl.replace("{{" + k + "}}", v)
    left = re.findall(r"\{\{[A-Z_]+\}\}", tpl)
    if left:
        sys.exit(f"LỖI template: còn placeholder chưa thay {sorted(set(left))}")
    return tpl


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("đ", "d").replace("Đ", "D"))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower() or "chua-phan-cong"


def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8-sig", newline="") as f:  # BOM để Excel/Word đọc đúng tiếng Việt
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


def safe_clean(path: Path) -> None:
    if path.exists():
        assert ROOT in path.resolve().parents, path
        shutil.rmtree(path)


def main() -> None:
    # Console Windows có thể không dùng UTF-8 (vd. cp932, cp1258): tránh crash khi in tiếng Việt.
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv", type=Path, help="danh sách khách (CSV tải từ Google Sheet)")
    ap.add_argument("--config", type=Path, default=ROOT / "config.json")
    ap.add_argument("--preview", action="store_true", help="cho phép config còn trống, để xem thử")
    ap.add_argument("--qr", action="store_true", help="sinh mã QR cho từng khách (cần segno)")
    args = ap.parse_args()

    cfg = load_config(args.config, args.preview)
    guests = load_guests(args.csv)
    if not guests:
        sys.exit("LỖI: danh sách không có khách nào.")
    validate(guests)

    base = cfg["base_url"]
    asset_abs = (urlparse(base).path if base else "/") + "assets/"
    contact = {"name": cfg.get("btc_contact_name", "").strip(), "phone": cfg.get("btc_contact_phone", "").strip()}
    def link(g: Guest) -> str:
        if g.type == "noibo":
            return base + "noi-bo/" if base else "noi-bo/index.html"
        return base + f"m/{g.code}/" if base else f"m/{g.code}/index.html"
    og_image = (base + "assets/og.png") if base else "../../assets/og.png"

    # ---- docs/ (GitHub Pages) ----
    safe_clean(DOCS)
    (DOCS / "assets").mkdir(parents=True)
    for f in ("logo.png", "og.png", "key-visual.webp", "invitation.css", "invitation.js"):
        src = TEMPLATE / "assets" / f
        if src.exists():
            shutil.copy2(src, DOCS / "assets" / f)
        else:
            print(f"Cảnh báo: thiếu template/assets/{f}")
    (DOCS / ".nojekyll").write_text("", encoding="utf-8")

    tpl = (TEMPLATE / "invite.html").read_text(encoding="utf-8")
    internal_tpl = (TEMPLATE / "internal.html").read_text(encoding="utf-8")
    internal_name = "Đại gia đình Minh Anh Group"
    internal_url = base + "noi-bo/" if base else "noi-bo/index.html"
    internal_data = {"display": internal_name, "type": "noibo"}
    internal_page = fill(internal_tpl, {
        "PAGE_TITLE": "Thư mời YEP 2026 · Minh Anh Group",
        "OG_TITLE": html.escape(OG_TITLE.format(display=internal_name)),
        "OG_DESC": html.escape(OG_DESC),
        "OG_IMAGE": html.escape(og_image),
        "PAGE_URL": html.escape(internal_url),
        "ASSET": "../assets/",
        "DISPLAY_NAME": html.escape(internal_name),
        "GUEST_JSON": script_json(internal_data),
    })
    (DOCS / "noi-bo").mkdir()
    (DOCS / "noi-bo" / "index.html").write_text(internal_page, encoding="utf-8", newline="\n")
    for g in guests:
        data = {"code": g.code, "display": g.display, "sub": g.sub, "pronoun": g.pronoun, "type": g.type,
                "api": cfg["apps_script_url"], "deadline": cfg.get("rsvp_deadline", ""), "contact": contact}
        is_internal = g.type == "noibo"
        display = internal_name if is_internal else g.display
        page = fill(internal_tpl if is_internal else tpl, {
            "PAGE_TITLE": html.escape(f"Thư mời YEP 2026 · {display}"),
            "OG_TITLE": html.escape(OG_TITLE.format(display=display)),
            "OG_DESC": html.escape(OG_DESC),
            "OG_IMAGE": html.escape(og_image),
            "PAGE_URL": html.escape(link(g)),
            "ASSET": "../../assets/",
            "DISPLAY_NAME": html.escape(display),
            "GUEST_JSON": script_json(internal_data if is_internal else data),
        })
        p = DOCS / "m" / g.code / "index.html"
        p.parent.mkdir(parents=True)
        p.write_text(page, encoding="utf-8", newline="\n")

    contact_html = ""
    if contact["phone"]:
        tel = re.sub(r"[^\d+]", "", contact["phone"])
        who = f" – {html.escape(contact['name'])}" if contact["name"] else ""
        contact_html = f'<p>Cần hỗ trợ? Liên hệ Ban Tổ chức{who}: <a href="tel:{tel}">{html.escape(contact["phone"])}</a></p>'
    landing = (TEMPLATE / "landing.html").read_text(encoding="utf-8")
    (DOCS / "index.html").write_text(fill(landing, {"ASSET": "assets/", "CONTACT": contact_html}), encoding="utf-8")
    # 404.html được GitHub Pages trả cho mọi đường dẫn sai/đã huỷ, nên dùng đường dẫn tuyệt đối tới assets.
    (DOCS / "404.html").write_text(fill(landing, {"ASSET": asset_abs, "CONTACT": contact_html}), encoding="utf-8")

    # ---- out/ (danh sách gửi) ----
    safe_clean(OUT)
    OUT.mkdir(parents=True)
    (OUT / "link-noi-bo.txt").write_text(internal_url + "\n", encoding="utf-8")
    write_csv(OUT / "tat-ca-link.csv", ["Mã", "Khách mời", "Loại", "Chức vụ – Công ty", "Người phụ trách", "Link"],
              [[g.code, g.display, g.type_raw, g.sub, g.owner, link(g)] for g in guests])

    by_email = [g for g in guests if g.type == "noibo" and g.email]
    write_csv(OUT / "email-noi-bo.csv", ["Email", "DanhXung", "HoTen", "DaiTu", "Link"],
              [[g.email, g.title, g.name, g.pronoun, link(g)] for g in by_email])

    msg_tpl = (ROOT / "mau-tin-nhan" / "tin-nhan-zalo-doi-tac.txt").read_text(encoding="utf-8")
    btc = " – ".join(x for x in (contact["name"], contact["phone"]) if x) or "Ban Tổ chức"
    groups: dict[str, list[Guest]] = defaultdict(list)
    for g in guests:
        if g not in by_email:
            groups[g.owner or "Chưa phân công"].append(g)
    for owner, gs in groups.items():
        rows = []
        for g in gs:
            msg = msg_tpl.format(danh_xung_ho_ten=g.display, dai_tu=g.pronoun, Dai_tu=g.pronoun[:1].upper() + g.pronoun[1:],
                                 link=link(g), han=cfg.get("rsvp_deadline", ""), btc_lien_he=btc,
                                 nguoi_phu_trach=owner if owner != "Chưa phân công" else cfg.get("btc_sender_name", ""))
            rows.append([g.display, g.sub, g.phone, g.email, link(g), msg.strip()])
        write_csv(OUT / "theo-nguoi-phu-trach" / f"{slug(owner)}.csv",
                  ["Khách mời", "Chức vụ – Công ty", "SĐT/Zalo", "Email", "Link", "Tin nhắn soạn sẵn"], rows)

    qr_note = ""
    if args.qr:
        try:
            import segno  # type: ignore
        except ImportError:
            qr_note = "  QR: bỏ qua vì chưa cài segno (pip install segno)"
        else:
            (OUT / "qr").mkdir(parents=True)
            for g in guests:
                segno.make(link(g), error="m").save(OUT / "qr" / f"{g.code}-{slug(g.display)}.png", scale=10, border=2)
            qr_note = f"  QR: {len(guests)} ảnh trong out/qr/"

    print(f"Đã sinh {len(guests)} thư mời "
          f"({sum(g.type == 'noibo' for g in guests)} nội bộ, {sum(g.type == 'doitac' for g in guests)} đối tác).")
    print(f"  docs/: {len(guests)} trang + noi-bo/, index.html, 404.html")
    print(f"  Nội bộ (link chung, không ghi phản hồi): {internal_url}")
    print(f"  out/email-noi-bo.csv: {len(by_email)} người nhận qua email")
    for owner, gs in sorted(groups.items()):
        print(f"  out/theo-nguoi-phu-trach/{slug(owner)}.csv: {len(gs)} khách ({owner})")
    if qr_note:
        print(qr_note)


if __name__ == "__main__":
    main()
