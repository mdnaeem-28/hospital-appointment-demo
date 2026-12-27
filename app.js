
(function () {
  'use strict';
  var DATA = window.DATA;
  var LIVE = !!window.APP_LIVE; 
  var KEY = LIVE ? 'hospital-live-v1' : 'hospital-demo-v2';
  var TEST = /[?&]test\b/.test(location.search);


  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(s) { return String(s).replace(/[0-9]/g, function (d) { return BN.charAt(+d); }); }
  function en(s) { return String(s).replace(/[০-৯]/g, function (d) { return String(BN.indexOf(d)); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ic(name, small) { return '<i class="icon-' + name + (small ? ' ic-small' : '') + '" aria-hidden="true"></i>'; }
  var MON = DATA.MON, WD = DATA.WD, parseD = DATA.parseD, dfull = DATA.dfull, dwhen = DATA.dwhen;
  var WDS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহস্পতি', 'শুক্র', 'শনি'];
  var ORD = ['', '১ম', '২য়', '৩য়', '৪র্থ', '৫ম', '৬ষ্ঠ'];
  function dow(s) { return parseD(s).getUTCDay(); }
  function dday(s) { var d = parseD(s); return bn(d.getUTCDate()); }
  function tm(min) { var h = Math.floor(min / 60), m = min % 60; var hh = h > 12 ? h - 12 : h || 12; return bn(hh + ':' + (m < 10 ? '0' : '') + m); }
  function rng(start) { return tm(start) + ' থেকে ' + tm(start + DATA.windowLen); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function dept(id) { return DATA.depts.filter(function (d) { return d.id === id; })[0]; }
  function hosp(id) { return DATA.hospitals.filter(function (h) { return h.id === id; })[0]; }

  function photo(file, alt, icon, cls) { return '<span class="photo ' + cls + '">' + ic(icon) + '<img src="img/' + file + '" alt="' + alt + '"></span>'; }
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.closest('.photo')) return;
    img.parentNode.setAttribute('role', 'img'); img.parentNode.setAttribute('aria-label', img.alt); img.remove();
  }, true);


  var S;
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); if (o && o.v === DATA.seed().v) return o; } } catch (e) {  }
    return DATA.seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {  } }
  S = load();
  function patient(id) { return S.patients.filter(function (p) { return p.id === id; })[0]; }
  function booking(id) { return S.bookings.filter(function (b) { return b.id === id; })[0]; }
  function active() { return patient(S.activePatient) || S.patients[0]; }
  function notify(n) { S.notifications.unshift({ id: 'n' + (S.nextNotif++), title: n.title, body: n.body, day: DATA.TODAY, time: n.time || '', read: false, icon: n.icon || 'bell', to: n.to || '#/home', kind: n.kind || 'info' }); }
  function unread() { return S.notifications.filter(function (n) { return !n.read; }).length; }
  var UPCOMING = ['confirmed', 'cash_due', 'arrived', 'called', 'missed', 'closed'];
  function myBookings(pid, group) {
    return S.bookings.filter(function (b) {
      if (pid && b.patient !== pid) return false;
      if (group === 'upcoming') return UPCOMING.indexOf(b.status) >= 0;
      if (group === 'done') return b.status === 'done';
      if (group === 'cancelled') return b.status === 'cancelled';
      return true;
    }).sort(function (a, b) { return (a.date + pad(a.start)) < (b.date + pad(b.start)) ? (group === 'upcoming' ? -1 : 1) : (group === 'upcoming' ? 1 : -1); });
  }
  function pad(n) { return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }
  function secs(kind) { return DATA[kind] / (S.demo.fast ? (kind === 'HOLD_SECONDS' ? 20 : 40) : 1); }

  function rec(id) { return (S.records && S.records[id]) || DATA.records[id]; }

  function reports() { return DATA.reports.concat(S.reports || []); }
  function cares(pid) { return S.bookings.filter(function (b) { return b.status === 'done' && b.care && (!pid || b.patient === pid) && patient(b.patient); }); }

  function syncClock() {
    if (!LIVE) return;
    var t = new Date(Date.now() + (S.skew || 0) + 6 * 3600000), day = t.toISOString().slice(0, 10);
    S.nowMin = t.getUTCHours() * 60 + t.getUTCMinutes();
    if (day !== DATA.TODAY) DATA.setToday(day);
    S.bookings.forEach(function (b) {
      if ((b.status === 'confirmed' || b.status === 'cash_due') && b.date < day) {
        b.status = 'cancelled'; b.reason = 'আসার সময় পেরিয়ে গেছে';
        notify({ title: 'আসার সময় পেরিয়ে গেছে', body: dept(b.dept).name + ' বিভাগ, ' + dfull(b.date) + '। নতুন অ্যাপয়েন্টমেন্ট নিন।', icon: 'calendar-x', to: '#/appt/' + b.id, kind: 'warning' });
      }
    });
  }
  function jumpTo(date, min) { S.skew = Math.max(S.skew || 0, parseD(date).getTime() - 6 * 3600000 + min * 60000 - Date.now()); syncClock(); save(); }


  var H = {}; 
  var UI = { f: {}, err: {}, layer: null, tab: 'upcoming', q: '', calMonth: null, shown: false };
  var ORD5 = ['প্রথম', 'দ্বিতীয়', 'তৃতীয়', 'চতুর্থ', 'পঞ্চম'];
  var curHash = '';
  var depth = 0;
  var rid = 0;
  var idleWaiters = [];
  var isIdle = true;
  function markIdle() { isIdle = true; var w = idleWaiters; idleWaiters = []; w.forEach(function (f) { f(); }); }


  function badge(kind, icon, text) { return '<span class="badge' + (kind ? ' is-' + kind : '') + '">' + ic(icon, true) + esc(text) + '</span>'; }
  function btn(label, act, o) {
    o = o || {};
    var cls = 'btn ' + (o.kind === 'secondary' ? 'btn-secondary' : o.kind === 'tertiary' ? 'btn-tertiary' : 'btn-primary') + (o.destructive ? ' btn-destructive' : '') + (o.size === 'medium' ? '' : ' btn-large') + (o.block === false ? '' : ' btn-block') + (o.extra ? ' ' + o.extra : '');
    var attrs = ' data-act="' + act + '"' + (o.data || '') + (o.unavailable ? ' aria-describedby="' + o.unavailable + '"' : '') + (o.notReady ? ' aria-disabled="true"' : '');
    return '<button type="button" class="' + cls + '"' + attrs + (o.id ? ' id="' + o.id + '"' : '') + '>' + (o.icon ? ic(o.icon) : '') + '<span class="lbl">' + esc(label) + '</span><span class="busy" aria-hidden="true"><span class="spin"></span>অপেক্ষা করুন</span></button>';
  }
  function reasonLine(id, text) { return '<div class="reason" id="' + id + '" role="status"' + (text ? '' : ' hidden') + '>' + ic('circle-alert', true) + '<span>' + esc(text || '') + '</span></div>'; }
  function noteBox(kind, icon, html) { return '<div class="note is-' + kind + '">' + ic(icon, true) + '<div class="grow">' + html + '</div></div>'; }
  function topDetail(title, fallback, opt) {
    return '<div class="topbar"><button type="button" class="iconbtn btn-back" data-act="back" data-fallback="' + fallback + '" aria-label="পেছনে">' + ic('arrow-left') + '</button><div class="title">' + esc(title) + '</div><div class="slot-r"><button type="button" class="iconbtn" data-act="open-help" aria-label="সাহায্য">' + ic('circle-help') + '</button></div></div>';
  }

  function profTodo() {
    if (!LIVE) return [];
    return (patient('p1') ? [] : ['নাম', 'বয়স']).concat(S.session.loggedIn ? [] : ['মোবাইল নম্বর']);
  }
  function profCard() {
    var t = profTodo(); if (!t.length) return '';
    return '<a class="listcard is-outlined is-item prof-todo" href="' + (patient('p1') ? '#/verify' : '#/me') + '">' + meAvatar() + '<span class="grow"><span class="t-small t-strong blk">আপনার মেডিকেল প্রোফাইল সম্পন্ন করুন</span><span class="t-tiny t-weak blk">বাকি আছে: ' + t.join(', ') + '</span></span>' + chev() + '</a>';
  }
  function meAvatar() {
    var me = patient('p1'), todo = profTodo().length > 0;
    return '<span class="avatar' + (todo ? ' is-todo' : '') + '" aria-hidden="true">' + (me ? esc(me.short) : ic('user')) + (todo ? '<span class="todo-mark">!</span>' : '') + '</span>';
  }
  function areaSet() { return !LIVE || !!areaOf(S.area); }

  function hospKnown() { return areaSet() || !!S.myHospital || !!S.hospChosen; }
  function topHome() {
    var n = unread();
    var me = patient('p1') || { name: 'প্রোফাইল' }, areaName = areaSet() ? myArea().name : 'জেলা বাছুন';
    return '<div class="topbar is-home"><button type="button" class="whoami" data-act="nav" data-to="#/settings" aria-label="প্রোফাইল ও সেটিংস, ' + esc(me.name) + (profTodo().length ? ', সম্পন্ন হয়নি' : '') + '">' + meAvatar() + '</button><span class="grow whoami-text"><span class="t-small t-strong blk">' + esc(me.name) + '</span></span><button type="button" class="loc-chip" data-act="nav" data-to="#/location" aria-label="আপনার জেলা: ' + areaName + '। বদলাতে চাপুন">' + ic('map-pin', true) + '<span class="nm">' + areaName + '</span>' + ic('chevron-down', true) + '</button><button type="button" class="iconbtn" data-act="nav" data-to="#/notifications" aria-label="বিজ্ঞপ্তি' + (n ? ', ' + bn(n) + 'টি নতুন' : '') + '">' + ic('bell') + (n ? '<span class="count-badge" aria-hidden="true">' + bn(n) + '</span>' : '') + '</button></div>';
  }
  function steps(n, name) {
    var segs = '';
    for (var i = 1; i <= 5; i++) segs += '<span class="seg' + (i < n ? ' is-done' : i === n ? ' is-current' : '') + '"></span>';
    var txt = '৫ ধাপের ' + ORD[n] + ' ধাপ';
    return '<div class="steps"><div class="bar" role="progressbar" aria-valuemin="1" aria-valuemax="5" aria-valuenow="' + n + '" aria-valuetext="' + txt + '">' + segs + '</div><div class="of">' + txt + '</div><div class="nm">' + esc(name) + '</div></div>';
  }
  var NAV = [['home', '#/home', 'house', 'হোম'], ['emergency', '#/emergency', 'siren', 'জরুরি'], ['appts', '#/appts', 'calendar-check', 'অ্যাপয়েন্ট<wbr>মেন্ট'], ['opd', '#/opd', 'stethoscope', 'বহির্বিভাগ'], ['family', '#/family', 'users', 'পরিবার']];
  function bottomNav(tab) {
    return '<nav class="bottomnav" aria-label="প্রধান মেনু">' + NAV.map(function (n) {
      var on = n[0] === tab;
      return '<a class="navitem' + (on ? ' is-active' : '') + '" href="' + n[1] + '"' + (on ? ' aria-current="page"' : '') + '><span class="pill">' + ic(n[2]) + '</span><span class="lbl">' + n[3] + '</span></a>';
    }).join('') + '</nav>';
  }
  function homeBtn(kind) { return btn('হোমে যান', 'nav', { kind: kind || 'tertiary', data: ' data-to="#/home"' }); }
  function actionbar(inner) { return '<div class="actionbar">' + inner + '</div>'; }
  function skeleton() {
    var card = '<div class="skelcard"><div class="hrow"><span class="skel is-round" style="width:48px;height:48px"></span><div class="grow stack-8"><span class="skel" style="height:20px;width:70%"></span><span class="skel" style="height:16px;width:45%"></span></div></div><span class="skel" style="height:16px;width:90%"></span><span class="skel" style="height:16px;width:60%"></span></div>';
    return '<div class="pg-tight" aria-busy="true" role="status" aria-label="লোড হচ্ছে">' + card + card + card + '</div>';
  }
  function emptyState(icon, title, text, action) {
    return '<div class="empty"><span class="disc">' + ic(icon) + '</span><div class="t-h3">' + esc(title) + '</div>' + (text ? '<div class="t-weak">' + esc(text) + '</div>' : '') + (action || '') + '</div>';
  }
  function patientName(id) { var p = patient(id); return p ? p.name : ''; }
  function statusBadge(b) {
    if (b.status === 'done' && b.care) return b.care === 'tests' ? badge('warning', 'test-tube', 'পরীক্ষা বাকি') : badge('warning', 'file-text', 'রিপোর্ট দেখানো বাকি');
    var m = { confirmed: ['success', 'circle-check', 'নিশ্চিত'], cash_due: ['warning', 'banknote', 'টাকা জমা বাকি'], arrived: ['info', 'radio', 'পৌঁছেছেন'], called: ['warning', 'bell-ring', 'ডাক এসেছে'], missed: ['error', 'circle-x', 'ডাকে সাড়া মেলেনি'], closed: ['error', 'door-closed', 'বিভাগ বন্ধ'], done: ['success', 'badge-check', 'দেখা হয়েছে'], cancelled: ['', 'ban', 'বাতিল'] }[b.status];
    return badge(m[0], m[1], m[2]);
  }


  function paintLayer() {
    var host = $('#layer');
    if (!UI.layer) { host.innerHTML = ''; return; }
    var L = UI.layer;
    host.innerHTML = '<div class="layer' + (L.type === 'dialog' ? ' is-dialog' : '') + '"><button type="button" class="scrim" data-act="close-layer" aria-label="বন্ধ করুন" tabindex="-1"></button>' + L.html + '</div>';
    var first = $('#layer .sheet button, #layer .sheet input, #layer .dialog button, #layer .sheet summary');
    if (first && !TEST) { try { first.focus({ preventScroll: true }); } catch (e) {  } }
    if (L.after) L.after();
  }
  function sheet(title, inner, after) {
    UI.layer = { type: 'sheet', after: after, html: '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="lt"><div class="grabber"></div><div class="sheet-head"><div class="t t-h3" id="lt">' + esc(title) + '</div><button type="button" class="iconbtn" data-act="close-layer" aria-label="বন্ধ করুন">' + ic('x') + '</button></div>' + inner + '</div>' };
    paintLayer();
  }
  function dialog(title, inner, o) {
    o = o || {};
    UI.layer = { type: 'dialog', after: o.after, html: '<div class="dialog' + (o.center ? ' is-center' : '') + '" role="alertdialog" aria-modal="true" aria-labelledby="lt">' + (o.disc || '') + '<div class="t-h3" id="lt">' + esc(title) + '</div>' + inner + '</div>' };
    paintLayer();
  }
  function closeLayer() { UI.layer = null; paintLayer(); }

  function micBtn(forId) { return '<button type="button" class="mic" data-act="mic" data-for="' + forId + '" aria-label="মুখে বলুন" aria-pressed="false">' + ic('mic') + '</button>'; }
  var micRec = null;
  H.mic = function (b) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var el = document.getElementById(b.getAttribute('data-for'));
    if (!el) return;
    if (micRec) { micRec.stop(); return; }
    if (!SR) { toast('এই ফোনে মুখে বলে লেখা চালু নেই। লিখে দিন।', { type: 'info' }); return; }
    var r = new SR(); micRec = r;
    r.lang = 'bn-BD'; r.interimResults = false; r.maxAlternatives = 1;
    var done = function () { micRec = null; b.classList.remove('is-listening'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'মুখে বলুন'); };
    r.onresult = function (e) {
      var said = e.results[0][0].transcript.trim(); if (!said) return;
      var box = document.getElementById(b.getAttribute('data-for')) || el;
      box.value = el.tagName === 'TEXTAREA' && box.value ? box.value.replace(/\s*$/, ' ') + said : said;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    };
    r.onerror = function (e) { done(); toast(e.error === 'not-allowed' ? 'মাইক ব্যবহারের অনুমতি দেওয়া হয়নি।' : 'কথা বোঝা যায়নি। আবার বলুন।', { type: 'warning' }); };
    r.onend = done;
    b.classList.add('is-listening'); b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', 'শোনা হচ্ছে, থামাতে চাপুন');
    r.start();
  };
  var toastTimers = [];
  function toast(msg, o) {
    o = o || {};
    var type = o.type || 'success';
    var icon = { success: 'circle-check', error: 'circle-x', warning: 'triangle-alert', info: 'info' }[type];
    var host = $('#toasts');
    var el = document.createElement('div');
    el.className = 'toast is-' + type;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = ic(icon) + '<div class="msg">' + esc(msg) + '</div><div class="acts">' + (o.action ? '<button type="button" class="act" data-act="' + o.action.act + '"' + (o.action.data || '') + '>' + esc(o.action.label) + '</button>' : '') + '<button type="button" class="x" data-act="close-toast" aria-label="বন্ধ করুন">' + ic('x') + '</button></div>';
    host.appendChild(el);
    var t = setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, o.ms || 5000);
    toastTimers.push(t);
    positionToasts();
  }
  function positionToasts() { var f = $('#foot'); $('#toasts').style.bottom = ((f ? f.offsetHeight : 0) + 12) + 'px'; }


  var ROUTES = [];
  function route(re, fn) { ROUTES.push([re, fn]); }
  function matchRoute(h) {
    for (var i = 0; i < ROUTES.length; i++) { var m = ROUTES[i][0].exec(h); if (m) return { fn: ROUTES[i][1], p: m.slice(1) }; }
    return null;
  }
  function go(h) {
    if (h === location.hash) { render(); return; }
    depth++; history.pushState({ d: depth }, '', h); render();
  }
  function replace(h) { history.replaceState({ d: depth }, '', h); render(); }
  function back(fallback) { if (depth > 0) history.back(); else replace(fallback || '#/home'); }
  function guardHash(h) {
    if (LIVE) { 
      if (h === '' || h === '#' || h === '#/login') return '#/home';
      if (h === '#/me' && patient('p1')) return S.session.loggedIn ? '#/settings' : '#/verify';
      if (h === '#/verify' && S.session.loggedIn) return '#/home';
      return h;
    }
    if (h === '#/me' || h === '#/verify') return '#/home';
    if (!S.session.loggedIn && h !== '#/login') return '#/login';
    if (S.session.loggedIn && (h === '#/login' || h === '' || h === '#')) return '#/home';
    return h;
  }
  function render(opt) {
    opt = opt || {};
    syncClock();
    deliverDue();
    var h = guardHash(location.hash || '');
    if (h !== (location.hash || '')) { history.replaceState({ d: depth }, '', h); }
    curHash = h;
    var my = ++rid;
    isIdle = false;
    var m = matchRoute(h);
    var v;
    try { v = m ? m.fn.apply(null, m.p) : errorView('পাতাটি পাওয়া যায়নি', 'কোড ৪০৪'); }
    catch (e) { if (window.console) console.error(e); v = errorView('সমস্যাটি আমাদের দিক থেকে', 'কোড ৫০০'); }
    if (v.redirect) { replace(v.redirect); return; }
    stopSlides();
    var view = $('#view');
    var scroll = opt.keepScroll ? view.scrollTop : 0;
    view.classList.toggle('is-sunk', !!v.sunk);
    $('#top').innerHTML = v.top || '';
    $('#foot').innerHTML = v.foot || '';
    $('#net').innerHTML = S.offline ? '<div class="banner" role="status">' + ic('wifi-off') + '<span class="grow">ইন্টারনেট নেই। সংরক্ষিত তথ্য দেখানো হচ্ছে।</span></div>' : '';
    positionToasts();
    var finish = function () {
      if (my !== rid) return;
      view.innerHTML = '<div class="pg' + (v.tight ? '-tight' : '') + '">' + v.body + '</div>';
      view.scrollTop = scroll;
      if (v.after) v.after();
      positionToasts();
      tickTimers();
      paintLive();
      markIdle();
    };
    if (opt.skeleton === false || TEST && opt.skeleton === false) { finish(); }
    else { view.innerHTML = skeleton(); view.scrollTop = 0; setTimeout(finish, 300); }
  }
  function rerender() { render({ skeleton: false, keepScroll: true }); }
  function errorView(title, code) {
    return { top: topDetail('ত্রুটি', '#/home'), body: '<div class="empty"><span class="disc is-error">' + ic('circle-x') + '</span><div class="t-h3">' + esc(title) + '</div><div class="t-weak">আপনি কিছু ভুল করেননি। কিছুক্ষণ পরে আবার চেষ্টা করুন।</div><div class="t-tiny t-weak">' + esc(code) + '</div><div class="stack-8" style="width:100%">' + btn('আবার চেষ্টা করুন', 'nav', { data: ' data-to="#/home"' }) + btn('সাহায্য নিন', 'open-help', { kind: 'secondary' }) + '</div></div>', foot: '' };
  }
  function needNet() {
    if (S.offline) { go('#/offline'); return false; }
    return true;
  }


  function fmtT(sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return bn((m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s); }
  function tickTimers() {
    var now = Date.now();
    $$('[data-until]').forEach(function (el) {
      var left = (+el.getAttribute('data-until') - now) / 1000;
      el.textContent = fmtT(left);
      var host = el.closest('.banner');
      if (host && left < 60 && left > 0) host.classList.add('is-urgent');
      if (left <= 0 && !el.getAttribute('data-done')) { el.setAttribute('data-done', '1'); onExpire(el.getAttribute('data-kind')); }
    });
  }
  function onExpire(kind) {
    if (kind === 'hold') { rerender(); }
    if (kind === 'call') { var b = callingBooking(); if (b && b.status === 'called') { b.status = 'missed'; notify({ title: 'ডাকের সময় পেরিয়েছে', body: 'আপনি ১০ মিনিটের মধ্যে রুমে যাননি। পরের ফাঁকা ঘরে ডাক পাবেন।', icon: 'circle-x', to: '#/live/' + b.id, kind: 'warning' }); save(); rerender(); } }
    if (kind === 'otp') { rerender(); }
  }
  function callingBooking() { return S.bookings.filter(function (b) { return b.status === 'called'; })[0]; }
  function arrivedBooking(pid) { return S.bookings.filter(function (b) { return (b.status === 'arrived' || b.status === 'called' || b.status === 'missed') && (!pid || b.patient === pid); })[0]; }
  var qAcc = 0;
  function queueTick() {
    if (LIVE) {
      var m = S.bookings.filter(function (x) { return x.status === 'missed'; })[0];
      if (m && !callingBooking()) { if (++qAcc >= 10) { qAcc = 0; H['demo-reslot'](null, null, m); } return; }
    }
    var b = S.bookings.filter(function (x) { return x.status === 'arrived'; })[0];
    if (!b) return;
    qAcc++;
    if (qAcc < (S.demo.fast ? 3 : 8)) return;
    qAcc = 0; advanceQueue();
  }
  function advanceQueue() {
    var b = S.bookings.filter(function (x) { return x.status === 'arrived'; })[0];
    if (!b) return;
    S.queue.serving++; S.queue.updated = Date.now();
    var ahead = b.token - S.queue.serving - 1;
    if (ahead === 0) notify({ title: 'আপনি পরের জন', body: 'আপনার টোকেন ' + bn(b.token) + '। রুম ' + dept(b.dept).room + ' এর কাছে থাকুন।', icon: 'bell-ring', to: '#/live/' + b.id, kind: 'info' });
    if (S.queue.serving >= b.token) {
      b.status = 'called'; S.queue.calledAt = Date.now();
      notify({ title: 'আপনার পালা এসেছে', body: 'রুম ' + dept(b.dept).room + ' এ যান। ১০ মিনিটের মধ্যে না গেলে পরের জন ঢুকবেন।', icon: 'bell-ring', to: '#/live/' + b.id, kind: 'warning' });
      toast('আপনার ডাক এসেছে। রুম ' + dept(b.dept).room + ' এ যান।', { type: 'warning', ms: 6000 });
    }
    save();
    if (/^#\/(live|home|appt)/.test(curHash)) rerender(); else updateBell();
  }
  function updateBell() { if (/^#\/home/.test(curHash)) $('#top').innerHTML = topHome(); }


  var HOLIDAY_WHY = 'শুক্র ও শনিবার বহির্বিভাগ বন্ধ থাকে।';
  function deptClosed(d, date) { return !DATA.isOpenDay(date) || d.closedDates.indexOf(date) >= 0; }
  function inWindow(date) { return DATA.bookDays().indexOf(date) >= 0; }
  function seatsLeft(deptId, date, start) {
    var di = DATA.depts.map(function (d) { return d.id; }).indexOf(deptId);
    var n = Math.floor(parseD(date) / 86400000);
    var idx = DATA.windowStarts.indexOf(start);
    var left = (di * 7 + n * 5 + idx * 3 + (di * n) % 4) % 11;
    S.bookings.forEach(function (b) { if (b.dept === deptId && b.date === date && b.start === start && b.status !== 'cancelled' && b.status !== 'closed' && b.status !== 'done') left = Math.max(0, left - 1); });
    return Math.min(left, DATA.SEATS_PER_WINDOW);
  }
  var WHO_RESERVED = '৬৫ বছর বা বেশি বয়সী, গর্ভবতী ও প্রতিবন্ধী রোগী';
  function eligible(p) { return !!p && (p.age >= DATA.RESERVED_AGE || !!p.pregnant || !!p.disabled); }
  function windowWhy() { return bn(DATA.WINDOW_DAYS - 1) + ' দিন আগে পর্যন্ত বুকিং করা যায়।'; }
  function lastDay() { return DATA.openDay(DATA.WINDOW_DAYS - 1); }
  function bookDaysText() { var a = DATA.bookDays().filter(DATA.isOpenDay).map(dfull); var last = a.pop(); return a.join(', ') + ' ও ' + last; }

  function slotState(deptId, date, start, p) {
    if (date === DATA.TODAY && start + DATA.windowLen <= S.nowMin) return { s: 'past', left: 0 };
    var l = seatsLeft(deptId, date, start), r = DATA.RESERVED_PER_WINDOW;
    if (l === 0) return { s: 'full', left: 0 };
    if (eligible(p)) return { s: l <= r ? 'reserved-open' : l <= 3 ? 'few' : 'open', left: l };
    return l <= r ? { s: 'reserved', left: 0 } : { s: l - r <= 3 ? 'few' : 'open', left: l - r };
  }
  function dayOver(x) { return x === DATA.TODAY && DATA.windowStarts.every(function (s) { return s + DATA.windowLen <= S.nowMin; }); }
  function deptBadge(d) {
    if (deptClosed(d, DATA.TODAY)) return badge('error', 'door-closed', WD[dow(DATA.TODAY)] + ' বন্ধ');
    if (dayOver(DATA.TODAY)) return badge('', 'clock', WD[dow(DATA.TODAY)] + ' সময় শেষ');
    var total = 0; DATA.windowStarts.forEach(function (s) { if (slotState(d.id, DATA.TODAY, s).s !== 'past') total += seatsLeft(d.id, DATA.TODAY, s); });
    if (total === 0) return badge('error', 'ban', 'আসন নেই');
    return total <= 12 ? badge('warning', 'triangle-alert', 'আসন কম') : badge('success', 'circle-check', 'আসন আছে');
  }
  function nextOpenDate(d) { return DATA.bookDays().filter(function (x) { return !deptClosed(d, x) && !dayOver(x); })[0] || null; }


  function setReason(id, text) { var r = document.getElementById(id); if (!r) return; if (text) { r.querySelector('span').textContent = text; r.hidden = false; } else r.hidden = true; }
  function setAria(el, notReady) { if (!el) return; if (notReady) el.setAttribute('aria-disabled', 'true'); else el.removeAttribute('aria-disabled'); }
  function ahead(b) { return Math.max(0, b.token - S.queue.serving - 1); }
  function updatedText() { var d = (Date.now() - (S.queue.updated || Date.now())) / 1000; return d < 60 ? 'আপডেট এইমাত্র' : 'আপডেট ' + bn(Math.floor(d / 60)) + ' মিনিট আগে'; }
  function waitText(a) { return a === 0 ? 'আপনি পরের জন' : 'আনুমানিক ' + bn(a * 6) + ' থেকে ' + bn(a * 10) + ' মিনিট'; }
  function canPrint(b) { return b.date === DATA.TODAY && S.nowMin >= b.start - 60; }
  function printFrom(b) { return tm(b.start - 60); }
  function phoneField(id, label, hint, value, error) {
    return '<div class="field"><label class="field-label" for="' + id + '">' + label + '</label>' + (hint ? '<div class="field-hint">' + hint + '</div>' : '') + (error ? '<div class="field-error" id="' + id + '-e">' + ic('circle-alert', true) + '<span>' + esc(error) + '</span></div>' : '') + '<div class="input' + (error ? ' is-error' : '') + '"><span class="prefix">+৮৮</span><input id="' + id + '" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="০১৭১২ ৩৪৫৬৭৮" value="' + esc(value || '') + '" data-phone data-oninput="phone-input"' + (error ? ' aria-invalid="true" aria-describedby="' + id + '-e"' : '') + '></div></div>';
  }


  route(/^#\/(?:login|verify)$/, function () {
    var L = UI.f.login || (UI.f.login = { step: 'phone', phone: '', err: '', tries: 0, sentAt: 0, otpErr: '' });
    var top = '<div class="topbar"><span></span><div class="title">লগইন</div><div class="slot-r"><button type="button" class="iconbtn" data-act="open-help" aria-label="সাহায্য">' + ic('circle-help') + '</button></div></div>';
    var book = LIVE && inBook() ? steps(4, 'মোবাইল নম্বর') + holdBanner() : '';
    if (LIVE) top = topDetail('মোবাইল নম্বর', '#/home');
    if (L.step === 'phone') {
      var valid = PhoneInput.isValid(PhoneInput.normalize(L.phone));
      return {
        top: top, tab: null, after: function () { var i = $('#ph'); if (i) { PhoneInput.attach(i); if (L.phone) { i.value = L.phone; i.dispatchEvent(new Event('input')); } } },
        body: book + '<div class="stack-8"><h1 class="t-h2">মোবাইল নম্বর দিন</h1><p class="t-small t-weak">' + (LIVE ? 'এই নম্বরে একটি কোড যাবে। একবার যাচাই করলেই হবে, পরে আর লাগবে না।' : 'এই নম্বরে একটি কোড যাবে। কোড দিয়ে আপনি অ্যাপে ঢুকবেন।') + '</p></div>' +
          phoneField('ph', 'মোবাইল নম্বর <span class="field-tag">(দিতে হবে)</span>', 'বাংলাদেশের নম্বর লিখুন, যেমন ০১৭১২ ৩৪৫৬৭৮', '', L.err) +
          '<div class="stack-8">' + btn('কোড পাঠান', 'otp-send', { id: 'otp-send', unavailable: 'ph-r', notReady: !valid }) + reasonLine('ph-r', '') + '</div>' +
          (LIVE ? '' : noteBox('plain', 'info', '<strong>ডেমো:</strong> যেকোনো সঠিক নম্বর চলবে। কোড হবে ১২৩৪৫৬।') +
          '<button type="button" class="btn btn-tertiary" data-act="demo-phone">ডেমো নম্বর বসান</button>')
      };
    }
    var shown = bn(PhoneInput.mask(L.phone));
    var left = (L.sentAt + secs('OTP_WAIT') * 1000) - Date.now();
    var timer = left > 0
      ? '<div class="otp-timer" role="timer" aria-live="off">' + ic('clock', true) + '<span><span class="time" data-until="' + (L.sentAt + secs('OTP_WAIT') * 1000) + '" data-kind="otp">' + fmtT(left / 1000) + '</span> পরে আবার কোড পাঠাতে পারবেন</span></div>'
      : '<button type="button" class="btn btn-tertiary" data-act="otp-resend">কোড আবার পাঠান</button>';
    var cells = '', digits = (L.code || '');
    for (var i = 0; i < 6; i++) cells += '<span class="box' + (i === digits.length ? ' is-next' : '') + '" aria-hidden="true">' + (digits[i] ? bn(digits[i]) : '') + '</span>';
    return {
      top: top, tab: null,
      body: book + '<div class="stack-8"><h1 class="t-h2">কোড লিখুন</h1><p class="t-small t-weak">' + shown + ' নম্বরে কোড পাঠানো হয়েছে।</p></div>' +
        '<div class="field"><label class="field-label" for="otp">যাচাই কোড</label>' + (L.otpErr ? '<div class="field-error" id="otp-e">' + ic('circle-alert', true) + '<span>' + esc(L.otpErr) + '</span></div>' : '') +
        '<div class="otp' + (L.otpErr ? ' is-error' : '') + '"><input class="otp-input" id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="12" pattern="[0-9০-৯]*" value="' + digits + '" data-oninput="otp-input"' + (L.otpErr ? ' aria-invalid="true" aria-describedby="otp-e"' : '') + '>' + cells + '</div></div>' +
        timer +
        '<div class="stack-8">' + btn('যাচাই করুন', 'otp-verify', { id: 'otp-verify', unavailable: 'otp-r', notReady: digits.length < 6 }) + reasonLine('otp-r', '') + '</div>' +
        (LIVE ? '' : noteBox('plain', 'info', '<strong>ডেমো কোড:</strong> ১২৩৪৫৬')) +
        '<button type="button" class="btn btn-tertiary" data-act="login-change">নম্বর বদলান</button>'
    };
  });
  H['phone-input'] = function (el) {
    var L = UI.f.login; L.phone = el.dataset.value || ''; L.err = '';
    var btnEl = $('#otp-send'); setAria(btnEl, !PhoneInput.isValid(L.phone));
    var e = $('#ph-e'); if (e) { e.remove(); el.closest('.input').classList.remove('is-error'); }
    setReason('ph-r', '');
  };
  H['demo-phone'] = function () { var i = $('#ph'); if (!i) return; i.value = DATA.DEMO_PHONE; i.dispatchEvent(new Event('input', { bubbles: true })); toast('ডেমো নম্বর বসেছে', { type: 'info', ms: 2500 }); };
  H['otp-send'] = function () {
    var L = UI.f.login; var p = L.phone || ''; var prob = PhoneInput.problem(p);
    if (prob) { setReason('ph-r', prob); return; }
    if (!needNet()) return;
    newCode(); L.step = 'otp'; L.sentAt = Date.now(); L.code = ''; L.otpErr = ''; L.tries = 0;
    toast('কোড পাঠানো হয়েছে', { type: 'success', ms: 2500 });
    render({ skeleton: false });
  };
  function rerenderKeep() { var ph = UI.f.login && UI.f.login.phone; render({ skeleton: false }); }
  H['otp-input'] = function (el) {
    var L = UI.f.login; var d = en(el.value).replace(/\D/g, '').slice(0, 6); L.code = d; L.otpErr = '';
    $$('.otp .box').forEach(function (b, i) { b.textContent = d[i] ? bn(d[i]) : ''; b.classList.toggle('is-next', i === d.length); });
    var o = $('.otp'); if (o) o.classList.remove('is-error'); var e = $('#otp-e'); if (e) e.remove();
    setAria($('#otp-verify'), d.length < 6); setReason('otp-r', '');
  };
  H['otp-verify'] = function () {
    var L = UI.f.login; var d = L.code || '';
    if (d.length < 6) { setReason('otp-r', d.length ? 'আরও ' + bn(6 - d.length) + ' অঙ্ক লিখুন।' : 'কোড লেখা হয়নি। ৬ অঙ্কের কোড লিখুন।'); return; }
    if (!needNet()) return;
    if (d !== DATA.OTP_CODE) { L.tries++; L.otpErr = L.tries >= 3 ? 'কোড মেলেনি। নতুন কোড নিন।' : 'কোড মেলেনি। আবার লিখুন।'; L.code = ''; render({ skeleton: false }); return; }
    S.session = { loggedIn: true, phone: L.phone }; if (patient('p1')) patient('p1').phone = L.phone; save(); UI.f.login = null;
    if (LIVE) { var on = inBook(); UI.toBook = false; replace(on ? '#/book/note' : '#/home'); toast(patient('p1') ? 'আপনার প্রোফাইল তৈরি হয়েছে' : 'নম্বর যাচাই হয়েছে', { type: 'success', ms: 3000 }); return; }
    replace('#/home'); toast('লগইন হয়েছে', { type: 'success', ms: 3000 });
  };
  function newCode() { if (LIVE) DATA.OTP_CODE = String(100000 + Math.floor(Math.random() * 900000)); }
  H['otp-resend'] = function () { newCode(); var L = UI.f.login; L.sentAt = Date.now(); L.code = ''; L.otpErr = ''; toast('কোড আবার পাঠানো হয়েছে', { type: 'success', ms: 2500 }); render({ skeleton: false }); };
  H['login-change'] = function () { var L = UI.f.login; L.step = 'phone'; L.err = ''; render({ skeleton: false }); };


  function nextBooking(pid) {
    var live = S.bookings.filter(function (b) { return b.patient === pid && ['arrived', 'called', 'missed'].indexOf(b.status) >= 0; })[0];
    return live || myBookings(pid, 'upcoming')[0] || null;
  }
  function roomLine(d) {
    return S.nowMin >= 540 ? noteBox('success', 'door-open', 'রুম ' + d.room + ' সকাল ৯টা থেকে চালু') : noteBox('info', 'clock', 'রুম ' + d.room + ' সকাল ৯টা থেকে চালু হবে');
  }
  function liveTicket(b, withLeave) {
    var d = dept(b.dept), a = ahead(b);
    var inner;
    if (b.status === 'called') {
      inner = '<div class="big"><span class="t-token num is-ok">এখন</span><div class="txt"><div class="t-small t-strong">আপনার ডাক এসেছে</div><div class="t-small t-weak">রুম ' + d.room + ' এ যান</div></div></div>';
    } else if (b.status === 'missed') {
      inner = '<div class="big"><span class="t-token num">' + bn(b.token) + '</span><div class="txt"><div class="t-small t-strong">ডাকে সাড়া মেলেনি</div><div class="t-small t-weak">পরের ফাঁকা ঘরে ডাক পাবেন</div></div></div>';
    } else {
      inner = '<div class="big"><span class="t-token num">' + bn(a) + '</span><div class="txt"><div class="t-small t-strong">জন আপনার আগে আছেন</div><div class="t-small t-weak">' + waitText(a) + '</div></div></div>';
    }
    return '<div class="ticket"><div class="top"><div class="head">' + badge(b.status === 'arrived' ? 'success' : b.status === 'called' ? 'warning' : 'error', b.status === 'arrived' ? 'radio' : b.status === 'called' ? 'bell-ring' : 'circle-x', b.status === 'arrived' ? 'চলমান' : b.status === 'called' ? 'ডাক এসেছে' : 'অপেক্ষা') + '<span class="t-tiny t-weak">' + updatedText() + '</span></div>' + inner + '<div class="t-small t-weak">' + d.name + ' বিভাগ</div></div><div class="perf"></div><div class="cols"><div><div class="k">টোকেন</div><div class="v">' + bn(b.token) + '</div></div><div><div class="k">রুম</div><div class="v">' + d.room + '</div></div><div><div class="k">এখন চলছে</div><div class="v">' + bn(S.queue.serving) + '</div></div></div></div>';
  }
  function callBanner() {
    var until = S.queue.calledAt + secs('CALL_SECONDS') * 1000;
    var left = (until - Date.now()) / 1000;
    if (left <= 0) return '';
    return '<div class="banner" role="timer" aria-live="polite">' + ic('hourglass') + '<span class="grow">রুমে যাওয়ার সময়</span><span class="time" data-until="' + until + '" data-kind="call">' + fmtT(left) + '</span></div>';
  }
  function homeCard(pid) {
    var p = patient(pid), b = nextBooking(pid);
    if (!b) return '<div class="card-list"><a class="row" href="#/new">' + ic('calendar-plus').replace('icon-calendar-plus"', 'icon-calendar-plus lead"') + '<span class="label">নতুন অ্যাপয়েন্টমেন্ট নিন</span>' + chev() + '</a></div>';
    var d = dept(b.dept);
    if (b.status === 'arrived' || b.status === 'called' || b.status === 'missed') {
      return '<div class="pg-tight">' + (b.status === 'called' ? callBanner() : '') + liveTicket(b) + btn('লাইভ সিরিয়াল দেখুন', 'nav', { data: ' data-to="#/live/' + b.id + '"' }) + '</div>';
    }
    var meta = '<div class="stack-8"><div class="meta"><i class="icon-calendar" aria-hidden="true"></i>' + dwhen(b.date) + '</div><div class="meta"><i class="icon-clock" aria-hidden="true"></i>আসার সময় ' + rng(b.start) + '</div><div class="meta"><i class="icon-map-pin" aria-hidden="true"></i>' + hosp(b.hospital || S.hospital).name + '</div></div>';
    var extra = '', primary, calm = false;
    if (b.status === 'cash_due') {
      extra = noteBox('warning', 'banknote', 'হাসপাতালে ১০ টাকা জমা দেবেন। ' + tm(b.start + 30) + ' এর মধ্যে না এলে সময়টি ছেড়ে দেওয়া হবে।');
      primary = btn('বিস্তারিত দেখুন', 'nav', { data: ' data-to="#/appt/' + b.id + '"' });
    } else if (b.status === 'closed') {
      extra = noteBox('error', 'door-closed', d.name + ' বিভাগ ' + dfull(b.date) + ' বন্ধ। নতুন সময় নিলে আবার ১০ টাকা লাগবে না।');
      primary = btn('নতুন সময় বাছুন', 'resched', { data: ' data-id="' + b.id + '"' });
    } else if (canPrint(b)) {
      extra = noteBox('info', 'printer', 'টিকিট প্রিন্টের সময় হয়েছে। হাসপাতালে পৌঁছে কিওস্কে স্ক্যান করুন।');
      primary = btn('টিকিট প্রিন্ট করুন', 'print-start', { data: ' data-id="' + b.id + '"' });
    } else {
      calm = true; 
      extra = noteBox('info', 'bell', 'রওনা দেওয়ার সময় হলে জানাব। ' + printFrom(b) + ' থেকে টিকিট প্রিন্ট করা যাবে।');
      primary = btn('টিকিট দেখুন', 'nav', { data: ' data-to="#/appt/' + b.id + '"' });
    }
    return '<div class="pg-tight"><div class="listcard"><div class="h"><div><div class="t-tiny t-weak">' + esc(p.name) + '</div><div class="t-body t-strong">' + d.name + ' বিভাগ, রুম ' + d.room + '</div></div>' + statusBadge(b) + '</div>' + meta + '</div>' + (calm ? '' : extra) + primary + btn('অ্যাপয়েন্টমেন্ট নিন', 'nav', { kind: 'secondary', data: ' data-to="#/new"' }) + (calm ? extra : '') + '</div>';
  }


  function hotlineRows(hid) {
    var h = hosp(hid || S.hospital);

    var place = DATA.where(h.up, h.district), all = !!hid || hospKnown();
    var list = [
      { id: 'n999', icon: 'siren', name: 'জাতীয় জরুরি সেবা', sub: 'পুলিশ, ফায়ার সার্ভিস, অ্যাম্বুলেন্স', rows: [['সেবা', '২৪ ঘণ্টা'], ['খরচ', 'বিনা খরচে কল']] },
      { id: 'n16263', icon: 'headset', name: 'স্বাস্থ্য বাতায়ন', sub: 'ফোনে ডাক্তারের পরামর্শ', rows: [['সেবা', '২৪ ঘণ্টা']] }
    ].map(function (n) { var d = DATA.hotlines.filter(function (x) { return x.id === n.id; })[0] || {}; return Object.assign(n, { num: d.num, tel: d.tel }); });
    if (all) list.push({ id: 'amb', icon: 'ambulance', name: 'অ্যাম্বুলেন্স', sub: 'রোগী আনা নেওয়া', rows: [['সেবা', '২৪ ঘণ্টা'], ['হাসপাতাল', h.short], ['লোকেশন', place]], num: h.amb && h.amb[0], tel: h.amb && h.amb[1] });
    if (all && DATA.info(h.id).services.some(function (s) { return s.id === 'blood' && s.on; })) list.push({ id: 'blood', icon: 'droplet', name: 'রক্ত কেন্দ্র', sub: 'রক্ত লাগলে বা দিতে চাইলে', rows: [['হাসপাতাল', h.short], ['লোকেশন', place]], num: h.blood && h.blood[0], tel: h.blood && h.blood[1] });
    return '<div class="items">' + list.map(function (n) {
      var rows = '<dl class="hot-rows">' + n.rows.map(function (r) { return '<div><dt class="t-small t-weak">' + r[0] + '</dt><dd class="t-small t-strong">' + r[1] + '</dd></div>'; }).join('') + '</dl>';
      var call = n.tel ? '<a class="hot-call" href="' + (LIVE ? '#" role="button" data-act="sample-call' : 'tel:' + n.tel) + '" data-hot="' + n.id + '" aria-label="' + n.name + ' এ কল করুন, ' + n.num + '"><span class="hot-num">' + n.num + '</span><span class="hot-ic">' + ic('phone') + '</span></a>' : '<div class="t-small t-weak">নম্বর এখনো যোগ হয়নি</div>';
      return '<div class="listcard is-outlined is-item is-column hot-card"><div class="hrow"><span class="disc is-small">' + ic(n.icon) + '</span><div class="grow"><div class="t-body t-strong">' + n.name + '</div><div class="t-small t-weak">' + n.sub + '</div></div></div>' + rows + call + '</div>';
    }).join('') + '</div>';
  }
  function navRow(to, icon, label, value) {
    return '<a class="row" href="' + to + '">' + ic(icon).replace('icon-' + icon + '"', 'icon-' + icon + ' lead"') + '<span class="label"><span class="t-strong blk">' + label + '</span>' + (value ? '<span class="t-small t-weak blk">' + value + '</span>' : '') + '</span>' + chev() + '</a>';
  }


  function patientChips() {
    if (!S.patients.length) return '';
    return '<div class="pchips" role="group" aria-label="কার অ্যাপয়েন্টমেন্ট দেখবেন">' + S.patients.map(function (x) {
      var on = x.id === S.activePatient;
      return '<button type="button" class="pchip' + (on ? ' is-on' : '') + '" data-act="chip-patient" data-id="' + x.id + '" aria-pressed="' + on + '"><span class="avatar" aria-hidden="true">' + esc(x.short) + '</span><span class="nm">' + esc(x.rel === 'নিজে' ? 'আমি' : x.name.split(' ')[0]) + '</span></button>';
    }).join('') + '</div>';
  }
  H['chip-patient'] = function (el) { var id = el.getAttribute('data-id'); if (id === S.activePatient) return; S.activePatient = id; save(); rerender(); };
  var SLIDE_MS = 6000;
  var slideTimer = null;
  function stopSlides() { if (slideTimer) { clearInterval(slideTimer); slideTimer = null; } }
  function stillMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function slideBanner() {
    var n = DATA.awareness.length, cur = (UI.slide || 0) % n;
    var slides = DATA.awareness.map(function (a) {
      return '<button type="button" class="slide" data-act="open-awareness" data-id="' + a.id + '">' + photo(a.img, a.alt, a.icon, 'is-slide') + '<span class="slide-copy"><span class="t-h4 blk">' + a.title + '</span><span class="t-small blk">' + a.line + '</span></span></button>';
    }).join('');
    var dots = DATA.awareness.map(function (a, i) { return '<button type="button" class="slide-dot" data-act="slide-dot" data-i="' + i + '" aria-label="স্লাইড ' + bn(i + 1) + '"' + (i === cur ? ' aria-current="true"' : '') + '></button>'; }).join('');

    if (UI.slidePaused == null) UI.slidePaused = stillMotion();
    return '<section class="slides" aria-roledescription="carousel" aria-label="স্বাস্থ্য বার্তা"><div class="slides-track">' + slides + '</div><div class="slides-dots is-over">' + dots + '</div></section>';
  }
  var slideHold = { pointer: false, focus: false };
  function markSlide(i) {
    UI.slide = i;
    $$('.slide-dot').forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
  }
  function showSlide(i, smooth) {
    var t = $('.slides-track'); if (!t) return;
    t.scrollTo({ left: i * t.clientWidth, behavior: smooth && !stillMotion() ? 'smooth' : 'auto' });
    markSlide(i);
  }
  function startSlides() {
    stopSlides();
    if (UI.slidePaused || !$('.slides-track')) return;
    slideTimer = setInterval(function () {
      if (!$('.slides-track')) { stopSlides(); return; }
      if (slideHold.pointer || slideHold.focus || UI.layer || document.hidden) return;
      showSlide(((UI.slide || 0) + 1) % DATA.awareness.length, true);
    }, SLIDE_MS);
  }
  function initSlides() {
    var box = $('.slides'), t = $('.slides-track'); if (!t) return;
    slideHold.pointer = false; slideHold.focus = false;
    showSlide((UI.slide || 0) % DATA.awareness.length, false);
    t.addEventListener('scroll', function () { if (t.clientWidth) markSlide(Math.round(t.scrollLeft / t.clientWidth)); }, { passive: true });
    box.addEventListener('pointerenter', function () { slideHold.pointer = true; });
    box.addEventListener('pointerleave', function () { slideHold.pointer = false; startSlides(); });
    box.addEventListener('pointercancel', function () { slideHold.pointer = false; startSlides(); });
    box.addEventListener('focusin', function () { slideHold.focus = true; });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) slideHold.focus = false; });

    t.addEventListener('touchstart', function () { UI.slidePaused = true; stopSlides(); }, { passive: true });
    startSlides();
  }
  H['slide-dot'] = function (el) { UI.slidePaused = true; stopSlides(); showSlide(+el.getAttribute('data-i'), true); };
  function medsOf(pid) { return (S.meds || []).filter(function (m) { return m.patient === pid; }); }

  function medIcon(m) { return /ক্যাপসুল/.test(m.how) ? 'pill' : /ট্যাবলেট/.test(m.how) ? 'tablets' : /ইনজেকশন/.test(m.how) ? 'syringe' : 'pill-bottle'; }
  function medRow(m) { return '<span class="med-row"><span class="disc is-small med-ic" aria-hidden="true">' + ic(medIcon(m)) + '</span><span class="grow"><span class="t-small t-strong blk">' + m.name + '</span><span class="t-tiny t-weak blk">' + m.how + ' · আরও ' + bn(m.left) + ' দিন</span></span></span>'; }
  function visitsOf(pid) { return myBookings(pid, 'done'); }

  function famCard(p, manage) {
    var meds = medsOf(p.id), t = p.treatment, last = visitsOf(p.id)[0];
    var none = !t && !meds.length, care = cares(p.id)[0];
    var head = '<span class="fam-head"><span class="avatar" aria-hidden="true">' + esc(p.short) + '</span><span class="grow"><span class="t-body t-strong blk">' + esc(p.name) + '</span><span class="t-small t-weak blk">' + esc(p.rel) + ', বয়স ' + bn(p.age) + '</span></span>' + chev() + '</span>';
    var info = (t ? '<span class="t-small blk">চলমান চিকিৎসা: <span class="t-strong">' + dept(t.dept).name + ' বিভাগ</span></span>' : '') +
      (care ? '<span class="t-small blk">' + dept(care.dept).name + ' বিভাগ: <span class="t-strong">' + (care.care === 'tests' ? 'পরীক্ষা বাকি' : 'রিপোর্ট দেখানো বাকি') + '</span></span>' : none ? '<span class="t-small t-weak blk">কোনো চিকিৎসা চলছে না</span>' : '') +
      (last ? '<span class="t-tiny t-weak blk">শেষ অ্যাপয়েন্টমেন্ট: ' + dfull(last.date) + ', ' + dept(last.dept).name + ', ' + hosp(last.hospital).short + '</span>' : '') +

      (manage ? meds.map(medRow).join('') : (meds.length ? medRow(meds[0]) + (meds.length > 1 ? '<span class="t-tiny t-weak blk">আরও ' + bn(meds.length - 1) + 'টা ওষুধ চলছে</span>' : '') : ''));
    var acts = none ? btn('অ্যাপয়েন্টমেন্ট নিন', 'member-book', { kind: 'tertiary', size: 'medium', block: false, data: ' data-id="' + p.id + '"' }) : '';
    if (manage) acts += btn('তথ্য বদলান', 'nav', { kind: 'secondary', size: 'medium', block: false, data: ' data-to="#/family/edit/' + p.id + '"' }) + (p.id === 'p1' ? '' : btn('সরান', 'fam-remove-ask', { kind: 'tertiary', size: 'medium', block: false, destructive: true, data: ' data-id="' + p.id + '"' }));
    return '<div class="listcard is-outlined fam-card"><a class="fam-open" href="#/member/' + p.id + '">' + head + info + '</a>' + (acts ? '<div class="nowrap-btns">' + acts + '</div>' : '') + '</div>';
  }
  function familySection() {
    if (!S.patients.length) return '';
    return '<section class="stack-8"><h2 class="group-title">পরিবার</h2><div class="fam-scroll">' + S.patients.map(function (p) { return famCard(p, false); }).join('') + '</div></section>';
  }
  H['member-book'] = function (el) { startDraft({ patient: el.getAttribute('data-id') }); go('#/book/hospital'); };


  var FB_LINE = 'আপনার মতামত হাসপাতালের সেবা আরও ভালো করতে সাহায্য করে।';
  function dueTime(min) { return (min >= 1080 ? 'সন্ধ্যা ' : 'বিকাল ') + tm(min); }
  function deliverDue() {
    Object.keys(S.feedbackDue || {}).forEach(function (id) {
      var f = S.feedbackDue[id], b = booking(id);
      if (f.sent || !b || b.feedback || !(f.date && DATA.TODAY > f.date) && S.nowMin < f.at) return;
      f.sent = true;
      notify({ title: dept(b.dept).name + ' বিভাগে সাক্ষাতের মতামত দিন', body: FB_LINE + ' প্রতিটা সেবার আলাদা মতামত দিন, নাম ছাড়াই পাঠাতে পারেন।', time: dueTime(f.at), icon: 'message-square', to: '#/feedback/' + id });
      save();
    });
  }

  function fbPending() {
    var from = DATA.openDay(-7);
    return S.bookings.filter(function (b) { return b.status === 'done' && !b.care && !b.feedback && b.date >= from && patient(b.patient); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0] || null;
  }
  function fbCard() {
    var b = UI.fbLater ? null : fbPending();
    if (!b) return '';
    var who = b.patient === S.activePatient ? '' : esc(patientName(b.patient)) + ' · ';
    return '<div class="listcard is-outlined fb-home"><div class="fam-head">' + ic('message-square') + '<div class="grow"><div class="t-small t-strong">' + dept(b.dept).name + ' বিভাগে দেখানো কেমন ছিল?</div><div class="t-tiny t-weak">' + who + dfull(b.date) + ', ' + hosp(b.hospital).short + '। প্রতিটা সেবার আলাদা মতামত দিন।</div></div></div><div class="nowrap-btns">' + btn('মতামত দিন', 'nav', { kind: 'secondary', size: 'medium', block: false, data: ' data-to="#/feedback/' + b.id + '"' }) + btn('পরে', 'fb-later', { kind: 'tertiary', size: 'medium', block: false }) + '</div></div>';
  }
  H['fb-later'] = function () { UI.fbLater = true; rerender(); };
  function fbPopup() {
    var id = Object.keys(S.feedbackDue || {}).filter(function (k) { var f = S.feedbackDue[k], b = booking(k); return f.sent && !f.popped && b && !b.feedback; })[0];
    if (!id) return;
    S.feedbackDue[id].popped = true; save();
    sheet(dept(booking(id).dept).name + ' বিভাগে সাক্ষাৎ কেমন ছিল?', '<p class="t-small">' + FB_LINE + ' প্রতিটা সেবার আলাদা মতামত দিন, নাম ছাড়াই পাঠাতে পারেন।</p>' + btn('মতামত দিন', 'fb-open', { data: ' data-id="' + id + '"' }) + btn('এখন না', 'close-layer', { kind: 'secondary' }));
  }
  H['fb-open'] = function (el) { closeLayer(); go('#/feedback/' + el.getAttribute('data-id')); };
  H['demo-evening'] = function (el) {
    var f = S.feedbackDue[el.getAttribute('data-id')]; S.nowMin = f.at; save(); rerender();
    toast('সময় ' + dueTime(f.at), { type: 'info', ms: 2500 });
  };
  function vaxDate(v, i) { return DATA.shift(v.start, v.days[i]); }
  function vaxLate(v) { return v.given < v.days.length && vaxDate(v, v.given) < DATA.TODAY; }
  function vaxBadge(v) { return v.given >= v.days.length ? badge('success', 'circle-check', 'কোর্স শেষ') : vaxLate(v) ? badge('error', 'triangle-alert', 'ডোজ বাকি পড়েছে') : ''; }
  function vaxRow(v, who) {
    var n = v.days.length, end = v.given >= n;
    return '<div class="listcard is-outlined"><div class="vax-row"><span class="disc is-small">' + ic('syringe') + '</span><div class="grow"><div class="t-small t-strong">' + v.name + '</div><div class="t-tiny t-weak">' + (who ? esc(patientName(v.patient)) + ' · ' : '') + bn(n) + ' ডোজের ' + bn(v.given) + 'টি নেওয়া হয়েছে</div>' + (end ? '' : '<div class="meta">' + ic('calendar', true) + '<span>পরের ডোজ ' + dwhen(vaxDate(v, v.given)) + ', ' + v.where + '</span></div>') + vaxBadge(v) + '</div></div><a class="go" href="#/vaccine/' + v.id + '"><span>সব ডোজের তারিখ দেখুন</span>' + ic('chevron-right') + '</a></div>';
  }
  function vaxOf(pid) { return (S.vaccines || []).filter(function (v) { return pid ? v.patient === pid : patient(v.patient); }); }
  function vaccineCard() {
    var rows = vaxOf().map(function (v) { return vaxRow(v, true); }).join('');
    return rows ? '<section class="stack-8"><h2 class="group-title">টিকা</h2>' + rows + '</section>' : '';
  }

  function careCard(b) {
    var n = rec(b.id).tests.length, d = dept(b.dept), t = b.care === 'tests';
    return '<div class="listcard is-outlined"><div class="vax-row"><span class="disc is-small">' + ic(t ? 'test-tube' : 'file-text') + '</span><div class="grow"><div class="t-small t-strong">' + (t ? 'ডাক্তার ' + bn(n) + 'টি পরীক্ষা দিয়েছেন' : 'রিপোর্ট এসেছে, ডাক্তারকে দেখান') + '</div><div class="t-tiny t-weak">' + esc(patientName(b.patient)) + ' · ' + d.name + ' বিভাগ, রুম ' + d.room + '</div></div></div><a class="go" href="#/tests/' + b.id + '"><span>পরীক্ষার তালিকা দেখুন</span>' + ic('chevron-right') + '</a></div>';
  }
  function careSection(pid) { var l = cares(pid); return l.length ? section('পরীক্ষা', items(l.map(careCard))) : ''; }
  function carePlan(b) {
    var d = dept(b.dept), at = b.care === 'tests' ? 1 : 2;

    var list = [['ডাক্তার দেখান', d.name + ' বিভাগ, রুম ' + d.room], ['ডাক্তারের দেওয়া পরীক্ষা করান', bn(rec(b.id).tests.length) + 'টি পরীক্ষা'], ['রিপোর্ট ডাক্তারকে দেখান', d.name + ' বিভাগ, রুম ' + d.room], ['প্রেসক্রিপশন ও ওষুধ নিন', 'রিপোর্ট দেখে ডাক্তার ওষুধ লিখবেন']];
    return '<div class="qlist">' + list.map(function (x, i) {
      return '<div class="qrow' + (i === at ? ' is-mine' : '') + '"><span class="serial">' + bn(i + 1) + '</span><div class="who"><div class="t-small t-strong">' + x[0] + '</div><div class="t-tiny t-weak">' + x[1] + '</div></div>' + (i < at ? badge('success', 'check', 'হয়েছে') : i === at ? badge('warning', 'clock', 'এখন করুন') : badge('', 'calendar', 'এরপর')) + '</div>';
    }).join('') + '</div>';
  }
  function careDemo(b) {
    if (LIVE || !b.care) return '';
    var t = b.care === 'tests';
    return '<fieldset class="demo-box note is-plain" style="display:flex;flex-direction:column"><legend class="t-small t-strong">ডেমো নিয়ন্ত্রণ</legend><div class="t-small">' + (t ? 'পরীক্ষা শেষ হয়ে রিপোর্ট এলে কী হয় দেখুন।' : 'ডাক্তার রিপোর্ট দেখার পরে কী হয় দেখুন।') + '</div><button type="button" class="btn btn-secondary" data-act="' + (t ? 'demo-report' : 'demo-rx') + '" data-id="' + b.id + '">' + (t ? 'রিপোর্ট এসেছে' : 'ডাক্তার রিপোর্ট দেখেছেন') + '</button></fieldset>';
  }
  function hasVax(hid, vid) { return DATA.info(hid).vaccines.some(function (x) { return x.id === vid && x.on; }); }

  function freeVax(hid, vid) { return DATA.info(hid).vaccines.some(function (x) { return x.id === vid && x.on && !x.buy; }); }
  function vaxTag(v, none) { return !v.on ? none : v.buy ? badge('warning', 'shopping-bag', 'কিনতে হবে') : badge('success', 'circle-check', 'ফ্রি আছে'); }
  function svcTag(s) { return s.vax && s.on ? vaxTag(s) : s.on ? badge('success', 'circle-check', 'চালু') : badge('', 'ban', 'বন্ধ'); }
  var BUY_LINE = 'ফ্রি টিকা এখন নেই। বাইরে থেকে কিনে আনলে এখানে দিয়ে দেবে।';
  function hasTest(hid, name) { return DATA.info(hid).tests.filter(function (t) { return t.name === name; })[0]; }
  // Same district first, never the hospital the person is already looking at.
  function elsewhere(hid, ok) {
    var list = DATA.hospitals.filter(function (h) { return h.id !== hid && ok(h.id); }), here = hosp(hid).district;
    var near = list.filter(function (h) { return h.district === here; });
    return (near.length ? near : list).slice(0, 2);
  }
  function altRows(list) { return list.map(function (h) { return '<a class="row" href="#/hospital/' + h.id + '">' + ic('hospital').replace('icon-hospital"', 'icon-hospital lead"') + '<span class="label"><span class="t-small t-strong blk">' + h.name + '</span><span class="t-tiny t-weak blk">' + h.address + '</span></span>' + chev() + '</a>'; }).join(''); }
  function updated() { return 'শেষ হালনাগাদ ' + tm(Math.max(0, S.nowMin - 20)) + '।'; }
  route(/^#\/vaccine\/(\w+)$/, function (id) {
    var v = vaxOf().filter(function (x) { return x.id === id; })[0]; if (!v) return errorView('টিকার তথ্য পাওয়া যায়নি', 'কোড ৪০৪');
    var n = v.days.length, end = v.given >= n, late = vaxLate(v), on = hasVax(v.hospital, v.vid), buy = on && !freeVax(v.hospital, v.vid), h = hosp(v.hospital), segs = '';
    for (var i = 0; i < n; i++) segs += '<span class="seg' + (i < v.given ? ' is-done' : '') + '"></span>';
    var head = itemCardCol('<div class="vax-row"><span class="disc is-small">' + ic('syringe') + '</span><div class="grow"><h1 class="t-h4">' + v.name + '</h1><div class="t-small t-weak">রোগী ' + esc(patientName(v.patient)) + '</div></div></div><div class="steps"><div class="bar" role="img" aria-label="' + bn(n) + ' ডোজের ' + bn(v.given) + 'টি নেওয়া হয়েছে">' + segs + '</div><div class="t-small t-strong">' + bn(n) + ' ডোজের ' + bn(v.given) + 'টি নেওয়া হয়েছে</div></div>');
    var next = end ? noteBox('success', 'circle-check', '<strong>সব ডোজ নেওয়া হয়েছে।</strong> প্রেসক্রিপশনে আর কোনো ডোজ লেখা নেই।') :
      (late ? noteBox('error', 'triangle-alert', '<strong>' + dfull(vaxDate(v, v.given)) + ' এর ডোজ নেওয়া হয়নি।</strong> দেরি না করে ' + v.where + 'ে যান। বাকি ডোজের তারিখ ডাক্তার ঠিক করবেন।') : '') +
      section(late ? 'বাকি ডোজ' : 'পরের ডোজ', '<div class="listcard is-outlined"><div class="h"><div><div class="t-h4">' + DATA.dday(vaxDate(v, v.given)) + '</div><div class="t-small t-strong">' + DATA.weekday(vaxDate(v, v.given)) + (DATA.away(vaxDate(v, v.given)) ? ', ' + (late ? DATA.away(vaxDate(v, v.given)).replace('আগে', 'পেরিয়ে গেছে') : DATA.away(vaxDate(v, v.given))) : '') + '</div><div class="t-small t-weak">' + ORD5[v.given] + ' ডোজ' + (v.given === n - 1 ? ', এটাই শেষ' : '') + '</div></div>' + vaxTag({ on: on, buy: buy }, badge('error', 'package-x', 'টিকা নেই')) + '</div><div class="stack-8"><div class="meta">' + ic('hospital', true) + '<span>' + h.name + ', ' + v.where + '</span></div>' + (buy ? '<div class="meta">' + ic('shopping-bag', true) + '<span>' + BUY_LINE + '</span></div>' : '') + (late ? '' : '<div class="meta">' + ic('bell', true) + '<span>ডোজের আগের দিন অ্যাপে মনে করিয়ে দেব।</span></div>') + '<div class="meta">' + ic('clock', true) + '<span>টিকার তথ্য: ' + updated() + '</span></div></div></div>') +
      (buy ? section('কোথায় ফ্রি আছে', '<div class="card-list">' + altRows(elsewhere(v.hospital, function (x) { return freeVax(x, v.vid); })) + '</div><div class="t-tiny t-weak">যাওয়ার আগে ফোন করে নিশ্চিত হোন।</div>') : '') +
      (on ? '' : section('এই টিকা কোথায় আছে', '<div class="card-list">' + altRows(elsewhere(v.hospital, function (x) { return hasVax(x, v.vid); })) + '</div><div class="t-tiny t-weak">যাওয়ার আগে ফোন করে নিশ্চিত হোন।</div>'));
    var list = v.days.map(function (day, k) {
      var done = k < v.given, now = k === v.given, dt = vaxDate(v, k);
      return '<div class="qrow' + (now ? ' is-mine' : '') + '"><span class="serial">' + bn(k + 1) + '</span><div class="who"><div class="t-small t-strong">' + DATA.dday(dt) + '</div><div class="t-tiny t-weak">' + DATA.weekday(dt) + (DATA.away(dt) ? ', ' + DATA.away(dt) : '') + '</div></div>' + (done ? badge('success', 'check', 'নিয়েছেন') : now ? (late ? badge('error', 'triangle-alert', 'বাকি পড়েছে') : badge('warning', 'clock', 'পরের ডোজ')) : badge('', 'calendar', late ? 'বদলাতে পারে' : 'সামনে')) + '</div>';
    }).join('');
    return {
      tab: 'home', sunk: true, top: topDetail('টিকার তারিখ', '#/home'),
      body: head + next + section('সব ডোজের তারিখ', '<div class="qlist">' + list + '</div>') +
        section('প্রেসক্রিপশনে যা লেখা', itemCardCol('<div class="t-small">ডাক্তার লিখেছেন <strong>' + v.days.map(bn).join(', ') + ' দিন</strong>। এগুলো মাসের তারিখ নয়।</div><div class="t-small t-weak">০ মানে প্রথম ডোজের দিন, ' + dfull(v.start) + '।' + v.days.slice(1, 3).map(function (x) { return ' ' + bn(x) + ' মানে তার ' + bn(x) + ' দিন পরে।'; }).join('') + '</div>' + (booking(v.visit) ? '<a class="go" href="#/rx/' + v.visit + '"><span>প্রেসক্রিপশন দেখুন</span>' + ic('chevron-right') + '</a>' : ''))),
      foot: actionbar((end ? '' : '<a class="btn btn-primary btn-large btn-block" href="' + mapsHref(on ? h.id : elsewhere(v.hospital, function (x) { return hasVax(x, v.vid); })[0].id) + '" target="_blank" rel="noopener" data-ext="1">' + ic('navigation') + '<span class="lbl">হাসপাতালের পথ দেখুন</span></a>') + homeBtn(end ? 'secondary' : 'tertiary'))
    };
  });
  function vidFrame(v) {
    return '<span class="vid-thumb"><span class="vid-title t-h4">' + v.thumb + '</span><span class="vid-art">' + ic(v.icon) + '</span><span class="vid-play">' + ic('play') + '</span><span class="vid-who"><span class="t-tiny t-strong blk">' + v.doctor + '</span><span class="t-tiny blk">' + v.role + '</span></span><span class="vid-len t-tiny t-strong">' + v.len + '</span></span>';
  }
  function videoCard(v, hid) { return '<button type="button" class="vid-card" data-act="open-video" data-id="' + v.id + '">' + vidFrame(v) + '<span class="t-small t-strong clamp-2">' + v.title + '</span><span class="t-tiny t-weak blk">' + dept(v.dept).name + ' বিভাগ' + (hid || hospKnown() ? ' · ' + hosp(hid || S.hospital).name : '') + '</span></button>'; }
  function videoSection() {
    var cards = DATA.videos.map(function (v) { return videoCard(v); }).join('');
    return '<section class="stack-8 vidrow"><h2 class="group-title">ডাক্তারের পরামর্শ</h2><div class="vid-scroll' + (DATA.videos.length > 1 ? ' is-many' : '') + '">' + cards + '</div></section>';
  }
  H['open-video'] = function (el) {
    var v = DATA.videos.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    sheet(v.title, vidFrame(v) + '<div><div class="t-small t-strong">' + v.doctor + '</div><div class="t-tiny t-weak">' + v.role + '</div></div><ul class="qlist numlist">' + v.points.map(function (x) { return '<li class="t-small">' + x + '</li>'; }).join('') + '</ul>' + btn('বন্ধ করুন', 'close-layer', { kind: 'secondary' }));
  };

  route(/^#\/home$/, function () {
    UI.after = null; UI.toBook = false; UI.locWhy = '';
    var p = active() || { id: null };
    var more = myBookings(p.id, 'upcoming').filter(function (b) { var n = nextBooking(p.id); return n && b.id !== n.id; });
    return {
      tab: 'home', sunk: true, top: topHome(), foot: bottomNav('home'), after: function () { initSlides(); fbPopup(); askPlace(); },
      body: profCard() + (S.prefs.awareness ? slideBanner() : '') +
        '<section class="stack-8"><h2 class="group-title">পরের অ্যাপয়েন্টমেন্ট</h2>' + patientChips() + homeCard(p.id) + fbCard() + '</section>' +
        (nextBooking(p.id) && ['confirmed', 'cash_due', 'closed'].indexOf(nextBooking(p.id).status) >= 0 ? '<section>' + roomLine(dept(nextBooking(p.id).dept)) + '</section>' : '') +
        (more.length ? '<section class="stack-8"><h2 class="group-title">আরও অ্যাপয়েন্টমেন্ট</h2><div class="card-list">' + more.map(function (b) { return '<a class="row" href="#/appt/' + b.id + '"><span class="label"><span class="t-strong blk">' + dept(b.dept).name + ' বিভাগ</span><span class="t-small t-weak blk">' + dwhen(b.date) + ', ' + rng(b.start) + '</span></span>' + ic('chevron-right', false).replace('icon-chevron-right"', 'icon-chevron-right chev"') + '</a>'; }).join('') + '</div></section>' : '') +
        careSection() + familySection() + vaccineCard() + videoSection() +
        '<section class="stack-8"><h2 class="group-title">দ্রুত কাজ</h2><div class="card-list">' +
        '<a class="row" href="#/new/opd">' + ic('stethoscope').replace('icon-stethoscope"', 'icon-stethoscope lead"') + '<span class="label">বহির্বিভাগে অ্যাপয়েন্টমেন্ট</span>' + ic('chevron-right').replace('icon-chevron-right"', 'icon-chevron-right chev"') + '</a>' +
        '<a class="row" href="#/emergency/hospital">' + ic('siren').replace('icon-siren"', 'icon-siren lead"') + '<span class="label">জরুরি টিকিট কাটুন</span>' + ic('chevron-right').replace('icon-chevron-right"', 'icon-chevron-right chev"') + '</a>' +
        '<a class="row" href="#/find">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<span class="label">বুকিং খুঁজুন</span>' + ic('chevron-right').replace('icon-chevron-right"', 'icon-chevron-right chev"') + '</a></div></section>' +
        '<section class="stack-8"><h2 class="group-title">জরুরি নম্বর</h2><div class="t-small t-weak">' + ic('map-pin', true) + ' ' + (areaSet() ? 'আপনার লোকেশন অনুযায়ী: ' + myArea().name + '। ' : '') + (hospKnown() ? 'অ্যাম্বুলেন্স ও রক্ত কেন্দ্র ' + hosp(S.hospital).short + ' এর।' : 'সারা দেশে একই নম্বর।') + '</div>' + hotlineRows() + '</section>'
    };
  });
  H['sample-call'] = function (el, e) { if (e) e.preventDefault(); dialog('ডেমো অ্যাপ থেকে কল যায় না', '<div>সত্যি জরুরি হলে নিজের ফোনের ডায়াল থেকে ৯৯৯ এ কল করুন।</div><div class="actions">' + btn('বুঝেছি', 'close-layer') + '</div>'); };
  H['open-awareness'] = function (el) {
    var a = DATA.awareness.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0];
    sheet(a.title, '<div class="t-small t-weak">' + a.line + '</div><div>' + a.body + '</div><button type="button" class="btn btn-secondary btn-large btn-block" data-act="close-layer">বন্ধ করুন</button>');
  };
  H['open-switcher'] = function () {
    var rows = S.patients.map(function (p) {
      return '<label class="prow"><span class="avatar" aria-hidden="true">' + esc(p.short) + '</span><span class="who"><span class="n" style="display:block">' + esc(p.name) + '</span><span class="m" style="display:block">' + esc(p.rel) + ', বয়স ' + bn(p.age) + '</span></span><input type="radio" name="sw" value="' + p.id + '"' + (p.id === S.activePatient ? ' checked' : '') + ' data-act="set-patient"><span class="radio"></span></label>';
    }).join('');
    sheet('কার তথ্য দেখবেন', '<fieldset style="border:0;margin:0;padding:0">' + rows + '</fieldset><button type="button" class="btn btn-tertiary" data-act="add-member-from-sheet">' + ic('plus') + 'নতুন সদস্য যোগ করুন</button>');
  };
  H['set-patient'] = function (el) {
    S.activePatient = el.value; save(); closeLayer(); rerender();
    toast(patientName(el.value) + ' এর তথ্য দেখানো হচ্ছে', { type: 'info', ms: 3000 });
  };
  H['add-member-from-sheet'] = function () { closeLayer(); go('#/family/add'); };
  H['open-help'] = function () {
    sheet('সাহায্য', '<div class="faq">' + DATA.faq.map(function (f, i) { return '<details' + (i === 0 ? ' open' : '') + '><summary><span class="q">' + f.q + '</span>' + ic('chevron-down') + '</summary><div class="a">' + f.a + '</div></details>'; }).join('') + '</div>');
  };


  route(/^#\/find$/, function () {
    var F = UI.f.find || (UI.f.find = { v: '', err: '' });
    return {
      tab: 'home', top: topDetail('বুকিং খুঁজুন', '#/home'), foot: '',
      body: '<div class="stack-8"><h1 class="t-h2">বুকিং খুঁজুন</h1><p class="t-small t-weak">টিকিট নম্বর লিখলে অ্যাপয়েন্টমেন্ট খুলবে।</p></div>' +
        '<div class="field"><label class="field-label" for="tk">টিকিট নম্বর <span class="field-tag">(দিতে হবে)</span></label><div class="field-hint">টিকিটে # চিহ্নের পরের নম্বর, যেমন ৪৭২১</div>' + (F.err ? '<div class="field-error" id="tk-e">' + ic('circle-alert', true) + '<span>' + esc(F.err) + '</span></div>' : '') + '<div class="input' + (F.err ? ' is-error' : '') + '">' + ic('ticket') + '<input id="tk" type="text" inputmode="numeric" placeholder="৪৭২১" value="' + esc(F.v) + '" data-oninput="find-input"' + (F.err ? ' aria-invalid="true" aria-describedby="tk-e"' : '') + '>' + micBtn('tk') + '</div></div>' +
        '<div class="stack-8">' + btn('বুকিং খুঁজুন', 'find-go', { id: 'find-go', unavailable: 'tk-r', notReady: !F.v.trim() }) + reasonLine('tk-r', '') + '</div>'
    };
  });
  H['find-input'] = function (el) { var F = UI.f.find; F.v = el.value; F.err = ''; setAria($('#find-go'), !F.v.trim()); setReason('tk-r', ''); var e = $('#tk-e'); if (e) { e.remove(); el.closest('.input').classList.remove('is-error'); } };
  H['find-go'] = function () {
    var F = UI.f.find; var v = en(F.v).replace(/\D/g, '');
    if (!v) { setReason('tk-r', 'টিকিট নম্বর লেখা হয়নি। নম্বর লিখে আবার চাপুন।'); return; }
    var b = S.bookings.filter(function (x) { return String(x.ticket) === v; })[0];
    if (!b) { F.err = bn(v) + ' নম্বরে কোনো অ্যাপয়েন্টমেন্ট পাওয়া যায়নি। নম্বর মিলিয়ে দেখুন।'; render({ skeleton: false }); return; }
    UI.f.find = null; go('#/appt/' + b.id);
  };


  function startDraft(o) {
    S.draft = Object.assign({ type: 'opd', patient: active() ? active().id : null, late: !S.patients.length, hospital: hospKnown() ? S.hospital : '', dept: null, date: null, start: null, note: '', method: 'bkash', holdUntil: 0, resched: null }, o || {});
    if (S.draft.dept && S.draft.hospital && DATA.info(S.draft.hospital).depts.indexOf(S.draft.dept) < 0) S.draft.dept = null;
    UI.hq = ''; UI.pick = {}; UI.q = '';
    save();
  }
  function holdLeft() { return S.draft && S.draft.holdUntil ? (S.draft.holdUntil - Date.now()) / 1000 : 1e9; }
  function holdBanner() {
    var D = S.draft; if (!D || !D.holdUntil) return '';
    var left = holdLeft();
    if (left <= 0) return '<div class="banner is-expired" role="status">' + ic('timer-off') + '<span class="grow">সময় শেষ হয়েছে। আসনটি ছেড়ে দেওয়া হয়েছে।</span><button type="button" class="btn btn-secondary" data-act="hold-retry">' + ic('refresh-cw') + 'আবার আসন নিন</button></div>';
    return '<div class="banner' + (left < 60 ? ' is-urgent' : '') + '" role="timer" aria-live="polite">' + ic('hourglass') + '<span class="grow">আসনটি আপনার জন্য ধরা আছে</span><span class="time" data-until="' + D.holdUntil + '" data-kind="hold">' + fmtT(left) + '</span></div>';
  }
  H['hold-retry'] = function () { var D = S.draft; D.holdUntil = 0; D.start = null; save(); go('#/book/time'); };
  function guardBook(step) {
    var D = S.draft;
    if (!D) return '#/new/opd';
    if (step >= 2 && !hosp(D.hospital)) return '#/book/hospital';
    if (step >= 2 && !D.patient && !D.late) return '#/book/who';
    if (step >= 3 && !D.dept) return '#/book/dept';
    if (step >= 4 && (!D.date || D.start == null)) return '#/book/time';
    if (step >= 4 && !patient(D.patient)) return '#/book/who';
    if (step >= 4 && LIVE && !S.session.loggedIn) { UI.toBook = true; return '#/verify'; }
    return null;
  }

  function firstStep() { var D = S.draft; return !D.late ? '#/book/who' : D.preset && D.dept ? '#/book/time' : '#/book/dept'; }
  function inBook() { var D = S.draft; return !!D && D.start != null && !!D.holdUntil && (!!UI.toBook || !!UI.after || holdLeft() > 0); }
  function bookTop(title) { return topDetail(title, '#/appts'); }



  route(/^#\/new$/, function () {
    function kind(to, icon, title, line) { return '<a class="listcard is-outlined is-item kind-card" href="' + to + '"><span class="disc">' + ic(icon) + '</span><span class="grow"><span class="t-body t-strong blk">' + title + '</span><span class="t-small t-weak blk">' + line + '</span></span>' + chev() + '</a>'; }
    return {
      tab: 'appts', sunk: true, top: topDetail('নতুন অ্যাপয়েন্টমেন্ট', '#/appts'), foot: '',
      body: '<h1 class="t-h3">কোন সেবা দরকার?</h1>' + items([
        kind('#/new/opd', 'stethoscope', 'বহির্বিভাগ', 'হাসপাতাল, বিভাগ আর সময় বেছে নিন। ১০ টাকা ফি।'),
        kind('#/emergency/hospital', 'siren', 'জরুরি বিভাগ', 'এখনই চিকিৎসা দরকার হলে। জরুরি টিকিটে কোনো ফি নেই।')
      ]) + noteBox('warning', 'triangle-alert', 'খুব গুরুতর হলে অ্যাপে সময় না নিয়ে সরাসরি জরুরি বিভাগে যান।')
    };
  });
  route(/^#\/new\/opd$/, function () {
    startDraft();
    return { redirect: '#/book/hospital' };
  });


  route(/^#\/book\/who$/, function () {
    var D = S.draft; if (!D) return { redirect: '#/new/opd' };
    if (D.late && (!D.dept || D.start == null)) return { redirect: guardBook(4) };
    if (!S.patients.length) {
      var opt = function (act, to, icon, title, line) { return '<a class="listcard is-outlined is-item kind-card" href="' + to + '" data-act="' + act + '"><span class="disc">' + ic(icon) + '</span><span class="grow"><span class="t-body t-strong blk">' + title + '</span><span class="t-small t-weak blk">' + line + '</span></span>' + chev() + '</a>'; };
      return {
        tab: 'appts', sunk: true, top: bookTop('অ্যাপয়েন্টমেন্ট নিন'), foot: '',
        body: steps(4, 'রোগী') + holdBanner() + '<div class="stack-8"><h1 class="t-h2">কার জন্য নিচ্ছেন?</h1><p class="t-small t-weak">টিকিটে রোগীর নাম ও বয়স লাগে। একবার দিলে পরে আর লিখতে হবে না।</p></div>' +
          items([opt('who-me', '#/me', 'user', 'নিজের জন্য', 'আপনার নাম ও বয়স দিন'), opt('who-other', '#/family/add', 'users', 'পরিবারের কারও জন্য', 'রোগীর নাম, বয়স ও সম্পর্ক দিন')])
      };
    }
    if (!patient(D.patient)) D.patient = active().id;
    var rows = S.patients.map(function (p) {
      return '<label class="prow"><span class="avatar" aria-hidden="true">' + esc(p.short) + '</span><span class="who"><span class="n" style="display:block">' + esc(p.name) + (p.rel === 'নিজে' ? ' (আপনি)' : '') + '</span><span class="m" style="display:block">' + esc(p.rel) + ', বয়স ' + bn(p.age) + (eligible(p) ? ', সংরক্ষিত আসন পাবেন' : '') + '</span></span><input type="radio" name="pt" value="' + p.id + '"' + (D.patient === p.id ? ' checked' : '') + ' data-act="pick-patient"><span class="radio"></span></label>';
    }).join('');
    return {
      tab: 'appts', top: bookTop('অ্যাপয়েন্টমেন্ট নিন'),
      body: (D.late ? steps(4, 'রোগী') + holdBanner() : steps(2, 'রোগী')) + '<div class="stack-8"><h1 class="t-h2">কার জন্য নিচ্ছেন?</h1></div>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="vh">রোগী</legend>' + rows + '</fieldset>' +
        '<button type="button" class="btn btn-tertiary" data-act="book-add-member">' + ic('plus') + 'নতুন সদস্য যোগ করুন</button>',
      foot: actionbar(btn(D.late ? 'এগিয়ে যান' : D.preset && D.dept ? 'তারিখ বাছুন' : 'বিভাগ বাছুন', 'who-next'))
    };
  });
  H['pick-patient'] = function (el) { setDraftPatient(el.value); save(); };

  function setDraftPatient(id) { var D = S.draft; if (D.patient !== id && !D.late) { D.start = null; D.holdUntil = 0; } D.patient = id; }
  H['book-add-member'] = function () { UI.after = '#/book/who'; go('#/family/add'); };
  H['who-me'] = function (el, e) { e.preventDefault(); UI.after = '#/book/note'; go('#/me'); };
  H['who-other'] = function (el, e) { e.preventDefault(); H['book-add-member'](); };
  H['who-next'] = function () { save(); go(S.draft.late ? '#/book/note' : S.draft.preset && S.draft.dept ? '#/book/time' : '#/book/dept'); };


  function normBn(s) { return String(s).replace(/[\u09BE-\u09CD\u09D7]/g, '').toLowerCase(); }
  function deptListHtml() {
    var D = S.draft, q = normBn(UI.q.trim());
    var list = hospDepts(D.hospital).filter(function (d) { return !q || normBn(d.name).indexOf(q) >= 0 || normBn(d.desc).indexOf(q) >= 0; });
    if (!list.length) return noteBox('info', 'info', '"' + esc(UI.q.trim()) + '" নামে কোনো বিভাগ নেই। অন্য শব্দে খুঁজুন।');
    return '<div class="dept-grid">' + list.map(function (d) {
      var closed = deptClosed(d, DATA.TODAY) || dayOver(DATA.TODAY), docs = DATA.doctorsFor(D.hospital, d.id);
      return '<label class="deptrow is-tile' + (closed ? ' is-closed' : '') + '"><span class="disc is-small">' + ic(d.icon) + '</span><span class="who"><span class="n blk">' + d.name + '</span><span class="m blk">রুম ' + d.room + ', ' + bn(docs.length) + ' জন ডাক্তার</span><span class="m blk docs">' + docs.map(function (x) { return x.name + (x.head ? ' (বিভাগীয় প্রধান)' : ''); }).join(', ') + '</span>' + (closed ? '<span class="m blk">পরের খোলা দিন ' + dwhen(nextOpenDate(d)) + '</span>' : '') + '</span>' + deptBadge(d) + '<input type="radio" name="dp" value="' + d.id + '"' + (D.dept === d.id ? ' checked' : '') + ' data-act="pick-dept"></label>';
    }).join('') + '</div>';
  }
  route(/^#\/book\/dept$/, function () {
    var D = S.draft; var g = guardBook(2); if (g) return { redirect: g };
    return {
      tab: 'appts', top: bookTop('অ্যাপয়েন্টমেন্ট নিন'),
      body: steps(D.late ? 2 : 3, 'বিভাগ') + '<div class="hrow is-between"><div class="grow"><div class="t-tiny t-weak">হাসপাতাল</div><div class="t-small t-strong">' + hosp(D.hospital).name + '</div></div><button type="button" class="btn btn-tertiary" data-act="nav" data-to="#/book/hospital">বদলান</button></div>' +
        '<div class="field"><label class="field-label" for="dq">বিভাগ খুঁজুন</label><div class="input search">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<input id="dq" type="search" placeholder="যেমন হাড়, চোখ, শিশু" value="' + esc(UI.q) + '" data-oninput="dept-search" autocomplete="off"><button type="button" class="clear' + (UI.q ? '' : ' hide') + '" data-act="dept-clear" aria-label="খোঁজা মুছুন">' + ic('x') + '</button>' + micBtn('dq') + '</div></div>' +
        '<div id="dlist"><fieldset style="border:0;margin:0;padding:0"><legend class="vh">বিভাগ</legend>' + deptListHtml() + '</fieldset></div>' + reasonLine('dp-r', ''),
      foot: actionbar(btn('তারিখ বাছুন', 'dept-next', { unavailable: 'dp-r', notReady: !D.dept, id: 'dept-next' }))
    };
  });
  H['dept-search'] = function (el) { UI.q = el.value; var l = $('#dlist'); if (l) l.innerHTML = '<fieldset style="border:0;margin:0;padding:0"><legend class="vh">বিভাগ</legend>' + deptListHtml() + '</fieldset>'; var c = $('.search .clear'); if (c) c.classList.toggle('hide', !UI.q); };
  H['dept-clear'] = function () { UI.q = ''; var i = $('#dq'); if (i) { i.value = ''; i.focus(); } H['dept-search']({ value: '' }); };
  H['pick-dept'] = function (el) { S.draft.dept = el.value; S.draft.date = null; S.draft.start = null; save(); setAria($('#dept-next'), false); setReason('dp-r', ''); };
  H['dept-next'] = function () { if (!S.draft.dept) { setReason('dp-r', 'বিভাগ বাছা হয়নি। একটি বিভাগ বেছে নিন।'); return; } go('#/book/time'); };

  function slotBtn(D, start) {
    var st = slotState(D.dept, D.date, start, patient(D.patient)); var sel = D.start === start;
    var sub = sel ? '<span class="sub">' + ic('check') + 'বেছে নেওয়া</span>' : st.s === 'few' ? '<span class="sub">' + ic('triangle-alert') + bn(st.left) + 'টি আসন বাকি</span>' : st.s === 'full' ? '<span class="sub">' + ic('ban') + 'পূর্ণ</span>' : st.s === 'past' ? '<span class="sub">' + ic('ban') + 'শেষ হয়েছে</span>' : st.s === 'reserved' || st.s === 'reserved-open' ? '<span class="sub">' + ic('user-check') + 'সংরক্ষিত আসন</span>' : '';
    var cls = 'slot' + (sel ? ' is-selected' : st.s === 'few' || st.s === 'reserved-open' ? ' is-few' : st.s === 'full' || st.s === 'reserved' ? ' is-full' : st.s === 'past' ? ' is-past' : '');
    var dis = st.s === 'full' || st.s === 'past' || st.s === 'reserved';
    var res = st.s === 'reserved' ? ' data-res="no"' : st.s === 'reserved-open' ? ' data-res="yes"' : '';
    var why = st.s === 'past' ? 'এই আসার সময় শেষ হয়ে গেছে। পরের সময় বেছে নিন।' : st.s === 'reserved' ? 'এই সময়ে শুধু সংরক্ষিত আসন বাকি। এগুলো ' + WHO_RESERVED + ' নিতে পারবেন।' + (D.patient ? '' : ' রোগী এমন হলে আগে প্রোফাইলে তাঁর বয়স দিন।') : 'এই সময়ের সব আসন নেওয়া হয়ে গেছে। অন্য সময় বেছে নিন।';
    return '<button type="button" class="' + cls + '" aria-pressed="' + sel + '" data-act="pick-slot" data-start="' + start + '"' + res + (dis ? ' aria-disabled="true" aria-describedby="slot-r" data-why="' + why + '"' : '') + '><span>' + rng(start) + '</span>' + sub + '</button>';
  }
  route(/^#\/book\/time$/, function () {
    var D = S.draft; var g = guardBook(3); if (g) return { redirect: g };
    var d = dept(D.dept);
    if (!D.date || !inWindow(D.date) || deptClosed(d, D.date)) { D.date = nextOpenDate(d); D.start = null; }
    var p = patient(D.patient);
    if (D.start != null && ['full', 'past', 'reserved'].indexOf(slotState(D.dept, D.date, D.start, p).s) >= 0) D.start = null;
    var pills = '', days = DATA.bookDays();
    for (var i = 0; i < days.length; i++) {
      var x = days[i], closed = deptClosed(d, x), sel = x === D.date;
      pills += '<button type="button" class="datepill' + (sel ? ' is-selected' : closed ? ' is-closed' : '') + '" aria-pressed="' + sel + '" data-act="pick-date" data-date="' + x + '"' + (closed ? ' aria-disabled="true" aria-describedby="date-r" data-why="' + dfull(x) + ' ' + d.name + ' বিভাগ বন্ধ। অন্য দিন বেছে নিন।"' : '') + '><span>' + WDS[dow(x)] + '</span><span class="dn">' + dday(x) + '</span>' + (DATA.away(x) && !sel && !closed ? '<span class="why">' + DATA.away(x) + '</span>' : '') + (sel ? '<span class="why">' + ic('check', true) + (DATA.away(x) ? ' ' + DATA.away(x) : '') + '</span>' : closed ? '<span class="why">বন্ধ</span>' : '') + '</button>';
    }
    var groups = [['সকাল', '৯টা থেকে ১২টা', DATA.windowStarts.filter(function (s) { return s < 720; })], ['দুপুর', '১২টা থেকে ২টা', DATA.windowStarts.filter(function (s) { return s >= 720; })]];
    var gh = groups.map(function (g2) { return '<div class="stack-12"><div class="slotgroup-head"><span class="t-small t-strong">' + g2[0] + '</span><span class="t-tiny t-weak">' + g2[1] + '</span></div><div class="slotgrid is-range">' + g2[2].map(function (s) { return slotBtn(D, s); }).join('') + '</div></div>'; }).join('');
    var rs = !!D.resched, free = rs && booking(D.resched).status !== 'closed';
    var dockL2 = D.start != null ? 'আসার সময় ' + rng(D.start) : 'আসার সময় বাছা হয়নি';
    return {
      tab: 'appts', top: bookTop(rs ? 'সময় বদলান' : 'অ্যাপয়েন্টমেন্ট নিন'),
      body: (rs ? '<div class="stack-8"><h1 class="t-h2">নতুন সময় বাছুন</h1>' + (free ? '<p class="t-small t-weak">সময় একবার বদলানো যায়, কোনো ফি লাগবে না।</p>' : '') + '</div>' : steps(D.late ? 3 : 4, 'তারিখ ও আসার সময়')) +
        '<div class="t-small t-weak">' + d.name + ' বিভাগ, রুম ' + d.room + '</div>' +
        '<div class="stack-12"><div class="monthrow"><div class="t-h4">' + MON[parseD(D.date).getUTCMonth()] + ' ' + bn(parseD(D.date).getUTCFullYear()) + '</div><button type="button" class="btn btn-tertiary" data-act="open-cal">' + ic('calendar') + 'মাস দেখুন</button></div><div class="datestrip" role="group" aria-label="তারিখ">' + pills + '</div>' + reasonLine('date-r', '') + '</div>' +
        '<div class="stack-24">' + gh + '</div>' + reasonLine('slot-r', '') +
        noteBox('plain', 'info', 'এই সময়ের মধ্যে এলেই হবে। যিনি আগে পৌঁছাবেন, তিনি আগে ডাক পাবেন। কিছু আসন ' + WHO_RESERVED + 'র জন্য সংরক্ষিত।' + (eligible(p) ? ' ' + esc(p.name) + ' সংরক্ষিত আসন নিতে পারবেন। হাসপাতাল প্রমাণ দেখতে চাইতে পারে।' : '')),
      foot: '<div class="dock"><div class="sum"><div class="l1">' + dfull(D.date) + '</div><div class="l2">' + dockL2 + '</div></div>' + btn(rs ? 'নতুন সময় নিশ্চিত করুন' : 'সময় নিশ্চিত করুন', 'time-confirm', { block: false, unavailable: 'time-r', notReady: D.start == null, id: 'time-confirm' }) + reasonLine('time-r', '') + '</div>'
    };
  });
  H['pick-date'] = function (el) {
    if (el.getAttribute('aria-disabled') === 'true') { var w = el.getAttribute('data-why') || 'এই দিন বুক করা যায় না।'; if (UI.layer) { UI.calMsg = w; refreshCal(); } else setReason('date-r', w); return; }
    S.draft.date = el.getAttribute('data-date'); S.draft.start = null; save(); if (UI.layer) closeLayer(); rerender();
  };
  H['pick-slot'] = function (el) {
    if (el.getAttribute('aria-disabled') === 'true') { setReason('slot-r', el.getAttribute('data-why')); return; }
    S.draft.start = +el.getAttribute('data-start'); save(); rerender();
  };
  H['time-confirm'] = function () {
    var D = S.draft;
    if (D.start == null) { setReason('time-r', 'আসার সময় বাছা হয়নি। একটি সময় বেছে নিন।'); return; }
    if (D.resched) {
      var b = booking(D.resched); var wasClosed = b.status === 'closed';
      if (!canMove(b)) { S.draft = null; save(); replace('#/appt/' + b.id); return; }
      if (!wasClosed && b.date === D.date && b.start === D.start) { setReason('time-r', 'এটাই আপনার এখনকার সময়। অন্য সময় বেছে নিন।'); return; }
      if (!wasClosed) b.moved = true;
      b.date = D.date; b.start = D.start; if (wasClosed) b.status = 'confirmed';
      notify({ title: 'সময় বদলেছে', body: dept(b.dept).name + ' বিভাগ, ' + dfull(b.date) + ', আসার সময় ' + rng(b.start) + '।', icon: 'calendar-clock', to: '#/appt/' + b.id });
      S.draft = null; save(); replace('#/appt/' + b.id); toast('সময় বদলেছে', { type: 'success' }); return;
    }
    D.holdUntil = Date.now() + secs('HOLD_SECONDS') * 1000; save();
    toast('আসন ধরা হয়েছে', { type: 'success', ms: 3000 }); go('#/book/note');
  };

  function calHtml() {
    var D = S.draft, d = dept(D.dept);
    var cm = UI.calMonth || (UI.calMonth = { y: parseD(D.date).getUTCFullYear(), m: parseD(D.date).getUTCMonth() });
    var first = new Date(Date.UTC(cm.y, cm.m, 1)); var off = (first.getUTCDay() + 1) % 7; var days = new Date(Date.UTC(cm.y, cm.m + 1, 0)).getUTCDate();
    var todayM = parseD(DATA.TODAY).getUTCMonth(), todayY = parseD(DATA.TODAY).getUTCFullYear();
    var canPrev = cm.y > todayY || cm.m > todayM;
    var end = parseD(lastDay()), canNext = cm.y < end.getUTCFullYear() || (cm.y === end.getUTCFullYear() && cm.m < end.getUTCMonth());
    var heads = WDS.slice(6).concat(WDS.slice(0, 6)).map(function (n, i) { var full = WD.slice(6).concat(WD.slice(0, 6))[i]; return '<span class="cal-dow" aria-label="' + full + '"><span class="f">' + n + '</span><span class="s" aria-hidden="true">' + ['শ', 'র', 'সো', 'ম', 'বু', 'বৃ', 'শু'][i] + '</span></span>'; }).join('');
    var cells = ''; for (var k = 0; k < off; k++) cells += '<span></span>';
    for (var day = 1; day <= days; day++) {
      var x = cm.y + '-' + (cm.m + 1 < 10 ? '0' : '') + (cm.m + 1) + '-' + (day < 10 ? '0' : '') + day;
      var inw = inWindow(x), holiday = !DATA.isOpenDay(x), cl = holiday || (inw && deptClosed(d, x)), sel = x === D.date;
      var cls = 'cal-day' + (sel ? ' is-selected' : cl ? ' is-closed' : !inw ? ' is-past' : '') + (x === DATA.TODAY ? ' is-today' : '');
      var why = sel ? '<span class="why">' + ic('check', true) + '</span>' : cl ? '<span class="why"><span class="w">বন্ধ</span><span class="i">' + ic('ban', true) + '</span></span>' : '';
      var dis = cl || !inw;
      var outWhy = x < DATA.TODAY ? dfull(x) + ' পেরিয়ে গেছে। ' + windowWhy() : dfull(x) + ' এর বুকিং এখনো খোলেনি। ' + windowWhy();
      cells += '<button type="button" class="' + cls + '" data-act="pick-date" data-date="' + x + '" aria-pressed="' + sel + '"' + (dis ? ' aria-disabled="true" aria-describedby="date-r" data-why="' + (holiday ? HOLIDAY_WHY : cl ? dfull(x) + ' বিভাগ বন্ধ। অন্য দিন বেছে নিন।' : outWhy) + '"' : '') + ' aria-label="' + dfull(x) + '">' + bn(day) + why + '</button>';
    }
    return '<div id="calwrap" class="stack-12"><div class="cal"><div class="cal-head"><button type="button" class="iconbtn" data-act="cal-month" data-d="-1" aria-label="আগের মাস"' + (canPrev ? '' : ' aria-disabled="true"') + '>' + ic('chevron-left') + '</button><div class="t-h4" aria-live="polite">' + MON[cm.m] + ' ' + bn(cm.y) + '</div><button type="button" class="iconbtn" data-act="cal-month" data-d="1" aria-label="পরের মাস"' + (canNext ? '' : ' aria-disabled="true"') + '>' + ic('chevron-right') + '</button></div><div class="cal-grid" role="group" aria-label="' + MON[cm.m] + ' ' + bn(cm.y) + '">' + heads + cells + '</div></div>' + (UI.calMsg ? '<div role="status">' + noteBox('warning', 'circle-alert', UI.calMsg) + '</div>' : '') + noteBox('plain', 'info', HOLIDAY_WHY + ' ' + windowWhy() + ' বাছা যাবে ' + bookDaysText() + '। বন্ধ লেখা বা নিষেধ চিহ্ন মানে সেদিন বিভাগ বন্ধ।') + '</div>';
  }
  function refreshCal() { var w = $('#calwrap'); if (w) w.outerHTML = calHtml(); }
  H['open-cal'] = function () { UI.calMonth = null; UI.calMsg = ''; sheet('তারিখ বেছে নিন', calHtml()); };
  H['cal-month'] = function (el) {
    var cm = UI.calMonth;
    if (el.getAttribute('aria-disabled') === 'true') {
      UI.calMsg = +el.getAttribute('data-d') < 0 ? 'এর আগের মাসে বুক করা যায় না।' : windowWhy();
      refreshCal(); return;
    }
    UI.calMsg = ''; cm.m += +el.getAttribute('data-d'); if (cm.m > 11) { cm.m = 0; cm.y++; } if (cm.m < 0) { cm.m = 11; cm.y--; }
    refreshCal();
  };


  route(/^#\/book\/note$/, function () {
    var D = S.draft; var g = guardBook(4); if (g) return { redirect: g };
    var len = D.note.length, over = len > 500;
    return {
      tab: 'appts', top: bookTop('অ্যাপয়েন্টমেন্ট নিন'),
      body: steps(4, 'ডাক্তারের জন্য নোট') + holdBanner() +
        '<div class="field"><label class="field-label" for="nt">ডাক্তারের জন্য নোট <span class="field-tag">(না লিখলেও চলবে)</span></label><div class="field-hint">লক্ষণ, কত দিন ধরে, আগের ওষুধ বা অ্যালার্জির কথা লিখুন। ডাক্তার দেখার আগে নোটটি পড়বেন।</div>' +
        '<div id="nt-err">' + (over ? '<div class="field-error" id="nt-e">' + ic('circle-alert', true) + '<span>নোট সর্বোচ্চ ৫০০ অক্ষরের হতে পারে। ' + bn(len - 500) + ' অক্ষর কমান।</span></div>' : '') + '</div>' +
        '<div class="input is-textarea' + (over ? ' is-error' : '') + '" id="nt-box"><textarea id="nt" placeholder="যেমন ৩ দিন ধরে জ্বর ও কাশি" data-oninput="note-input">' + esc(D.note) + '</textarea>' + micBtn('nt') + '</div><div class="t-tiny t-weak" id="nt-count">' + bn(len) + ' অক্ষর, সর্বোচ্চ ৫০০</div></div>',
      foot: actionbar(btn('পেমেন্টে যান', 'note-next', { unavailable: 'nt-r' }) + reasonLine('nt-r', ''))
    };
  });
  H['note-input'] = function (el) {
    var D = S.draft; D.note = el.value; save(); var len = D.note.length, over = len > 500;
    $('#nt-count').textContent = bn(len) + ' অক্ষর, সর্বোচ্চ ৫০০';
    $('#nt-box').classList.toggle('is-error', over);
    $('#nt-err').innerHTML = over ? '<div class="field-error" id="nt-e">' + ic('circle-alert', true) + '<span>নোট সর্বোচ্চ ৫০০ অক্ষরের হতে পারে। ' + bn(len - 500) + ' অক্ষর কমান।</span></div>' : '';
    setReason('nt-r', '');
  };
  H['note-next'] = function () {
    var D = S.draft;
    if (D.note.length > 500) { setReason('nt-r', 'নোট ৫০০ অক্ষরের বেশি। ' + bn(D.note.length - 500) + ' অক্ষর কমিয়ে আবার চাপুন।'); return; }
    if (holdLeft() <= 0) { rerender(); toast('আসনের সময় শেষ। আবার আসন নিন।', { type: 'warning' }); return; }
    go('#/book/pay');
  };


  var METHODS = { bkash: ['বিকাশ', 'মোবাইল অ্যাপ থেকে পরিশোধ'], nagad: ['নগদ', 'মোবাইল অ্যাপ থেকে পরিশোধ'], bqr: ['বাংলা কিউআর', 'যেকোনো ব্যাংক বা মোবাইল অ্যাপ দিয়ে স্ক্যান করে পরিশোধ'], cash: ['কাউন্টারে নগদ টাকা', 'হাসপাতালের কাউন্টারে পরিশোধ'] };
  function payDemo() {
    if (LIVE) return '';
    return '<fieldset class="demo-box note is-plain" style="display:flex;flex-direction:column"><legend class="t-small t-strong">ডেমো নিয়ন্ত্রণ, আসল অ্যাপে থাকবে না</legend><div class="t-small">অনলাইন পেমেন্টের ফল বাছুন।</div>' +
      '<label class="choice"><input type="radio" name="dpay" value="success"' + (S.demo.pay === 'success' ? ' checked' : '') + ' data-act="demo-pay"><span class="radio"></span><span>পেমেন্ট সফল হবে</span></label><label class="choice"><input type="radio" name="dpay" value="fail"' + (S.demo.pay === 'fail' ? ' checked' : '') + ' data-act="demo-pay"><span class="radio"></span><span>পেমেন্ট ব্যর্থ হবে</span></label></fieldset>';
  }
  route(/^#\/book\/pay$/, function () {
    var D = S.draft; var g = guardBook(4); if (g) return { redirect: g };
    var d = dept(D.dept), p = patient(D.patient);
    var rows = Object.keys(METHODS).map(function (k) { return '<label class="payrow"><span class="who"><span class="n blk">' + METHODS[k][0] + '</span><span class="m blk">' + METHODS[k][1] + '</span></span><input type="radio" name="pm" value="' + k + '"' + (D.method === k ? ' checked' : '') + ' data-act="pick-method"><span class="radio"></span></label>'; }).join('');
    var cash = D.method === 'cash';
    var info = cash ? noteBox('warning', 'banknote', 'আপনার সময় ধরে রাখা হবে। কাউন্টারে বা কিওস্কে ১০ টাকা জমা দিয়ে টিকিট নিন। ' + tm(D.start + 30) + ' এর মধ্যে না এলে সময়টি ছেড়ে দেওয়া হবে।') : noteBox('plain', 'info', 'অনলাইনে পেমেন্ট করলে মোবাইল সেবার চার্জ আলাদা লাগতে পারে। অনলাইনে দেওয়া টাকা ফেরত হয় না।');
    return {
      tab: 'appts', top: bookTop('অ্যাপয়েন্টমেন্ট নিন'),
      body: steps(5, 'পেমেন্ট') + holdBanner() +
        '<div class="listcard"><div class="ptr"><span class="t-weak">বিভাগ</span><span class="t-strong">' + d.name + ', রুম ' + d.room + '</span></div><div class="ptr"><span class="t-weak">আসার সময়</span><span class="t-strong">' + dwhen(D.date) + ', ' + rng(D.start) + '</span></div><div class="ptr"><span class="t-weak">রোগী</span><span class="t-strong">' + esc(p.name) + '</span></div><div class="ptr"><span class="t-weak">টিকিটের মূল্য</span><span class="t-strong">' + bn(DATA.FEE) + ' টাকা</span></div></div>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="padding:0 0 8px">কীভাবে দেবেন</legend>' + rows + '</fieldset>' + info + payDemo(),
      foot: actionbar(btn(cash ? 'অ্যাপয়েন্টমেন্ট নিশ্চিত করুন' : bn(DATA.FEE) + ' টাকা দিন', 'pay-go', { id: 'pay-go', unavailable: 'pay-r' }) + reasonLine('pay-r', ''))
    };
  });
  H['pick-method'] = function (el) { S.draft.method = el.value; save(); rerender(); };
  H['demo-pay'] = function (el) { S.demo.pay = el.value; save(); toast(el.value === 'fail' ? 'পেমেন্ট ব্যর্থ হবে' : 'পেমেন্ট সফল হবে', { type: 'info', ms: 2000 }); };
  function finalizeBooking() {
    var D = S.draft, id = 'b' + (S.nextBooking++), cash = D.method === 'cash';
    var b = { id: id, patient: D.patient, hospital: D.hospital, dept: D.dept, date: D.date, start: D.start, status: cash ? 'cash_due' : 'confirmed', pay: D.method, ticket: S.nextTicket++, note: D.note, token: null };
    S.bookings.push(b); S.lastBookingId = id; S.draft = null;
    notify({ title: cash ? 'সময় ধরে রাখা হয়েছে' : 'অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে', body: dept(b.dept).name + ' বিভাগ, রুম ' + dept(b.dept).room + ', ' + dfull(b.date) + ', আসার সময় ' + rng(b.start) + '।', icon: cash ? 'banknote' : 'circle-check', to: '#/appt/' + id });
    save(); return b;
  }
  H['pay-go'] = function (el) {
    var D = S.draft;
    if (holdLeft() <= 0) { rerender(); toast('আসনের সময় শেষ। আবার আসন নিন।', { type: 'warning' }); return; }
    if (!needNet()) return;
    var cash = D.method === 'cash', qr = D.method === 'bqr';

    if (qr && curHash !== '#/book/qr') { if (curHash === '#/book/failed') replace('#/book/qr'); else go('#/book/qr'); return; }
    el.classList.add('is-busy');
    setTimeout(function () {
      if (qr && (curHash !== '#/book/qr' || S.draft !== D)) return; 
      if (!cash && S.demo.pay === 'fail') { if (qr) replace('#/book/failed'); else go('#/book/failed'); return; }
      var b = finalizeBooking(); replace('#/book/done/' + b.id); toast('আমার অ্যাপয়েন্টমেন্টে যোগ হয়েছে', { type: 'success' });
    }, 1200);
  };


  route(/^#\/book\/qr$/, function () {
    var D = S.draft; var g = guardBook(4); if (g) return { redirect: g };
    if (D.method !== 'bqr') return { redirect: '#/book/pay' };
    return {
      tab: 'appts', top: topDetail('বাংলা কিউআর', '#/book/pay'),
      body: steps(5, 'পেমেন্ট') + holdBanner() +
        '<div class="camera is-qr">' + ic('qr-code') + '<div class="t-strong">যেকোনো ব্যাংক বা মোবাইল ব্যাংকিং অ্যাপ দিয়ে কোডটি স্ক্যান করুন</div></div>' +
        '<div class="listcard"><div class="ptr"><span class="t-weak">টিকিটের মূল্য</span><span class="t-strong">' + bn(DATA.FEE) + ' টাকা</span></div></div>' + payDemo(),
      foot: actionbar(btn('পেমেন্ট যাচাই করুন', 'pay-go', { id: 'pay-go', unavailable: 'pay-r' }) + reasonLine('pay-r', ''))
    };
  });


  route(/^#\/book\/failed$/, function () {
    var D = S.draft; var g = guardBook(4); if (g) return { redirect: g };
    var d = dept(D.dept);
    return {
      tab: 'appts', top: bookTop('পেমেন্ট'),
      body: holdBanner() + '<div class="empty"><span class="disc is-error">' + ic('circle-x') + '</span><div class="t-h3">পেমেন্ট হয়নি</div><div class="t-weak">' + METHODS[D.method][0] + (D.method === 'bqr' ? ' দিয়ে' : ' থেকে') + ' পেমেন্ট সম্পন্ন হয়নি। আপনার আসনটি এখনো ধরা আছে।</div></div>' +
        '<div class="listcard"><div class="ptr"><span class="t-weak">বিভাগ</span><span class="t-strong">' + d.name + ', রুম ' + d.room + '</span></div><div class="ptr"><span class="t-weak">আসার সময়</span><span class="t-strong">' + dwhen(D.date) + ', ' + rng(D.start) + '</span></div></div>',
      foot: actionbar(btn('আবার চেষ্টা করুন', 'pay-go') + btn('অন্যভাবে দিন', 'pay-other', { kind: 'secondary' }))
    };
  });
  H['pay-other'] = function () { replace('#/book/pay'); };


  route(/^#\/book\/done\/(\w+)$/, function (id) {
    var b = booking(id); if (!b) return errorView('অ্যাপয়েন্টমেন্ট পাওয়া যায়নি', 'কোড ৪০৪');
    var d = dept(b.dept), cash = b.status === 'cash_due';
    var how = cash ? 'কাউন্টারে বা কিওস্কে ১০ টাকা জমা দিয়ে টিকিট নিন। টাকা জমা দিলেই পৌঁছানো নিশ্চিত হবে। আলাদা বোতাম চাপতে হবে না।' : 'হাসপাতালে পৌঁছে অ্যাপে "টিকিট প্রিন্ট করুন" চাপুন। ফোনের ক্যামেরা খুলবে। কিওস্কের QR কোডে ধরলেই টিকিট ছাপা হবে।';
    return {
      tab: 'appts', top: topDetail('অ্যাপয়েন্টমেন্ট', '#/appts'),
      body: '<div class="empty" style="padding:0"><span class="disc is-success">' + ic('circle-check') + '</span><div class="t-h3">' + (cash ? 'সময় ধরে রাখা হয়েছে' : 'অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে') + '</div><div class="t-weak">' + (cash ? tm(b.start + 30) + ' এর মধ্যে এসে টাকা জমা দিন। না এলে সময়টি ছেড়ে দেওয়া হবে। ' + tm(b.start + 15) + ' এ মনে করিয়ে দেব।' : 'রওনা দেওয়ার সময় হলে জানাব।') + '</div></div>' +
        '<div class="ticket"><div class="top"><div class="head">' + statusBadge(b) + '<span class="t-tiny t-weak">অ্যাপয়েন্টমেন্ট</span></div><div class="t-tiny t-weak">টিকিট নম্বর</div><div class="big"><span class="t-token num">#' + bn(b.ticket) + '</span><div class="txt"><div class="t-small t-strong">' + dwhen(b.date) + '</div><div class="t-small t-weak">আসার সময় ' + rng(b.start) + '</div></div></div></div><div class="perf"></div><div class="cols"><div><div class="k">বিভাগ</div><div class="v">' + d.name + '</div></div><div><div class="k">রুম</div><div class="v">' + d.room + '</div></div><div><div class="k">রোগী</div><div class="v">' + esc(patientName(b.patient)) + '</div></div></div></div>' +
        '<div class="card-list"><div class="row">' + ic(cash ? 'banknote' : 'wallet').replace(/icon-(banknote|wallet)"/, 'icon-$1 lead"') + '<span class="label">১০ টাকা, ' + (cash ? 'হাসপাতালে নগদে বাকি' : METHODS[b.pay][0] + (b.pay === 'bqr' ? ' দিয়ে' : 'তে') + ' পরিশোধিত').replace('বিকাশতে', 'বিকাশে').replace('নগদতে', 'নগদে') + '</span></div></div>' +
        '<div class="stack-8"><h2 class="group-title">হাসপাতালে পৌঁছে কী করবেন</h2><p class="t-small t-weak">' + how + '</p></div>',
      foot: actionbar(btn('অ্যাপয়েন্টমেন্ট দেখুন', 'nav', { data: ' data-to="#/appt/' + b.id + '"' }) + moveBtn(b, { kind: 'secondary' }) + btn('হোমে যান', 'nav', { kind: 'tertiary', data: ' data-to="#/home"' }))
    };
  });


  function topTab(title) { return '<div class="topbar"><span></span><div class="title">' + esc(title) + '</div><div class="slot-r"><button type="button" class="iconbtn" data-act="open-help" aria-label="সাহায্য">' + ic('circle-help') + '</button></div></div>'; }
  function switcherBtn() { var p = active(); if (!p) return ''; return '<div class="hrow"><button type="button" class="switcher" data-act="open-switcher" aria-label="রোগী বদলান"><span class="avatar" aria-hidden="true">' + esc(p.short) + '</span><span class="nm">' + esc(p.name) + '</span>' + ic('chevrons-up-down') + '</button></div>'; }
  function chev() { return ic('chevron-right').replace('icon-chevron-right"', 'icon-chevron-right chev"'); }
  function apptCard(b) {
    var d = dept(b.dept);
    var goText = b.status === 'closed' ? 'নতুন সময় বাছুন' : (b.status === 'arrived' || b.status === 'called' || b.status === 'missed') ? 'লাইভ সিরিয়াল দেখুন' : b.status === 'done' ? 'বিস্তারিত দেখুন' : b.status === 'cancelled' ? 'বিস্তারিত দেখুন' : 'টিকিট দেখুন';
    var to = (b.status === 'arrived' || b.status === 'called' || b.status === 'missed') ? '#/live/' + b.id : '#/appt/' + b.id;
    var extra = b.status === 'closed' ? '<div class="t-small t-weak">' + dfull(b.date) + ' ' + d.name + ' বিভাগ বন্ধ, তাই সময় বাতিল হয়েছে। নতুন সময় নিলে আবার ১০ টাকা লাগবে না।</div>' : b.status === 'cash_due' ? '<div class="t-small t-weak">টাকা হাসপাতালে জমা দেবেন। ' + tm(b.start + 30) + ' এর মধ্যে না এলে সময়টি ছেড়ে দেওয়া হবে।</div>' : b.status === 'cancelled' ? '<div class="t-small t-weak">কারণ: ' + esc(b.reason || '') + '</div>' : '';
    return '<div class="listcard"><div class="h"><div><div class="t-tiny t-weak">' + esc(patientName(b.patient)) + '</div><div class="t-body t-strong">' + d.name + ', রুম ' + d.room + '</div></div>' + statusBadge(b) + '</div><div class="stack-8"><div class="meta">' + ic('calendar', true) + dwhen(b.date) + '</div><div class="meta">' + ic('clock', true) + 'আসার সময় ' + rng(b.start) + '</div><div class="meta">' + ic('ticket', true) + 'টিকিট #' + bn(b.ticket) + (b.token ? ', টোকেন ' + bn(b.token) : '') + '</div></div>' + extra + '<a class="go" href="' + to + '"><span>' + goText + '</span>' + ic('chevron-right') + '</a></div>';
  }
  route(/^#\/appts$/, function () {
    var p = active() || { id: null }; var tab = UI.tab;
    var groups = [['upcoming', 'সামনের'], ['done', 'আগের'], ['cancelled', 'বাতিল']];
    var tabs = '<div class="slotgrid is-three" role="group" aria-label="অ্যাপয়েন্টমেন্টের তালিকা">' + groups.map(function (g) { var n = myBookings(p.id, g[0]).length, sel = g[0] === tab; return '<button type="button" class="slot' + (sel ? ' is-selected' : '') + '" aria-pressed="' + sel + '" data-act="appt-tab" data-tab="' + g[0] + '"><span>' + g[1] + '</span><span class="sub">' + (sel ? ic('check') : '') + bn(n) + 'টি</span></button>'; }).join('') + '</div>';
    var list = myBookings(p.id, tab);
    var empties = { upcoming: ['calendar-x', 'সামনে কোনো অ্যাপয়েন্টমেন্ট নেই', 'অ্যাপয়েন্টমেন্ট নিলে এখানে দেখা যাবে।'], done: ['calendar-check', 'আগের কোনো ভিজিট নেই', 'দেখা শেষ হলে এখানে জমা থাকবে।'], cancelled: ['calendar-x', 'কোনো অ্যাপয়েন্টমেন্ট বাতিল হয়নি', ''] }[tab];
    return {
      tab: 'appts', top: topTab('অ্যাপয়েন্টমেন্ট'), foot: bottomNav('appts'),
      body: switcherBtn() + btn('নতুন অ্যাপয়েন্টমেন্ট', 'nav', { data: ' data-to="#/new"', icon: 'plus' }) + tabs +
        (list.length ? '<div class="pg-tight">' + list.map(apptCard).join('') + '</div>' : emptyState(empties[0], empties[1], empties[2]))
    };
  });
  H['appt-tab'] = function (el) { UI.tab = el.getAttribute('data-tab'); rerender(); };



  function canMove(b) { return b.status === 'closed' || !b.moved; }
  var MOVED_WHY = 'সময় একবার বদলানো যায়, আপনি আগেই বদলেছেন।';
  function moveBtn(b, o) { return canMove(b) ? btn('সময় বদলান', 'resched', Object.assign({ data: ' data-id="' + b.id + '"' }, o || {})) : reasonLine('mv-r', MOVED_WHY); }


  function detailTicket(b) {
    var d = dept(b.dept);
    return '<div class="ticket"><div class="top"><div class="head">' + statusBadge(b) + '<span class="t-tiny t-weak">অ্যাপয়েন্টমেন্ট</span></div><div class="t-tiny t-weak">টিকিট নম্বর</div><div class="big"><span class="t-token num">#' + bn(b.ticket) + '</span><div class="txt"><div class="t-small t-strong">' + dwhen(b.date) + '</div><div class="t-small t-weak">আসার সময় ' + rng(b.start) + '</div></div></div></div><div class="perf"></div><div class="cols"><div><div class="k">বিভাগ</div><div class="v">' + d.name + '</div></div><div><div class="k">রুম</div><div class="v">' + d.room + '</div></div><div><div class="k">রোগী</div><div class="v">' + esc(patientName(b.patient)) + '</div></div>' + (b.token ? '<div><div class="k">টোকেন</div><div class="v">' + bn(b.token) + '</div></div>' : '') + '</div></div>';
  }
  function printReason(b) { return b.date !== DATA.TODAY ? 'টিকিট প্রিন্ট করা যাবে ' + dwhen(b.date) + ', ' + printFrom(b) + ' থেকে।' : 'এখনো ' + printFrom(b) + ' হয়নি। ' + printFrom(b) + ' থেকে টিকিট প্রিন্ট করা যাবে।'; }
  route(/^#\/appt\/(\w+)$/, function (id) {
    var b = booking(id); if (!b) return errorView('অ্যাপয়েন্টমেন্ট পাওয়া যায়নি', 'কোড ৪০৪');
    var d = dept(b.dept), st = b.status, acts = '', body = detailTicket(b);
    var rows = '<div class="card-list">' +
      '<div class="row">' + ic('map-pin').replace('icon-map-pin"', 'icon-map-pin lead"') + '<span class="label">' + hosp(b.hospital || S.hospital).name + '</span></div>' +
      (st === 'cancelled' ? '' : '<a class="row" href="#/route/' + (b.hospital || S.hospital) + '/' + b.dept + '">' + ic('route').replace('icon-route"', 'icon-route lead"') + '<span class="label">রুমের পথ দেখুন</span>' + chev() + '</a>') +
      '<div class="row">' + ic('wallet').replace('icon-wallet"', 'icon-wallet lead"') + '<span class="label">১০ টাকা, ' + (b.pay === 'cash' ? 'হাসপাতালে নগদে' : METHODS[b.pay][0] + ' দিয়ে') + (st === 'cash_due' ? ' বাকি' : st === 'cancelled' ? '' : ' পরিশোধিত') + '</span></div>' +
      (b.note ? '<div class="row">' + ic('file-text').replace('icon-file-text"', 'icon-file-text lead"') + '<span class="label"><span class="t-tiny t-weak blk">ডাক্তারের জন্য নোট</span>' + esc(b.note) + '</span></div>' : '') + '</div>';
    var info = '';
    if (st === 'confirmed') info = noteBox('info', 'bell', 'রওনা দেওয়ার সময় হলে জানাব। হাসপাতালে পৌঁছে অ্যাপে "টিকিট প্রিন্ট করুন" চাপুন। কিওস্কের QR কোডে ক্যামেরা ধরলেই টিকিট ছাপা হবে।');
    if (st === 'cash_due') info = noteBox('warning', 'banknote', 'কাউন্টারে বা কিওস্কে ১০ টাকা জমা দিয়ে টিকিট নিন। টাকা জমা দিলেই পৌঁছানো নিশ্চিত হবে। ' + tm(b.start + 30) + ' এর মধ্যে না এলে সময়টি ছেড়ে দেওয়া হবে।');
    if (st === 'closed') info = noteBox('error', 'door-closed', dfull(b.date) + ' ' + d.name + ' বিভাগ বন্ধ, তাই সময় বাতিল হয়েছে। নতুন সময় নিলে আবার ১০ টাকা লাগবে না।');
    var r = st === 'done' ? rec(b.id) : null, due = S.feedbackDue && S.feedbackDue[b.id];
    var fresh = !!r && !b.care && (b.rxDate || b.date) === DATA.TODAY;
    if (r && b.care) info = section('চিকিৎসার ধাপ', carePlan(b));
    else if (fresh) info = section('ডাক্তার দেখানোর পরে', '<div class="card-list">' +
      '<div class="row">' + ic('pill').replace('icon-pill"', 'icon-pill lead"') + '<span class="label"><span class="t-small t-strong blk">' + bn(r.meds.length) + 'টি ওষুধ নিন</span><span class="t-tiny t-weak blk">' + DATA.PHARMACY + '</span></span></div>' +
      (r.next ? '<div class="row">' + ic('calendar').replace('icon-calendar"', 'icon-calendar lead"') + '<span class="label"><span class="t-small t-strong blk">আবার দেখাতে আসুন</span><span class="t-tiny t-weak blk">' + dwhen(r.next) + '</span></span></div>' : '') + '</div>');
    else if (st === 'done' && r) rows = '<div class="card-list"><a class="row" href="#/rx/' + b.id + '">' + ic('file-text').replace('icon-file-text"', 'icon-file-text lead"') + '<span class="label"><span class="t-small t-strong blk">প্রেসক্রিপশন দেখুন</span><span class="t-tiny t-weak blk">' + bn(r.meds.length) + 'টি ওষুধ</span></span>' + chev() + '</a></div>' + rows;
    if (st === 'cancelled') info = noteBox('plain', 'info', 'কারণ: ' + esc(b.reason || ''));
    var askFeedback = st === 'done' && !b.care && !b.feedback && !(fresh && !(due && due.sent));
    if (askFeedback) info += '<div class="listcard is-outlined"><p class="t-small">' + FB_LINE + '</p>' + btn('মতামত দিন', 'nav', { data: ' data-to="#/feedback/' + b.id + '"' }) + '</div>';
    else if (st === 'done' && b.feedback) info += noteBox('success', 'circle-check', 'মতামত পাঠানো হয়েছে। ধন্যবাদ।');
    var demo = careDemo(b);
    if (!LIVE && fresh && !b.feedback && due && !due.sent) demo = '<fieldset class="demo-box note is-plain" style="display:flex;flex-direction:column"><legend class="t-small t-strong">ডেমো নিয়ন্ত্রণ</legend><div class="t-small">হাসপাতাল থেকে বের হওয়ার পরে, ' + dueTime(due.at) + 'টায় মতামতের অনুরোধ যায়।</div><button type="button" class="btn btn-secondary" data-act="demo-evening" data-id="' + b.id + '">সময় এগিয়ে ' + dueTime(due.at) + ' করুন</button></fieldset>';
    if (!LIVE && st === 'cash_due') demo = '<fieldset class="demo-box note is-plain" style="display:flex;flex-direction:column"><legend class="t-small t-strong">ডেমো নিয়ন্ত্রণ</legend><div class="t-small">কাউন্টারে টাকা জমা দিলে কী হয় দেখুন।</div><button type="button" class="btn btn-secondary" data-act="demo-cash" data-id="' + b.id + '">কাউন্টারে ১০ টাকা জমা হয়েছে</button></fieldset>';
    if (st === 'confirmed') { var ok = canPrint(b); acts = btn('টিকিট প্রিন্ট করুন', 'print-start', { id: 'print-btn', data: ' data-id="' + b.id + '"', unavailable: 'pr-r', notReady: !ok }) + reasonLine('pr-r', '') + moveBtn(b, { kind: 'secondary' }); }
    else if (st === 'cash_due') acts = moveBtn(b);
    else if (st === 'arrived' || st === 'called' || st === 'missed') acts = btn('লাইভ সিরিয়াল দেখুন', 'nav', { data: ' data-to="#/live/' + b.id + '"' });
    else if (st === 'closed') acts = btn('নতুন সময় বাছুন', 'resched', { data: ' data-id="' + b.id + '"' });
    else if (r && b.care) acts = btn('পরীক্ষার তালিকা দেখুন', 'nav', { data: ' data-to="#/tests/' + b.id + '"' });
    else if (fresh) acts = btn('প্রেসক্রিপশন দেখুন', 'nav', { data: ' data-to="#/rx/' + b.id + '"' });
    else acts = btn(st === 'done' ? 'নতুন অ্যাপয়েন্টমেন্ট নিন' : 'আবার অ্যাপয়েন্টমেন্ট নিন', 'rebook', { kind: askFeedback ? 'secondary' : 'primary', data: ' data-id="' + b.id + '"' });
    return { tab: 'appts', top: topDetail('অ্যাপয়েন্টমেন্ট', '#/appts'), body: body + info + rows + (st === 'confirmed' || st === 'cash_due' ? '<div class="leave">' + btn('অ্যাপয়েন্টমেন্ট বাতিল করুন', 'cancel-ask', { kind: 'tertiary', destructive: true, data: ' data-id="' + b.id + '"' }) + '</div>' : '') + demo, foot: actionbar(acts + homeBtn()) };
  });
  H['resched'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    if (!canMove(b)) { toast(MOVED_WHY, { type: 'info' }); return; }
    startDraft({ patient: b.patient, hospital: b.hospital, dept: b.dept, note: b.note, method: b.pay, resched: b.id }); go('#/book/time');
  };
  H['rebook'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    startDraft({ patient: b.patient, hospital: b.hospital, dept: b.status === 'cancelled' ? b.dept : null }); go(b.status === 'cancelled' ? '#/book/time' : '#/book/dept');
  };
  H['demo-cash'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    b.status = 'arrived'; b.token = S.queue.serving + 6; S.queue.updated = Date.now(); qAcc = 0;
    notify({ title: 'পৌঁছানো নিশ্চিত হয়েছে', body: 'টাকা জমা হয়েছে। আপনার টোকেন ' + bn(b.token) + '।', icon: 'circle-check', to: '#/live/' + b.id });
    save(); go('#/live/' + b.id); toast('টাকা জমা হয়েছে। টোকেন ' + bn(b.token), { type: 'success' });
  };

  H['cancel-ask'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    var rs = DATA.reasons.map(function (r, i) { return '<label class="choice"><input type="radio" name="cr" value="' + i + '"' + (i === 0 ? ' checked' : '') + '><span class="radio"></span><span>' + r + '</span></label>'; }).join('');
    sheet('অ্যাপয়েন্টমেন্ট বাতিল করবেন?', '<div class="t-small t-weak">কারণ জানালে আসনটি অন্য রোগী পাবেন।</div><fieldset style="border:0;margin:0;padding:0"><legend class="vh">কারণ</legend>' + rs + '</fieldset>' + (b.status === 'cash_due' ? noteBox('plain', 'info', 'কোনো টাকা জমা হয়নি।') : noteBox('warning', 'wallet', 'অনলাইনে দেওয়া ১০ টাকা ফেরত হয় না।')) + '<div class="stack-16">' + btn('অ্যাপয়েন্টমেন্ট বাতিল করুন', 'cancel-do', { destructive: true, data: ' data-id="' + b.id + '"' }) + btn('অ্যাপয়েন্টমেন্ট রাখুন', 'close-layer', { kind: 'tertiary' }) + '</div>');
  };
  H['cancel-do'] = function (el) {
    var b = booking(el.getAttribute('data-id')); var r = $('#layer input[name="cr"]:checked');
    b.prevStatus = b.status; b.status = 'cancelled'; b.reason = DATA.reasons[r ? +r.value : 0];
    notify({ title: 'অ্যাপয়েন্টমেন্ট বাতিল হয়েছে', body: dept(b.dept).name + ' বিভাগ, ' + dfull(b.date) + '।', icon: 'ban', to: '#/appt/' + b.id });
    save(); closeLayer(); UI.tab = 'upcoming'; replace('#/appts');
    toast('অ্যাপয়েন্টমেন্ট বাতিল হয়েছে', { type: 'info', ms: 8000, action: { label: 'ফিরিয়ে আনুন', act: 'cancel-undo', data: ' data-id="' + b.id + '"' } });
  };
  H['cancel-undo'] = function (el) {
    var b = booking(el.getAttribute('data-id')); if (!b || b.status !== 'cancelled') return;
    b.status = b.prevStatus || 'confirmed'; b.reason = ''; save(); H['close-toast'](el); rerender(); toast('অ্যাপয়েন্টমেন্ট ফিরে এসেছে', { type: 'success', ms: 3000 });
  };


  H['print-start'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    if (!canPrint(b)) { var r = el.getAttribute('aria-describedby'); if (r && document.getElementById(r)) setReason(r, printReason(b)); else toast(printReason(b), { type: 'warning' }); return; }
    if (!needNet()) return;
    sheet('কিওস্কের QR কোড স্ক্যান', '<div class="camera">' + ic('scan-line') + '<div class="t-strong">কিওস্কের পর্দার QR কোডে ক্যামেরা ধরুন</div><div class="t-small t-weak">কোড স্ক্যান হলেই টিকিট ছাপা হবে।</div></div>' + noteBox('plain', 'info', LIVE ? 'এখানে কিওস্ক নেই, তাই ক্যামেরা খুলবে না। বোতাম চাপলেই স্ক্যান হয়েছে ধরা হবে।' : 'ডেমোতে আসল ক্যামেরা খোলে না।') + '<div class="stack-16">' + btn(LIVE ? 'কোড স্ক্যান করুন' : 'কোড স্ক্যান করুন (ডেমো)', 'print-scan', { data: ' data-id="' + b.id + '"' }) + btn('বাতিল করুন', 'close-layer', { kind: 'tertiary' }) + '</div>');
  };
  H['print-scan'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    b.status = 'arrived'; b.token = S.queue.serving + 6; S.queue.updated = Date.now(); qAcc = 0;
    notify({ title: 'পৌঁছানো নিশ্চিত হয়েছে', body: 'আপনার টোকেন ' + bn(b.token) + '। আপনার আগে ' + bn(ahead(b)) + ' জন।', icon: 'circle-check', to: '#/live/' + b.id });
    save(); closeLayer(); replace('#/appt/' + b.id + '/printed');
  };
  route(/^#\/appt\/(\w+)\/printed$/, function (id) {
    var b = booking(id); if (!b || !b.token) return { redirect: '#/appt/' + id };
    return {
      tab: 'appts', top: topDetail('টিকিট প্রিন্ট', '#/appts'),
      body: '<div class="empty" style="padding:0"><span class="disc is-success">' + ic('printer') + '</span><div class="t-h3">টিকিট ছাপা হচ্ছে</div><div class="t-weak">কিওস্ক থেকে টিকিট নিন। আপনার পৌঁছানো নিশ্চিত হয়েছে।</div></div>' + liveTicket(b) + noteBox('plain', 'bell', 'ডাকলে অ্যাপে জানানো হবে। এখন বসে অপেক্ষা করুন।'),
      foot: actionbar(btn('লাইভ সিরিয়াল দেখুন', 'nav', { data: ' data-to="#/live/' + b.id + '"' }) + homeBtn())
    };
  });


  route(/^#\/live\/(\w+)$/, function (id) {
    var b = booking(id);
    if (!b || ['arrived', 'called', 'missed'].indexOf(b.status) < 0) return { redirect: '#/appt/' + id };
    var d = dept(b.dept), a = ahead(b);
    var rows = '<div class="qrow"><span class="serial">' + bn(S.queue.serving) + '</span><div class="who"><div class="t-small t-strong">টোকেন ' + bn(S.queue.serving) + '</div></div>' + badge('info', 'radio', 'এখন চলছে') + '</div>';
    for (var t = S.queue.serving + 1; t < b.token && t <= S.queue.serving + 4; t++) rows += '<div class="qrow"><span class="serial">' + bn(t) + '</span><div class="who"><div class="t-small t-strong">টোকেন ' + bn(t) + '</div></div>' + badge('warning', 'clock', 'অপেক্ষায়') + '</div>';
    rows += '<div class="qrow is-mine"><span class="serial">' + bn(b.token) + '</span><div class="who"><div class="t-small t-strong">আপনার টোকেন</div></div>' + (b.status === 'called' ? badge('warning', 'bell-ring', 'ডাক এসেছে') : badge('warning', 'clock', 'অপেক্ষায়')) + '</div>';
    var prog = Math.max(0, Math.min(100, Math.round((S.queue.serving - 12) / Math.max(1, b.token - 12) * 100)));
    var demo = b.status === 'arrived' ? '<button type="button" class="btn btn-secondary" data-act="demo-advance">সিরিয়াল এক ধাপ এগিয়ে নিন</button>' : b.status === 'called' ? '<button type="button" class="btn btn-secondary" data-act="demo-enter" data-id="' + b.id + '">ডাকে সাড়া দিয়ে রুমে গেছি</button>' : '<button type="button" class="btn btn-secondary" data-act="demo-reslot" data-id="' + b.id + '">ফাঁকা ঘরে ডাক এসেছে</button>';
    return {
      tab: 'appts', top: topDetail('লাইভ সিরিয়াল', '#/home'),
      body: (b.status === 'called' ? callBanner() : '') + (b.status === 'missed' ? noteBox('error', 'circle-x', 'আপনি ডাকের ১০ মিনিটের মধ্যে রুমে যাননি। পরের ফাঁকা ঘরে ডাক পাবেন।') : '') +
        liveTicket(b) +
        '<div class="waitboard"><div class="tiles"><div class="roomtile is-mine"><div class="t-small t-strong">রুম ' + d.room + '</div><div class="progress"><span style="width:' + prog + '%"></span></div><div class="t-tiny t-strong t-brand">আপনার রুম</div></div></div></div>' +
        '<div class="stack-8"><h2 class="group-title">সারি</h2><div class="qlist">' + rows + '</div></div>' +
        '<div class="stack-8"><h2 class="group-title">গুরুত্বপূর্ণ তথ্য</h2><div class="card-list"><div class="row">' + ic('door-open').replace('icon-door-open"', 'icon-door-open lead"') + '<span class="label">ডাক এলে রুম ' + d.room + ' এ যান।</span></div><div class="row">' + ic('bell').replace('icon-bell"', 'icon-bell lead"') + '<span class="label">ডাক অ্যাপে ও অপেক্ষার জায়গার স্ক্রিনে জানানো হবে।</span></div><div class="row">' + ic('timer').replace('icon-timer"', 'icon-timer lead"') + '<span class="label">ডাকের ১০ মিনিটের মধ্যে রুমে না গেলে পরের জন ঢুকবেন। দেরিতে এলে পরের ফাঁকা ঘরে ঢুকবেন।</span></div><div class="row">' + ic('clock').replace('icon-clock"', 'icon-clock lead"') + '<span class="label">রোগী দেখতে সময় কমবেশি হতে পারে।</span></div></div></div>' +
        '<div class="leave"><button type="button" class="btn btn-tertiary btn-destructive" data-act="leave-ask" data-id="' + b.id + '">সারি ছাড়ুন</button></div>' +
        (LIVE ? '' : '<fieldset class="demo-box note is-plain" style="display:flex;flex-direction:column"><legend class="t-small t-strong">ডেমো নিয়ন্ত্রণ</legend><div class="t-small">সিরিয়াল নিজে থেকে এগোয়। এখানে দ্রুত এগিয়ে নিতে পারেন।</div>' + demo + '</fieldset>'),
      foot: actionbar('<div class="t-tiny t-weak">হোমে গেলেও আপনার সিরিয়াল ঠিক থাকবে।</div>' + homeBtn('secondary'))
    };
  });
  H['demo-advance'] = function () { qAcc = 0; advanceQueue(); toast('সিরিয়াল এগিয়েছে', { type: 'info', ms: 2000 }); };
  H['demo-enter'] = function (el) {
    var b = booking(el.getAttribute('data-id')); b.status = 'done';
    if (LIVE) liveVisit(b);
    if (b.care) notify({ title: 'ডাক্তার পরীক্ষা দিয়েছেন', body: dept(b.dept).name + ' বিভাগের ডাক্তার ' + bn(b.tests.length) + 'টি পরীক্ষা দিয়েছেন। কোথায় করাবেন দেখুন।', icon: 'test-tube', to: '#/tests/' + b.id });
    else { notify({ title: 'দেখা হয়েছে', body: dept(b.dept).name + ' বিভাগ। প্রেসক্রিপশনের ওষুধ কোথায় পাবেন দেখুন।', icon: 'badge-check', to: '#/rx/' + b.id }); askLater(b); }
    S.queue = { serving: 12, updated: 0, calledAt: 0 }; save(); replace('#/appt/' + b.id); toast('দেখা হয়েছে', { type: 'success' });
  };


  function askLater(b) { S.feedbackDue = S.feedbackDue || {}; S.feedbackDue[b.id] = { at: Math.max(S.nowMin + 120, 1080), date: DATA.TODAY, sent: false, popped: false }; }
  function show(h) { save(); if (curHash === h) rerender(); else replace(h); }
  H['demo-report'] = function (el) {
    var b = booking(el.getAttribute('data-id')); b.care = 'report'; S.reports = (S.reports || []).concat(DATA.LATER[b.id] || []);
    notify({ title: 'রিপোর্ট এসেছে', body: 'রিপোর্ট নিয়ে ' + dept(b.dept).name + ' বিভাগ, রুম ' + dept(b.dept).room + ' এ ডাক্তারকে দেখান।', icon: 'file-text', to: '#/tests/' + b.id });
    show('#/tests/' + b.id); toast('রিপোর্ট এসেছে', { type: 'success' });
  };
  H['demo-rx'] = function (el) {
    var b = booking(el.getAttribute('data-id')), r = rec(b.id); b.care = ''; b.rxDate = DATA.TODAY;
    if (LIVE) liveMeds(b, r); else { S.meds = S.meds.concat([{ patient: b.patient, name: r.meds[0].name, how: r.meds[0].dose + ' · ' + r.meds[0].rule, left: 30 }]); patient(b.patient).treatment = { dept: b.dept, condition: r.diagnosis }; }
    notify({ title: 'প্রেসক্রিপশন এসেছে', body: 'রিপোর্ট দেখে ডাক্তার ' + bn(r.meds.length) + 'টি ওষুধ লিখেছেন। কোথায় পাবেন দেখুন।', icon: 'pill', to: '#/rx/' + b.id }); askLater(b);
    show('#/rx/' + b.id); toast('প্রেসক্রিপশন এসেছে', { type: 'success' });
  };
  H['demo-reslot'] = function (el, e, given) { var b = given || booking(el.getAttribute('data-id')); b.status = 'called'; S.queue.calledAt = Date.now(); save(); rerender(); toast('ফাঁকা ঘরে আপনার ডাক এসেছে। রুমে যান।', { type: 'warning' }); };
  H['leave-ask'] = function (el) {
    var b = booking(el.getAttribute('data-id'));
    dialog('সারি ছেড়ে চলে যাবেন?', '<div>আপনার টোকেন ' + bn(b.token) + ' বাতিল হবে। আবার আসতে চাইলে নতুন করে টিকিট প্রিন্ট করতে হবে।</div><div class="actions">' + btn('সারিতে থাকুন', 'close-layer') + btn('সারি ছাড়ুন', 'leave-do', { kind: 'tertiary', destructive: true, data: ' data-id="' + b.id + '"' }) + '</div>');
  };
  H['leave-do'] = function (el) {
    var b = booking(el.getAttribute('data-id')); b.status = 'confirmed'; b.token = null; S.queue = { serving: 12, updated: 0, calledAt: 0 }; save(); closeLayer(); replace('#/appt/' + b.id);
    toast('সারি ছেড়েছেন। আবার আসতে চাইলে টিকিট প্রিন্ট করুন।', { type: 'info' });
  };


  function mapsHref(id) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(hosp(id || S.hospital).mapq); }
  route(/^#\/emergency\/form$/, function () {
    var E = S.emergency; if (!E || !E.hospital) return { redirect: '#/emergency/hospital' };
    var H1 = hosp(E.hospital);
    var er = UI.err.em || {};
    var aids = [['none', 'দরকার নেই'], ['trolley', 'ট্রলি'], ['wheelchair', 'হুইলচেয়ার']];
    var errs = Object.keys(er).length ? '<div class="errsum" role="alert" tabindex="-1" id="em-sum"><div class="t-strong">' + ic('circle-alert', true) + ' ' + bn(Object.keys(er).length) + 'টি তথ্য ঠিক করুন</div><ul>' + Object.keys(er).map(function (k) { return '<li><a href="#em-' + k + '" data-act="focus-field" data-f="em-' + k + '">' + esc(er[k]) + '</a></li>'; }).join('') + '</ul></div>' : '';
    return {
      tab: 'emergency', top: topDetail('জরুরি টিকিট', '#/emergency'), foot: actionbar(btn('জরুরি টিকিট কাটুন', 'em-submit', { id: 'em-submit' }) + noteBox('plain', 'info', 'জরুরি টিকিটে কোনো ফি নেই।')),
      body: errs + '<div class="hrow is-between"><div class="grow"><div class="t-tiny t-weak">হাসপাতাল</div><div class="t-small t-strong">' + H1.name + '</div></div><button type="button" class="btn btn-tertiary" data-act="nav" data-to="#/emergency/hospital">বদলান</button></div><div id="em-warn">' + erWarn(E.hospital) + '</div>' + '<div class="stack-8"><h1 class="t-h2">চারটি প্রশ্ন</h1><p class="t-small t-weak">যতটুকু জানেন লিখুন। কর্মী এসব দেখে প্রস্তুত থাকবেন।</p></div>' +
        '<div class="field"><label class="field-label" for="em-problem">১. সমস্যা কী? <span class="field-tag">(দিতে হবে)</span></label>' + (er.problem ? '<div class="field-error">' + ic('circle-alert', true) + '<span>' + esc(er.problem) + '</span></div>' : '') + '<div class="fb-chips" role="group" aria-label="সমস্যা বেছে নিন">' + EM_PICK.map(function (t) { return '<label class="fb-chip"><input type="checkbox" value="' + t + '"' + (emList().indexOf(t) >= 0 ? ' checked' : '') + ' data-act="em-pick"><span>' + t + '</span></label>'; }).join('') + '</div><div class="input is-textarea' + (er.problem ? ' is-error' : '') + '"><textarea id="em-problem" placeholder="তালিকায় না থাকলে এখানে লিখুন" data-oninput="em-field" data-k="problem">' + esc(E.problem) + '</textarea>' + micBtn('em-problem') + '</div></div>' +
        '<div class="field"><label class="field-label" for="em-age">২. রোগীর বয়স <span class="field-tag">(না জানলে ফাঁকা রাখুন)</span></label>' + (er.age ? '<div class="field-error">' + ic('circle-alert', true) + '<span>' + esc(er.age) + '</span></div>' : '') + '<div class="input' + (er.age ? ' is-error' : '') + '"><input id="em-age" type="text" inputmode="numeric" placeholder="যেমন ৪৫" value="' + esc(E.age) + '" data-oninput="em-field" data-k="age"><span class="suffix">বছর</span></div></div>' +
        '<div class="field"><label class="field-label" for="em-people">৩. সঙ্গে কতজন আছেন?</label><div class="input"><button type="button" class="iconbtn" data-act="em-people" data-d="-1" aria-label="একজন কমান">' + ic('minus') + '</button><output id="em-people" class="grow center t-strong">' + bn(E.people) + ' জন</output><button type="button" class="iconbtn" data-act="em-people" data-d="1" aria-label="একজন বাড়ান">' + ic('plus') + '</button></div></div>' +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="padding:0 0 8px">৪. ট্রলি বা হুইলচেয়ার লাগবে?</legend>' + aids.map(function (a) { return '<label class="choice"><input type="radio" name="aid" value="' + a[0] + '"' + (E.aid === a[0] ? ' checked' : '') + ' data-act="em-aid"><span class="radio"></span><span>' + a[1] + '</span></label>'; }).join('') + '</fieldset>',
      after: function () { var s = $('#em-sum'); if (s && !TEST) s.focus(); }
    };
  });
  H['focus-field'] = function (el, e) { e.preventDefault(); var f = document.getElementById(el.getAttribute('data-f')); if (f) f.focus(); };
  var EM_PICK = ['বুকে ব্যথা', 'শ্বাসকষ্ট', 'দুর্ঘটনা', 'রক্তক্ষরণ', 'জ্ঞান নেই', 'কুকুরের কামড়'];
  function emList() { return S.emergency.problem.split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  H['em-pick'] = function (el) {
    var l = emList(), i = l.indexOf(el.value);
    if (el.checked && i < 0) l.push(el.value); else if (!el.checked && i >= 0) l.splice(i, 1);
    S.emergency.problem = l.join(', '); $('#em-problem').value = S.emergency.problem; save(); $('#em-warn').innerHTML = erWarn(S.emergency.hospital);
    if (UI.err.em && UI.err.em.problem && S.emergency.problem) { delete UI.err.em.problem; rerender(); }
  };
  H['em-field'] = function (el) { S.emergency[el.getAttribute('data-k')] = el.value; save(); var w = $('#em-warn'); if (w) w.innerHTML = erWarn(S.emergency.hospital); };
  H['em-people'] = function (el) { var E = S.emergency; var nx = E.people + +el.getAttribute('data-d'); if (nx < 1) { toast('কমপক্ষে একজন থাকতে হবে।', { type: 'info', ms: 2500 }); return; } if (nx > 9) { toast('সর্বোচ্চ ৯ জন লেখা যায়।', { type: 'info', ms: 2500 }); return; } E.people = Math.max(1, Math.min(9, E.people + +el.getAttribute('data-d'))); save(); $('#em-people').textContent = bn(E.people) + ' জন'; };
  H['em-aid'] = function (el) { S.emergency.aid = el.value; save(); };
  H['em-submit'] = function () {
    var E = S.emergency, er = {};
    if (!E.problem.trim()) er.problem = 'সমস্যা বাছা হয়নি। একটি বেছে নিন বা লিখুন।';
    var age = en(String(E.age)).replace(/\D/g, '');
    if (+age > 120) er.age = 'বয়স ১২০ এর বেশি হতে পারে না।';
    UI.err.em = er;
    if (Object.keys(er).length) { render({ skeleton: false }); return; }
    if (!needNet()) return;
    E.age = age;
    if (!E.ticket) { E.ticket = { no: 'জ-' + bn(S.nextEmergency++), time: S.nowMin }; notify({ title: 'জরুরি টিকিট তৈরি হয়েছে', body: 'টিকিট ' + E.ticket.no + '। জরুরি গেটে এটি দেখান।', icon: 'siren', to: '#/emergency/ticket', kind: 'warning' }); }
    save(); UI.err.em = {}; replace('#/emergency/ticket');
  };
  route(/^#\/emergency\/ticket$/, function () {
    var E = S.emergency; if (!E || !E.ticket) return { redirect: '#/emergency/form' };
    var H1 = hosp(E.hospital || S.hospital);
    var aid = { none: 'দরকার নেই', trolley: 'ট্রলি', wheelchair: 'হুইলচেয়ার' }[E.aid];
    return {
      tab: 'emergency', top: topDetail('জরুরি টিকিট', '#/emergency'),
      body: '<div class="ticket"><div class="top"><div class="head">' + badge('error', 'siren', 'জরুরি') + '<span class="t-tiny t-weak">' + H1.name + '</span></div><div class="t-tiny t-weak">টিকিট নম্বর</div><div class="big"><span class="t-token num">' + E.ticket.no + '</span><div class="txt"><div class="t-small t-strong">কোনো ফি নেই</div><div class="t-small t-weak">জরুরি টিকিটে কোনো ফি নেই</div></div></div></div><div class="perf"></div><div class="cols"><div><div class="k">বয়স</div><div class="v">' + (E.age ? bn(E.age) + ' বছর' : 'জানা নেই') + '</div></div><div><div class="k">সঙ্গে</div><div class="v">' + bn(E.people) + ' জন</div></div><div><div class="k">ট্রলি বা চেয়ার</div><div class="v">' + aid + '</div></div></div></div>' +
        '<div class="card-list"><div class="row">' + ic('file-text').replace('icon-file-text"', 'icon-file-text lead"') + '<span class="label"><span class="t-tiny t-weak blk">সমস্যা</span>' + esc(E.problem) + '</span></div></div>' +
        noteBox('info', 'door-open', '<strong>' + H1.name + '</strong><br>জরুরি গেটে এই টিকিট দেখান। ' + H1.gate + '।') + erWarn(H1.id) +
        '<a class="btn btn-secondary btn-large btn-block" href="' + mapsHref(H1.id) + '" target="_blank" rel="noopener" data-ext="1">' + ic('navigation') + '<span class="lbl">জরুরি গেটের পথ দেখুন</span></a>' +
        hotlineRows(H1.id) + '<div class="leave">' + btn('টিকিট বাতিল করুন', 'em-cancel-ask', { kind: 'tertiary', destructive: true }) + '</div>',
      foot: actionbar(btn('তথ্য বদলান', 'em-edit', { kind: 'secondary' }) + homeBtn())
    };
  });
  H['em-edit'] = function () { go('#/emergency/form'); };
  H['em-cancel-ask'] = function () {
    dialog('জরুরি টিকিট বাতিল করবেন?', '<div>টিকিট ' + S.emergency.ticket.no + ' বাতিল হবে। আপনি সরাসরি জরুরি গেটে গেলেও চিকিৎসা পাবেন।</div><div class="actions">' + btn('টিকিট রাখুন', 'close-layer') + btn('টিকিট বাতিল করুন', 'em-cancel-do', { kind: 'tertiary', destructive: true }) + '</div>');
  };
  H['em-cancel-do'] = function () { S.emergency = null; save(); closeLayer(); replace('#/emergency'); toast('জরুরি টিকিট বাতিল হয়েছে', { type: 'info' }); };


  route(/^#\/notifications$/, function () {
    var list = S.notifications;
    var un = unread();
    var days = []; list.forEach(function (n) { if (days.indexOf(n.day) < 0) days.push(n.day); });
    var body = list.length ? days.map(function (day) {
      return '<section class="stack-8"><h2 class="group-title">' + dfull(day) + '</h2><div class="card-list">' + list.filter(function (n) { return n.day === day; }).map(function (n) {
        return '<button type="button" class="row is-notif' + (n.read ? '' : ' is-unread') + '" data-act="open-notif" data-id="' + n.id + '">' + ic(n.icon).replace(/icon-([a-z0-9-]+)"/, 'icon-$1 lead"') + '<span class="label"><span class="t-strong blk">' + (n.read ? '' : '<span class="unread-dot" aria-hidden="true"></span>') + esc(n.title) + '</span><span class="t-small t-weak blk">' + esc(n.body) + '</span><span class="t-tiny t-weak blk">' + (n.time || '') + (n.read ? '' : (n.time ? ' · ' : '') + '<span class="t-strong t-brand">নতুন</span>') + '</span></span></button>';
      }).join('') + '</div></section>';
    }).join('') : emptyState('bell-off', 'কোনো বিজ্ঞপ্তি নেই', 'নতুন খবর এলে এখানে দেখা যাবে।');
    return {
      tab: 'home', top: topDetail('বিজ্ঞপ্তি', '#/home'), foot: '',
      body: (un ? '<div class="hrow is-between"><span class="t-small t-weak">' + bn(un) + 'টি নতুন</span>' + btn('সব পড়া হয়েছে', 'read-all', { kind: 'secondary', size: 'medium', block: false }) + '</div>' : '') + body + noteBox('plain', 'info', 'অ্যাপয়েন্টমেন্ট ও ডাকের বিজ্ঞপ্তি বন্ধ করা যায় না, কারণ এতে আপনার সময় আর রুমের খবর আসে।')
    };
  });
  H['open-notif'] = function (el) { var n = S.notifications.filter(function (x) { return x.id === el.getAttribute('data-id'); })[0]; n.read = true; save(); go(n.to || '#/home'); };
  H['read-all'] = function () { S.notifications.forEach(function (n) { n.read = true; }); save(); rerender(); toast('সব বিজ্ঞপ্তি পড়া হয়েছে', { type: 'success', ms: 2500 }); };


  function famForm(mode, id) {
    var F = UI.f.fam; if (!F || F.id !== id || F.mode !== mode) { var p = id ? patient(id) : null; F = UI.f.fam = { mode: mode, id: id, name: p ? p.name : '', rel: p ? p.rel : mode === 'me' ? 'নিজে' : '', age: p ? String(p.age) : '', phone: p ? p.phone : '', nid: p ? p.nid : '', pregnant: !!(p && p.pregnant), disabled: !!(p && p.disabled) }; }
    var er = UI.err.fam || {};
    var errs = Object.keys(er).length ? '<div class="errsum" role="alert" tabindex="-1" id="fam-sum"><div class="t-strong">' + ic('circle-alert', true) + ' ' + bn(Object.keys(er).length) + 'টি তথ্য ঠিক করুন</div><ul>' + Object.keys(er).map(function (k) { return '<li><a href="#f-' + k + '" data-act="focus-field" data-f="f-' + k + '">' + esc(er[k]) + '</a></li>'; }).join('') + '</ul></div>' : '';
    function fe(k) { return er[k] ? '<div class="field-error">' + ic('circle-alert', true) + '<span>' + esc(er[k]) + '</span></div>' : ''; }
    return {
      tab: 'family', top: mode === 'me' ? topDetail('আপনার তথ্য', '#/home') : topDetail(mode === 'add' ? 'নতুন সদস্য' : 'তথ্য বদলান', '#/family'),
      body: (LIVE && mode !== 'edit' && UI.after && inBook() ? steps(4, 'রোগীর তথ্য') + holdBanner() : '') + errs + (mode === 'me' ? '<div class="stack-8"><h1 class="t-h2">আপনার নাম ও বয়স দিন</h1><p class="t-small t-weak">টিকিটে এই নাম থাকবে। এটাই আপনার প্রোফাইল হয়ে যাবে, পরে আর লিখতে হবে না।</p></div>' : '') +
        '<div class="field"><label class="field-label" for="f-name">পুরো নাম <span class="field-tag">(দিতে হবে)</span></label>' + fe('name') + '<div class="input' + (er.name ? ' is-error' : '') + '"><input id="f-name" type="text" autocomplete="off" value="' + esc(F.name) + '" data-oninput="fam-field" data-k="name"></div></div>' +
        (mode === 'me' ? '' : '<div class="field"><label class="field-label" for="f-rel">আপনার সঙ্গে সম্পর্ক <span class="field-tag">(দিতে হবে)</span></label>' + fe('rel') + '<div class="input' + (er.rel ? ' is-error' : '') + '"><select id="f-rel" data-act="fam-rel"><option value="">বেছে নিন</option>' + DATA.relations.filter(function (r) { return !(LIVE && r === 'নিজে' && id !== 'p1'); }).map(function (r) { return '<option' + (F.rel === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div></div>') +
        '<div class="field"><label class="field-label" for="f-age">বয়স <span class="field-tag">(দিতে হবে)</span></label>' + fe('age') + '<div class="input' + (er.age ? ' is-error' : '') + '"><input id="f-age" type="text" inputmode="numeric" value="' + esc(F.age) + '" data-oninput="fam-field" data-k="age"><span class="suffix">বছর</span></div></div>' +
        (LIVE ? '' : '<div class="field"><label class="field-label" for="f-nid">জাতীয় পরিচয়পত্র নম্বর <span class="field-tag">(না দিলেও চলবে)</span></label><div class="field-hint">দিলে হাসপাতালে পরিচয় মেলাতে সুবিধা হয়। না দিলে অ্যাপয়েন্টমেন্ট নিতে সমস্যা হবে না।</div>' + fe('nid') + '<div class="input' + (er.nid ? ' is-error' : '') + '"><input id="f-nid" type="text" inputmode="numeric" value="' + esc(F.nid) + '" data-oninput="fam-field" data-k="nid"></div></div>') +
        '<fieldset style="border:0;margin:0;padding:0"><legend class="field-label" style="padding:0 0 8px">সংরক্ষিত আসন <span class="field-tag">(না দিলেও চলবে)</span></legend><div class="field-hint">প্রযোজ্য হলে টিক দিন। হাসপাতাল প্রমাণ দেখতে চাইতে পারে। ৬৫ বছর বা বেশি বয়স হলে টিক ছাড়াই পাবেন।</div>' +
        [['pregnant', 'গর্ভবতী'], ['disabled', 'প্রতিবন্ধী']].map(function (c) { return '<label class="choice"><input type="checkbox" id="f-' + c[0] + '"' + (F[c[0]] ? ' checked' : '') + ' data-act="fam-flag" data-k="' + c[0] + '"><span class="check">' + ic('check') + '</span><span>' + c[1] + '</span></label>'; }).join('') + '</fieldset>',
      foot: mode === 'me' ? actionbar(btn('এগিয়ে যান', 'fam-save')) : actionbar(btn(mode === 'add' ? 'সদস্য যোগ করুন' : 'তথ্য সংরক্ষণ করুন', 'fam-save') + btn('বাতিল', 'back', { kind: 'tertiary', data: ' data-fallback="#/family"' })),
      after: function () { var s = $('#fam-sum'); if (s && !TEST) s.focus(); }
    };
  }
  route(/^#\/me$/, function () { return famForm('me', null); });
  route(/^#\/family\/add$/, function () { return famForm('add', null); });
  route(/^#\/family\/edit\/(\w+)$/, function (id) { if (!patient(id)) return { redirect: '#/family' }; return famForm('edit', id); });
  H['fam-field'] = function (el) { UI.f.fam[el.getAttribute('data-k')] = el.value; };
  H['fam-rel'] = function (el) { UI.f.fam.rel = el.value; };
  H['fam-flag'] = function (el) { UI.f.fam[el.getAttribute('data-k')] = el.checked; };
  H['fam-save'] = function () {
    var F = UI.f.fam, er = {};
    if (!F.name.trim()) er.name = 'নাম লেখা হয়নি। পুরো নাম লিখুন।';
    if (!F.rel) er.rel = 'সম্পর্ক বাছা হয়নি। একটি সম্পর্ক বেছে নিন।';
    var age = en(F.age).replace(/\D/g, '');
    if (!age) er.age = 'বয়স লেখা হয়নি। সংখ্যায় লিখুন।'; else if (+age > 120) er.age = 'বয়স ১২০ এর বেশি হতে পারে না।';
    var nid = en(F.nid).replace(/\D/g, '');
    if (F.nid.trim() && [10, 13, 17].indexOf(nid.length) < 0) er.nid = 'পরিচয়পত্র নম্বর ১০, ১৩ বা ১৭ অঙ্কের হয়। আবার দেখুন বা ফাঁকা রাখুন।';
    UI.err.fam = er;
    if (Object.keys(er).length) { render({ skeleton: false }); return; }
    var name = F.name.trim(), short = name.split(/\s+/)[0].slice(0, 1);
    if (F.mode === 'me') {
      S.patients.unshift({ id: 'p1', name: name, short: short, rel: 'নিজে', age: +age, phone: S.session.phone, nid: '', pregnant: F.pregnant, disabled: F.disabled });
      S.activePatient = 'p1';
      var bk = UI.after && inBook(); if (bk) S.draft.patient = 'p1';
      UI.after = null; save(); UI.f.fam = null; UI.err.fam = {}; replace(bk ? '#/book/note' : S.session.loggedIn ? '#/home' : '#/verify'); return;
    }
    if (F.mode === 'add') {
      var id = 'p' + (S.nextPatient++); S.patients.push({ id: id, name: name, short: short, rel: F.rel, age: +age, phone: '', nid: nid, pregnant: F.pregnant, disabled: F.disabled });
      if (!patient(S.activePatient)) S.activePatient = id;
      if (UI.after && S.draft) setDraftPatient(id);
      if (UI.after && S.draft && S.draft.late && inBook()) { UI.after = null; save(); UI.f.fam = null; UI.err.fam = {}; replace('#/book/note'); return; }
      toast(name + ' যোগ হয়েছে', { type: 'success' });
    } else {
      var p = patient(F.id); p.name = name; p.short = short; p.rel = F.rel; p.age = +age; p.nid = nid; p.pregnant = F.pregnant; p.disabled = F.disabled; toast('তথ্য সংরক্ষিত হয়েছে', { type: 'success' });
    }
    save(); UI.f.fam = null; UI.err.fam = {};
    var to = UI.after || '#/family'; UI.after = null;
    if (depth > 0) history.back(); else replace(to);
  };
  H['fam-remove-ask'] = function (el) {
    var p = patient(el.getAttribute('data-id')), up = myBookings(p.id, 'upcoming').length;
    if (up) { dialog(p.name + ' কে সরানো যাবে না', '<div>তাঁর সামনে ' + bn(up) + 'টি অ্যাপয়েন্টমেন্ট আছে। আগে সেগুলো বাতিল করুন।</div><div class="actions">' + btn('বুঝেছি', 'close-layer') + '</div>'); return; }
    dialog(p.name + ' কে সরাবেন?', '<div>তাঁর আগের অ্যাপয়েন্টমেন্টের তথ্য থেকে যাবে। নতুন করে যোগ করা যাবে।</div><div class="actions">' + btn('সদস্য রাখুন', 'close-layer') + btn('সদস্য সরান', 'fam-remove-do', { kind: 'tertiary', destructive: true, data: ' data-id="' + p.id + '"' }) + '</div>');
  };
  H['fam-remove-do'] = function (el) {
    var id = el.getAttribute('data-id'), p = patient(id);
    S.patients = S.patients.filter(function (x) { return x.id !== id; }); if (S.activePatient === id) S.activePatient = patient('p1') || !S.patients.length ? 'p1' : S.patients[0].id; save(); closeLayer(); rerender();
    toast(p.name + ' কে সরানো হয়েছে', { type: 'info' });
  };


  function radioRows(name, cur, items, act) {
    return '<fieldset style="border:0;margin:0;padding:0"><legend class="vh">' + name + '</legend>' + items.map(function (i) { return '<label class="choice"><input type="radio" name="' + name + '" value="' + i[0] + '"' + (cur === i[0] ? ' checked' : '') + ' data-act="' + act + '"><span class="radio"></span><span>' + i[1] + '</span></label>'; }).join('') + '</fieldset>';
  }
  route(/^#\/settings$/, function () {
    return {
      tab: 'home', top: topDetail('প্রোফাইল ও সেটিংস', '#/home'), foot: '',

      sunk: true,
      body: (!patient('p1') ? profCard() : (profTodo().length ? profCard() : '') + itemCol('<div class="hrow"><span class="avatar" aria-hidden="true">' + esc(patient('p1').short) + '</span><div class="grow"><div class="t-body t-strong">' + esc(patient('p1').name) + '</div><div class="t-small t-weak">' + (LIVE && !S.session.phone ? '' : bn(PhoneInput.mask(S.session.phone || DATA.DEMO_PHONE)) + ' · ') + 'বয়স ' + bn(patient('p1').age) + '</div></div></div>' + btn('তথ্য বদলান', 'nav', { kind: 'secondary', size: 'medium', data: ' data-to="#/family/edit/p1"' }))) +
        section('পরিবার ও স্বাস্থ্য', '<div class="card-list">' + navRow('#/family', 'users', 'পরিবারের সদস্য', bn(S.patients.length) + ' জন') + (patient('p1') ? navRow('#/member/p1', 'clipboard-list', 'আমার স্বাস্থ্য প্রোফাইল', 'চিকিৎসা, ওষুধ, রিপোর্ট') : '') + '</div>') +
        section('লোকেশন ও হাসপাতাল', '<div class="card-list">' + navRow('#/location', 'map-pin', 'আপনার জেলা', areaSet() ? placeName() : 'জেলা বাছা হয়নি') + (hospKnown() ? navRow('#/hospital/' + S.hospital, 'building-2', S.myHospital === S.hospital ? 'আমার হাসপাতাল' : areaSet() ? 'লোকেশন অনুযায়ী হাসপাতাল' : 'হাসপাতাল', hosp(S.hospital).short) : navRow('#/hospitals', 'building-2', 'হাসপাতাল', 'বাছা হয়নি')) + '</div>') +
        section('বিজ্ঞপ্তি', itemCol('<label class="choice"><span class="grow">হোমে স্বাস্থ্য সচেতনতা দেখান</span><input type="checkbox" class="vh" data-act="set-aware"' + (S.prefs.awareness ? ' checked' : '') + ' role="switch"><span class="toggle" aria-hidden="true"></span></label><div class="t-tiny t-weak">অ্যাপয়েন্টমেন্টের বিজ্ঞপ্তি বন্ধ করা যায় না, কারণ এতে আপনার সময় আর রুমের খবর আসে।</div>') + '<div class="card-list">' + navRow('#/notifications', 'bell', 'সব বিজ্ঞপ্তি', '') + '</div>') +
        section('দেখতে কেমন', itemCol('<div class="t-small t-strong">থিম</div>' + radioRows('theme', S.theme, [['light', 'দিনের থিম'], ['dark', 'রাতের থিম']], 'set-theme') + '<div class="t-small t-strong">লেখার আকার</div>' + radioRows('textsize', S.textSize, [['normal', 'স্বাভাবিক'], ['large', 'বড়']], 'set-text'))) +
        section('সাহায্য', '<div class="card-list"><button type="button" class="row" data-act="open-help">' + ic('circle-help').replace('icon-circle-help"', 'icon-circle-help lead"') + '<span class="label">সাহায্য ও প্রশ্নোত্তর</span>' + chev() + '</button></div>') +
        (LIVE ? '' : btn('লগ আউট', 'logout-ask', { kind: 'tertiary', icon: 'log-out' })) +
        (LIVE ? section('আমার তথ্য', itemCol('<div class="t-small t-weak">আপনার লেখা তথ্য শুধু এই ফোনে জমা থাকে।</div>' + btn('সব মুছে আবার শুরু করুন', 'live-wipe', { kind: 'secondary', size: 'medium', icon: 'rotate-ccw' }))) : section('ডেমো নিয়ন্ত্রণ', '<p class="t-small t-weak">ভিডিওতে অবস্থা দেখানোর জন্য। আসল অ্যাপে এই অংশ থাকবে না।</p>' + itemCol(
          '<label class="choice"><span class="grow">ইন্টারনেট নেই (অফলাইন)</span><input type="checkbox" class="vh" data-act="demo-offline"' + (S.offline ? ' checked' : '') + ' role="switch"><span class="toggle" aria-hidden="true"></span></label>' +
          '<label class="choice"><span class="grow">টাইমার দ্রুত চলুক</span><input type="checkbox" class="vh" data-act="demo-fast"' + (S.demo.fast ? ' checked' : '') + ' role="switch"><span class="toggle" aria-hidden="true"></span></label>' +
          '<div class="t-small t-strong">বর্তমান সময়</div>' + radioRows('nowmin', String(S.nowMin), [['500', tm(500) + ', প্রিন্টের সময় হয়নি'], ['590', tm(590) + ', প্রিন্টের সময় চলছে']], 'demo-time') +
          '<div class="nowrap-btns">' + btn('ত্রুটির পাতা দেখুন', 'demo-error', { kind: 'secondary', size: 'medium', block: false }) + btn('ডেমো আবার শুরু', 'reset-ask', { kind: 'secondary', size: 'medium', block: false, icon: 'rotate-ccw' }) + '</div>')))
    };
  });
  H['set-theme'] = function (el) { S.theme = el.value; save(); applyPrefs(); };
  H['set-text'] = function (el) { S.textSize = el.value; save(); applyPrefs(); };
  H['set-aware'] = function (el) { S.prefs.awareness = el.checked; save(); toast(el.checked ? 'সচেতনতা তথ্য হোমে দেখানো হবে' : 'সচেতনতা তথ্য হোম থেকে সরানো হয়েছে', { type: 'info', ms: 2500 }); };
  H['demo-offline'] = function (el) { S.offline = el.checked; save(); $('#net').innerHTML = S.offline ? '<div class="banner" role="status">' + ic('wifi-off') + '<span class="grow">ইন্টারনেট নেই। সংরক্ষিত তথ্য দেখানো হচ্ছে।</span></div>' : ''; };
  H['demo-fast'] = function (el) { S.demo.fast = el.checked; save(); toast(el.checked ? 'টাইমার দ্রুত চলবে' : 'টাইমার স্বাভাবিক গতিতে চলবে', { type: 'info', ms: 2500 }); };
  H['demo-time'] = function (el) { S.nowMin = +el.value; save(); toast('সময় ' + tm(S.nowMin), { type: 'info', ms: 2500 }); };
  H['demo-error'] = function () { go('#/error'); };
  H['reset-ask'] = function () { dialog('ডেমো আবার শুরু করবেন?', '<div>সব অ্যাপয়েন্টমেন্ট, সদস্য ও বিজ্ঞপ্তি প্রথম অবস্থায় ফিরবে।</div><div class="actions">' + btn('বাতিল', 'close-layer', { kind: 'secondary' }) + btn('আবার শুরু করুন', 'reset-do') + '</div>'); };
  H['reset-do'] = function () { var keep = S.session; APP.reset(); S.session = { loggedIn: true, phone: keep.phone || DATA.DEMO_PHONE }; save(); closeLayer(); replace('#/home'); toast('ডেমো আবার শুরু হয়েছে', { type: 'success' }); };
  H['logout-ask'] = function () { dialog('লগ আউট করবেন?', '<div>আবার ঢুকতে মোবাইল নম্বর ও কোড লাগবে।</div><div class="actions">' + btn('থাকুন', 'close-layer', { kind: 'secondary' }) + btn('লগ আউট', 'logout-do', { destructive: true }) + '</div>'); };
  H['logout-do'] = function () { S.session = { loggedIn: false, phone: '' }; save(); closeLayer(); UI.f.login = null; replace('#/login'); };

  route(/^#\/offline$/, function () {
    return { tab: null, top: topDetail('অফলাইন', '#/home'), foot: '', body: '<div class="empty"><span class="disc">' + ic('wifi-off') + '</span><div class="t-h3">ইন্টারনেট নেই</div><div class="t-weak">এই কাজের জন্য ইন্টারনেট লাগে। সংযোগ ফিরলে আবার চেষ্টা করুন। সংরক্ষিত অ্যাপয়েন্টমেন্ট দেখতে পারবেন।</div><div class="stack-8" style="width:100%">' + btn('আবার চেষ্টা করুন', 'offline-retry') + btn('আমার অ্যাপয়েন্টমেন্ট দেখুন', 'nav', { kind: 'secondary', data: ' data-to="#/appts"' }) + '</div></div>' };
  });
  H['offline-retry'] = function () { if (S.offline) { toast('এখনো ইন্টারনেট নেই', { type: 'error' }); return; } back('#/home'); };
  route(/^#\/error$/, function () { return errorView('কিছু একটা ভুল হয়েছে', 'কোড ৫০০'); });


  function hospDepts(hid) { var ids = DATA.info(hid).depts; return DATA.depts.filter(function (d) { return ids.indexOf(d.id) >= 0; }); }
  function section(title, inner) { return '<section class="stack-8"><h2 class="group-title">' + title + '</h2>' + inner + '</section>'; }
  function itemCard(inner) { return '<div class="listcard is-outlined is-item">' + inner + '</div>'; }
  function itemCol(inner) { return '<div class="listcard is-outlined is-item is-column">' + inner + '</div>'; }
  function items(list) { return '<div class="items">' + list.join('') + '</div>'; }
  function typeBadge(h) { return badge('info', 'hospital', h.typeLabel); }
  function mark(id) { return id === S.myHospital ? 'আমার হাসপাতাল' : ''; }

  function placeName() { var a = myArea(); return a.short.indexOf(a.district) === 0 ? a.short : a.district + ', ' + a.short; }

  function hospPhoto(h, cls) {
    var own = h.img === 'hosp-h1.jpg' || h.img === 'hosp-h2.jpg';
    var pic = photo(h.img, own ? h.name + ' এর ছবি' : 'হাসপাতাল ভবনের ছবি', 'building-2', cls);
    return pic;
  }
  function svcBadges(hid) {
    return '<span class="svc-badges">' + DATA.info(hid).services.map(function (s) { return s.vax && s.on ? badge(s.buy ? 'warning' : 'success', s.buy ? 'shopping-bag' : 'circle-check', s.short + (s.buy ? ' কিনতে হবে' : ' ফ্রি')) : badge(s.on ? 'success' : '', s.on ? 'circle-check' : 'ban', s.short + (s.on ? ' চালু' : ' বন্ধ')); }).join('') + '</span>';
  }

  function plain(s) { return String(s).normalize('NFC').toLowerCase().replace(/[\s\-,.()]+/g, ' ').trim(); }
  function loose(s) { return normBn(plain(s)).replace(/[\sইএ\u0981\u09BC]/g, ''); }

  var COMMON = ['হাসপাতাল', 'সরকারি', 'উপজেলা', 'জেলা', 'hospital', 'upazila'].map(function (x) { return plain(x); });
  function words(q) { var w = plain(q).split(' '), r = w.filter(function (x) { return COMMON.indexOf(x) < 0; }); return r.length ? r : w; }
  var OLD_EN = { Barishal: 'Barisal', Chattogram: 'Chittagong', Cumilla: 'Comilla', Jashore: 'Jessore', Bogura: 'Bogra' };
  function distEn(d) { var e = (DATA.areas[d] || [''])[0]; return e + ' ' + (OLD_EN[e] || ''); }
  function finder(q, list, text) {
    var w = words(q), k = loose(w.join(' '));
    var hits = list.filter(function (x) { var t = x._s || (x._s = plain(text(x))); return w.every(function (y) { return t.indexOf(y) >= 0; }); });
    if (hits.length || !k) return hits;
    return list.filter(function (x) { return (x._k || (x._k = loose(text(x)))).indexOf(k) >= 0; });
  }

  function rank(h) {
    var city = (DATA.areas[h.district] || [])[1] === h.district;
    return h.type === 'mch' ? (city ? 0 : 1) : h.type === 'sadar' ? (city ? 1 : 0) : h.type === 'specialized' ? 3 : h.small ? 4 : 2;
  }
  function byRank(l) { return l.map(function (h, i) { return [rank(h), i, h]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; }); }
  function inDistrict(d) { return DATA.hospitals.filter(function (h) { return h.district === d; }); }
  function districtMain(d) {
    var l = byRank(inDistrict(d)).filter(function (h) { return rank(h) < 2; });
    return l.filter(function (h) { return / (সদর|শহর)$/.test(h.up); })[0] || l[0];
  }
  function areaMain(a) { var h = a.hosp.length ? hosp(a.hosp[0]) : null; return h && rank(h) < 3 ? h.id : districtMain(a.district).id; }

  function nearGroups() {
    var a = myArea(), all = byRank(inDistrict(a.district));
    var own = all.filter(function (h) { return h.up === a.short; }).slice(0, 8);
    var big = all.filter(function (h) { return own.indexOf(h) < 0 && rank(h) < 2; }).slice(0, 4);
    return { area: a, own: own, big: big, rest: all.filter(function (h) { return own.indexOf(h) < 0 && big.indexOf(h) < 0; }) };
  }
  var MOST = 20;

  function nameHit(h, q) {
    var p = words(q).join(' '), k = loose(p), n = plain(h.name), s = plain(h.short);
    return n.indexOf(p) === 0 || s.indexOf(p) === 0 || k.length > 3 && loose(h.name).indexOf(k) === 0 ? 0 : n.indexOf(p) >= 0 ? 1 : 2;
  }
  function hospHits(q) {
    var here = areaSet() ? myArea().district : '';
    var hits = finder(q, DATA.hospitals, function (h) { return [h.name, h.short, h.district, h.up, h.area, h.en, distEn(h.district)].join(' '); });

    var k = loose(words(q).join(' '));
    if (k.length > 3) DATA.hospitals.forEach(function (h) { if (hits.indexOf(h) < 0 && loose(h.name).indexOf(k) === 0) hits.push(h); });
    return byRank(hits).map(function (h, i) { return [h.district === here ? 0 : 1, nameHit(h, q), i, h]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }).map(function (x) { return x[3]; });
  }
  function noneRow() { return btn('আমার হাসপাতাল তালিকায় নেই', 'hosp-none', { kind: 'tertiary', icon: 'circle-help' }); }
  function noHosp() { return noteBox('info', 'info', '"' + esc(UI.hq.trim()) + '" নামে কোনো হাসপাতাল পাওয়া যায়নি। বানান বদলে দেখুন, বা জেলা কিংবা উপজেলার নাম লিখুন।') + noneRow(); }

  function hospList(row, picked, most) {
    var q = (UI.hq || '').trim();
    function group(title, list) { return list.length ? '<div class="stack-8">' + (title ? '<h2 class="group-title">' + title + '</h2>' : '') + items(list.map(row)) + '</div>' : ''; }
    if (q) {
      var hits = hospHits(q); if (!hits.length) return noHosp();
      var max = most || MOST, shown = hits.slice(0, max), here = areaSet() ? myArea().district : '';
      var near = shown.filter(function (h) { return h.district === here; }), far = shown.filter(function (h) { return h.district !== here; });
      var mine = group('আপনার জেলায় (' + here + ')', near), other = group(here ? 'অন্য জেলায়' : '', far);

      var farFirst = near.length && far.length && nameHit(near[0], q) === 2 && nameHit(far[0], q) === 0;
      return '<p class="t-small t-weak" role="status">' + bn(hits.length) + 'টা হাসপাতাল পাওয়া গেছে</p>' + (farFirst ? other + mine : mine + other) + (hits.length > max ? noteBox('info', 'info', 'আরও ' + bn(hits.length - max) + 'টা আছে। নামের আরও একটু লিখুন।') : '') + noneRow();
    }
    var sel = picked && hosp(picked);
    if (!areaSet()) return (sel ? group('বেছে নেওয়া হাসপাতাল', [sel]) : '') + noteBox('info', 'map-pin', 'জেলা বাছলে কাছের সরকারি হাসপাতাল দেখাবে। নাম জানা থাকলে ওপরে লিখে খুঁজুন।');
    var G = nearGroups(), vis = G.own.concat(G.big, UI.moreH ? G.rest : []);
    return (sel && vis.indexOf(sel) < 0 ? group('বেছে নেওয়া হাসপাতাল', [sel]) : '') +
      (G.own.length ? group('আপনার লোকেশন অনুযায়ী (' + placeName() + ')', G.own) : noteBox('info', 'info', G.area.name + ' এ আলাদা হাসপাতাল তালিকায় নেই। জেলার বড় হাসপাতাল দেখুন।')) +
      group(G.area.district + ' জেলার বড় হাসপাতাল', G.big) +
      (!G.rest.length ? '' : UI.moreH ? group(G.area.district + ' জেলার অন্য হাসপাতাল', G.rest) : btn(G.area.district + ' জেলার আরও ' + bn(G.rest.length) + 'টা দেখুন', 'hosp-more', { kind: 'secondary', icon: 'chevron-down' })) + noneRow();
  }
  function paintHosp() {
    var l = $('#hlist'); if (!l) return; var mode = l.getAttribute('data-mode');
    l.innerHTML = mode === 'er-view' ? erFindList() : mode === 'find' || mode === 'find-er' ? findList(mode === 'find-er') : pickList(mode);
  }
  H['hosp-more'] = function () { UI.moreH = true; paintHosp(); };

  H['hosp-none'] = function () {
    if (!areaSet()) { go('#/location'); toast('আগে জেলা বাছুন। তখন কাছের বড় হাসপাতাল দেখাবে।', { type: 'info', ms: 4500 }); return; }
    var d = myArea().district, m = districtMain(d);
    sheet('হাসপাতাল তালিকায় নেই?', '<p class="t-body">এখানে দেশের সরকারি মেডিকেল কলেজ, জেলা, উপজেলা ও বিশেষায়িত হাসপাতাল আছে। কমিউনিটি ক্লিনিক ও বেসরকারি হাসপাতাল নেই।</p><div class="stack-8"><h2 class="group-title">' + d + ' জেলার বড় হাসপাতাল</h2>' + itemCard(hospPhoto(m, 'is-thumb') + '<span class="grow"><span class="t-small t-strong blk">' + m.name + '</span><span class="t-tiny t-weak blk">' + m.address + '</span></span>') + '</div>' +
      btn('এই হাসপাতাল নিন', 'hosp-none-pick', { data: ' data-id="' + m.id + '"' }) + btn('অন্য জেলা দেখুন', 'nav', { kind: 'tertiary', data: ' data-to="#/location"' }));
  };
  H['hosp-none-pick'] = function (el) {
    var id = el.getAttribute('data-id'), l = $('#hlist'), mode = l ? l.getAttribute('data-mode') : 'find';
    closeLayer(); UI.hq = '';
    if (mode === 'er-view') { H['er-pick'](el); return; }
    if (mode === 'find' || mode === 'find-er') { go('#/hospital/' + id); return; }
    UI.pick = UI.pick || {}; UI.pick[mode] = id; H['hosp-go'](el, null, mode);
  };
  function searchField() {
    return '<div class="field"><label class="field-label" for="hq">হাসপাতাল খুঁজুন</label><div class="input search">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<input id="hq" type="search" placeholder="হাসপাতাল, জেলা বা উপজেলা" value="' + esc(UI.hq || '') + '" data-oninput="hosp-search" autocomplete="off">' + micBtn('hq') + '</div></div>';
  }


  function chosenHosp(mode) {
    if (UI.pick && UI.pick[mode]) return UI.pick[mode];
    if (mode === 'book' && S.draft) return S.draft.hospital;
    if (mode === 'er') return S.erHospital || (S.emergency && S.emergency.hospital) || S.myHospital || (hospKnown() ? S.hospital : '');
    return hospKnown() ? S.hospital : '';
  }
  function pickRow(h, mode) {
    var m = mark(h.id);
    return '<label class="hpick">' + hospPhoto(h, 'is-thumb') + '<span class="who"><span class="n blk">' + h.name + '</span><span class="m blk">' + DATA.where(h.area, h.district) + '</span>' + typeBadge(h) + (m ? '<span class="m t-strong blk">' + m + '</span>' : '') + (mode === 'er' ? svcBadges(h.id) + erWarn(h.id, true) : '') + '</span><input type="radio" name="hp" value="' + h.id + '"' + (chosenHosp(mode) === h.id ? ' checked' : '') + ' data-act="hosp-choose" data-mode="' + mode + '"><span class="radio"></span></label>';
  }
  function pickList(mode) { return '<fieldset class="bare pg-tight"><legend class="vh">হাসপাতাল</legend>' + hospList(function (h) { return pickRow(h, mode); }, chosenHosp(mode)) + '</fieldset>'; }
  function areaRow() { return LIVE ? '<div class="card-list">' + navRow('#/location', 'map-pin', areaSet() ? 'আপনার জেলা' : 'আপনার জেলা বাছুন', areaSet() ? placeName() : 'বাছলে কাছের হাসপাতাল দেখাবে') + '</div>' : ''; }
  function picker(mode) { UI.moreH = false; return searchField() + '<div id="hlist" data-mode="' + mode + '">' + pickList(mode) + '</div>'; }
  H['hosp-search'] = function (el) {
    UI.hq = el.value; paintHosp();
    var m = $('#hlist') && $('#hlist').getAttribute('data-mode'); if (['book', 'opd', 'er'].indexOf(m) >= 0) paintGo(m);
  };
  H['hosp-choose'] = function (el) { UI.pick = UI.pick || {}; UI.pick[el.getAttribute('data-mode')] = el.value; paintGo(el.getAttribute('data-mode')); };

  function hiddenPick(mode) {
    var q = (UI.hq || '').trim(), id = chosenHosp(mode);
    return q && id && !hospHits(q).slice(0, MOST).some(function (h) { return h.id === id; }) ? '<p class="t-small">বেছে নেওয়া আছে: <span class="t-strong">' + hosp(id).name + '</span></p>' : '';
  }
  function paintGo(mode) { var f = $('#foot .actionbar'); if (f) f.outerHTML = goOn(mode); }
  function goOn(mode) { return actionbar(!chosenHosp(mode) ? btn('আপনার জেলা বাছুন', 'nav', { icon: 'map-pin', data: ' data-to="#/location"' }) : hiddenPick(mode) + btn('এই হাসপাতালে চালিয়ে যান', 'hosp-go', { data: ' data-mode="' + mode + '"' })); }
  H['hosp-go'] = function (el, e, m) {
    var mode = m || el.getAttribute('data-mode'), id = chosenHosp(mode);
    if (!hospKnown()) { S.hospital = id; S.hospChosen = true; }
    if (mode === 'book') {
      var D = S.draft;
      if (D.hospital !== id) { D.hospital = id; D.date = null; D.start = null; D.holdUntil = 0; if (D.dept && DATA.info(id).depts.indexOf(D.dept) < 0) D.dept = null; }
      UI.hq = ''; save(); go(firstStep());
    } else if (mode === 'er') {
      var E = S.emergency || (S.emergency = { problem: '', age: '', people: 1, aid: 'none', ticket: null });
      E.hospital = id; UI.hq = ''; save(); go('#/emergency/form');
    } else { UI.hq = ''; go('#/opd/' + id); }
  };

  route(/^#\/book\/hospital$/, function () {
    if (!S.draft) return { redirect: '#/new/opd' };
    return { tab: 'appts', sunk: true, top: bookTop('অ্যাপয়েন্টমেন্ট নিন'), body: steps(1, 'হাসপাতাল') + '<h1 class="t-h2">কোন হাসপাতালে দেখাবেন?</h1>' + areaRow() + picker('book'), foot: goOn('book') };
  });


  route(/^#\/opd$/, function () {
    return { tab: 'opd', sunk: true, top: topTab('বহির্বিভাগ'), foot: goOn('opd') + bottomNav('opd'), body: '<h1 class="t-h2">কোন হাসপাতালে দেখাবেন?</h1>' + areaRow() + picker('opd') };
  });
  route(/^#\/opd\/(\w+)$/, function (id) {
    var h = hosp(id); if (!h) return { redirect: '#/opd' };
    var rows = hospDepts(id).map(function (d) { return '<a class="listcard is-outlined is-item dept-line" href="#/dept/' + id + '/' + d.id + '"><span class="disc is-small">' + ic(d.icon) + '</span><span class="grow"><span class="t-body t-strong blk">' + d.name + '</span><span class="t-small t-weak blk">রুম ' + d.room + ', সকাল ৯টা থেকে দুপুর ২টা</span></span>' + deptBadge(d) + '</a>'; });
    return { tab: 'opd', sunk: true, top: topDetail('বহির্বিভাগ', '#/opd'), foot: bottomNav('opd'), body: '<div class="hrow is-between"><div class="grow"><div class="t-tiny t-weak">হাসপাতাল</div><div class="t-small t-strong">' + h.name + '</div></div><button type="button" class="btn btn-tertiary" data-act="nav" data-to="#/opd">বদলান</button></div><p class="t-small t-weak">' + dfull(DATA.TODAY) + ' এর আসনের অবস্থা দেখানো হচ্ছে। ' + HOLIDAY_WHY + '</p>' + btn('অ্যাপয়েন্টমেন্ট নিন', 'hosp-book', { data: ' data-id="' + id + '"', icon: 'calendar-plus' }) + items(rows) };
  });
  H['hosp-book'] = function (el) { startDraft({ hospital: el.getAttribute('data-id') }); go(firstStep()); };


  function keepBtn(id) { return id === S.myHospital ? badge('success', 'circle-check', 'আমার হাসপাতাল') : btn('আমার হাসপাতাল হিসেবে রাখুন', 'hosp-keep', { kind: 'tertiary', size: 'medium', data: ' data-id="' + id + '"' }); }
  H['hosp-keep'] = function (el) {
    var id = el.getAttribute('data-id'); S.myHospital = id; S.hospital = id; save(); rerender();
    toast('আমার হাসপাতাল: ' + hosp(id).short + '। হোমে এখন এই হাসপাতালের তথ্য দেখাবে।', { type: 'success', ms: 4000 });
  };

  function hospBlocks(id, part) {
    var info = DATA.info(id);
    var depts = '<div class="dept-grid">' + hospDepts(id).map(function (d) { return '<a class="dept-tile" href="#/dept/' + id + '/' + d.id + '"><span class="disc is-small">' + ic(d.icon) + '</span><span class="t-small t-strong blk">' + d.name + '</span><span class="t-tiny t-weak blk">রুম ' + d.room + '</span></a>'; }).join('') + '</div>';
    var tests = items(info.tests.map(function (t) { return itemCard('<div><div class="t-small t-strong">' + t.name + '</div><div class="t-tiny t-weak">' + t.room + '</div><div class="t-tiny t-weak">' + t.time + '</div><div class="t-tiny t-weak">রিপোর্ট: ' + t.report + '</div></div>'); }));
    var vax = info.vaccines.length ? items(info.vaccines.map(function (v) { return itemCard('<div><div class="t-small t-strong">' + v.name + '</div><div class="t-tiny t-weak">' + (v.on ? v.days : 'এই হাসপাতালে এখন দেওয়া হয় না') + '</div>' + (v.on && v.buy ? '<div class="t-tiny t-weak">' + BUY_LINE + '</div>' : '') + '</div>' + vaxTag(v, badge('error', 'ban', 'নেই'))); })) + '<div class="t-tiny t-weak">' + (LIVE ? 'এটি ডেমো তথ্য। আসল অবস্থা হাসপাতালে জেনে নিন।' : updated() + ' যাওয়ার আগে ফোন করে নিশ্চিত হোন।') + '</div>' : itemCard('<div class="t-small t-weak">এই হাসপাতালে টিকা দেওয়া হয় না।</div>');
    if (part === 'dept') return section('বিভাগ', depts);
    if (part === 'rest') return section('পরীক্ষা', tests) + section('টিকা ও ইনজেকশন', vax);
    return section('বিভাগ', depts) + section('পরীক্ষা', tests) + section('টিকা ও ইনজেকশন', vax);
  }
  route(/^#\/hospital\/(\w+)$/, function (id) {
    var h = hosp(id); if (!h) return errorView('হাসপাতালটি পাওয়া যায়নি', 'কোড ৪০৪');
    var info = DATA.info(id), m = mark(id);
    var svc = '<div class="card-list">' + info.services.map(function (s) { return '<div class="row"><span class="label">' + s.name + '</span>' + svcTag(s) + '</div>'; }).join('') + '</div>';
    return {
      tab: 'home', sunk: true, top: topDetail('হাসপাতালের তথ্য', '#/home'),
      body: hospPhoto(h, 'is-cover') + '<div class="stack-8"><h1 class="t-h2">' + h.name + '</h1><div>' + typeBadge(h) + '</div><p class="t-small t-weak">' + h.address + '</p>' + (m ? '<p class="t-tiny t-strong">' + m + '</p>' : '') + (id === S.myHospital ? '' : keepBtn(id)) + '</div>' +
        hospBlocks(id) + section('জরুরি সেবা', svc) + section('জরুরি নম্বর', hotlineRows(id)) +
        btn('হাসপাতালের পথ', 'nav', { kind: 'secondary', icon: 'route', data: ' data-to="#/route/' + id + '"' }) +
        btn('অন্য হাসপাতাল দেখুন', 'nav', { kind: 'tertiary', data: ' data-to="#/hospitals"' }),
      foot: actionbar(btn('এই হাসপাতালে অ্যাপয়েন্টমেন্ট নিন', 'hosp-book', { data: ' data-id="' + id + '"' }))
    };
  });


  function findCard(h, er) {
    var m = mark(h.id);
    return '<div class="listcard is-outlined is-item is-column"><a class="hosp-hit" href="#/hospital/' + h.id + '">' + hospPhoto(h, 'is-thumb') + '<span class="grow"><span class="t-small t-strong blk">' + h.name + '</span><span class="t-tiny t-weak blk">' + h.typeLabel + ' · ' + h.district + '</span>' + (m && m !== 'আমার হাসপাতাল' ? '<span class="t-tiny t-strong blk">' + m + '</span>' : '') + '</span>' + chev() + '</a>' + (er ? svcBadges(h.id) + keepBtn(h.id) : '') + '</div>';
  }
  function findList(er) { return '<div class="pg-tight">' + (areaSet() ? '' : areaRow()) + hospList(function (h) { return findCard(h, er); }, S.myHospital) + '</div>'; }


  var DIVS = ['বরিশাল', 'চট্টগ্রাম', 'ঢাকা', 'খুলনা', 'ময়মনসিংহ', 'রাজশাহী', 'রংপুর', 'সিলেট'].map(function (d) { return d.normalize('NFC'); });
  var DISTS = Object.keys(DATA.areas).sort(function (a, b) { return a.localeCompare(b, 'bn'); });
  var PLACES = window.PLACES_BD || {};
  var AREAS = (function () {
    var n = {}, l = [], at = {};
    DATA.hospitals.forEach(function (h) { var k = h.district + '|' + h.up; (at[k] = at[k] || []).push(h); });
    DISTS.forEach(function (d) { Object.keys(DATA.areas[d][2]).forEach(function (u) { n[u] = (n[u] || 0) + 1; }); });
    DISTS.forEach(function (d) {
      var ups = Object.keys(DATA.areas[d][2]).sort(function (a, b) { var x = / (সদর|শহর)$/.test(a) ? 0 : 1, y = / (সদর|শহর)$/.test(b) ? 0 : 1; return x - y || a.localeCompare(b, 'bn'); });
      ups.forEach(function (u) { l.push({ name: n[u] > 1 ? u + ', ' + d : u, short: u, district: d, en: DATA.areas[d][2][u] + ' ' + distEn(d), hosp: byRank(at[d + '|' + u] || []).map(function (h) { return h.id; }), pts: (PLACES[d] || {})[u] || [] }); });
    });
    return l;
  })();
  function areaOf(name) { return AREAS.filter(function (a) { return a.name === name; })[0]; }
  var HOME_AREA = areaOf('বরিশাল সদর');
  function myArea() { return areaOf(S.area) || HOME_AREA; }
  function areaRowBtn(a, wide) {
    var on = areaSet() && a.name === myArea().name;
    return '<button type="button" class="row" data-act="pick-area" data-name="' + a.name + '"' + (on ? ' aria-current="true"' : '') + '><span class="label"><span class="t-strong blk">' + a.short + '</span><span class="t-small t-weak blk">' + (wide ? a.district + ' জেলা, ' : '') + (a.hosp.length ? bn(a.hosp.length) + 'টা সরকারি হাসপাতাল' : 'জেলার বড় হাসপাতাল দেখাবে') + '</span></span>' + (on ? ic('check').replace('icon-check"', 'icon-check t-brand"') : '') + '</button>';
  }
  function distRow(d) { return '<button type="button" class="row" data-act="pick-dist" data-name="' + d + '"><span class="label"><span class="t-strong blk">' + d + '</span><span class="t-small t-weak blk">' + bn(inDistrict(d).length) + 'টা সরকারি হাসপাতাল</span></span>' + chev() + '</button>'; }
  function block(title, rows) { return rows.length ? '<section class="stack-8"><h2 class="group-title">' + title + '</h2><div class="card-list">' + rows.join('') + '</div></section>' : ''; }
  function areaList() {
    var q = (UI.lq || '').trim();
    if (q) {
      var p = plain(q), ds = DISTS.filter(function (d) { return d.indexOf(p) === 0 || distEn(d).toLowerCase().split(' ').some(function (e) { return e && e.indexOf(p) === 0; }); });
      var hits = finder(q, AREAS, function (a) { return a.short + ' ' + a.en; });
      if (!hits.length && !ds.length) return noteBox('info', 'info', '"' + esc(UI.lq) + '" নামে কোনো জেলা বা উপজেলা পাওয়া যায়নি। বানান বদলে দেখুন, বা খোঁজা মুছে তালিকা থেকে জেলা বাছুন।');
      return block('জেলা', ds.map(distRow)) + block('উপজেলা বা শহর', hits.slice(0, 20).map(function (a) { return areaRowBtn(a, true); }));
    }
    var d = UI.ld === undefined ? (areaSet() ? myArea().district : '') : UI.ld;
    if (d) return '<div class="hrow is-between"><div class="grow"><div class="t-tiny t-weak">জেলা</div><div class="t-body t-strong">' + d + '</div></div>' + btn('জেলা বদলান', 'pick-dist', { kind: 'tertiary', size: 'medium', block: false, data: ' data-name=""' }) + '</div>' +
      block('উপজেলা বা শহর বাছুন', AREAS.filter(function (a) { return a.district === d; }).map(function (a) { return areaRowBtn(a); }));
    return DIVS.map(function (v) { return block(v + ' বিভাগ', DISTS.filter(function (x) { return DATA.areas[x][1] === v; }).map(distRow)); }).join('');
  }
  H['pick-dist'] = function (el) { UI.ld = el.getAttribute('data-name'); UI.lq = ''; render({ skeleton: false }); };
  route(/^#\/location$/, function () {
    return {
      tab: 'home', sunk: true, top: topDetail('আপনার জেলা', '#/home'), foot: '',
      body: '<p class="t-small t-weak">আগে জেলা, তারপর উপজেলা বাছুন। কাছের হাসপাতাল আর জরুরি নম্বর সেই অনুযায়ী দেখাবে।</p>' +
        btn('বর্তমান লোকেশন নিন', 'area-gps', { kind: 'secondary', icon: 'locate-fixed' }) + (UI.locWhy ? noteBox('warning', 'map-pin-off', LOC_WHY[UI.locWhy] + ' নিচের তালিকা থেকে জেলা বাছুন।') : '') +
        '<div class="field"><label class="field-label" for="lq">জেলা বা উপজেলা খুঁজুন</label><div class="input search">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<input id="lq" type="search" placeholder="যেমন বাকেরগঞ্জ" value="' + esc(UI.lq || '') + '" data-oninput="area-search" autocomplete="off">' + micBtn('lq') + '</div></div>' +
        '<div id="alist" class="stack-16">' + areaList() + '</div>'
    };
  });
  H['area-search'] = function (el) { UI.lq = el.value; var box = $('#alist'); if (box) box.innerHTML = areaList(); };
  function setArea(a) {
    S.area = a.name;
    S.hospital = S.myHospital && a.hosp.indexOf(S.myHospital) >= 0 ? S.myHospital : areaMain(a);
    UI.lq = ''; UI.ld = undefined; save();
  }
  function takeArea(a) { setArea(a); UI.pick = {}; UI.locWhy = ''; if (S.draft && !S.draft.dept) { S.draft.hospital = S.hospital; save(); } }
  H['pick-area'] = function (el) {
    takeArea(areaOf(el.getAttribute('data-name'))); back('#/home');
    toast(placeName() + ' বাছা হয়েছে। হাসপাতাল আর জরুরি নম্বর সেই অনুযায়ী দেখাবে।', { type: 'success', ms: 4000 });
  };

  var LOC_WHY = { off: 'লোকেশনের অনুমতি দেওয়া হয়নি।', none: 'লোকেশন পাওয়া যায়নি। ফোনের লোকেশন চালু আছে কি না দেখুন।', rough: 'লোকেশন ঠিকমতো ধরা যায়নি।', far: 'আপনার লোকেশন বাংলাদেশের কোনো উপজেলার কাছে নয়।' };
  function nearestArea(lat, lon) {
    var best = null, km = Infinity, k = Math.cos(lat * Math.PI / 180);
    AREAS.forEach(function (a) { a.pts.forEach(function (p) { var x = (p[1] - lon) * k, y = p[0] - lat, d = Math.sqrt(x * x + y * y) * 111.2; if (d < km) { km = d; best = a; } }); });
    return { a: best, km: km };
  }
  var locRun = 0;
  function locate(el) {
    var my = ++locRun, at = curHash, was = S.area, timer;

    function late() { clearTimeout(timer); if (my !== locRun) return true; locRun++; return curHash !== at || S.area !== was; }
    function fail(why) { if (late() || !el) return; UI.locWhy = why; closeLayer(); if (at === '#/location') rerender(); else go('#/location'); }
    if (!navigator.geolocation) { fail('none'); return; }
    if (el) el.classList.add('is-busy');
    timer = setTimeout(function () { fail('none'); }, 40000);
    navigator.geolocation.getCurrentPosition(function (p) {
      var r = nearestArea(p.coords.latitude, p.coords.longitude);
      if (!r.a || r.km > 45) { fail('far'); return; }
      if (p.coords.accuracy > 20000) { fail('rough'); return; }
      if (late()) return;
      takeArea(r.a); closeLayer(); if (at === '#/location') back('#/home'); else rerender();
      toast('আপনার লোকেশন: ' + placeName() + '।', { type: 'success', ms: 8000, action: { act: 'nav', data: ' data-to="#/location"', label: 'বদলান' } });
    }, function (e) { fail(e.code === 1 ? 'off' : 'none'); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: el ? 0 : 600000 });
  }

  function askPlace() {
    if (!LIVE || !S.noticed || S.placeAsked || hospKnown() || UI.layer) return;
    function show(state) {
      if (S.placeAsked || hospKnown() || UI.layer || curHash !== '#/home') return;
      S.placeAsked = true; save();
      if (state === 'granted') { locate(); return; }
      if (state === 'denied') return;
      sheet('কাছের হাসপাতাল দেখাব?', '<p class="t-body">লোকেশন দিলে আপনার জেলা আর কাছের সরকারি হাসপাতাল নিজে থেকে বেছে দেব।</p><p class="t-small t-weak">অ্যাপ আপনার লোকেশন কোথাও পাঠায় না।</p>' + btn('বর্তমান লোকেশন নিন', 'area-gps', { icon: 'locate-fixed' }) + btn('নিজে জেলা বাছব', 'place-hand', { kind: 'tertiary' }));
    }
    if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then(function (r) { show(r.state); }, function () { show(''); }); else show('');
  }
  H['place-hand'] = function () { closeLayer(); go('#/location'); };

  H['area-gps'] = function (el) { if (LIVE) { locate(el); return; } setArea(HOME_AREA); back('#/home'); toast('লোকেশন পাওয়া গেছে: ' + HOME_AREA.name, { type: 'success', ms: 3500 }); };
  route(/^#\/hospitals(\?for=emergency)?$/, function (er) {
    return { tab: er ? 'emergency' : 'home', sunk: true, top: topDetail('হাসপাতাল খুঁজুন', er ? '#/emergency' : '#/home'), foot: '', body: (er ? '' : '<p class="t-small t-weak">যে হাসপাতাল "আমার হাসপাতাল" হিসেবে রাখবেন, হোমের তথ্য, নম্বর আর পরামর্শ সেই অনুযায়ী দেখাবে।</p>') + searchField() + '<div id="hlist" data-mode="' + (er ? 'find-er' : 'find') + '">' + findList(!!er) + '</div>' };
  });


  function sitsOn(doc, d) {
    for (var i = 0; i < 7; i++) { var date = DATA.openDay(i); if (doc.days.indexOf(dow(date)) >= 0 && d.closedDates.indexOf(date) < 0) return WD[dow(date)] + ' বসছেন'; }
    return '';
  }
  route(/^#\/dept\/(\w+)\/(\w+)$/, function (hid, did) {
    var h = hosp(hid), d = dept(did);
    if (!h || !d || DATA.info(hid).depts.indexOf(did) < 0) return errorView('বিভাগটি এই হাসপাতালে নেই', 'কোড ৪০৪');
    var closed = d.closedDates.filter(function (x) { return x >= DATA.TODAY; });
    var docs = DATA.doctorsFor(hid, did).map(function (x) {
      return '<div class="listcard is-outlined doc-card">' + photo(x.img, x.name + ' এর ছবি', 'user', 'is-face') + '<div class="grow"><div class="t-small t-strong">' + x.name + '</div><div class="t-tiny t-weak">' + x.rank + (x.head ? ', বিভাগীয় প্রধান' : '') + '</div><div class="t-tiny t-weak">' + x.degree + '</div><div class="t-tiny t-weak">বসার দিন: ' + x.days.map(function (n) { return WDS[n]; }).join(', ') + '</div><div class="t-tiny t-weak">রুম ' + d.room + '</div>' + badge('success', 'calendar-check', sitsOn(x, d)) + '</div></div>';
    });
    var vids = DATA.videos.filter(function (v) { return v.dept === did; });
    return {
      tab: 'home', sunk: true, top: topDetail('বিভাগ', '#/hospital/' + hid),
      body: '<div class="fam-head"><span class="disc">' + ic(d.icon) + '</span><div class="grow"><h1 class="t-h2">' + d.name + ' বিভাগ</h1><div class="t-small t-weak">রুম ' + d.room + ' · ' + h.name + '</div></div></div>' +
        itemCard('<div><div class="t-small t-strong">খোলা থাকে: রবি থেকে বৃহস্পতি</div><div class="t-tiny t-weak">সকাল ৯টা থেকে দুপুর ২টা। শুক্র ও শনিবার বন্ধ।</div>' + (closed.length ? '<div class="t-tiny t-weak">আরও বন্ধ থাকবে: ' + closed.map(dfull).join(', ') + '</div>' : '') + '</div>') +
        section('কী রোগের চিকিৎসা হয়', itemCard('<ul class="qlist numlist">' + d.conditions.map(function (c) { return '<li class="t-small">' + c + '</li>'; }).join('') + '</ul>')) +
        section('ডাক্তার', items(docs)) +
        (vids.length ? section('ডাক্তারের পরামর্শ', '<div class="vid-scroll">' + vids.map(function (v) { return videoCard(v, hid); }).join('') + '</div>') : '') +
        btn('রুমের পথ দেখুন', 'nav', { kind: 'secondary', icon: 'route', data: ' data-to="#/route/' + hid + '/' + did + '"' }),
      foot: actionbar(btn('এই বিভাগে অ্যাপয়েন্টমেন্ট নিন', 'dept-book', { data: ' data-id="' + hid + '" data-dept="' + did + '"' }))
    };
  });
  H['dept-book'] = function (el) { startDraft({ hospital: el.getAttribute('data-id'), dept: el.getAttribute('data-dept'), preset: true }); go(firstStep()); };


  var FLOORS = ['নিচতলা', 'দোতলা', 'তিনতলা'];
  function floorOf(room) { return +en(room).charAt(0) - 1; }
  route(/^#\/route\/(\w+)(?:\/(\w+))?$/, function (hid, did) {
    var h = hosp(hid); if (!h) return errorView('হাসপাতালটি পাওয়া যায়নি', 'কোড ৪০৪');
    var d = did && DATA.info(hid).depts.indexOf(did) >= 0 ? dept(did) : null;
    var depts = hospDepts(hid), target = d ? floorOf(d.room) : 0;
    var key = hid + '/' + (d ? d.id : '');
    if (!UI.floor || UI.floor.key !== key) UI.floor = { key: key, n: target };
    var f = UI.floor.n, lift = h.type !== 'uhc';
    var rooms = depts.filter(function (x) { return floorOf(x.room) === f; }).map(function (x) { return { name: x.name, room: x.room, on: d && x.id === d.id }; });
    var has = function (word) { return DATA.info(hid).tests.some(function (t) { return t.room.indexOf(word) >= 0; }); };
    if (f === 0) { rooms.push({ name: 'টিকিট কাউন্টার', room: '১০২' }, { name: 'ফার্মেসি', room: '১০৩' }); if (has('প্যাথলজি')) rooms.push({ name: 'প্যাথলজি', room: '১০৮' }); if (has('ইমেজিং')) rooms.push({ name: 'এক্স রে', room: '১১০' }); }
    var boxes = rooms.map(function (r) { return '<div class="froom' + (r.on ? ' is-target' : '') + '"><span class="t-small t-strong blk">' + r.name + '</span><span class="t-tiny blk">রুম ' + r.room + '</span>' + (r.on ? '<span class="t-tiny t-strong blk">' + ic('map-pin', true) + 'আপনি এখানে যাবেন</span>' : '') + '</div>'; }).join('');
    var stairs = (lift ? '<div class="froom is-way">' + ic('arrow-up-down') + '<span class="t-tiny blk">লিফট</span></div>' : '') + '<div class="froom is-way">' + ic('footprints') + '<span class="t-tiny blk">সিঁড়ি</span></div>';
    var tabs = '<div class="slotgrid is-three" role="group" aria-label="তলা">' + FLOORS.map(function (n, i) { var sel = i === f; return '<button type="button" class="slot' + (sel ? ' is-selected' : '') + '" aria-pressed="' + sel + '" data-act="floor-tab" data-f="' + i + '"><span>' + n + '</span></button>'; }).join('') + '</div>';
    var way = d ? 'বহির্বিভাগ গেট দিয়ে ঢুকুন। ' + (target ? (lift ? 'লিফট বা সিঁড়ি দিয়ে ' : 'সিঁড়ি দিয়ে ') + FLOORS[target] + 'য় উঠুন। ' : 'নিচতলাতেই থাকুন। ') + 'রুম ' + d.room + ', ' + d.name + ' বিভাগ।' : '';
    var plan = '<div class="listcard is-outlined"><div class="fmap">' + (boxes || '<div class="t-small t-weak">এই তলায় রোগী দেখার কোনো কক্ষ নেই।</div>') + '<div class="fmap-hall t-tiny">করিডোর</div>' + stairs + (f === 0 ? '<div class="fmap-door t-tiny t-strong">' + ic('log-in', true) + 'বহির্বিভাগ গেট, প্রবেশপথ</div>' : '') + '</div></div>';
    return {
      tab: 'home', sunk: true, top: topDetail('হাসপাতালের পথ', '#/hospital/' + hid), foot: '',
      body: hospPhoto(h, 'is-cover') + '<div><h1 class="t-h4">' + h.name + '</h1><p class="t-small t-weak">' + h.address + '</p></div>' +
        (d ? noteBox('info', 'route', way) : '') +
        section('কোন গেট দিয়ে ঢুকবেন', items(DATA.gates.map(function (g) { return itemCard('<div><div class="t-small t-strong">' + g.name + '</div><div class="t-tiny t-weak">' + g.way + '</div></div>' + (d && g.id === 'opd' ? badge('success', 'circle-check', 'এই গেট দিয়ে ঢুকুন') : '')); }))) +
        section('বহির্বিভাগ ভবনের তলা', tabs + plan) +
        '<a class="btn btn-secondary btn-large btn-block" href="' + mapsHref(hid) + '" target="_blank" rel="noopener" data-ext="1">' + ic('navigation') + '<span class="lbl">রাস্তার পথ দেখুন (গুগল ম্যাপ)</span></a>'
    };
  });
  H['floor-tab'] = function (el) { UI.floor.n = +el.getAttribute('data-f'); rerender(); };



  var NEEDS = [[/কামড়|কামড়/, 'rabies'], [/ভাঙ|দুর্ঘটনা/, 'xray'], [/রক্তক্ষরণ|রক্ত পড়|রক্ত লাগ/, 'blood']];
  function neededService() {
    var t = (S.emergency && S.emergency.problem) || '';
    var n = NEEDS.filter(function (x) { return x[0].test(t); })[0];
    return n ? n[1] : null;
  }
  function serviceOn(hid, sid) { return DATA.info(hid).services.some(function (s) { return s.id === sid && s.on; }); }
  function nearestWith(sid, hid, free) {
    var here = hosp(hid).district, div = DATA.areas[here][1];
    var order = byRank(DATA.hospitals).map(function (h, i) { return [h.district === here ? 0 : DATA.areas[h.district][1] === div ? 1 : 2, i, h]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
    return order.filter(function (h) { return h.id !== hid && serviceOn(h.id, sid) && (!free || freeVax(h.id, sid)); })[0];
  }
  function erWarn(hid, plain) {
    var sid = neededService(); if (!sid) return '';
    var has = serviceOn(hid, sid), buy = has && sid === 'rabies' && !freeVax(hid, sid); if (has && !buy) return '';
    var alt = nearestWith(sid, hid, buy);
    var name = DATA.info(hid).services.filter(function (s) { return s.id === sid; })[0].short;
    return noteBox('warning', 'triangle-alert', 'এই হাসপাতালে ' + name + (buy ? ' দেয়, তবে কিনতে হবে।' : ' নেই।') + (alt ? (buy ? ' ফ্রি আছে: <strong>' : ' কাছের হাসপাতালে চালু: <strong>') + alt.short + (alt.district === hosp(hid).district ? '' : ', ' + alt.district) + '</strong>।' + (plain ? '' : '<br>' + btn(alt.short + ' বেছে নিন', 'em-use', { kind: 'secondary', size: 'medium', block: false, data: ' data-id="' + alt.id + '"' })) : ''));
  }
  H['em-use'] = function (el) { S.emergency.hospital = el.getAttribute('data-id'); save(); rerender(); toast('হাসপাতাল: ' + hosp(S.emergency.hospital).short, { type: 'info', ms: 3000 }); };


  function erKnown() { return hospKnown() || !!(S.erHospital && hosp(S.erHospital)); }
  function erHosp() { return S.erHospital && hosp(S.erHospital) ? S.erHospital : S.hospital; }
  function erFindRow(h) {
    var on = serviceOn(h.id, 'opd');
    return '<button type="button" class="listcard is-outlined is-item er-pick" data-act="er-pick" data-id="' + h.id + '">' + hospPhoto(h, 'is-thumb') + '<span class="grow"><span class="t-small t-strong blk">' + h.name + '</span><span class="t-tiny t-weak blk">' + DATA.where(h.area, h.district) + '</span>' + (on ? badge('success', 'circle-check', 'জরুরি বিভাগ চালু') : badge('error', 'ban', 'জরুরি বিভাগ বন্ধ')) + (erKnown() && h.id === erHosp() ? '<span class="t-tiny t-strong blk">এখন দেখাচ্ছে</span>' : '') + '</span></button>';
  }
  function erFindList() { return '<div class="pg-tight">' + (areaSet() ? '' : areaRow()) + hospList(erFindRow, S.erHospital, 8) + '</div>'; }
  H['er-pick'] = function (el) {
    var id = el.getAttribute('data-id'); S.erHospital = id; UI.hq = ''; save(); replace('#/emergency');
    toast('এখন দেখাচ্ছে: ' + hosp(id).short, { type: 'info', ms: 3000 });
  };
  route(/^#\/emergency\/search$/, function () {
    UI.moreH = false;
    return {
      tab: 'emergency', sunk: true, top: topDetail('হাসপাতাল খুঁজুন', '#/emergency'), foot: '',
      body: '<div class="field"><label class="field-label" for="hq">হাসপাতাল বা জেলার নাম</label><div class="input search">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<input id="hq" type="search" placeholder="হাসপাতাল, জেলা বা উপজেলা" value="' + esc(UI.hq || '') + '" data-oninput="hosp-search" autocomplete="off">' + micBtn('hq') + '</div></div>' +
        '<div id="hlist" data-mode="er-view">' + erFindList() + '</div>',
      after: function () { var i = $('#hq'); if (i && !TEST) i.focus(); }
    };
  });
  route(/^#\/emergency$/, function () {
    UI.hq = '';
    var danger = noteBox('error', 'siren', '<strong>প্রাণের ঝুঁকি থাকলে এখনই ৯৯৯ এ ফোন করুন।</strong> অ্যাপে অপেক্ষা করবেন না।');
    function ticketPart() { return section('জরুরি টিকিট', '<p class="t-small t-weak">আগে থেকে টিকিট কেটে রাখলে জরুরি বিভাগে পৌঁছে সময় বাঁচে। জরুরি টিকিটে কোনো ফি নেই।</p>' + btn('জরুরি টিকিট কাটুন', 'nav', { data: ' data-to="#/emergency/hospital"', icon: 'ticket' })); }
    function stepsPart() { return section('হাসপাতালে পৌঁছে কী করবেন', '<ol class="qlist numlist">' + DATA.steps.map(function (s) { return '<li class="t-body">' + s + '</li>'; }).join('') + '</ol>'); }
    if (!erKnown()) return {
      tab: 'emergency', sunk: true, top: topTab('জরুরি'), foot: bottomNav('emergency'),
      body: danger + section('কোন হাসপাতাল কাছে?', '<a class="input search er-search" href="#/emergency/search" aria-label="হাসপাতাল খুঁজুন">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<span class="val t-weak">হাসপাতাল, জেলা বা উপজেলা</span></a>' + areaRow()) + ticketPart() + section('জরুরি নম্বর', hotlineRows()) + stepsPart()
    };
    var h = hosp(erHosp());
    var svc = DATA.info(h.id).services.map(function (s) { return '<div class="row"><span class="label">' + s.name + '</span>' + svcTag(s) + '</div>'; }).join('');
    return {
      tab: 'emergency', sunk: true, top: topTab('জরুরি'), foot: bottomNav('emergency'),
      body: danger +
        '<div class="field"><span class="field-label" id="er-q-l">হাসপাতাল</span><a class="input search er-search" href="#/emergency/search" aria-labelledby="er-q-l er-q-v">' + ic('search').replace('icon-search"', 'icon-search lead"') + '<span class="val" id="er-q-v">' + h.name + '</span></a></div>' +
        '<div class="listcard is-outlined is-column er-hosp">' + hospPhoto(h, 'is-cover') + '<div class="stack-8"><h2 class="t-h4">' + h.name + '</h2><div>' + typeBadge(h) + '</div><p class="er-addr t-small">' + ic('map-pin') + '<span>' + h.address + '</span></p><p class="t-tiny t-weak">' + (h.id === S.erHospital ? 'আপনি বেছেছেন' : S.myHospital === h.id ? 'আমার হাসপাতাল' : areaSet() ? 'আপনার লোকেশন অনুযায়ী বাছা' : 'অন্য হাসপাতাল হলে ওপরে খুঁজুন') + '</p></div></div>' +
        section('সেবার অবস্থা', '<div class="card-list">' + svc + '</div><div class="t-tiny t-weak">শেষ হালনাগাদ ' + tm(Math.max(0, S.nowMin - 20)) + '। নিশ্চিত হতে ফোন করুন।</div>') +
        hospBlocks(h.id, 'dept') +
        ticketPart() +
        section('জরুরি নম্বর', hotlineRows(h.id)) +
        stepsPart() +
        '<a class="btn btn-secondary btn-large btn-block" href="' + mapsHref() + '" target="_blank" rel="noopener" data-ext="1">' + ic('navigation') + '<span class="lbl">জরুরি গেটের পথ দেখুন</span></a>' +
        hospBlocks(h.id, 'rest')
    };
  });
  route(/^#\/emergency\/hospital$/, function () {
    return { tab: 'emergency', sunk: true, top: topDetail('জরুরি টিকিট', '#/emergency'), body: '<h1 class="t-h2">কোন হাসপাতালে যাবেন?</h1><p class="t-small t-weak">কোন হাসপাতালে কোন জরুরি সেবা চালু, দেখে বাছুন।</p>' + areaRow() + picker('er'), foot: goOn('er') };
  });


  route(/^#\/family$/, function () {
    UI.after = null; UI.toBook = false;
    return { tab: 'family', sunk: true, top: topTab('পরিবার'), foot: bottomNav('family'), 
      body: profCard() + (S.patients.length ? '<div class="pg-tight">' + S.patients.map(function (p) { return famCard(p, true); }).join('') + '</div>' : '') + '<div class="stack-8"><p class="t-small t-weak">পরিবারের সদস্য যোগ করলে তাঁর জন্য অ্যাপয়েন্টমেন্ট নিতে পারবেন।</p>' + btn('নতুন সদস্য যোগ করুন', 'nav', { kind: 'secondary', data: ' data-to="#/family/add"', icon: 'user-plus' }) + '</div>' };
  });
  var FLAG = { normal: ['success', 'circle-check', 'স্বাভাবিক'], high: ['error', 'triangle-alert', 'বেশি'], low: ['warning', 'triangle-alert', 'কম'] };
  route(/^#\/member\/(\w+)$/, function (pid) {
    var p = patient(pid); if (!p) return { redirect: '#/family' };
    var t = p.treatment, visits = visitsOf(pid);
    var next = myBookings(pid, 'upcoming').filter(function (b) { return b.status !== 'closed'; })[0];
    var follow = visits.map(function (b) { return { b: b, r: rec(b.id) }; }).filter(function (x) { return x.r && !x.b.care && x.r.next && x.r.next >= DATA.TODAY; })[0];
    var nextCard = next ? '<div class="listcard is-outlined"><div><div class="t-body t-strong">' + dwhen(next.date) + '</div><div class="t-small t-weak">' + hosp(next.hospital).short + ' · ' + dept(next.dept).name + ' বিভাগ, রুম ' + dept(next.dept).room + '</div></div><a class="go" href="#/appt/' + next.id + '"><span>অ্যাপয়েন্টমেন্ট দেখুন</span>' + ic('chevron-right') + '</a></div>'
      : itemCardCol('<div class="t-small t-weak">কোনো অ্যাপয়েন্টমেন্ট নেওয়া নেই।</div>' + (follow ? '<div class="t-small">ডাক্তার ' + dwhen(follow.r.next) + ' আবার দেখাতে বলেছেন।</div>' : '') + btn('অ্যাপয়েন্টমেন্ট নিন', 'member-book', { kind: 'tertiary', size: 'medium', data: ' data-id="' + pid + '"' }));
    var meds = medsOf(pid);
    var past = visits.map(function (b) { return '<a class="listcard is-outlined is-item" href="#/rx/' + b.id + '"><span class="disc is-small" aria-hidden="true">' + ic(dept(b.dept).icon) + '</span><span class="grow"><span class="t-small t-strong blk">' + (b.doctor || dept(b.dept).name + ' বিভাগ') + '</span><span class="t-tiny t-weak blk">' + dept(b.dept).name + ' বিভাগ · ' + hosp(b.hospital).short + '</span><span class="t-tiny t-weak blk">' + dfull(b.date) + '</span></span>' + chev() + '</a>'; });
    var reps = reports().filter(function (r) { return r.patient === pid; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (r) {
      return itemCardCol('<div class="hrow"><span class="disc is-small" aria-hidden="true">' + ic(/এক্স রে/.test(r.name) ? 'scan' : 'test-tube') + '</span><div class="grow"><div class="t-small t-strong">' + r.name + '</div><div class="t-tiny t-weak">' + dfull(r.date) + ' · ' + hosp(r.hospital).short + '</div></div></div>' + r.rows.map(function (x) { var g = FLAG[x.flag]; return '<div class="rep-row"><div class="grow"><div class="t-small">' + x.k + ': <span class="t-strong">' + x.v + '</span></div><div class="t-tiny t-weak">স্বাভাবিক সীমা: ' + x.range + '</div></div>' + badge(g[0], g[1], g[2]) + '</div>'; }).join(''));
    });
    function none(text) { return itemCard('<div class="t-small t-weak">' + text + '</div>'); }
    return {
      tab: 'family', sunk: true, top: topDetail('স্বাস্থ্য প্রোফাইল', '#/family'), foot: '',

      body: itemCard('<span class="avatar" aria-hidden="true">' + esc(p.short) + '</span><div class="grow"><h1 class="t-h4">' + esc(p.name) + '</h1><div class="t-small t-weak">' + esc(p.rel) + ', বয়স ' + bn(p.age) + '</div>' + (t ? '<div class="t-small"><span class="t-weak">এখন চলছে: </span><span class="t-strong">' + t.condition + '</span>, ' + dept(t.dept).name + ' বিভাগ</div>' : '<div class="t-small t-weak">কোনো চিকিৎসা চলছে না।</div>') + '</div>') +
        careSection(pid) + section('পরের সাক্ষাৎ', nextCard) +
        section('চলমান ওষুধ', meds.length ? items(meds.slice().sort(function (a, b) { return a.left - b.left; }).map(function (m) { return itemCard(medRow(m)); })) : none('কোনো ওষুধ চলছে না।')) +
        (vaxOf(pid).length ? section('টিকা', items(vaxOf(pid).map(function (v) { return vaxRow(v); }))) : '') +
        section('সর্বশেষ রিপোর্ট', reps.length ? items(reps) : none('কোনো রিপোর্ট নেই।')) +
        section('আগের ভিজিট', past.length ? items(past) : none('আগের কোনো ভিজিট নেই।'))
    };
  });
  function itemCardCol(inner) { return '<div class="listcard is-outlined">' + inner + '</div>'; }
  var STOCK = { ok: ['success', 'circle-check', 'ফার্মেসিতে আছে'], low: ['warning', 'package-minus', 'কম আছে'], out: ['error', 'package-x', 'ফার্মেসিতে নেই'] };
  function rxMeds(b, r) {
    var asks = r.meds.some(function (m) { return m.stock; }), can = r.meds.filter(function (m) { return m.stock && m.stock !== 'out'; }).length;
    var rows = r.meds.map(function (m) {
      var st = m.stock ? STOCK[m.stock] : m.got === true ? ['success', 'circle-check', 'ফার্মেসি থেকে পেয়েছেন'] : m.got === false ? ['error', 'package-x', 'ফার্মেসিতে পাননি'] : null;
      var why = m.stock === 'low' ? m.need + ' মধ্যে ' + m.give + ' পাবেন। বাকিটা বাইরে থেকে কিনতে হবে।' : m.stock === 'out' || m.got === false ? 'বাইরের ফার্মেসি থেকে কিনতে হবে।' : '';
      return '<div class="rx-med"><div class="med-row"><span class="disc is-small med-ic" aria-hidden="true">' + ic(/ক্যাপসুল/.test(m.dose) ? 'pill' : /বড়ি/.test(m.dose) ? 'tablets' : 'pill-bottle') + '</span><div class="grow"><div class="t-body t-strong">' + m.name + '</div><div class="t-small">' + m.dose + ', ' + m.rule + '</div><div class="t-small t-weak">' + m.days + '</div></div></div>' + (st ? '<div class="rx-stock">' + badge(st[0], st[1], st[2]) + (why ? '<div class="t-small">' + why + '</div>' : '') + '</div>' : '') + '</div>';
    }).join('');
    return section('ওষুধ ' + bn(r.meds.length) + 'টি', (asks ? '<div class="card-list"><div class="row">' + ic('map-pin').replace('icon-map-pin"', 'icon-map-pin lead"') + '<span class="label"><span class="t-small t-strong blk">' + DATA.PHARMACY + '</span><span class="t-tiny t-weak blk">' + bn(r.meds.length) + 'টি ওষুধের ' + bn(can) + 'টি এখানে বিনামূল্যে পাবেন।' + (b.token ? ' কাউন্টারে টোকেন ' + bn(b.token) + ' বলুন।' : '') + '</span></span></div></div>' : '') + '<div class="listcard is-outlined rx-list">' + rows + '</div>' + (asks ? '<div class="t-tiny t-weak">ওষুধের স্টক: ' + updated() + '</div>' : ''));
  }
  function repOf(b, name) { return reports().filter(function (x) { return x.patient === b.patient && x.name.indexOf(name) === 0 && x.date >= b.date; })[0]; }

  function rxFrom(b, r) {
    var names = (r.tests || []).length ? r.tests : b.tests || []; if (!names.length) return '';
    var open = names.some(function (n) { return repOf(b, n); }), inner = ic('file-text').replace('icon-file-text"', 'icon-file-text lead"') + '<span class="label"><span class="t-small t-strong blk">' + bn(names.length) + 'টি রিপোর্ট দেখে লেখা</span><span class="t-tiny t-weak blk">' + names.join(', ') + '</span></span>';
    return '<div class="card-list">' + (open ? '<a class="row" href="#/member/' + b.patient + '">' + inner + chev() + '</a>' : '<div class="row">' + inner + '</div>') + '</div>';
  }
  function rxTests(b, r) {
    var names = r.tests || b.tests || []; if (!names.length) return '';
    var cards = names.map(function (name) {
      var rep = repOf(b, name), t = hasTest(b.hospital, name);
      var top = function (bd) { return '<div class="h"><div class="t-body t-strong">' + name + '</div>' + bd + '</div>'; };
      if (b.care === 'report') return itemCardCol(top(badge('success', 'circle-check', 'রিপোর্ট এসেছে')) + (rep ? '<a class="go" href="#/member/' + b.patient + '"><span>রিপোর্ট দেখুন</span>' + ic('chevron-right') + '</a>' : ''));
      if (t) return itemCardCol(top(badge('success', 'circle-check', 'এই হাসপাতালে হয়')) + '<div class="stack-8"><div class="meta">' + ic('map-pin', true) + '<span>' + t.room + '</span></div><div class="meta">' + ic('clock', true) + '<span>' + t.time + '</span></div><div class="meta">' + ic('file-text', true) + '<span>রিপোর্ট ' + t.report + ' পাবেন</span></div></div>');
      var alt = elsewhere(b.hospital, function (x) { return hasTest(x, name); });
      return itemCardCol(top(badge('error', 'ban', 'এই হাসপাতালে হয় না')) + (alt.length ? '<div class="t-small">যে সরকারি হাসপাতালে হয়:</div><div class="rx-alt">' + altRows(alt) + '</div>' : '<div class="t-small">কোথায় করাবেন, ডাক্তারকে জিজ্ঞেস করুন।</div>'));
    });
    return section('ডাক্তারের দেওয়া পরীক্ষা ' + bn(names.length) + 'টি', items(cards));
  }
  function rxVax(b) { var v = vaxOf(b.patient).filter(function (x) { return x.visit === b.id; })[0]; return v ? section('টিকা', vaxRow(v)) : ''; }
  function visitHead(b) { var d = dept(b.dept); return itemCardCol('<div>' + (b.doctor ? '<div class="t-body t-strong">' + b.doctor + '</div>' : '') + '<div class="t-small t-weak">' + d.name + ' বিভাগ · ' + hosp(b.hospital).short + '</div><div class="t-small t-weak">' + dfull(b.date) + ' · রোগী ' + esc(patientName(b.patient)) + '</div></div>'); }

  route(/^#\/tests\/(\w+)$/, function (id) {
    var b = booking(id), r = rec(id); if (!b || b.status !== 'done' || !r) return errorView('পরীক্ষার তালিকা পাওয়া যায়নি', 'কোড ৪০৪');
    if (!b.care) return { redirect: '#/rx/' + id };
    var ready = b.care === 'report', d = dept(b.dept);
    return {
      tab: 'appts', sunk: true, top: topDetail('পরীক্ষার তালিকা', '#/appt/' + id),
      body: (LIVE ? noteBox('warning', 'triangle-alert', 'এটি ডেমো তালিকা। এটি দেখে কোনো পরীক্ষা করাবেন না।') : '') + visitHead(b) +
        (ready ? noteBox('success', 'file-text', '<strong>রিপোর্ট এসেছে।</strong> রিপোর্ট নিয়ে রুম ' + d.room + ' এ ডাক্তারকে দেখান।') : '') +
        section('চিকিৎসার ধাপ', carePlan(b)) + rxTests(b, r) + careDemo(b),
      foot: actionbar((ready ? btn('রুমের পথ দেখুন', 'nav', { data: ' data-to="#/route/' + b.hospital + '/' + b.dept + '"' }) : '') + homeBtn(ready ? 'tertiary' : 'secondary'))
    };
  });
  route(/^#\/rx\/(\w+)$/, function (id) {
    var b = booking(id); if (!b || b.status !== 'done') return errorView('প্রেসক্রিপশন পাওয়া যায়নি', 'কোড ৪০৪');
    if (b.care) return { redirect: '#/tests/' + id };
    var r = rec(id);
    var head = visitHead(b);
    var body = !r ? itemCard('<div class="t-small t-weak">এই ভিজিটের প্রেসক্রিপশন এখনো অ্যাপে যোগ হয়নি।</div>') :
      itemCardCol('<div><div class="t-tiny t-weak">রোগ নির্ণয়</div><div class="t-small t-strong">' + r.diagnosis + '</div></div>') +
      rxFrom(b, r) + rxMeds(b, r) + rxVax(b) +
      section('পরামর্শ', itemCard('<ul class="qlist numlist">' + r.advice.map(function (a) { return '<li class="t-small">' + a + '</li>'; }).join('') + '</ul>')) +
      (r.next ? section('পরের সাক্ষাৎ', itemCard('<div class="t-small t-strong">' + dwhen(r.next) + '</div>')) : '');
    if (LIVE) head = noteBox('warning', 'triangle-alert', 'এটি ডেমো প্রেসক্রিপশন। এটি দেখে কোনো ওষুধ কিনবেন না বা খাবেন না।') + head;
    return { tab: 'family', sunk: true, top: topDetail('প্রেসক্রিপশন', '#/member/' + b.patient), foot: actionbar(homeBtn('secondary')), body: head + body };
  });


  var RATE = ['খুব খারাপ', 'খারাপ', 'মোটামুটি', 'ভালো', 'খুব ভালো'];
  var FB_S = [
    ['booking', 'ticket', 'বুকিং ও টিকিট', ['সহজে বুক হয়েছে', 'পেমেন্টে ঝামেলা', 'আসন পেতে কষ্ট']],
    ['counter', 'banknote', 'কাউন্টার', ['দ্রুত কাজ হয়েছে', 'লাইন লম্বা ছিল', 'ব্যবহার ভালো', 'ব্যবহার খারাপ']],
    ['doctor', 'stethoscope', 'ডাক্তার', ['সময় নিয়ে শুনেছেন', 'বুঝিয়ে বলেছেন', 'ব্যবহার ভালো ছিল', 'তাড়াহুড়া করেছেন']],
    ['test', 'test-tube', 'প্যাথলজি / পরীক্ষা', ['রিপোর্ট সময়মতো', 'টাকা বেশি চেয়েছে', 'ব্যবহার ভালো']],
    ['pharmacy', 'pill', 'ফার্মেসি', ['সব ওষুধ পেয়েছি', 'কিছু ওষুধ পাইনি', 'লাইন লম্বা ছিল']],
    ['env', 'building-2', 'হাসপাতালের পরিবেশ', ['পরিষ্কার ছিল', 'টয়লেট নোংরা', 'বসার জায়গা কম']]
  ];
  var FB_WHY = 'অন্তত একটা সেবার মতামত দিন।';
  function fbTags(F, s) {
    if (!F.ratings[s[0]]) return '';
    var on = F.tags[s[0]] || [];
    return s[3].map(function (t) { return '<label class="fb-chip"><input type="checkbox" value="' + t + '"' + (on.indexOf(t) >= 0 ? ' checked' : '') + ' data-act="fb-tag" data-k="' + s[0] + '"><span>' + t + '</span></label>'; }).join('');
  }
  route(/^#\/feedback\/(\w+)$/, function (id) {
    var b = booking(id); if (!b) return errorView('অ্যাপয়েন্টমেন্ট পাওয়া যায়নি', 'কোড ৪০৪');
    if (b.status !== 'done' || b.care || b.feedback) return { redirect: '#/appt/' + id };
    var F = UI.f.fb; if (!F || F.id !== id) F = UI.f.fb = { id: id, ratings: {}, tags: {}, note: '', anon: true };
    var cards = FB_S.filter(function (s) { return s[0] !== 'test' || (b.tests && b.tests.length); }).map(function (s) {
      var sub = s[0] === 'doctor' ? (b.doctor ? b.doctor + ', ' : '') + dept(b.dept).name + ' বিভাগ' : s[0] === 'test' ? b.tests.join(', ') : s[0] === 'env' ? 'পরিষ্কার পরিচ্ছন্নতা, বসার জায়গা, টয়লেট' : '';
      return '<fieldset class="listcard is-outlined fb-card" data-svc="' + s[0] + '"><legend class="vh">' + s[2] + '</legend><div class="fam-head"><span class="disc is-small">' + ic(s[1]) + '</span><div class="grow"><div class="t-small t-strong">' + s[2] + '</div>' + (sub ? '<div class="t-tiny t-weak">' + sub + '</div>' : '') + (s[0] === 'doctor' ? '<div class="t-tiny t-weak">ডাক্তারের চিকিৎসা নয়, ব্যবহার ও সময় নিয়ে মতামত দিন।</div>' : '') + '</div></div>' +
        '<div class="fb-scale">' + RATE.map(function (r, i) { return '<label><input type="radio" name="fb-' + s[0] + '" value="' + (i + 1) + '"' + (F.ratings[s[0]] === i + 1 ? ' checked' : '') + ' data-act="fb-rate" data-k="' + s[0] + '"><span class="radio"></span><span class="t-tiny">' + r + '</span></label>'; }).join('') + '</div>' +
        '<div class="fb-chips" id="fbt-' + s[0] + '">' + fbTags(F, s) + '</div></fieldset>';
    }).join('');
    return {
      tab: 'appts', sunk: true, top: topDetail('মতামত দিন', '#/appt/' + id),
      body: '<div class="stack-8"><p class="t-small">' + FB_LINE + '</p><p class="t-small t-weak">' + dept(b.dept).name + ' বিভাগ · ' + dfull(b.date) + ' · ' + hosp(b.hospital).short + '</p><p class="t-tiny t-weak">যে সেবা নিয়েছেন, শুধু সেটার মতামত দিলেই হবে।</p></div>' + items([cards]) +
        '<div class="field"><label class="field-label" for="fb-note">আর কিছু বলতে চান? <span class="field-tag">(ইচ্ছে হলে)</span></label><div class="input is-textarea"><textarea id="fb-note" data-oninput="fb-note">' + esc(F.note) + '</textarea>' + micBtn('fb-note') + '</div></div>' +
        '<label class="choice"><input type="checkbox" data-act="fb-anon"' + (F.anon ? ' checked' : '') + '><span class="check">' + ic('check') + '</span><span>নাম ছাড়া পাঠান</span></label>',
      foot: actionbar(btn('মতামত পাঠান', 'fb-send', { id: 'fb-send', unavailable: 'fb-r', notReady: !Object.keys(F.ratings).length }) + reasonLine('fb-r', ''))
    };
  });
  H['fb-rate'] = function (el) {
    var k = el.getAttribute('data-k'), F = UI.f.fb;
    F.ratings[k] = +el.value;
    var s = FB_S.filter(function (x) { return x[0] === k; })[0], box = $('#fbt-' + k);
    if (box) box.innerHTML = fbTags(F, s);
    setAria($('#fb-send'), false); setReason('fb-r', '');
  };
  H['fb-tag'] = function (el) {
    var k = el.getAttribute('data-k'), list = UI.f.fb.tags[k] || (UI.f.fb.tags[k] = []), i = list.indexOf(el.value);
    if (el.checked && i < 0) list.push(el.value); else if (!el.checked && i >= 0) list.splice(i, 1);
  };
  H['fb-note'] = function (el) { UI.f.fb.note = el.value; };
  H['fb-anon'] = function (el) { UI.f.fb.anon = el.checked; };
  H['fb-send'] = function () {
    var F = UI.f.fb, b = booking(F.id);
    if (!Object.keys(F.ratings).length) { setReason('fb-r', FB_WHY); return; }
    if (!needNet()) return;
    b.feedback = { ratings: F.ratings, tags: F.tags, text: F.note.trim(), anon: F.anon };
    save(); UI.f.fb = null; replace('#/feedback-done/' + b.id);
  };
  route(/^#\/feedback-done\/(\w+)$/, function (id) {
    var b = booking(id); if (!b || !b.feedback) return { redirect: '#/appt/' + id };
    return {
      tab: 'appts', top: topDetail('মতামত দিন', '#/appt/' + id),
      body: '<div class="empty"><span class="disc is-success">' + ic('circle-check') + '</span><div class="t-h3">ধন্যবাদ</div><div class="t-weak">আপনার মতামত হাসপাতালের ব্যবস্থাপনা দেখবে।</div></div>',
      foot: actionbar(btn('হোমে ফিরে যান', 'nav', { data: ' data-to="#/home"' }))
    };
  });


  function liveVisit(b) {
    var on = DATA.doctorsFor(b.hospital, b.dept), here = on.filter(function (x) { return x.days.indexOf(dow(b.date)) >= 0; })[0] || on[0], tests = S.bookings.filter(function (x) { return x.status === 'done' && x.id !== b.id; }).length % 2 === 1, r = DATA.visitRecord(tests);

    b.doctor = here.name; b.tests = r.tests; S.records[b.id] = r;
    if (tests) b.care = 'tests'; else liveMeds(b, r);
  }
  function liveMeds(b, r) {
    S.meds = S.meds.filter(function (m) { return m.patient !== b.patient; }).concat([{ patient: b.patient, name: r.meds[0].name, how: '১টা ট্যাবলেট · দিনে ২ বার খাবারের পরে', left: 7 }, { patient: b.patient, name: r.meds[1].name, how: '১টা ক্যাপসুল · সকালে খাবারের আগে', left: 14 }]);
    patient(b.patient).treatment = { dept: b.dept, condition: 'ডাক্তারের পরামর্শ' };
  }
  function liveStep() {
    if (curHash === '#/verify') { var L = UI.f.login; return L && L.step === 'otp' ? { text: 'এখানে এসএমএস যায় না। আপনার কোড ' + bn(DATA.OTP_CODE) } : { text: 'এখানে এসএমএস যায় না। যেকোনো নম্বর লিখুন, কোড এখানেই দেখাবে।' }; }
    if (/^#\/book\/(pay|qr|failed)/.test(curHash)) return { text: 'আসল টাকা কাটবে না, পিন বা কার্ডের তথ্যও লাগবে না।' };
    if (!/^#\/(home|appts?|live|notifications|tests|book\/done)\b/.test(curHash)) return null;
    function by(st) { return S.bookings.filter(function (b) { return b.status === st; })[0]; }
    var b = by('called');
    if (b) return { text: esc(patientName(b.patient)) + ' এর ডাক এসেছে। ডাক্তার দেখানো শেষ হলে চাপুন।', label: 'ডাক্তার দেখিয়েছি', act: 'demo-enter', id: b.id };
    if (by('missed')) return { text: 'পরের ফাঁকা ঘরের ডাক একটু পরেই আসবে।' };
    if (by('arrived')) return { text: 'ডেমোতে সিরিয়াল দ্রুত এগোয়, প্রতি ৮ সেকেন্ডে একজন।' };
    var c = cares()[0];
    if (c) return c.care === 'tests' ? { text: 'ধরে নিন ' + esc(patientName(c.patient)) + ' এর পরীক্ষা শেষ।', label: 'রিপোর্ট এসেছে', act: 'demo-report', id: c.id } : { text: 'ধরে নিন ডাক্তারকে রিপোর্ট দেখিয়েছেন।', label: 'ডাক্তার দেখেছেন', act: 'demo-rx', id: c.id };
    var due = Object.keys(S.feedbackDue).filter(function (k) { return !S.feedbackDue[k].sent && booking(k) && !booking(k).feedback; })[0];
    if (due) return { text: 'ধরে নিন হাসপাতাল থেকে বাড়ি ফিরেছেন।', label: dueTime(S.feedbackDue[due].at) + ' এ যান', act: 'live-evening', id: due };
    b = S.bookings.filter(function (x) { return x.status === 'confirmed' || x.status === 'cash_due'; }).sort(function (x, y) { return x.date + pad(x.start) < y.date + pad(y.start) ? -1 : 1; })[0];
    if (!b) return null;
    if (!canPrint(b)) return { text: esc(patientName(b.patient)) + ' এর আসার সময় ' + dfull(b.date) + ', ' + tm(b.start) + '।', label: 'সেই সময়ে যান', act: 'live-day', id: b.id };
    if (b.status === 'cash_due') return { text: 'ধরে নিন হাসপাতালে পৌঁছেছেন, কাউন্টারে টাকা দেবেন।', label: '১০ টাকা দিয়েছি', act: 'demo-cash', id: b.id };
    return { text: 'এখন ' + dfull(DATA.TODAY) + '। ধরে নিন হাসপাতালে পৌঁছেছেন, টিকিট প্রিন্ট করুন।' };
  }
  function paintLive() {
    if (!LIVE) return;
    var box = $('#live'), s = liveStep();
    var html = '<div class="live-tag t-tiny">' + ic('info', true) + '<span>ডেমো অ্যাপ, আসল সরকারি সেবা নয়</span></div>' + (s ? '<div class="live-step"><span class="grow t-small">' + s.text + '</span>' + (s.act ? btn(s.label, s.act, { kind: 'secondary', size: 'medium', block: false, data: ' data-id="' + s.id + '"' }) : '') + '</div>' : '');
    if (box.getAttribute('data-html') !== html) { box.innerHTML = html; box.setAttribute('data-html', html); }
    if (!S.noticed && !UI.layer) liveNotice();
  }
  function liveNotice() {
    dialog('শুরু করার আগে', '<ul class="qlist numlist"><li class="t-small">এটি ডিজাইন যাচাইয়ের ডেমো। আসল সরকারি অ্যাপ নয়।</li><li class="t-small">এখানকার টিকিট, সিরিয়াল আর টাকা আসল নয়। এটি দেখে হাসপাতালে যাবেন না।</li><li class="t-small">হাসপাতালের নাম ও এলাকা আসল। ডাক্তার, রুম, সেবার তথ্য আর বেশির ভাগ ছবি কাল্পনিক।</li><li class="t-small">আপনার লেখা তথ্য শুধু এই ফোনে থাকে। মাইকে বললে কথা লেখায় বদলায় আপনার ব্রাউজারের সেবা।</li><li class="t-small">সত্যি জরুরি হলে ৯৯৯ এ কল করুন।</li></ul><div class="actions">' + btn('বুঝেছি, শুরু করি', 'live-ok') + '</div>');
  }
  H['live-ok'] = function () { S.noticed = true; save(); closeLayer(); if (curHash === '#/home') askPlace(); };
  H['live-day'] = function (el) {
    var b = booking(el.getAttribute('data-id')); jumpTo(b.date, b.start);
    S.activePatient = b.patient; $('#toasts').innerHTML = '';
    notify({ title: 'রওনা দেওয়ার সময় হয়েছে', body: dept(b.dept).name + ' বিভাগ, রুম ' + dept(b.dept).room + ', আসার সময় ' + rng(b.start) + '।', icon: 'bell', to: '#/appt/' + b.id });
    save(); go('#/home'); toast('এখন ' + dfull(DATA.TODAY) + ', ' + tm(S.nowMin), { type: 'info', ms: 3500 });
  };
  H['live-evening'] = function (el) { var f = S.feedbackDue[el.getAttribute('data-id')]; jumpTo(f.date, f.at); go('#/home'); };
  H['live-wipe'] = function () { dialog('সব মুছে আবার শুরু করবেন?', '<div>আপনার নাম, পরিবার আর সব অ্যাপয়েন্টমেন্ট এই ফোন থেকে মুছে যাবে। আর ফেরানো যাবে না।</div><div class="actions">' + btn('থাকুক', 'close-layer', { kind: 'secondary' }) + btn('সব মুছুন', 'live-wipe-do', { destructive: true }) + '</div>'); };
  H['live-wipe-do'] = function () { APP.reset(); UI.f.login = null; UI.after = null; UI.toBook = false; replace('#/home'); };




  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#/"]');
    if (a && !a.hasAttribute('data-act')) {
      e.preventDefault();
      var to = a.getAttribute('href');
      if (to === curHash && a.getAttribute('aria-current')) { $('#view').scrollTop = 0; return; }
      go(to); return;
    }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.matches('input, select, textarea')) return;
    var fn = H[el.getAttribute('data-act')];
    if (fn) { fn(el, e); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || !el.matches('input, select, textarea')) return;
    var fn = H[el.getAttribute('data-act')];
    if (fn) fn(el, e);
  });
  document.addEventListener('input', function (e) {
    var el = e.target;
    var k = el.getAttribute && el.getAttribute('data-oninput');
    if (k && H[k]) H[k](el, e);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && UI.layer) closeLayer(); });
  window.addEventListener('popstate', function (e) { depth = (e.state && e.state.d) || 0; render(); });
  window.addEventListener('hashchange', function () { if (location.hash !== curHash) render(); });

  H['nav'] = function (el) { go(el.getAttribute('data-to')); };
  H['back'] = function (el) { back(el.getAttribute('data-fallback')); };
  H['close-layer'] = function () { closeLayer(); };
  H['close-toast'] = function (el) { var t = el.closest('.toast'); if (t && t.parentNode) t.parentNode.removeChild(t); };


  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', S.theme === 'dark' ? 'dark' : 'light');
    document.documentElement.style.fontSize = S.textSize === 'large' ? '20px' : '';
    var w = (location.search.match(/[?&]w=(\d+)/) || [])[1];
    if (w) $('#frame').setAttribute('data-w', w);
  }
  function boot() {
    applyPrefs();
    if (!location.hash) history.replaceState({ d: 0 }, '', LIVE || S.session.loggedIn ? '#/home' : '#/login');
    depth = (history.state && history.state.d) || 0;
    render();
    if (!TEST) setInterval(function () { syncClock(); tickTimers(); queueTick(); paintLive(); }, 1000);
  }
  window.APP = {
    S: function () { return S; }, go: go, replace: replace, render: render, rerender: rerender, save: save, notify: notify,
    idle: function () { return new Promise(function (res) { if (isIdle) res(); else idleWaiters.push(res); }); },
    tick: function () { tickTimers(); }, advance: advanceQueue, applyPrefs: applyPrefs,
    reset: function (st) { S = st || DATA.seed(); depth = 0; UI.calMsg = ''; save(); UI.f = {}; UI.err = {}; UI.layer = null; UI.tab = 'upcoming'; UI.q = ''; UI.hq = ''; UI.pick = {}; UI.floor = null; UI.fbLater = false; UI.calMonth = null; UI.slide = 0; UI.slidePaused = null; paintLayer(); $('#toasts').innerHTML = ''; applyPrefs(); },
    ui: function () { return UI; }, seed: function () { return DATA.seed(); }, set: function (st) { S = st; save(); }, curHash: function () { return curHash; },
    bn: bn, en: en, layerOpen: function () { return !!UI.layer; }
  };
  window.__boot = boot;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
