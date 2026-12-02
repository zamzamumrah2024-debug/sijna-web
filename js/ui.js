/* Sijna Web - UI helpers, dialogs, photo crop / camera, document preview + print (Ui.java, MainActivity.java). ES2017. */
'use strict';

var Ui = (function () {
  var seq = 0;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function on(e, ev, fn) { e.addEventListener(ev, fn, false); return e; }
  var U = {
    el: el, on: on,
    page: function () { return el('div', 'page'); },
    vbox: function () { return el('div', 'vbox'); },
    label: function (text, cls) { return el('div', 'label' + (cls ? ' ' + cls : ''), text); },
    section: function (text) { return el('div', 'section', text); },
    button: function (text, primary, fn) {
      var b = el('button', 'btn' + (primary ? ' primary' : ''), text);
      b.type = 'button';
      if (fn) on(b, 'click', function (ev) { ev.preventDefault(); fn(ev); });
      return b;
    },
    row: function () {
      var r = el('div', 'brow');
      for (var i = 0; i < arguments.length; i++) if (arguments[i]) r.appendChild(arguments[i]);
      return r;
    },
    edit: function (value, ltr, numeric) {
      var e = el('input', 'edit');
      e.type = 'text'; e.value = value == null ? '' : value;
      e.autocomplete = 'off'; e.setAttribute('autocorrect', 'off'); e.setAttribute('autocapitalize', 'off'); e.spellcheck = false;
      if (ltr) { e.dir = 'ltr'; e.className += ' ltr'; }
      if (numeric) e.setAttribute('inputmode', 'tel');
      return e;
    },
    password: function () { var e = U.edit('', true, false); e.type = 'password'; return e; },
    multi: function (value) { var e = el('textarea', 'edit multi'); e.rows = 3; e.value = value || ''; return e; },
    combo: function (value, items) {
      var e = U.edit(value, false, false), id = 'dl' + (++seq), dl = el('datalist');
      dl.id = id; e.setAttribute('list', id);
      items.forEach(function (s) { var o = el('option'); o.value = s; dl.appendChild(o); });
      var w = el('div', 'combo'); w.appendChild(e); w.appendChild(dl);
      e._wrap = w;
      return e;
    },
    field: function (label, input) {
      var f = el('div', 'field'), l = el('label', 'flabel', label);
      f.appendChild(l); f.appendChild(input._wrap || input);
      f._label = l;
      return f;
    },
    spinner: function (items, selected) {
      var s = el('select', 'edit select');
      items.forEach(function (t, i) { var o = el('option', null, t); o.value = String(i); s.appendChild(o); });
      s.selectedIndex = Math.max(0, Math.min(items.length - 1, selected || 0));
      return s;
    },
    check: function (text, checked) {
      var l = el('label', 'check'), c = el('input');
      c.type = 'checkbox'; c.checked = !!checked;
      l.appendChild(c); l.appendChild(document.createTextNode(' ' + text));
      l._box = c;
      return l;
    },
    radio: function (name, text, checked) {
      var l = el('label', 'check'), c = el('input');
      c.type = 'radio'; c.name = name; c.checked = !!checked;
      l.appendChild(c); l.appendChild(document.createTextNode(' ' + text));
      l._box = c;
      return l;
    },
    item: function (text, fn, cls) {
      var t = el('div', 'item' + (cls ? ' ' + cls : ''), text);
      if (fn) { t.tabIndex = 0; on(t, 'click', fn); }
      return t;
    },

    // ------------------------------------------------------------ dialogs
    dialog: function (title, body, buttons, opts) {
      opts = opts || {};
      var ov = el('div', 'overlay'), box = el('div', 'dialog');
      ov.dir = L.rtl() ? 'rtl' : 'ltr';
      if (title) box.appendChild(el('div', 'dtitle', title));
      var b = el('div', 'dbody');
      if (typeof body === 'string') b.appendChild(el('div', 'dtext', body)); else if (body) b.appendChild(body);
      box.appendChild(b);
      var bar = el('div', 'dbar');
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); document.removeEventListener('keydown', key, true); }
      function key(ev) {
        if (ev.key === 'Escape' && opts.onEscape) { ev.preventDefault(); close(); opts.onEscape(); }
        if (ev.key === 'Enter' && opts.onEnter && ev.target.tagName !== 'TEXTAREA') { ev.preventDefault(); close(); opts.onEnter(); }
      }
      buttons.forEach(function (bt) {
        bar.appendChild(U.button(bt.text, bt.primary, function () { close(); if (bt.fn) bt.fn(); }));
      });
      box.appendChild(bar);
      ov.appendChild(box);
      document.body.appendChild(ov);
      document.addEventListener('keydown', key, true);
      setTimeout(function () { var f = box.querySelector('input,textarea,select'); if (f) { try { f.focus(); } catch (e) { } } else { var bb = bar.lastChild; if (bb) try { bb.focus(); } catch (e) { } } }, 30);
      return { close: close, box: box, overlay: ov };
    },
    msg: function (text, title, after) {
      U.dialog(title || null, text, [{ text: L.T('موافق', 'OK'), primary: true, fn: after }], { onEnter: after || function () { }, onEscape: after || function () { } });
    },
    confirm: function (text, yes, no) {
      U.dialog(null, text, [{ text: L.T('لا', 'No'), fn: no }, { text: L.T('نعم', 'Yes'), primary: true, fn: yes }], { onEscape: no || function () { } });
    },
    input: function (title, value, ltr, cb, password) {
      var e = password ? U.password() : U.edit(value, ltr, false);
      if (!password) e.value = value || '';
      U.dialog(title, e, [{ text: L.T('الغاء', 'Cancel') }, { text: L.T('موافق', 'OK'), primary: true, fn: function () { cb(e.value); } }],
        { onEnter: function () { cb(e.value); }, onEscape: function () { } });
    },
    choose: function (title, items, cb) {
      var list = el('div', 'choices'), d;
      items.forEach(function (t, i) { list.appendChild(U.item(t, function () { d.close(); cb(i); })); });
      d = U.dialog(title, list, [{ text: L.T('الغاء', 'Cancel') }], { onEscape: function () { } });
    },
    /** runs work(progress) (may return a promise); done(result) only on success, errors are shown */
    busy: function (text, work, done) {
      var ov = el('div', 'overlay busy'), box = el('div', 'dialog'), t = el('div', 'dtext', text);
      box.appendChild(el('div', 'spinner')); box.appendChild(t); ov.appendChild(box);
      document.body.appendChild(ov);
      function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
      setTimeout(function () {
        Promise.resolve().then(function () { return work(function (s) { t.textContent = s; }); }).then(function (r) {
          close(); if (done) done(r);
        }, function (e) {
          close();
          console.error(e);
          U.msg(L.T('حدث خطأ: ', 'An error occurred: ') + (e && e.message ? e.message : String(e)), L.T('خطأ', 'Error'));
        });
      }, 40);
    },

    // ------------------------------------------------------------ files
    pickFile: function (accept, cb, capture) {
      var i = el('input');
      i.type = 'file'; if (accept) i.accept = accept;
      if (capture) i.setAttribute('capture', 'environment');
      i.style.position = 'fixed'; i.style.left = '-1000px'; i.style.top = '0'; i.style.opacity = '0';
      document.body.appendChild(i);
      on(i, 'change', function () {
        var f = i.files && i.files[0];
        if (i.parentNode) i.parentNode.removeChild(i);
        if (f) cb(f);
      });
      i.click();
    },
    /** download a file, or share it where the browser can share files */
    saveFile: function (blob, name, after) {
      var file = null;
      try { file = new File([blob], name, { type: 'application/octet-stream' }); } catch (e) { file = null; }
      var canShare = file && navigator.canShare && navigator.share && (function () { try { return navigator.canShare({ files: [file] }); } catch (e) { return false; } })();
      function dl() {
        var u = URL.createObjectURL(blob), a = el('a');
        a.href = u; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(u); if (a.parentNode) a.parentNode.removeChild(a); }, 60000);
        if (after) after();
      }
      if (!canShare) { dl(); return; }
      U.choose(name, [L.T('حفظ الملف (تنزيل)', 'Save the file (download)'), L.T('مشاركة / حفظ في الملفات', 'Share / Save to Files')], function (i) {
        if (i === 0) dl();
        else navigator.share({ files: [file], title: name }).then(function () { if (after) after(); }, function (e) { if (e && e.name !== 'AbortError') U.msg(String(e.message || e)); });
      });
    },
    stamp: function () { var d = new Date(); return d.getFullYear() + Txt.pad(d.getMonth() + 1, 2) + Txt.pad(d.getDate(), 2) + '_' + Txt.pad(d.getHours(), 2) + Txt.pad(d.getMinutes(), 2); },

    // ------------------------------------------------------------ live language switch: keep every typed value
    capture: function (root) {
      var st = [], list = root.querySelectorAll('input,textarea,select');
      for (var i = 0; i < list.length; i++) {
        var x = list[i];
        if (x.type === 'file') continue;
        st.push({ tag: x.tagName + ':' + x.type, v: x.type === 'checkbox' || x.type === 'radio' ? x.checked : (x.tagName === 'SELECT' ? x.selectedIndex : x.value) });
      }
      return st;
    },
    restore: function (root, st) {
      var list = root.querySelectorAll('input,textarea,select'), j = 0, fields = [];
      for (var i = 0; i < list.length; i++) if (list[i].type !== 'file') fields.push(list[i]);
      if (fields.length !== st.length) return;
      for (j = 0; j < fields.length; j++) if (fields[j].tagName + ':' + fields[j].type !== st[j].tag) return;
      for (j = 0; j < fields.length; j++) {
        var x = fields[j], v = st[j].v;
        if (x.type === 'checkbox' || x.type === 'radio') x.checked = v;
        else if (x.tagName === 'SELECT') { if (x.selectedIndex !== v) { x.selectedIndex = v; fire(x, 'change'); } }
        else if (x.value !== v) { x.value = v; fire(x, 'input'); }
      }
    }
  };
  function fire(x, type) { var e; try { e = new Event(type, { bubbles: true }); } catch (er) { e = document.createEvent('Event'); e.initEvent(type, true, true); } x.dispatchEvent(e); }
  return U;
})();

