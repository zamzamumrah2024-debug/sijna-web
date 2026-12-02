/* Sijna Web - printable documents in millimetres (Doc.java / Reports.java), rendered as print-ready HTML pages (@page size). ES2017. */
'use strict';

var Branch = {
  get: function () {
    var b = { areaName: '', address: '', person: '', tel: '', departmentName: '', partName: '' };
    try {
      var a = Db.query('SELECT * FROM area ORDER BY area_code LIMIT 1');
      if (a.length) { b.areaName = a[0].area_name; b.address = a[0].adrss; b.person = a[0].person; b.tel = a[0].tel; }
      b.departmentName = Txt.nz(Db.scalar('SELECT man_name FROM mainger WHERE man_code=?', Session.department()));
      b.partName = Txt.nz(Db.scalar('SELECT p.part_name FROM mainger m JOIN parts p ON p.part_code=m.part_code WHERE m.man_code=?', Session.department()));
    } catch (e) { }
    return b;
  }
};

function b64Url(spec) {
  var s = spec.substring(4).replace(/\s+/g, '');
  var mime = s.indexOf('/9j/') === 0 ? 'image/jpeg' : 'image/png';
  return 'data:' + mime + ';base64,' + s;
}
/** the program / branch logo: the branch logo set here, else the desktop's logo.jpg */
function branchLogoUrl() {
  var b = Db.getSetting('BranchLogo', '');
  if (b.indexOf('b64:') === 0) return b64Url(b);
  return 'icons/logo.jpg';
}
/** "" = none, "default" = program logo, "b64:..." = picture stored in the design */
function logoImage(spec) {
  if (Txt.empty(spec)) return null;
  if (spec === PrintLayout.LOGO_BUILT_IN) return branchLogoUrl();
  if (spec.indexOf('b64:') !== 0) return null;
  return b64Url(spec);
}

function mm(v) { return (Math.round(v * 100) / 100) + 'mm'; }
var NAVY = 'rgb(16,46,92)';
var measureCanvas = null;
function textWidthMm(s, pt, bold, family) {
  if (!measureCanvas) measureCanvas = document.createElement('canvas');
  var g = measureCanvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + '100px ' + family;
  return g.measureText(s).width / 100 * pt * 25.4 / 72;
}

