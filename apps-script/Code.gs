/**
 * YEP 2026 – Minh Anh Group: ghi nhận xác nhận tham dự vào Google Sheet.
 *
 * - Trang thư mời gửi POST {action, code, answer} tới web app này.
 * - Script chỉ chấp nhận mã có trong cột "Mã"; chỉ ghi ✓/✗ và thời gian, không ghi dữ liệu do khách nhập.
 * - Menu "YEP 2026" trong Google Sheet: sinh mã cho khách mới, thiết lập bảng thống kê.
 *
 * Triển khai: Deploy > New deployment > Web app
 *   Execute as: Me   |   Who has access: Anyone
 */

var CFG = {
  SHEET: 'Khách mời',
  STATS_SHEET: 'Thống kê',
  LOG_SHEET: 'Nhật ký',
  TZ: 'Asia/Ho_Chi_Minh',
  COL: {
    code: 'Mã',
    name: 'Họ tên',
    type: 'Loại',
    rsvp: 'Xác nhận',
    time: 'Thời gian xác nhận'
  },
  YES: '✓',
  NO: '✗',
  CODE_RE: /^[A-HJ-NP-Z2-9]{6}$/,
  ALPHABET: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // 32 ký tự, bỏ I, O, 0, 1
};

/* ------------------------------------------------------------------ */
/* Web app                                                             */
/* ------------------------------------------------------------------ */

function doGet() {
  return json_({ ok: true, service: 'yep2026-rsvp' });
}