// ====================================================================== photo crop window (fixed 7:9 frame, result 700 x 900)
var Crop = {
  /** src: canvas; cb(finalCanvas, originalCanvas) */
  open: function (src, cb) {
    var ov = Ui.el('div', 'overlay crop'), box = Ui.el('div', 'cropbox');
    ov.dir = L.rtl() ? 'rtl' : 'ltr';
    box.appendChild(Ui.el('div', 'crophint', L.T('حرّك الإطار بإصبعك، وكبّر أو صغّر بإصبعين أو بالأزرار. «تحسين تلقائي» يضبط السطوع والتباين', 'Drag the frame; pinch or use the buttons to resize. «Auto enhance» sets brightness and contrast')));
    var area = Ui.el('div', 'croparea'), cv = Ui.el('canvas', 'cropcv');
    area.appendChild(cv); box.appendChild(area);
    var img = src, crop = null, view = { k: 1, ox: 0, oy: 0 };
    // 1.2.0 brightness / contrast: the preview uses a small copy, OK applies it to the full picture
    var adj = { b: 0, c: 0 }, small = null, disp = null, pend = false;
    function makeSmall() { var k = Math.min(1, 1200 / Math.max(img.width, img.height)); small = k < 1 ? Photos.resizeCanvas(img, Math.round(img.width * k), Math.round(img.height * k)) : img; refresh(); }
    function refresh() {
      disp = adj.b === 0 && adj.c === 0 ? null : Photos.adjustCanvas(small, adj.b, adj.c);
      draw();
    }
    function later() { if (pend) return; pend = true; (window.requestAnimationFrame || setTimeout)(function () { pend = false; refresh(); }); }
    function full() { var r = Photos.centerRect(img.width, img.height, Photos.RATIO); var k = 0.9; crop = { x: r.x + r.w * (1 - k) / 2, y: r.y + r.h * (1 - k) / 2, w: r.w * k, h: r.h * k }; }
    function clamp() {
      var maxW = Math.min(img.width, img.height * Photos.RATIO);
      if (crop.w > maxW) { var cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2; crop.w = maxW; crop.h = maxW / Photos.RATIO; crop.x = cx - crop.w / 2; crop.y = cy - crop.h / 2; }
      if (crop.w < 30) { crop.w = 30; crop.h = 30 / Photos.RATIO; }
      crop.x = Math.max(0, Math.min(img.width - crop.w, crop.x)); crop.y = Math.max(0, Math.min(img.height - crop.h, crop.y));
    }
    function zoom(f) { var cx = crop.x + crop.w / 2, cy = crop.y + crop.h / 2; crop.w *= f; crop.h = crop.w / Photos.RATIO; crop.x = cx - crop.w / 2; crop.y = cy - crop.h / 2; clamp(); draw(); }
    function draw() {
      var dpr = window.devicePixelRatio || 1, W = area.clientWidth, H = area.clientHeight;
      if (W < 10 || H < 10) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#1e1e1e'; g.fillRect(0, 0, W, H);
      var k = Math.min(W / img.width, H / img.height); view.k = k; view.ox = (W - img.width * k) / 2; view.oy = (H - img.height * k) / 2;
      g.drawImage(disp || small || img, view.ox, view.oy, img.width * k, img.height * k);
      var x = view.ox + crop.x * k, y = view.oy + crop.y * k, w = crop.w * k, h = crop.h * k;
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(0, 0, W, y); g.fillRect(0, y + h, W, H - y - h); g.fillRect(0, y, x, h); g.fillRect(x + w, y, W - x - w, h);
      g.strokeStyle = '#ffd24a'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1;
      for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + w * i / 3, y); g.lineTo(x + w * i / 3, y + h); g.stroke(); g.beginPath(); g.moveTo(x, y + h * i / 3); g.lineTo(x + w, y + h * i / 3); g.stroke(); }
    }
    // pointer handling: one finger drags, two fingers pinch
    var pts = {}, last = null, pinch = 0;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function count() { return Object.keys(pts).length; }
    function dist() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }
    function down(id, p) { pts[id] = p; last = p; pinch = dist(); }
    function move(id, p) {
      if (!(id in pts)) return;
      pts[id] = p;
      if (count() >= 2) { var d = dist(); if (pinch > 0 && d > 0) zoom(pinch / d); pinch = d; return; }
      if (last) { crop.x += (p.x - last.x) / view.k; crop.y += (p.y - last.y) / view.k; clamp(); draw(); }
      last = p;
    }
    function up(id) { delete pts[id]; last = null; pinch = dist(); var k = Object.keys(pts); if (k.length === 1) last = pts[k[0]]; }
    if (window.PointerEvent) {
      Ui.on(cv, 'pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } down(e.pointerId, pos(e)); });
      Ui.on(cv, 'pointermove', function (e) { e.preventDefault(); move(e.pointerId, pos(e)); });
      Ui.on(cv, 'pointerup', function (e) { up(e.pointerId); });
      Ui.on(cv, 'pointercancel', function (e) { up(e.pointerId); });
    } else {
      Ui.on(cv, 'touchstart', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) down(e.changedTouches[i].identifier, pos(e.changedTouches[i])); });
      Ui.on(cv, 'touchmove', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) move(e.changedTouches[i].identifier, pos(e.changedTouches[i])); });
      Ui.on(cv, 'touchend', function (e) { for (var i = 0; i < e.changedTouches.length; i++) up(e.changedTouches[i].identifier); });
      var md = false;
      Ui.on(cv, 'mousedown', function (e) { md = true; down('m', pos(e)); });
      Ui.on(window, 'mousemove', function (e) { if (md) move('m', pos(e)); });
      Ui.on(window, 'mouseup', function () { if (md) { md = false; up('m'); } });
    }
    Ui.on(cv, 'wheel', function (e) { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : 0.92); });
    var bar = Ui.el('div', 'cropbar');
    // brightness / contrast panel (hidden until "Brightness / contrast" or "Auto" is used)
    var adjBox = Ui.el('div', 'adjbox');
    adjBox.style.display = 'none';
    function slider(label, key) {
      var w = Ui.el('label', 'adjrow'), t = Ui.el('span', 'adjlbl', label), r = Ui.el('input', 'adjrange ' + key), v = Ui.el('span', 'adjval', '0');
      r.type = 'range'; r.min = '-100'; r.max = '100'; r.step = '1'; r.value = '0'; r.dir = 'ltr';
      Ui.on(r, 'input', function () { adj[key] = Math.round(Number(r.value) || 0); v.textContent = (adj[key] > 0 ? '+' : '') + adj[key]; later(); });
      w.appendChild(t); w.appendChild(r); w.appendChild(v);
      w._set = function (n) { r.value = String(n); v.textContent = (n > 0 ? '+' : '') + n; };
      return w;
    }
    var sB = slider(L.T('السطوع', 'Brightness'), 'b'), sC = slider(L.T('التباين', 'Contrast'), 'c');
    function setAdj(b, c) { adj.b = b; adj.c = c; sB._set(b); sC._set(c); refresh(); }
    adjBox.appendChild(sB); adjBox.appendChild(sC);
    adjBox.appendChild(Ui.row(Ui.button(L.T('إعادة الضبط', 'Reset'), false, function () { setAdj(0, 0); })));
    bar.appendChild(adjBox);
    bar.appendChild(Ui.row(
      Ui.button('↺', false, function () { img = Photos.rotateCanvas(img, 270); full(); makeSmall(); }),
      Ui.button('↻', false, function () { img = Photos.rotateCanvas(img, 90); full(); makeSmall(); }),
      Ui.button('−', false, function () { zoom(0.85); }),
      Ui.button('+', false, function () { zoom(1.18); })));
    var autoBtn = Ui.button(L.T('تحسين تلقائي', 'Auto enhance'), false, function () {
      var a = Photos.autoAdjust(img, crop); adjBox.style.display = ''; setAdj(a.b, a.c);
    });
    autoBtn.className += ' autoadj';
    var adjBtn = Ui.button(L.T('السطوع / التباين', 'Brightness / contrast'), false, function () { adjBox.style.display = adjBox.style.display === 'none' ? '' : 'none'; draw(); });
    adjBtn.className += ' adjtoggle';
    bar.appendChild(Ui.row(autoBtn, adjBtn));
    bar.appendChild(Ui.row(
      Ui.button(L.T('موافق', 'OK'), true, function () {
        var base = adj.b === 0 && adj.c === 0 ? img : Photos.adjustCanvas(img, adj.b, adj.c);
        var out = Photos.crop(base, crop, Photos.FINAL_W, Photos.FINAL_H);
        close(); cb(out, base);
      }),
      Ui.button(L.T('الغاء', 'Cancel'), false, function () { close(); })));
    box.appendChild(bar);
    ov.appendChild(box);
    document.body.appendChild(ov);
    function close() { window.removeEventListener('resize', draw); if (ov.parentNode) ov.parentNode.removeChild(ov); }
    window.addEventListener('resize', draw);
    full(); clamp(); makeSmall();
    setTimeout(draw, 30);
  }
};