// ====================================================================== page drawing (X from the reading START side, mirrored for Arabic)
function Pg(el, w, h, page, count) {
  this.el = el; this.W = w; this.H = h; this.page = page; this.count = count;
  this.rtl = !L.english; this.layout = null; this.postcard = false; this.family = 'Tahoma'; this.scale = 1;
  this.tx = 0; this.ty = 0; this.waits = []; this._branch = null;
}
Pg.prototype.branch = function () { if (!this._branch) this._branch = Branch.get(); return this._branch; };
Pg.prototype.R = function (x, y, w, h) { var l = this.rtl ? this.W - x - w : x; return { l: l, t: y, w: w, h: h }; };
Pg.prototype.fontCss = function () {
  var f = this.family, base = "Tahoma, 'Segoe UI', 'Geeza Pro', 'Noto Naskh Arabic', 'Noto Sans Arabic', Arial, sans-serif";
  return (!Txt.empty(f) && f.toLowerCase() !== 'tahoma') ? '"' + f.replace(/"/g, '') + '", ' + base : base;
};
Pg.prototype.place = function (el, r) {
  el.style.left = mm(r.l + this.tx); el.style.top = mm(r.t + this.ty); el.style.width = mm(r.w); el.style.height = mm(r.h);
  this.el.appendChild(el);
  return el;
};
/** align 0 = start, 1 = centre, 2 = end; size in points multiplied by the design's font factor */
Pg.prototype.text = function (s, x, y, w, h, size, bold, align, color) {
  if (Txt.empty(s) || w <= 0 || h <= 0) return;
  var el = document.createElement('div'), inner = document.createElement('div');
  el.className = 'pt';
  el.style.fontSize = (Math.round(size * this.scale * 100) / 100) + 'pt';
  el.style.fontFamily = this.fontCss();
  if (bold) el.style.fontWeight = 'bold';
  if (color) el.style.color = color;
  el.dir = this.rtl ? 'rtl' : 'ltr';
  inner.className = 'pti';
  inner.style.textAlign = align === 1 ? 'center' : (align === 2 ? (this.rtl ? 'left' : 'right') : (this.rtl ? 'right' : 'left'));
  inner.textContent = s;
  el.appendChild(inner);
  this.place(el, this.R(x, y, w, h));
};
/** multi-line text from the top of a box (letter notes) */
Pg.prototype.paragraph = function (s, x, y, w, h, size) {
  if (Txt.empty(s)) return;
  var el = document.createElement('div');
  el.className = 'pp'; el.dir = this.rtl ? 'rtl' : 'ltr';
  el.style.fontSize = (size * this.scale) + 'pt'; el.style.fontFamily = this.fontCss();
  el.textContent = s;
  this.place(el, this.R(x, y, w, h));
};
Pg.prototype.box = function (x, y, w, h, pen, fill) {
  if (pen === undefined) pen = 0.25;
  var el = document.createElement('div');
  el.className = 'pb';
  if (fill) el.style.background = fill;
  if (pen > 0) el.style.border = mm(pen) + ' solid #000';
  this.place(el, this.R(x, y, w, h));
};
Pg.prototype.line = function (x1, y1, x2, y2, pen) {
  var X1 = this.rtl ? this.W - x1 : x1, X2 = this.rtl ? this.W - x2 : x2;
  var el = document.createElement('div'); el.className = 'pl';
  var len = Math.sqrt((X2 - X1) * (X2 - X1) + (y2 - y1) * (y2 - y1)), ang = Math.atan2(y2 - y1, X2 - X1) * 180 / Math.PI;
  el.style.left = mm(X1 + this.tx); el.style.top = mm(y1 - pen / 2 + this.ty); el.style.width = mm(len); el.style.height = mm(pen);
  el.style.transformOrigin = '0 50%'; if (ang) el.style.transform = 'rotate(' + ang + 'deg)';
  this.el.appendChild(el);
};
/** src: url string, null, or a promise of a url */
Pg.prototype.image = function (src, x, y, w, h, border) { this.imageIn(src, this.R(x, y, w, h), border, 1); };
Pg.prototype.imageIn = function (src, r, border, alpha, rotate) {
  var box = document.createElement('div'), self = this;
  box.className = 'pi' + (border ? ' pib' : '');
  if (alpha != null && alpha < 1) box.style.opacity = String(alpha);
  if (rotate) box.style.transform = 'rotate(' + rotate + 'deg)';
  this.place(box, r);
  var p = Promise.resolve(src).then(function (u) {
    if (!u) { box.className += ' pie'; return; }
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () { res(); };
      img.onerror = function () { box.className += ' pie'; res(); };
      img.src = u;
      box.appendChild(img);
    });
  }, function () { box.className += ' pie'; });
  this.waits.push(p);
};
Pg.prototype.field = function (label, value, x, y, lw, vw, h, size) {
  if (size === undefined) size = 9;
  this.box(x, y, lw, h, 0.25, 'rgb(232,236,243)');
  this.text(label, x + 1, y, lw - 2, h, size, true);
  this.box(x + lw, y, vw, h);
  this.text(value, x + lw + 1.5, y, vw - 3, h, size);
};
/** a block moved by the design's offset (offsets come from the desktop designer) */
Pg.prototype.block = function (name, draw) {
  var ox = this.layout ? this.layout.offX(name) : 0, oy = this.layout ? this.layout.offY(name) : 0;
  this.tx += ox; this.ty += oy;
  try { return draw(); } finally { this.tx -= ox; this.ty -= oy; }
};
Pg.prototype.expand = function (s, b) {
  if (Txt.empty(s) || s.indexOf('{') < 0) return s;
  return s.split('{area}').join(b.areaName).split('{department}').join(b.departmentName).split('{branch}').join(b.partName)
    .split('{address}').join(b.address).split('{person}').join(b.person).split('{tel}').join(b.tel);
};
/** standard page header; returns the y below it (46 with the built-in design) */
Pg.prototype.header = function (title) {
  var lay = this.layout || PrintLayout.defaults(PrintLayout.TABLE), b = this.branch();
  var fam = this.family, sc = this.scale;
  this.family = lay.headerFont; this.scale = lay.headerScale();
  try {
    var lines = L.english ? lay.headerEn : lay.headerAr;
    var left = logoImage(lay.logoLeft), center = logoImage(lay.logoCenter), right = logoImage(lay.logoRight);
    var pitch = lay.linePitch();
    var startOff = (this.rtl ? right : left) ? lay.logoW + 2 : 0, endOff = (this.rtl ? left : right) ? lay.logoW + 2 : 0;
    var sizes = [10, 9.5, 9, 9], bold = [true, true, false, false];
    for (var i = 0; i < PrintLayout.HEADER_LINES; i++) this.text(this.expand(lines[i], b), 10 + startOff, 8 + pitch * i, 80, pitch, sizes[i], bold[i]);
    if (center) this.image(center, this.W / 2 - lay.logoW / 2, 6, lay.logoW, lay.logoH, false);
    if (left) this.imageIn(left, { l: 10, t: 6, w: lay.logoW, h: lay.logoH }, false, 1);
    if (right) this.imageIn(right, { l: this.W - 10 - lay.logoW, t: 6, w: lay.logoW, h: lay.logoH }, false, 1);
    var info = [];
    if (lay.showDate) { info.push(L.T('التاريخ: ', 'Date: ') + Hijri.todayText() + L.T(' هـ', ' AH')); info.push(Hijri.gregorianDisplay(Hijri.todayGregorian()) + L.T(' م', '')); }
    if (lay.showUser) info.push(L.T('المستخدم: ', 'User: ') + Session.userName());
    if (lay.showPageNo && this.count > 1) info.push(L.T('صفحة ', 'Page ') + (this.page + 1) + L.T(' من ', ' of ') + this.count);
    for (var k = 0; k < info.length; k++) this.text(info[k], this.W - 70 - endOff, 8 + pitch * k, 60, pitch, 9, false, 2);
    var ly = lay.headerLineY();
    this.line(10, ly, this.W - 10, ly, 0.5);
    this.scale = 1;
    var th = lay.titleHeight();
    this.text(title, 10, ly + 2, this.W - 20, th, lay.titleSize, true, 1, NAVY);
    return ly + 5 + th;
  } finally { this.family = fam; this.scale = sc; }
};
Pg.prototype.footer = function () {
  if (!this.layout) return;
  var s = L.english ? this.layout.footerEn : this.layout.footerAr;
  if (Txt.empty(s)) return;
  var sc = this.scale; this.scale = 1;
  if (this.postcard) this.text(s, this.layout.marginL, this.H - this.layout.marginB - Doc.POSTCARD_FOOTER_H, this.W - this.layout.marginL - this.layout.marginR, Doc.POSTCARD_FOOTER_H, 6, false, 1, 'rgb(60,60,60)');
  else this.text(s, 10, this.H - 9, this.W - 20, 6, 8, false, 1, 'rgb(60,60,60)');
  this.scale = sc;
};
/** picture watermark + light diagonal text watermark */
Pg.prototype.watermark = function () {
  var lay = this.layout;
  if (!lay) return;
  var img = logoImage(lay.watermarkImage);
  if (img) {
    var w = this.W * Math.max(5, Math.min(100, lay.watermarkImgSize)) / 100, h = w;   // square box; the picture keeps its aspect inside
    var maxH = this.H * 0.9; if (h > maxH) { w = w * maxH / h; h = maxH; }
    var a = Math.max(1, Math.min(100, lay.watermarkImgOpacity)) / 100;
    this.imageIn(img, { l: this.W / 2 - w / 2, t: this.H / 2 - h / 2, w: w, h: h }, false, a, lay.watermarkImgTilt ? -45 : 0);
  }
  var s = L.english ? lay.watermarkEn : lay.watermarkAr;
  if (Txt.empty(s)) return;
  var diag = Math.sqrt(this.W * this.W + this.H * this.H) * 0.8, size = 60;
  var mw = textWidthMm(s, size, true, 'Tahoma, Arial, sans-serif');
  if (mw > diag) size = Math.max(10, size * diag / mw);
  var el = document.createElement('div');
  el.className = 'pw'; el.dir = this.rtl ? 'rtl' : 'ltr';
  el.style.fontSize = size + 'pt';
  el.textContent = s;
  var bw = diag * 1.3, bh = size * 25.4 / 72 * 1.4;
  el.style.left = mm(this.W / 2 - bw / 2); el.style.top = mm(this.H / 2 - bh / 2); el.style.width = mm(bw); el.style.height = mm(bh);
  el.style.lineHeight = mm(bh);
  el.style.transform = 'rotate(-45deg)';
  this.el.appendChild(el);
};