function doPost(e) {
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var code = String(req.code || '').trim().toUpperCase();
    if (!CFG.CODE_RE.test(code)) return json_({ ok: false, error: 'bad_code' });

    if (req.action === 'status') {
      var found = findGuest_(code);
      if (!found) return json_({ ok: false, error: 'not_found' });
      return json_(statusOf_(found));
    }

    if (req.action === 'rsvp') {
      if (req.answer !== 'yes' && req.answer !== 'no') return json_({ ok: false, error: 'bad_answer' });
      var lock = LockService.getScriptLock();
      lock.waitLock(15000);
      try {
        var g = findGuest_(code);
        if (!g) return json_({ ok: false, error: 'not_found' });
        var now = new Date();
        g.sheet.getRange(g.row, g.cols.rsvp).setValue(req.answer === 'yes' ? CFG.YES : CFG.NO);
        g.sheet.getRange(g.row, g.cols.time).setValue(now).setNumberFormat('HH:mm dd/MM/yyyy');
        log_(code, req.answer, now);
        SpreadsheetApp.flush();
        return json_({ ok: true, status: req.answer, time: fmt_(now) });
      } finally {
        lock.releaseLock();
      }
    }

    return json_({ ok: false, error: 'bad_action' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

/* ------------------------------------------------------------------ */
/* Menu trong Google Sheet                                             */
/* ------------------------------------------------------------------ */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('YEP 2026')
    .addItem('1. Thiết lập (chạy 1 lần)', 'setup')
    .addItem('2. Sinh mã cho khách chưa có mã', 'generateCodes')
    .addToUi();
}

/** Kiểm tra tiêu đề cột, thêm danh sách chọn ✓/✗, tạo trang Thống kê và Nhật ký. */
function setup() {
  var sh = guestSheet_();
  var cols = columns_(sh);
  sh.setFrozenRows(1);

  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList([CFG.YES, CFG.NO], true)
    .setAllowInvalid(false)
    .build();
  sh.getRange(2, cols.rsvp, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  sh.getRange(2, cols.time, sh.getMaxRows() - 1, 1).setNumberFormat('HH:mm dd/MM/yyyy');

  var ss = sh.getParent();
  var st = ss.getSheetByName(CFG.STATS_SHEET) || ss.insertSheet(CFG.STATS_SHEET);
  st.clear();
  var ref = function (c) { var L = letter_(c); return "'" + CFG.SHEET + "'!" + L + '2:' + L; };
  var name = ref(cols.name), rsvp = ref(cols.rsvp), type = ref(cols.type);
  var rows = [
    ['', 'Tổng', 'Nội bộ', 'Đối tác'],
    ['Khách mời', '=COUNTA(' + name + ')',
      '=COUNTIFS(' + type + ',"Nội bộ",' + name + ',"<>")', '=COUNTIFS(' + type + ',"Đối tác",' + name + ',"<>")'],
    ['Tham dự (' + CFG.YES + ')', '=COUNTIF(' + rsvp + ',"' + CFG.YES + '")',
      '=COUNTIFS(' + type + ',"Nội bộ",' + rsvp + ',"' + CFG.YES + '")', '=COUNTIFS(' + type + ',"Đối tác",' + rsvp + ',"' + CFG.YES + '")'],
    ['Không tham dự (' + CFG.NO + ')', '=COUNTIF(' + rsvp + ',"' + CFG.NO + '")',
      '=COUNTIFS(' + type + ',"Nội bộ",' + rsvp + ',"' + CFG.NO + '")', '=COUNTIFS(' + type + ',"Đối tác",' + rsvp + ',"' + CFG.NO + '")'],
    ['Chưa trả lời', '=B2-B3-B4', '=C2-C3-C4', '=D2-D3-D4']
  ];
  st.getRange(1, 1, rows.length, 4).setValues(rows);
  st.getRange('A1:D1').setFontWeight('bold');
  st.getRange('A1:A5').setFontWeight('bold');
  st.autoResizeColumns(1, 4);

  var lg = ss.getSheetByName(CFG.LOG_SHEET) || ss.insertSheet(CFG.LOG_SHEET);
  if (lg.getLastRow() === 0) lg.appendRow(['Thời gian', 'Mã', 'Trả lời']);

  SpreadsheetApp.getUi().alert('Đã thiết lập xong: cột Xác nhận có danh sách chọn ✓/✗, đã tạo trang "Thống kê" và "Nhật ký".');
}

/** Sinh mã ngẫu nhiên 6 ký tự cho mọi dòng có Họ tên mà chưa có Mã. Không bao giờ đổi mã đã có. */
function generateCodes() {
  var sh = guestSheet_();
  var cols = columns_(sh);
  var last = sh.getLastRow();
  if (last < 2) { SpreadsheetApp.getUi().alert('Chưa có khách nào trong danh sách.'); return; }

  var names = sh.getRange(2, cols.name, last - 1, 1).getValues();
  var codeRange = sh.getRange(2, cols.code, last - 1, 1);
  var codes = codeRange.getValues();
  var used = {};
  codes.forEach(function (r) { var c = String(r[0]).trim(); if (c) used[c] = true; });

  var added = 0;
  for (var i = 0; i < codes.length; i++) {
    if (String(codes[i][0]).trim() || !String(names[i][0]).trim()) continue;
    var c;
    do { c = randomCode_(); } while (used[c]);
    used[c] = true;
    codes[i][0] = c;
    added++;
  }
  codeRange.setNumberFormat('@').setValues(codes);
  SpreadsheetApp.getUi().alert('Đã sinh ' + added + ' mã mới.');
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function guestSheet_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(CFG.SHEET);
  if (!sh) throw new Error('Không tìm thấy trang tính "' + CFG.SHEET + '".');
  return sh;
}

/** Tìm vị trí cột theo tên tiêu đề, để BTC có thể đổi thứ tự cột mà không hỏng script. */
function columns_(sh) {
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var cols = {};
  Object.keys(CFG.COL).forEach(function (k) {
    var idx = head.indexOf(CFG.COL[k]);
    if (idx < 0) throw new Error('Thiếu cột "' + CFG.COL[k] + '" ở dòng tiêu đề của trang "' + CFG.SHEET + '".');
    cols[k] = idx + 1;
  });
  return cols;
}

function findGuest_(code) {
  var sh = guestSheet_();
  var cols = columns_(sh);
  var last = sh.getLastRow();
  if (last < 2) return null;
  var cell = sh.getRange(2, cols.code, last - 1, 1).createTextFinder(code).matchEntireCell(true).findNext();
  if (!cell) return null;
  return { sheet: sh, row: cell.getRow(), cols: cols };
}

function statusOf_(g) {
  var v = g.sheet.getRange(g.row, g.cols.rsvp, 1, 1).getValue();
  var t = g.sheet.getRange(g.row, g.cols.time, 1, 1).getValue();
  var status = v === CFG.YES ? 'yes' : v === CFG.NO ? 'no' : null;
  return { ok: true, status: status, time: status ? (t instanceof Date ? fmt_(t) : String(t || '')) : '' };
}

function log_(code, answer, when) {
  var lg = SpreadsheetApp.getActive().getSheetByName(CFG.LOG_SHEET);
  if (lg) lg.appendRow([when, code, answer === 'yes' ? CFG.YES : CFG.NO]);
}

/** 32 ký tự => mỗi byte & 31 chọn đều một ký tự, không lệch xác suất. */
function randomCode_() {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Date.now());
  var s = '';
  for (var i = 0; i < 6; i++) s += CFG.ALPHABET.charAt(bytes[i] & 31);
  return s;
}

function letter_(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; }
  return s;
}

function fmt_(d) {
  return Utilities.formatDate(d, CFG.TZ, 'HH:mm dd/MM/yyyy');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
