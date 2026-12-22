
(function(){
  'use strict';
  var $ = function(s){ return document.querySelector(s); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var G = {};
  try { G = JSON.parse($('#guest-data').textContent || '{}'); } catch (e) {}
  var str = function(v){ return typeof v === 'string' ? v.trim() : ''; };
  var loai = G.type === 'doitac' ? 'doitac' : 'noibo';
  var ten = loai === 'noibo' ? 'Đại gia đình Minh Anh Group' : (str(G.display) || 'Quý khách');
  var xung = str(G.pronoun) || 'Quý khách';
  var SCHED = {
    noibo:  [['15:30','Đón khách'],['16:30','Phần Lễ'],['18:30','Phần Hội'],['22:00','Kết thúc']],
    doitac: [['18:00','Đón khách'],['18:30','Khai tiệc'],['22:00','Kết thúc']]
  };
  var sched = SCHED[loai];
  var startHM = sched[0][0], endHM = sched[sched.length - 1][0];
  var target = new Date('2027-01-16T' + startHM + ':00+07:00').getTime();

  $('#introName').textContent = ten;
  $('#guestName').textContent = ten;
  function fitGuest(){ var g = $('#guestName'); g.style.fontSize = ''; var fs = parseFloat(getComputedStyle(g).fontSize);
    while (g.scrollWidth > g.clientWidth + 1 && fs > 14) { fs -= 1; g.style.fontSize = fs + 'px'; } }
  fitGuest(); window.addEventListener('resize', fitGuest); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitGuest);
  if (loai === 'doitac') document.body.classList.add('doitac');
  var ul = $('#sched');
  sched.forEach(function(r, i){
    var li = document.createElement('li'); li.className = 'rv'; li.style.setProperty('--k', i + 1);
    var a = document.createElement('span'); a.className = 'tm'; a.textContent = r[0]; a.setAttribute('data-k', 'sched_' + loai + '_' + i + '_t');
    var b = document.createElement('span'); b.className = 'lb'; b.textContent = r[1]; b.setAttribute('data-k', 'sched_' + loai + '_' + i + '_l');
    li.appendChild(a); li.appendChild(b); ul.appendChild(li);
  });

  /* ---------- SVG iso cube builder (static markup, no user data) ---------- */
  function cubePolys(){
    return '<polygon class="t" points="50,0 100,28.87 50,57.74 0,28.87"/>' +
           '<polygon class="l" points="0,28.87 50,57.74 50,115.47 0,86.6"/>' +
           '<polygon class="r" points="50,57.74 100,28.87 100,86.6 50,115.47"/>';
  }
  function cluster(cells){
    cells = cells.slice().sort(function(a,b){ return (a[0]+a[1]+a[2]) - (b[0]+b[1]+b[2]) || a[2]-b[2]; });
    var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9, g='';
    cells.forEach(function(c, i){
      var X = (c[0]-c[1])*50, Y = (c[0]+c[1])*28.87 - c[2]*57.74;
      minX=Math.min(minX,X); minY=Math.min(minY,Y); maxX=Math.max(maxX,X+100); maxY=Math.max(maxY,Y+115.47);
      var st = '--d:' + (c[4] != null ? c[4] : i*0.12) + 's;--dx:' + (c[5]||0) + 'px;--dy:' + (c[6]||0) + 'px;--r:' + (c[7]||0) + 'deg;--b:' + (i%2 ? -4 : 4) + 'px;--bd:' + (5 + (i%3)) + 's';
      g += '<g transform="translate(' + X + ' ' + Y + ')"><g class="cb c-' + c[3] + '" style="' + st + '">' + cubePolys() + '</g></g>';
    });
    var p = 4;
    return '<svg class="iso" viewBox="' + (minX-p) + ' ' + (minY-p) + ' ' + (maxX-minX+2*p) + ' ' + (maxY-minY+2*p) + '">' + g + '</svg>';
  }

  $('#heroCluster').innerHTML = cluster([
    [0,0,0,'glass',0],[1,0,0,'dark',.6],[0,1,0,'grey',1.2],[1,1,0,'dark',.3],
    [0,0,1,'mix',.9],[2,0,0,'glass',1.5],[1,2,0,'teal',.4],[2,1,0,'glassg',1.1],[1,1,1,'dark',.7]
  ]);
  // finale mini cubes around logo
  var asm = $('#assemble');
  var minis = [['dark',-120,-60,-40],['teal',115,-70,50],['glass',-140,30,80],['grey',135,25,-60],
               ['mix',-80,75,30],['glassg',90,80,-90],['dark',-20,-95,120],['teal',30,95,-30]];
  minis.forEach(function(m, i){
    var d = document.createElement('div'); d.className = 'mini';
    d.style.cssText = '--x:' + m[1] + 'px;--y:' + m[2] + 'px;--r:' + m[3] + 'deg;--d:' + (i*0.08) + 's';
    d.innerHTML = '<svg class="iso" viewBox="-2 -2 104 119.5"><g class="c-' + m[0] + '">' + cubePolys() + '</g></svg>';
    d.setAttribute('aria-hidden','true');
    asm.appendChild(d);
  });

  /* ---------- Rubik key visual (ảnh KV + hiệu ứng) ---------- */
  (function(){
    var art = $('#kvArt'); if (!art) return;
    // đốm lấp lánh: x%, y%, size px, chu kỳ s, trễ s
    [[22,20,34,2.6,0],[78,15,26,3.1,.7],[50,9,22,2.8,1.4],[86,40,30,3.4,.4],[14,44,26,2.9,1.9],
     [62,34,20,2.5,2.3],[34,30,18,3.3,1.1],[70,54,24,2.7,.9]].forEach(function(q){
      var t = document.createElement('i'); t.className = 'tw';
      t.style.cssText = '--x:' + q[0] + '%;--y:' + q[1] + '%;--s:' + q[2] + 'px;--t:' + q[3] + 's;--dl:' + q[4] + 's';
      art.appendChild(t);
    });
    var sp = $('#speed'), SL = [['14%',-3,'#9FF5E3',2.6,0],['30%',-5,'#FFD23F',3.2,.8],['44%',-7,'#FFFFFF',2.2,1.5],['58%',-9,'#E8303B',2.8,.3],['70%',-11,'#9FF5E3',2.4,1.9],['82%',-13,'#FFD23F',3,1.1],['92%',-15,'#E8303B',2.5,2.4]];
    SL.forEach(function(l){ var i = document.createElement('i'); i.style.cssText = '--tp:' + l[0] + ';--a:' + l[1] + 'deg;--c:' + l[2] + ';--t:' + l[3] + 's;--dl:' + l[4] + 's'; sp.appendChild(i); });
  })();

  /* ---------- floating 3D cubes ---------- */
  var desk = window.innerWidth >= 900;
  var P = [ // x%, y%, size, variant, driftDur, spinDur, dx, dy
    [4,10,54,'dark',26,44,40,60],[86,6,40,'glass',30,56,-50,40],[90,36,64,'teal',34,48,-30,-50],
    [3,44,34,'grey',28,40,50,-30],[8,76,58,'glass',32,62,40,-60],[84,70,46,'dark',24,46,-40,50],
    [46,93,30,'teal',36,52,60,-40],[70,22,26,'grey',29,42,-30,40],[22,28,24,'glass',31,50,40,30],
    [76,90,36,'glass',27,58,-50,-40],[30,62,22,'dark',33,38,30,-50],[60,52,28,'glass',35,54,-40,30]
  ];
  var bg = $('#bg'), k = desk ? 1.7 : 1;
  P.forEach(function(p, i){
    var c = document.createElement('div'); c.className = 'fc v-' + p[3];
    c.style.cssText = 'left:' + p[0] + '%;top:' + p[1] + '%;--s:' + Math.round(p[2]*k) + 'px;--dd:' + p[4] + 's;--sd:' + p[5] + 's;--dl:' + (-i*3.1) + 's;--dx:' + Math.round(p[6]*k) + 'px;--dy:' + Math.round(p[7]*k) + 'px';
    var s = document.createElement('div'); s.className = 'spin';
    for (var f = 1; f <= 6; f++){ var e = document.createElement('i'); e.className = 'f f' + f; s.appendChild(e); }
    c.appendChild(s); bg.appendChild(c);
  });

  /* ---------- open sequence ---------- */
  var opened = false, hero = $('#hero'), art = $('#kvArt');
  function start(){
    document.body.classList.add('started');
    layout(); kick();
  }
  function scrollToLetter(){
    var t = $('#secInvite').getBoundingClientRect().top + window.pageYOffset - 24;
    window.scrollTo({ top: t, behavior: reduce ? 'auto' : 'smooth' });
  }
  /* Rubik 3D dùng cho màn "xoay tầng" */
  var LY = {}, stickers = [];
  (function(){
    var rb = $('#rubik'), seed = 11, PAL = ['g','g','g','y','y','r','r','w','w','t'];
    ['top','mid','bot'].forEach(function(n){ var d = document.createElement('div'); d.className = 'ly'; rb.appendChild(d); LY[n] = d; });
    for (var y = -1; y <= 1; y++) for (var x = -1; x <= 1; x++) for (var z = -1; z <= 1; z++){
      var c = document.createElement('div'); c.className = 'cubie';
      c.style.transform = 'translate3d(calc(var(--u) * ' + (1 + x) + '), calc(var(--u) * ' + (1 + y) + '), calc(var(--u) * ' + z + '))';
      var out = [z === 1, z === -1, x === 1, x === -1, y === -1, y === 1];
      for (var f = 0; f < 6; f++){ var e = document.createElement('i');
        if (out[f]) { seed = (seed * 9301 + 49297) % 233280; e.className = 's k-' + PAL[seed % PAL.length]; stickers.push(e); }
        c.appendChild(e); }
      LY[y === -1 ? 'top' : y === 1 ? 'bot' : 'mid'].appendChild(c);
    }
  })();
  function placeTwist(){
    // tâm khối Rubik trong ảnh gốc 941x1100 ở (50%, 33%); ảnh hiển thị object-fit:cover, object-position 50% 30%
    var W = art.clientWidth, H = art.clientHeight, sc = Math.max(W / 941, H / 1100);
    var iw = 941 * sc, ih = 1100 * sc, ox = (W - iw) * 0.5, oy = (H - ih) * 0.30;
    var cx = ox + iw * 0.50, cy = oy + ih * 0.33, cube = Math.min(iw * 0.36, W * 0.5);
    art.style.setProperty('--cx', cx + 'px'); art.style.setProperty('--cy', cy + 'px');
    art.style.setProperty('--tu', Math.round(cube / 3) + 'px'); art.style.setProperty('--vw', Math.round(iw * 0.86) + 'px');
  }
  function twist(done){
    placeTwist();
    var rb = $('#rubik'), T = 430, G = 70, anims = [];
    art.classList.remove('flash'); void art.offsetWidth; art.classList.add('flash', 'twisting');
    var spin = rb.animate([{ transform: 'rotateX(-26deg) rotateY(38deg) rotateZ(-9deg)' },
                           { transform: 'rotateX(-18deg) rotateY(218deg) rotateZ(6deg)' },
                           { transform: 'rotateX(-26deg) rotateY(398deg) rotateZ(-9deg)' }],
                          { duration: 2900, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
    anims.push(spin);
    var seq = [['top', 90], ['bot', -90], ['mid', 90], ['top', 180], ['bot', 0], ['mid', 0], ['top', 0]], ang = { top: 0, mid: 0, bot: 0 };
    seq.forEach(function(st, i){
      setTimeout(function(){
        var a0 = ang[st[0]]; ang[st[0]] = st[1];
        anims.push(LY[st[0]].animate([{ transform: 'rotateY(' + a0 + 'deg)' }, { transform: 'rotateY(' + st[1] + 'deg)' }],
                                     { duration: T, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' }));
      }, 260 + i * (T * 0.62 + G));
    });
    var fl = setInterval(function(){
      for (var n = 0; n < 4; n++){ var e = stickers[Math.floor(Math.random() * stickers.length)]; e.classList.add('on');
        (function(x){ setTimeout(function(){ x.classList.remove('on'); }, 300 + Math.random() * 400); })(e); }
    }, 120);
    setTimeout(function(){
      clearInterval(fl);
      art.classList.remove('flash'); void art.offsetWidth; art.classList.add('flash');
      art.classList.remove('twisting');
      setTimeout(function(){ anims.forEach(function(a){ try { a.cancel(); } catch (e) {} }); art.classList.remove('flash'); }, 700);
      done();
    }, 3100);
  }
  function openInvite(){
    if (opened) return; opened = true;
    document.body.classList.add('opened');
    document.body.classList.remove('locked');
    kick();
    if (reduce || !art || !art.animate) { scrollToLetter(); return; }
    twist(function(){ setTimeout(scrollToLetter, 250); });
  }
  $('#btnOpen').addEventListener('click', openInvite);
  // khách cố cuộn khi chưa bấm: mở luôn
  window.addEventListener('wheel', function(e){ if (!opened && e.deltaY > 0) openInvite(); }, { passive: true });
  var ty0 = null;
  window.addEventListener('touchstart', function(e){ ty0 = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function(e){ if (!opened && ty0 !== null && ty0 - e.touches[0].clientY > 30) openInvite(); }, { passive: true });
  window.addEventListener('keydown', function(e){ if (!opened && (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') && document.activeElement === document.body) openInvite(); });
  window.addEventListener('resize', function(){ if (art) placeTwist(); });

  /* ---------- red thread ---------- */
  var card = $('#card'), svg = $('#thread'), path = $('#threadPath'), dotsG = $('#threadDots');
  var segs = [], total = 0, dots = [], cur = 0, raf = 0;
  var NS = 'http://www.w3.org/2000/svg';
  function rel(el){ var a = el.getBoundingClientRect(), c = card.getBoundingClientRect();
    return {l:a.left-c.left, t:a.top-c.top, r:a.right-c.left, b:a.bottom-c.top, w:a.width, h:a.height}; }

  function layout(){
    var W = card.clientWidth, H = card.scrollHeight, M = W >= 500 ? 20 : 13;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px';
    // hero entry line (left -> dot before YEAR)
    var hero = $('#hero'), hr = rel(hero), y = rel($('#tYear')), e = rel($('#tEnd'));
    var hl = $('#heroLine'); hl.setAttribute('viewBox', '0 0 ' + W + ' ' + hr.h);
    // chỉ vàng dừng trước chữ, không cắt qua tiêu đề (chữ nghiêng lấn trái nên chừa thêm 0.12em)
    var fs = parseFloat(getComputedStyle($('#tYear')).fontSize) || 60;
    var dX = Math.min(y.l, e.l) - fs * 0.12 - 14, dY = y.t + y.h * 0.5;
    hl.style.display = dX < 14 ? 'none' : '';
    $('#heroPath').setAttribute('d', 'M0 ' + dY + ' L' + dX + ' ' + dY);
    var hd = $('#heroDot'); hd.setAttribute('cx', dX); hd.setAttribute('cy', dY);
    // main thread
    var pts = [], nodes = [];
    var gy = hr.b - 4, sx = W * 0.5;
    pts.push([sx, gy]); var n1 = [W * 0.8, gy]; pts.push(n1); nodes.push(n1);
    var side = 'right', X = function(s){ return s === 'left' ? M : W - M; };
    pts.push([X(side), gy + (W - M - n1[0]) * 0.58]);
    var hs = card.querySelectorAll('[data-node]');
    Array.prototype.forEach.call(hs, function(h){
      var sec = h.closest('.sec'), sr = rel(sec), r = rel(h);
      var ns = sec.getAttribute('data-side') || 'center';
      var ny = r.t + r.h / 2;
      if (ns !== side){ pts.push([X(side), sr.t + 8]); pts.push([X(ns), sr.t + 50]); side = ns; }
      var p = [X(side), ny]; pts.push(p); nodes.push(p);
    });
    // knot anchor: end thread at left of knot
    var kn = rel($('#knot'));
    var ky = kn.t + kn.h * 30 / 46, kx = kn.l + kn.w * 4 / 260;
    pts.push([X(side), ky]); pts.push([kx, ky]);
    // segments
    segs = []; total = 0; var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length; i++){
      var a = pts[i-1], b = pts[i], L = Math.hypot(b[0]-a[0], b[1]-a[1]);
      segs.push({a:a, b:b, len:L, start:total}); total += L; d += ' L' + b[0] + ' ' + b[1];
    }
    path.setAttribute('d', d);
    path.style.strokeDasharray = total; path.style.strokeDashoffset = total - cur;
    // dots
    dotsG.textContent = ''; dots = [];
    nodes.forEach(function(n){
      var Ln = lenAtPoint(n);
      var h = document.createElementNS(NS, 'circle'); h.setAttribute('class','halo'); h.setAttribute('cx', n[0]); h.setAttribute('cy', n[1]); h.setAttribute('r', 4.5);
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', n[0]); c.setAttribute('cy', n[1]); c.setAttribute('r', 4.5);
      dotsG.appendChild(h); dotsG.appendChild(c); dots.push({len: Ln, el: c, halo: h});
    });
    if (reduce){ cur = total; path.style.strokeDashoffset = 0; dots.forEach(function(o){ o.el.classList.add('on'); }); }
  }
  function lenAtPoint(p){
    for (var i = 0; i < segs.length; i++){ var s = segs[i]; if (s.b[0] === p[0] && s.b[1] === p[1]) return s.start + s.len; }
    return 0;
  }
  function lenAtY(y){
    var L = 0;
    for (var i = 0; i < segs.length; i++){
      var s = segs[i], y1 = s.a[1], y2 = s.b[1];
      if (y >= Math.max(y1, y2)) { L = s.start + s.len; continue; }
      if (y > y1 && y2 > y1) { L = s.start + s.len * (y - y1) / (y2 - y1); }
      break;
    }
    return L;
  }
  function targetLen(){
    if (!document.body.classList.contains('started')) return 0;
    var top = card.getBoundingClientRect().top;
    return lenAtY(window.innerHeight * 0.8 - top);
  }
  function frame(){
    raf = 0;
    var t = targetLen(), diff = t - cur;
    cur = Math.abs(diff) < 0.5 ? t : cur + diff * 0.07;
    path.style.strokeDashoffset = total - cur;
    dots.forEach(function(o){
      var on = cur >= o.len - 1;
      if (on && !o.el.classList.contains('on')) { o.el.classList.add('on'); o.halo.classList.add('on'); }
      else if (!on && o.el.classList.contains('on')) { o.el.classList.remove('on'); o.halo.classList.remove('on'); }
    });
    if (cur !== t) raf = requestAnimationFrame(frame);
  }
  function kick(){ if (reduce) return; if (!raf) raf = requestAnimationFrame(frame); }
  window.addEventListener('scroll', kick, {passive:true});
  var rT; window.addEventListener('resize', function(){ clearTimeout(rT); rT = setTimeout(function(){ layout(); kick(); }, 120); });
  start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ layout(); kick(); });
  window.addEventListener('load', function(){ layout(); kick(); });

  /* ---------- scroll reveals ---------- */
  var rvs = document.querySelectorAll('.rv, #assemble, #knot');
  if ('IntersectionObserver' in window && !reduce){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -12% 0px', threshold:0.1});
    Array.prototype.forEach.call(rvs, function(el){ io.observe(el); });
  } else {
    Array.prototype.forEach.call(rvs, function(el){ el.classList.add('in'); });
  }

  /* ---------- countdown ---------- */
  var cdEls = [$('#cdD'), $('#cdH'), $('#cdM'), $('#cdS')], prev = [];
  $('#cdNote').textContent = 'Tính đến giờ đón khách ' + startHM + ', Thứ Bảy 16/01/2027 (giờ Hà Nội).';
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function tick(){
    var ms = target - Date.now();
    if (ms <= 0){
      cdEls.forEach(function(e){ e.textContent = '00'; });
      $('#cdNote').textContent = Date.now() < new Date('2027-01-16T' + endHM + ':00+07:00').getTime()
        ? 'Year End Party 2026 đang diễn ra – hẹn gặp bạn tại Phòng Đại Yến!' : 'Cảm ơn bạn đã cùng Minh Anh khép lại năm 2026.';
      return false;
    }
    var s = Math.floor(ms / 1000), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    v.forEach(function(n, i){
      var t = i === 0 ? String(n) : pad(n);
      if (prev[i] !== t){ cdEls[i].textContent = t; if (prev[i] !== undefined && !reduce){ cdEls[i].classList.remove('tick'); void cdEls[i].offsetWidth; cdEls[i].classList.add('tick'); } prev[i] = t; }
    });
    return true;
  }
  if (tick()) { var cdI = setInterval(function(){ if (!tick()) clearInterval(cdI); }, 1000); }

  /* ---------- RSVP: Google Apps Script web app -> Google Sheet ---------- */
  (function(){
    var yes = $('#btnRsvp'), no = $('#btnDecline'), note = $('#rsvpNote'), busy = false;
    var C = G.contact || {}, cName = str(C.name), cPhone = str(C.phone);
    var ready = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(str(G.api)) && /^[A-HJ-NP-Z2-9]{6}$/.test(str(G.code));
    var help = cPhone ? ' hoặc gọi BTC: ' + (cName ? cName + ' – ' : '') + cPhone : ' hoặc liên hệ Ban Tổ chức';

    function say(msg, err){
      note.textContent = msg; note.classList.toggle('err', !!err);
      note.classList.remove('flash'); void note.offsetWidth; note.classList.add('flash');
    }
    function mark(st){
      yes.classList.toggle('selected', st === 'yes');
      no.classList.toggle('selected', st === 'no');
      yes.setAttribute('aria-pressed', st === 'yes' ? 'true' : 'false');
      no.setAttribute('aria-pressed', st === 'no' ? 'true' : 'false');
    }
    function show(st, time){
      mark(st);
      var at = time ? ' (lúc ' + time + ')' : '';
      if (st === 'yes') say('✓ Cảm ơn ' + xung + ' đã xác nhận tham dự' + at + '. Hẹn gặp ' + xung + ' tại Phòng Đại Yến!');
      else if (st === 'no') say('Đã ghi nhận ' + xung + ' không thể tham dự' + at + '. Nếu kế hoạch thay đổi, ' + xung + ' có thể chọn lại bất cứ lúc nào.');
      else say(str(G.deadline) ? 'Vui lòng phản hồi trước ngày ' + str(G.deadline) + '.' : 'Vui lòng cho Ban Tổ chức biết ' + xung + ' có tham dự không.');
    }
    function call(payload){
      // text/plain body = "simple" request: no CORS preflight, which Apps Script cannot answer.
      return fetch(G.api, { method: 'POST', body: JSON.stringify(payload) })
        .then(function(r){ if (!r.ok) throw new Error('http_' + r.status); return r.json(); })
        .then(function(d){ if (!d || !d.ok) throw new Error((d && d.error) || 'bad_response'); return d; });
    }
    function lock(on){ busy = on; yes.disabled = no.disabled = on; }
    function send(answer){
      if (busy) return;
      lock(true); say('Đang gửi…');
      call({ action: 'rsvp', code: G.code, answer: answer })
        .then(function(d){ show(d.status, d.time); })
        .catch(function(e){
          say(String(e && e.message) === 'not_found'
            ? 'Thư mời này không còn hiệu lực. Vui lòng liên hệ Ban Tổ chức' + (cPhone ? ': ' + cPhone : '') + '.'
            : 'Chưa gửi được. Vui lòng thử lại sau ít phút' + help + '.', true);
        })
        .then(function(){ lock(false); });
    }

    if (loai === 'noibo') {
      yes.addEventListener('click', function(){
        mark('yes'); say('Cảm ơn Anh/Chị, hẹn gặp tại sự kiện!');
      });
      no.addEventListener('click', function(){
        mark('no'); say('Cảm ơn Anh/Chị. Hẹn gặp tại những dịp tiếp theo của Minh Anh Group!');
      });
      return;
    }
    if (!ready) {
      lock(true);
      say('Bản xem trước – nút xác nhận chỉ hoạt động trên đường link thư mời chính thức.');
      return;
    }
    yes.addEventListener('click', function(){ send('yes'); });
    no.addEventListener('click', function(){ send('no'); });
    show(null);
    lock(true);
    call({ action: 'status', code: G.code })
      .then(function(d){ if (d.status) show(d.status, d.time); })
      .catch(function(){ /* keep the default prompt; buttons still work */ })
      .then(function(){ lock(false); });
  })();

  /* ---------- Google Calendar link ---------- */
  function calLink(){
    var hm = function(t){ return t.replace(':','') + '00'; };
    var desc = 'Year End Party 2026 – Minh Anh Group\nKhách mời: ' + ten + '\n' +
      sched.map(function(r){ return r[0] + ' – ' + r[1]; }).join('\n') +
      '\nDress code: ' + ($('#secDress .dress-txt').textContent || '');
    var q = 'action=TEMPLATE' +
      '&text=' + encodeURIComponent('Year End Party 2026 – Minh Anh Group') +
      '&dates=20270116T' + hm(startHM) + '/20270116T' + hm(endHM) +
      '&ctz=Asia/Ho_Chi_Minh' +
      '&details=' + encodeURIComponent(desc) +
      '&location=' + encodeURIComponent('Phòng Đại Yến – Trung tâm Hội nghị Quốc gia, Hà Nội');
    $('#btnIcs').setAttribute('href', 'https://calendar.google.com/calendar/render?' + q);
  }
  calLink();


})();