// ====================================================================== document
function Doc() { this.title = ''; this.landscape = false; this.postcard = false; this.layout = null; this.pages = []; }
Doc.POSTCARD_FOOTER_H = 4;
Doc.prototype.pageW = function () { return this.postcard ? (this.landscape ? 148 : 100) : (this.landscape ? 297 : 210); };
Doc.prototype.pageH = function () { return this.postcard ? (this.landscape ? 100 : 148) : (this.landscape ? 210 : 297); };
/** builds the page elements into host; resolves when every picture is loaded */
Doc.prototype.render = function (host) {
  var waits = [], lay = this.layout, W = this.pageW(), H = this.pageH();
  for (var i = 0; i < this.pages.length; i++) {
    var page = document.createElement('div');
    page.className = 'ppage';
    page.style.width = mm(W); page.style.height = mm(H - 0.4);
    var dx = 0, dy = 0, w = W, h = H;
    if (lay && !this.postcard) {
      dx = lay.marginL - 10; dy = lay.marginT - 10;
      w = W - dx - (lay.marginR - 10); h = H - dy - (lay.marginB - 10);
      if (w < 40) w = 40; if (h < 40) h = 40;
    }
    var inner = document.createElement('div');
    inner.className = 'pinner';
    inner.style.left = mm(dx); inner.style.top = mm(dy); inner.style.width = mm(w); inner.style.height = mm(h);
    page.appendChild(inner);
    host.appendChild(page);
    var pg = new Pg(inner, w, h, i, this.pages.length);
    pg.layout = lay; pg.postcard = this.postcard;
    if (lay) { pg.family = lay.bodyFont; pg.scale = lay.bodyScale(); pg.watermark(); }
    try { this.pages[i](pg); } catch (e) { pg.text('Error: ' + e.message, 10, 10, w - 20, 10, 10, true, 0, 'red'); }
    if (lay) pg.footer();
    waits = waits.concat(pg.waits);
  }
  return Promise.all(waits);
};
/** text that does not fit its box becomes one line with "..." (as the mobile) - run after the pages are in the document */
Doc.fitTexts = function (host) {
  var list = host.querySelectorAll('.pt');
  for (var i = 0; i < list.length; i++) {
    var el = list[i], inner = el.firstChild;
    if (inner && inner.scrollHeight > el.clientHeight + 1) inner.className = 'pti one';
  }
};