// ====================================================================== live camera (getUserMedia) for PCs / webcams
var LiveCam = {
  available: function () { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext !== false; },
  open: function (cb) {
    var ov = Ui.el('div', 'overlay crop'), box = Ui.el('div', 'cropbox'), v = Ui.el('video', 'camvideo'), stream = null, facing = 'environment';
    v.setAttribute('playsinline', ''); v.muted = true; v.autoplay = true;
    var area = Ui.el('div', 'croparea'); area.appendChild(v); box.appendChild(area);
    function stop() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    function start() {
      stop();
      navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }).then(function (s) {
        stream = s; v.srcObject = s; var p = v.play(); if (p && p.catch) p.catch(function () { });
      }, function (e) { close(); Ui.msg(L.T('تعذر تشغيل الكاميرا: ', 'The camera could not be started: ') + (e && (e.message || e.name))); });
    }
    function close() { stop(); if (ov.parentNode) ov.parentNode.removeChild(ov); }
    var bar = Ui.el('div', 'cropbar');
    bar.appendChild(Ui.row(
      Ui.button(L.T('التقاط', 'Capture'), true, function () {
        if (!v.videoWidth) return;
        var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        close(); cb(Photos.limitCanvas(c, Photos.ORIGINAL_MAX));
      }),
      Ui.button(L.T('تبديل الكاميرا', 'Switch camera'), false, function () { facing = facing === 'environment' ? 'user' : 'environment'; start(); }),
      Ui.button(L.T('الغاء', 'Cancel'), false, close)));
    box.appendChild(bar); ov.appendChild(box); document.body.appendChild(ov);
    start();
  }
};

