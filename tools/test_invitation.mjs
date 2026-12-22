// Browser integration checks. Uses Node's built-in CDP/WebSocket support.
// Serve docs on port 8000 and start an isolated Edge with --remote-debugging-port=9229.
// RSVP is mocked inside this browser; these checks never write to the real Sheet.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base = process.argv[2] || 'http://127.0.0.1:8000';
const tabs = await (await fetch('http://127.0.0.1:9229/json/list')).json();
const tab = tabs.find(t => t.type === 'page');
assert.ok(tab, 'An isolated browser tab is required');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let seq = 0;
const pending = new Map(), errors = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id) {
    const p = pending.get(m.id);
    if (p) { pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
  }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails);
};
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function until(expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('Timed out: ' + expression);
}
async function page(path) {
  await cdp('Page.navigate', { url: base + path });
  await until(`location.pathname === ${JSON.stringify(path)} && document.readyState === 'complete'`);
  await until("document.body.classList.contains('started')");
}
async function screenshot(name) {
  await fs.mkdir('out/qa', { recursive: true });
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  await fs.writeFile(`out/qa/${name}.png`, Buffer.from(r.data, 'base64'));
}
try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.testCalls = []; window.testFailure = '';
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async function(url, opts) {
      if (!String(url).startsWith('https://script.google.com/')) return nativeFetch(url, opts);
      const payload = JSON.parse(opts.body); window.testCalls.push(payload);
      if (window.testFailure === 'network') throw new Error('offline');
      if (window.testFailure === 'not_found') return {ok:true,json:async()=>({ok:false,error:'not_found'})};
      const key = 'qa-rsvp-' + payload.code;
      if (payload.action === 'rsvp') localStorage.setItem(key,payload.answer);
      return {ok:true,json:async()=>({ok:true,status:localStorage.getItem(key)||'',time:'23/12/2026 12:00'})};
    };
  ` });
  await page('/noi-bo/');
  assert.equal(await evaluate("document.querySelector('#guestName').textContent"), 'Đại gia đình Minh Anh Group');
  assert.equal(await evaluate("document.querySelector('#sched').textContent.includes('15:30')"), true);
  assert.equal(await evaluate("document.querySelectorAll('form,input').length"), 0);
  await evaluate("document.querySelector('#btnRsvp').click()");
  assert.match(await evaluate("document.querySelector('#rsvpNote').textContent"), /Cảm ơn Anh\/Chị/);
  await evaluate("document.querySelector('#btnDecline').click()");
  assert.equal(await evaluate('window.testCalls.length'), 0, 'Internal invitation must never call the API');
  assert.equal(await evaluate("Object.hasOwn(JSON.parse(document.querySelector('#guest-data').textContent), 'api')"), false);
  await evaluate("document.querySelector('#secInvite').scrollIntoView({behavior:'instant'})");
  await screenshot('internal-mobile');
  console.log('PASS internal: common name, schedule, no form, no API calls on either button');

  await page('/m/Z3HW6P/');
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.equal(await evaluate("document.querySelector('#guestName').textContent"), 'Ông Lê Văn Đối Tác');
  assert.equal(await evaluate("document.querySelector('#sched').textContent.includes('18:00')"), true);
  assert.equal(await evaluate("document.querySelectorAll('form,input').length"), 0);
  await evaluate("document.querySelector('#btnRsvp').click()");
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.equal(await evaluate("document.querySelector('#btnRsvp').getAttribute('aria-pressed')"), 'true');
  await evaluate("document.querySelector('#btnDecline').click()");
  await until("!document.querySelector('#btnDecline').disabled");
  assert.equal(await evaluate("document.querySelector('#btnDecline').getAttribute('aria-pressed')"), 'true');
  assert.deepEqual(await evaluate("testCalls.filter(c=>c.action==='rsvp').map(c=>[c.code,c.answer])"), [['Z3HW6P', 'yes'], ['Z3HW6P', 'no']]);
  await page('/m/Z3HW6P/');
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.equal(await evaluate("document.querySelector('#btnDecline').getAttribute('aria-pressed')"), 'true');
  console.log('PASS partner: personalised name, schedule, one-click yes/no, overwrite, reload from API');
  await evaluate("window.testFailure='network';document.querySelector('#btnRsvp').click()");
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.match(await evaluate("document.querySelector('#rsvpNote').textContent"), /Chưa gửi được/);
  await evaluate("window.testFailure='not_found';document.querySelector('#btnRsvp').click()");
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.match(await evaluate("document.querySelector('#rsvpNote').textContent"), /không còn hiệu lực/);
  await evaluate("window.testFailure='';document.querySelector('#btnRsvp').click()");
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.equal(await evaluate("document.querySelector('#btnRsvp').getAttribute('aria-pressed')"), 'true');
  console.log('PASS recovery: connection failure, revoked code, retry');

  await page('/m/M4TB8R/');
  await until("!document.querySelector('#btnRsvp').disabled");
  assert.equal(await evaluate("document.querySelector('#guestName').textContent.includes('Rất Dài')"), true);
  for (const width of [390, 1440]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 500 });
    await evaluate("document.querySelector('#secInvite').scrollIntoView({behavior:'instant'})");
    await new Promise(r => setTimeout(r, 250));
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), true, `No horizontal overflow at ${width}px`);
    assert.equal(await evaluate("Array.from(document.querySelectorAll('.sec-h small')).some(e=>/^0[1-5]/.test(e.textContent))"), false);
    assert.match(await evaluate("document.querySelector('#btnIcs').href"), /20270116T180000/);
    await screenshot(`partner-${width}`);
  }
  if (process.argv.includes('--live-status')) {
    const live = await evaluate(`nativeFetch(JSON.parse(document.querySelector('#guest-data').textContent).api, {
      method:'POST', body:JSON.stringify({action:'status',code:'Z3HW6P'})
    }).then(r=>r.json())`);
    assert.equal(live.ok, true, 'Real Apps Script read-only status call must succeed');
    console.log('PASS live API: cross-origin status read succeeded; no real RSVP written');
  }
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await page('/noi-bo/');
  await evaluate("document.querySelector('#btnOpen').click()");
  await until("document.body.classList.contains('opened')");
  await new Promise(r => setTimeout(r, 3800));
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log('PASS presentation: long name, mobile/desktop, no section numbers, calendar, opening animation, no JS exceptions');
} finally {
  ws.close();
}
