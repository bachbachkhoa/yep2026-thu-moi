// Minimal mock of the Apps Script services used by Code.gs, to exercise its logic locally.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), crypto = require('crypto');
const src = fs.readFileSync(process.argv[2], 'utf8');

function makeSheet(name, rows) {
  const data = rows.map(r => r.slice());
  const sh = {
    name, data, frozen: 0,
    getParent: () => ss,
    getLastRow: () => data.length,
    getLastColumn: () => Math.max(0, ...data.map(r => r.length)),
    getMaxRows: () => Math.max(data.length, 1000),
    setFrozenRows(n) { this.frozen = n; },
    appendRow(r) { data.push(r.slice()); },
    clear() { data.length = 0; },
    autoResizeColumns() {},
    getRange(a, b, nr, nc) {
      if (typeof a === 'string') return range(sh, 1, 1, 1, 1);
      return range(sh, a, b, nr || 1, nc || 1);
    }
  };
  return sh;
}
function range(sh, r, c, nr, nc) {
  const d = sh.data;
  const get = (i, j) => ((d[r - 1 + i] || [])[c - 1 + j] ?? '');
  const rg = {
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => get(i, j))),
    getValue: () => get(0, 0),
    setValues(v) { v.forEach((row, i) => row.forEach((x, j) => { while (d.length < r + i) d.push([]); d[r - 1 + i][c - 1 + j] = x; })); return rg; },
    setValue(x) { return rg.setValues([[x]]); },
    setNumberFormat() { return rg; }, setDataValidation() { return rg; }, setFontWeight() { return rg; },
    getRow: () => r,
    createTextFinder(t) {
      return { matchEntireCell() { return this; },
        findNext() { for (let i = 0; i < nr; i++) if (String(get(i, 0)).toUpperCase() === t.toUpperCase()) return range(sh, r + i, c, 1, 1); return null; } };
    }
  };
  return rg;
}

const header = ['Mã', 'Danh xưng', 'Đại từ', 'Họ tên', 'Loại', 'Chức vụ', 'Công ty', 'Email', 'SĐT/Zalo', 'Người phụ trách', 'Xác nhận', 'Thời gian xác nhận'];
const guests = makeSheet('Khách mời', [header,
  ['K7Q2X9', 'Anh', 'anh', 'Nguyễn A', 'Nội bộ'],
  ['', 'Chị', 'chị', 'Trần B', 'Nội bộ'],
  ['', '', '', '', ''],            // dòng trống: không sinh mã
  ['', 'Ông', 'ông', 'Lê C', 'Đối tác']]);
const sheets = { 'Khách mời': guests };
const alerts = [];
const ss = {
  getSheetByName: n => sheets[n] || null,
  insertSheet: n => (sheets[n] = makeSheet(n, []))
};
const ctx = {
  console,
  SpreadsheetApp: {
    getActive: () => ss, flush() {},
    getUi: () => ({ alert: m => alerts.push(m) }),
    newDataValidation: () => ({ requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() { return {}; } })
  },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Utilities: {
    getUuid: () => crypto.randomUUID(),
    DigestAlgorithm: { SHA_256: 'sha256' },
    computeDigest: (_a, s) => Array.from(crypto.createHash('sha256').update(s).digest()).map(b => (b > 127 ? b - 256 : b)),
    formatDate: (d) => d.toISOString()
  },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }
};
vm.createContext(ctx);
vm.runInContext(src, ctx);
const post = body => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(body) } }).s);

// generateCodes
ctx.generateCodes();
const codes = guests.data.slice(1).map(r => r[0]);
assert.strictEqual(codes[0], 'K7Q2X9', 'existing code kept');
assert.match(codes[1], /^[A-HJ-NP-Z2-9]{6}$/);
assert.strictEqual(codes[2], '', 'blank row not coded');
assert.match(codes[3], /^[A-HJ-NP-Z2-9]{6}$/);
assert.notStrictEqual(codes[1], codes[3]);
ctx.generateCodes();
assert.deepStrictEqual(guests.data.slice(1).map(r => r[0]), codes, 'second run changes nothing');

// web app
assert.deepStrictEqual(post({ action: 'status', code: 'K7Q2X9' }), { ok: true, status: null, time: '' });
assert.strictEqual(post({ action: 'status', code: 'AAAAAA' }).error, 'not_found');
assert.strictEqual(post({ action: 'status', code: 'K7Q2X' }).error, 'bad_code');
assert.strictEqual(post({ action: 'rsvp', code: 'K7Q2X9', answer: 'maybe' }).error, 'bad_answer');
let r = post({ action: 'rsvp', code: 'k7q2x9', answer: 'yes' });   // lowercase accepted, works before setup()
assert.strictEqual(r.ok, true); assert.strictEqual(r.status, 'yes');
assert.strictEqual(guests.data[1][10], '✓');
assert.strictEqual(Object.prototype.toString.call(guests.data[1][11]), '[object Date]');
r = post({ action: 'status', code: 'K7Q2X9' });
assert.strictEqual(r.status, 'yes'); assert.ok(r.time);

ctx.setup();
assert.ok(sheets['Thống kê'] && sheets['Nhật ký']);
const stats = sheets['Thống kê'].data;
assert.strictEqual(stats[2][1], "=COUNTIF('Khách mời'!K2:K,\"✓\")");
assert.strictEqual(stats[1][2], "=COUNTIFS('Khách mời'!E2:E,\"Nội bộ\",'Khách mời'!D2:D,\"<>\")");

r = post({ action: 'rsvp', code: codes[3], answer: 'no' });       // changing mind / other guest
assert.strictEqual(r.status, 'no');
assert.strictEqual(guests.data[4][10], '✗');
r = post({ action: 'rsvp', code: 'K7Q2X9', answer: 'no' });
assert.strictEqual(guests.data[1][10], '✗', 'later answer overwrites');
assert.strictEqual(sheets['Nhật ký'].data.length, 3, 'header + 2 logged answers');
assert.strictEqual(post({ action: 'nope', code: 'K7Q2X9' }).error, 'bad_action');
assert.strictEqual(JSON.parse(ctx.doPost({ postData: { contents: 'not json' } }).s).error, 'server_error');
assert.strictEqual(JSON.parse(ctx.doGet().s).ok, true);

// columns found by name even if reordered
guests.data.forEach(row => row.reverse());
assert.strictEqual(post({ action: 'status', code: 'K7Q2X9' }).status, 'no');
guests.data[0][0] = 'Thời gian';  // header broken -> clear error, no crash
assert.strictEqual(post({ action: 'status', code: 'K7Q2X9' }).error, 'server_error');
console.log('Apps Script mock tests: all passed. Generated codes:', codes[1], codes[3]);