/** camera / gallery + crop (Forms.acquire) */
function acquirePhoto(mode, cb) {
  function fromFile(f) {
    Ui.busy(L.T('تحميل الصورة...', 'Loading the picture...'), function () { return Photos.loadForEditing(f); }, function (c) { Crop.open(c, cb); });
  }
  if (mode === 'live') { LiveCam.open(function (c) { Crop.open(c, cb); }); return; }
  Ui.pickFile('image/*', fromFile, mode === 'camera');
}
var IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 1);

// ====================================================================== document preview, print (AirPrint / Chrome print / Save as PDF)
var Preview = {
  show: function (doc) {
    var ov = Ui.el('div', 'preview'), top = Ui.el('div', 'pvtop', doc.title), pages = Ui.el('div', 'pvpages'), bar = Ui.el('div', 'pvbar');
    ov.dir = L.rtl() ? 'rtl' : 'ltr';
    var host = Ui.el('div', 'pvhost');
    host.dir = 'ltr';
    pages.appendChild(host);
    var info = Ui.el('div', 'pvinfo', L.T('تجهيز الطباعة...', 'Preparing the print...'));
    ov.appendChild(top); ov.appendChild(info); ov.appendChild(pages); ov.appendChild(bar);
    var printBtn = Ui.button(L.T('طباعة', 'Print'), true, function () { Preview.print(doc); });
    printBtn.disabled = true;
    bar.appendChild(Ui.row(printBtn, Ui.button(L.T('إغلاق', 'Close'), false, close)));
    var hint = doc.postcard ? L.T('الورق: بطاقة بريدية 100×148 مم أفقي (Canon SELPHY). اختر حجم الورق في نافذة الطباعة إن لم يُختر تلقائياً. للحفظ PDF اختر «حفظ كـ PDF» أو «مشاركة» في نافذة الطباعة.',
        'Paper: postcard 100×148 mm landscape (Canon SELPHY). Choose this paper size in the print window if it is not chosen automatically. To save a PDF choose «Save as PDF» / «Share» in the print window.')
      : L.T('الورق: A4' + (doc.landscape ? ' أفقي' : '') + '. للحفظ PDF اختر «حفظ كـ PDF» أو «مشاركة» في نافذة الطباعة.', 'Paper: A4' + (doc.landscape ? ' landscape' : '') + '. To save a PDF choose «Save as PDF» / «Share» in the print window.');
    bar.appendChild(Ui.el('div', 'pvhint', hint));
    document.body.appendChild(ov);
    document.body.classList.add('pvopen');
    Preview.pageStyle(doc);
    var wraps = [];
    var tmp = Ui.el('div'); // pages are built, then each wrapped for scaling
    doc.render(tmp).then(function () { info.textContent = L.T('عدد الصفحات: ', 'Pages: ') + doc.pages.length; printBtn.disabled = false; Doc.fitTexts(host); },
      function (e) { info.textContent = String(e); printBtn.disabled = false; });
    var list = Array.prototype.slice.call(tmp.children);
    list.forEach(function (pg) { var w = Ui.el('div', 'pwrap'); w.appendChild(pg); host.appendChild(w); wraps.push(w); });
    function fit() {
      var avail = Math.max(200, pages.clientWidth - 16), wpx = doc.pageW() * 96 / 25.4, hpx = doc.pageH() * 96 / 25.4, k = Math.min(1.6, avail / wpx);
      wraps.forEach(function (w) { w.style.width = Math.floor(wpx * k) + 'px'; w.style.height = Math.floor(hpx * k) + 'px'; w.firstChild.style.transform = 'scale(' + k + ')'; });
    }
    fit();
    setTimeout(function () { fit(); Doc.fitTexts(host); }, 50);
    window.addEventListener('resize', fit);
    function close() { window.removeEventListener('resize', fit); if (ov.parentNode) ov.parentNode.removeChild(ov); document.body.classList.remove('pvopen'); var s = document.getElementById('pagestyle'); if (s) s.textContent = ''; }
    Preview.current = { close: close };
  },
  pageStyle: function (doc) {
    var s = document.getElementById('pagestyle');
    if (!s) { s = document.createElement('style'); s.id = 'pagestyle'; document.head.appendChild(s); }
    var size = doc.postcard ? (doc.landscape ? '148mm 100mm' : '100mm 148mm') : ('A4 ' + (doc.landscape ? 'landscape' : 'portrait'));
    s.textContent = '@page { size: ' + size + '; margin: 0; }';
  },
  print: function (doc) {
    Preview.pageStyle(doc);
    // 1.2.0 audit log: who printed what and when (the print window itself cannot tell whether paper came out)
    try { if (window.Db && Db.audit) { Db.audit('PRINT', (doc.title || '') + (doc.audit ? ' | ' + doc.audit : '')); Db.flush().catch(function () { }); } } catch (e) { }
    document.title = doc.title || 'Sijna';
    setTimeout(function () { try { window.print(); } catch (e) { Ui.msg(String(e)); } document.title = L.T('سجنى', 'Sijna'); }, 60);
  }
};