// ====================================================================== every printed output (Reports.java)
var Reports = (function () {
  function sex(s) { return s === 'F' ? L.T('انثى', 'Female') : (s === 'M' ? L.T('ذكر', 'Male') : ''); }
  function dateOf(p) { return !Txt.empty(p.get('date_h')) ? p.get('date_h') : p.get('add_date_h'); }
  function titleOf(lay, reportTitle) { var t = L.english ? lay.titleEn : lay.titleAr; return lay.report === PrintLayout.TABLE && Txt.empty(t) ? reportTitle : t; }
  function value(key, p, notes, pg) {
    switch (key) {
      case 'number': return p.number();
      case 'year': return String(p.year());
      case 'name': return p.fullName();
      case 'name1': return p.get('pri_name_1');
      case 'name2': return p.get('pri_name_2');
      case 'name3': return p.get('pri_name_3');
      case 'name4': return p.get('pri_name_4');
      case 'nat': return p.get('nat_code');
      case 'charge': return p.get('sudi_desc');
      case 'date_ah': return dateOf(p) + L.T(' هـ', ' AH');
      case 'add_date_h': return p.get('add_date_h');
      case 'add_date_g': return Hijri.gregorianDisplay(p.get('add_date_g'));
      case 'registered': return p.get('add_date_h') + '  ' + Hijri.gregorianDisplay(p.get('add_date_g'));
      case 'crtby': return p.get('crtby');
      case 'arrest_date': return p.get('date_h');
      case 'case_no': return p.get('pri_code');
      case 'investigator': return p.get('cartian');
      case 'arrested_by': return p.get('sid_code');
      case 'doc_id': return p.get('doc_id');
      case 'doc_date': return p.get('doc_date');
      case 'doc_place': return p.get('doc_place');
      case 'passport': return p.get('pri_psaaport');
      case 'birth_place': return p.get('chirst_place');
      case 'birth_date': return p.get('chirset_date');
      case 'sex': return sex(p.get('six'));
      case 'height': return p.get('pri_leght');
      case 'weight': return p.get('weigh');
      case 'glasses': return p.get('pri_eye_galss');
      case 'hair': return p.get('hier_code');
      case 'eyes': return p.get('eye_code');
      case 'city': return p.get('city_code');
      case 'region': return p.get('pri_area');
      case 'tel': return p.get('tel');
      case 'mobile': return p.get('mobil');
      case 'address': return p.get('pri_adres');
      case 'job': return p.get('jop_code');
      case 'work_name': return p.get('work_name');
      case 'work_tel': return p.get('work_tel');
      case 'notes': return notes != null ? notes : p.get('letter_notes');
      case 'operator': return pg ? pg.branch().person : '';
      case 'optel': return pg ? pg.branch().tel : '';
      default: return p.get(key);
    }
  }
  function groups(lay) {
    var res = [[]];
    lay.fields.forEach(function (f) { if (f.isSeparator()) { res.push([]); return; } if (f.show) res[res.length - 1].push(f); });
    while (res.length < 3) res.push([]);
    return res;
  }
  function plain(lay, max) { var r = []; lay.fields.forEach(function (f) { if (f.show && !f.isSeparator() && !f.isSection() && r.length < max) r.push(f); }); return r; }
  function rows(pg, fields, p, notes, x, ty, lw, vw, h) {
    var col = 0;
    fields.forEach(function (f) {
      if (f.isSection()) {
        if (col === 1) { ty += h; col = 0; }
        var sh = 6.5 * pg.scale;
        ty += 2;
        pg.box(x, ty, pg.W - 20, sh, 0, NAVY);
        pg.text(f.label(), x + 2, ty, pg.W - 24, sh, 10, true, 0, '#fff');
        ty += sh;
        return;
      }
      var v = value(f.key, p, notes, pg);
      if (PrintLayout.WIDE_KEYS[f.key]) {
        if (col === 1) { ty += h; col = 0; }
        pg.field(f.label(), v, x, ty, lw, 2 * vw + lw, h);
        ty += h;
        return;
      }
      pg.field(f.label(), v, x + col * (lw + vw), ty, lw, vw, h);
      if (++col === 2) { col = 0; ty += h; }
    });
    if (col === 1) ty += h;
    return ty;
  }
  function signatures(pg, lay, x, y, w) {
    var n = Math.min(lay.sigCount, PrintLayout.MAX_SIGNATURES);
    if (n <= 0) return;
    var labels = L.english ? lay.sigEn : lay.sigAr, h = 6 * Math.max(1, pg.scale);
    pg.block('sig', function () {
      if (n === 1) pg.text(labels[0], x, y, w, h, 10);
      else if (n === 2) { pg.text(labels[0], x, y, 95, h, 10); pg.text(labels[1], x + 120, y, 60, h, 10, false, 1); }
      else { var sw = w / n; for (var i = 0; i < n; i++) pg.text(labels[i], x + i * sw, y, sw, h, 10, false, 1); }
      return h;
    });
  }
  function photo(p, front) { return Photos.finalUrl(p, front); }
  function fieldLine(f, v) { var label = f.label(); return label.length === 0 ? v : (L.english ? label + ': ' + v : ': ' + label + ' ' + v); }

  /** 1.2.0 audit: "1448/12, 1448/15 ..." of the printed records (each once) */
  function refsOf(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (p) { if (!p) return; var k = p.year() + '/' + p.number(); if (!seen[k]) { seen[k] = 1; out.push(k); } });
    var more = out.length > 30 ? ' … (+' + (out.length - 30) + ')' : '';
    return out.slice(0, 30).join(', ') + more;
  }
  var R = {
    value: value, refsOf: refsOf,
    photoCard: function (p, lay0) {
      var lay = lay0 || PrintLayout.get(PrintLayout.PHOTO_CARD), d = new Doc();
      d.title = L.T('صور السجين', 'Prisoner photos') + ' ' + p.number(); d.audit = refsOf([p]) + ' ' + p.fullName(); d.layout = lay; d.landscape = lay.isLandscape(0);
      d.pages.push(function (pg) {
        var y = pg.header(titleOf(lay, ''));
        var pw = lay.photoW, ph = lay.photoH, gap = lay.photoGap, px = (pg.W - (2 * pw + gap)) / 2;
        pg.block('photos', function () {
          if (lay.showFront) pg.image(photo(p, true), px, y + 4, pw, ph, true);
          if (lay.showSide) pg.image(photo(p, false), px + pw + gap, y + 4, pw, ph, true);
          pg.text(L.english ? lay.frontCaptionEn : lay.frontCaptionAr, px, y + 4 + ph + 1, pw, 6, 9, false, 1);
          pg.text(L.english ? lay.sideCaptionEn : lay.sideCaptionAr, px + pw + gap, y + 4 + ph + 1, pw, 6, 9, false, 1);
        });
        var ty = y + 4 + ph + 12, x = 18, lw = 40, vw = Math.max(20, pg.W - 36 - lw), h = 9 * pg.scale;
        var fields = plain(lay, 999);
        pg.block('data', function () {
          var yy = ty;
          fields.forEach(function (f) { pg.field(f.label(), value(f.key, p, null, pg), x, yy, lw, vw, h, 11); yy += h; });
        });
        signatures(pg, lay, x, ty + h * fields.length + 14, lw + vw);
      });
      return d;
    },
    multiPhotoPostcard: function (list) { return R.postcardPrint(list, L.T('طباعة متعددة لصور السجناء', 'Multiple photo print'), null); },
    /** one prisoner on a postcard: every cell (default 3 x 2 = 6) shows the same prisoner */
    singlePostcard: function (p) {
      var lay = PrintLayout.get(PrintLayout.POSTCARD), list = [];
      for (var i = 0; i < lay.cardCells(); i++) list.push(p);
      return R.postcardPrint(list, L.T('بطاقة بريدية', 'Postcard') + ' ' + p.number(), lay);
    },
    postcardPrint: function (list, title, lay0) {
      var lay = lay0 || PrintLayout.get(PrintLayout.POSTCARD), d = new Doc();
      d.title = title; d.audit = refsOf(list); d.layout = lay; d.landscape = true; d.postcard = true;
      var fields = plain(lay, 999);
      var cols = Math.max(1, Math.min(PrintLayout.MAX_CARD_COLS, lay.cardCols)), rws = Math.max(1, Math.min(PrintLayout.MAX_CARD_ROWS, lay.cardRows));
      var per = cols * rws, footer = !Txt.empty(L.english ? lay.footerEn : lay.footerAr);
      for (var start = 0; start < Math.max(1, list.length); start += per) {
        (function (chunk) {
          d.pages.push(function (pg) {
            var mL = lay.marginL, mR = lay.marginR, mT = lay.marginT, mB = lay.marginB + (footer ? Doc.POSTCARD_FOOTER_H : 0), cg = lay.cellGap;
            var cw = Math.max(10, (pg.W - mL - mR - (cols - 1) * cg) / cols), ch = Math.max(10, (pg.H - mT - mB - (rws - 1) * cg) / rws);
            var lh = 3.8 * pg.scale, n = fields.length;
            chunk.forEach(function (p, i) {
              var c = i % cols, r = Math.floor(i / cols);
              var xPhys = mL + c * (cw + cg), x = pg.rtl ? pg.W - xPhys - cw : xPhys, y = mT + r * (ch + cg);
              if (lay.cellBorder) pg.box(x, y, cw, ch, 0.25, null);
              var gap = Math.min(lay.photoGap, 10), photos = (lay.showFront ? 1 : 0) + (lay.showSide ? 1 : 0);
              var maxPh = Math.max(5, ch - 3 - (lh * n + 2.5)), pw, ph;
              if (photos === 0) { pw = 0; ph = 0; }
              else {
                var g2 = photos === 2 ? gap : 0;
                pw = Math.max(2, (cw - 4 - g2) / photos); ph = pw * 9 / 7;
                if (lay.photoW > 0 && lay.photoH > 0) { pw = Math.min(lay.photoW, pw); ph = lay.photoH * pw / lay.photoW; }
                if (ph > maxPh) { pw = pw * maxPh / ph; ph = maxPh; }
              }
              var pairW = photos === 2 ? 2 * pw + gap : pw, px = x + (cw - pairW) / 2;
              if (lay.showFront) pg.image(photo(p, true), px, y + 2, pw, ph, true);
              if (lay.showSide) pg.image(photo(p, false), lay.showFront ? px + pw + gap : px, y + 2, pw, ph, true);
              var ty = y + 2 + (photos > 0 ? ph + 1 : 0);
              for (var k = 0; k < n; k++) {
                var f = fields[k], num = f.key === 'number';
                pg.text(fieldLine(f, value(f.key, p, null, pg)), x + 1.5, ty + lh * k, cw - 3, lh, num ? 7.5 : 6.8, num, lay.cardTextAlign);
              }
            });
          });
        })(list.slice(Math.min(start, list.length), Math.min(start + per, list.length)));
      }
      return d;
    },
    multiPhoto: function (list) {
      var lay = PrintLayout.get(PrintLayout.MULTI_PHOTO), d = new Doc();
      d.title = L.T('طباعة متعددة لصور السجناء', 'Multiple photo print'); d.audit = refsOf(list); d.layout = lay; d.landscape = lay.isLandscape(0);
      var fields = plain(lay, 999);
      for (var start = 0; start < Math.max(1, list.length); start += 6) {
        (function (chunk) {
          d.pages.push(function (pg) {
            var y0 = pg.header(titleOf(lay, '')), sigSpace = lay.sigCount > 0 ? 14 : 0;
            var cw = (pg.W - 20) / 2, ch = (pg.H - y0 - 10 - sigSpace) / 3, n = fields.length, lh = 5.5 * pg.scale;
            chunk.forEach(function (p, i) {
              var x = 10 + (i % 2) * cw, y = y0 + Math.floor(i / 2) * ch;
              pg.box(x, y, cw, ch, 0.3, null);
              var phAuto = (n === 3 && lh === 5.5) ? ch - 22 : ch - (lh * n + 5.5);
              var ph = lay.photoH > 0 ? Math.min(lay.photoH, phAuto) : phAuto;
              var pw = lay.photoW > 0 ? Math.min(lay.photoW, cw / 2 - 4) : Math.min(43, ph * 7 / 9);
              if (lay.showFront) pg.image(photo(p, true), x + 3, y + 3, pw, ph, true);
              var sx = lay.photoGap > 0 ? Math.min(x + 3 + pw + lay.photoGap, x + cw - pw - 3) : x + cw - pw - 3;
              if (lay.showSide) pg.image(photo(p, false), sx, y + 3, pw, ph, true);
              for (var k = 0; k < n; k++) {
                var f = fields[k], off = 7 + lh * (n - 1 - k), bold = f.key === 'number', size = bold ? 9.5 : (f.key === 'date_ah' ? 8.5 : 9);
                pg.text(fieldLine(f, value(f.key, p, null, pg)), x + 2, y + ch - off, cw - 4, lh, size, bold, 1);
              }
            });
            signatures(pg, lay, 10, pg.H - 20, pg.W - 20);
          });
        })(list.slice(Math.min(start, list.length), Math.min(start + 6, list.length)));
      }
      return d;
    },
    letter: function (p, notes) {
      var lay = PrintLayout.get(PrintLayout.LETTER), d = new Doc();
      d.title = L.T('خطاب تعميم', 'Circular letter') + ' ' + p.number(); d.audit = refsOf([p]) + ' ' + p.fullName(); d.layout = lay; d.landscape = lay.isLandscape(0);
      var g = groups(lay);
      d.pages.push(function (pg) {
        var y = pg.header(titleOf(lay, ''));
        var pw = lay.photoW, ph = lay.photoH, h = 7.5 * pg.scale, gp = lay.photoGap;
        pg.block('photos', function () {
          if (lay.showFront) pg.image(photo(p, true), 10, y, pw, ph, true);
          if (lay.showSide) pg.image(photo(p, false), 10 + pw + gp, y, pw, ph, true);
        });
        var x0 = 10 + 2 * pw + gp + 2, lw0 = 33, vw0 = Math.max(20, pg.W - 10 - x0 - lw0);
        pg.block('data', function () { var yy = y; g[0].forEach(function (f) { pg.field(f.label(), value(f.key, p, notes, pg), x0, yy, lw0, vw0, h); yy += h; }); });
        var ty = y + Math.max(ph, h * g[0].length) + 6, x = 10, lw = 34, vw = (pg.W - 20 - 2 * lw) / 2;
        pg.block('body', function () {
          ty = rows(pg, g[1], p, notes, x, ty, lw, vw, h);
          ty += 6;
          var col = 0;
          g[2].forEach(function (f) {
            if (f.key === 'notes') {
              if (col === 1) { ty += 14; col = 0; }
              pg.text(f.label(), x, ty, 60, 6, 10, true); ty += 7;
              pg.box(x, ty, pg.W - 20, 40);
              if (!Txt.empty(notes)) pg.paragraph(notes, x + 2, ty + 2, pg.W - 24, 36, 10);
              ty += 48;
              return;
            }
            var label = f.label(), v = value(f.key, p, notes, pg);
            pg.text(label.length === 0 ? v : label + ': ' + v, x + col * 95, ty, 95, 6, 10);
            if (++col === 2) { col = 0; ty += 14; }
          });
          if (col === 1) ty += 14;
        });
        signatures(pg, lay, x, ty, pg.W - 20);
      });
      return d;
    },
    details: function (list) {
      var lay = PrintLayout.get(PrintLayout.DETAILS), d = new Doc();
      d.title = L.T('بيانات سجين', 'Prisoner data'); d.audit = refsOf(list); d.layout = lay; d.landscape = lay.isLandscape(0);
      var g = groups(lay);
      list.forEach(function (p) {
        d.pages.push(function (pg) {
          var y = pg.header(titleOf(lay, '')), pw = lay.photoW, ph = lay.photoH, h = 7 * pg.scale;
          if (lay.showFront) pg.image(photo(p, true), 10, y, pw, ph, true);
          if (lay.showSide) pg.image(photo(p, false), 10 + pw + lay.photoGap, y, pw, ph, true);
          var x = 10 + 2 * pw + lay.photoGap + 4, lw = 32, vw = Math.max(20, pg.W - 10 - x - lw), ty = y;
          g[0].forEach(function (f) { pg.field(f.label(), value(f.key, p, null, pg), x, ty, lw, vw, h); ty += h; });
          ty = y + Math.max(ph, h * g[0].length) + 5;
          x = 10; lw = 31; vw = (pg.W - 20 - 2 * lw) / 2;
          ty = rows(pg, g[1].concat(g[2]), p, null, x, ty, lw, vw, h);
          signatures(pg, lay, x, ty + 10, pg.W - 20);
        });
      });
      if (d.pages.length === 0) d.pages.push(function (pg) { pg.header(L.T('لا يوجد بيانات', 'No data')); });
      return d;
    },
    listCols: function () {
      return [{ key: '#', caption: '#', weight: 6 }, { key: 'pri_id_print', caption: L.T('رقم السجين', 'No.'), weight: 14 }, { key: 'pri_name', caption: L.T('الاسم', 'Name'), weight: 45 },
        { key: 'nat_code', caption: L.T('الجنسية', 'Nationality'), weight: 16 }, { key: 'sudi_desc', caption: L.T('التهمة', 'Charge'), weight: 26 }, { key: 'add_date_h', caption: L.T('التاريخ', 'Date'), weight: 16 }];
    },
    table: function (title, subtitle, t, cols) {
      var lay = PrintLayout.get(PrintLayout.TABLE), d = new Doc();
      d.title = title; d.audit = (t ? t.length : 0) + ' rows'; d.layout = lay; d.landscape = lay.isLandscape(cols.length);
      var rowH = 7 * lay.bodyScale(), head = titleOf(lay, title), total = false, totalLabel = '';
      lay.fields.forEach(function (f) { if (f.key === 'total') { total = f.show; totalLabel = f.label(); } });
      var pageH = d.pageH() - (lay.marginT - 10) - (lay.marginB - 10);
      var usable = (pageH - lay.headerBottom() - 26) - (lay.sigCount > 0 ? 14 : 0);
      var perPage = Math.max(1, Math.floor(usable / rowH) - 1), pages = Math.max(1, Math.ceil(t.length / perPage));
      var sum = 0; cols.forEach(function (c) { sum += c.weight; });
      for (var pi = 0; pi < pages; pi++) {
        (function (start) {
          d.pages.push(function (pg) {
            var y = pg.header(head);
            if (!Txt.empty(subtitle)) { pg.text(subtitle, 10, y - 3, pg.W - 20, 6, 10, false, 1); y += 5; }
            var x = 10, tw = pg.W - 20, widths = cols.map(function (c) { return c.weight / sum * tw; }), cx = x, c;
            for (c = 0; c < cols.length; c++) { pg.box(cx, y, widths[c], rowH, 0.25, NAVY); pg.text(cols[c].caption, cx + 1, y, widths[c] - 2, rowH, 9, true, 1, '#fff'); cx += widths[c]; }
            y += rowH;
            for (var r = start; r < Math.min(start + perPage, t.length); r++) {
              cx = x;
              var alt = (r % 2) === 1;
              for (c = 0; c < cols.length; c++) {
                pg.box(cx, y, widths[c], rowH, 0.2, alt ? 'rgb(240,243,248)' : null);
                var v = cols[c].key === '#' ? String(r + 1) : Txt.nz(t[r][cols[c].key]);
                pg.text(v, cx + 1, y, widths[c] - 2, rowH, 8.5, false, 1);
                cx += widths[c];
              }
              y += rowH;
            }
            if (pg.page === pg.count - 1) {
              if (total) pg.text(totalLabel.length === 0 ? String(t.length) : totalLabel + ': ' + t.length, x, y + 2, 80, 7, 10, true);
              signatures(pg, lay, x, y + 12, pg.W - 20);
            }
          });
        })(pi * perPage);
      }
      return d;
    }
  };
  return R;
})();
