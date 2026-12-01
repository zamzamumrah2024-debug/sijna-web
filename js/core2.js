/* Sijna Web - print designs (PrintLayout.java) and data exchange / backup (Exchange.java). ES2017. */
'use strict';

// ====================================================================== print design (same defaults, JSON keys, clamps and .sijnaprint import as the desktop)
var PrintLayout = (function () {
  var PHOTO_CARD = 'PhotoCard', DETAILS = 'Details', LETTER = 'Letter', MULTI_PHOTO = 'MultiPhoto', TABLE = 'Table', POSTCARD = 'Postcard';
  var REPORTS = [PHOTO_CARD, DETAILS, LETTER, MULTI_PHOTO, POSTCARD, TABLE];
  var MAX_CARD_COLS = 5, MAX_CARD_ROWS = 4, LOGO_BUILT_IN = 'default', HEADER_LINES = 4, MAX_SIGNATURES = 4, KEY_PREFIX = 'PrintLayout.';
  function Field(k, a, e, s) { this.key = k; this.ar = a; this.en = e; this.show = s !== false; }
  Field.prototype.isSeparator = function () { return this.key != null && this.key.charAt(0) === '-'; };
  Field.prototype.isSection = function () { return this.key != null && this.key.charAt(0) === '#'; };
  Field.prototype.label = function () { return Txt.nz(L.english ? this.en : this.ar); };
  Field.prototype.copy = function () { return new Field(this.key, this.ar, this.en, this.show); };

  function defaultBodySize(r) {
    if (r === PHOTO_CARD) return 11; if (r === MULTI_PHOTO) return 9; if (r === TABLE) return 8.5; if (r === POSTCARD) return 6.8; return 9;
  }
  var CATALOGUE = [
    ['number','رقم السجين','Prisoner no.'],['year','السنة','Year'],['name','الاسم','Name'],
    ['name1','الاسم الاول','First name'],['name2','اسم الاب','Father'],['name3','اسم الجد','Grandfather'],
    ['name4','اسم العائلة','Family'],['nat','الجنسية','Nationality'],['charge','التهمة','Charge'],
    ['date_ah','التاريخ','Date'],['add_date_h','تاريخ التسجيل','Registered (Hijri)'],['add_date_g','الموافق','Gregorian'],
    ['registered','تاريخ التسجيل','Registered'],['crtby','التسجيل بواسطة','Registered by'],['arrest_date','تاريخ القبض','Arrest date'],
    ['case_no','رقم القضية','Case no.'],['investigator','المحقق','Investigator'],['arrested_by','جهة القبض','Arrested by'],
    ['doc_id','رقم الهوية','ID no.'],['doc_date','تاريخ الاصدار','Issue date'],['doc_place','جهة الاصدار','Issue place'],
    ['passport','رقم الجواز','Passport'],['birth_place','مكان الميلاد','Birth place'],['birth_date','تاريخ الميلاد','Birth date'],
    ['sex','الجنس','Sex'],['height','الطول','Height'],['weight','الوزن','Weight'],['glasses','نظارات','Glasses'],
    ['hair','لون الشعر','Hair colour'],['eyes','لون العين','Eye colour'],['city','المدينة','City'],['region','المنطقة','Region'],
    ['tel','هاتف','Telephone'],['mobile','جوال','Mobile'],['address','العنوان','Address'],['job','الوظيفة','Job'],
    ['work_name','جهة العمل','Employer'],['work_tel','هاتف العمل','Work phone'],['grant_name','اسم القريب','Relative name'],
    ['grant_conn','صلة القرابة','Relationship'],['grant_tel','هاتف القريب','Relative telephone'],['grant_mob','جوال القريب','Relative mobile'],
    ['grant_jop','وظيفة القريب','Relative job'],['grant_adrs','عنوان القريب','Relative address'],['car_dec','وصف المركبة','Vehicle'],
    ['car_id','رقم اللوحة','Plate'],['car_color','لون المركبة','Vehicle colour'],['car_motor_id','رقم المحرك','Engine no.'],
    ['car_doc','رقم الاستمارة','Registration'],['car_model','الموديل','Model'],['car_remask','ملاحظات المركبة','Vehicle remarks'],
    ['notes','ملاحظات','Notes']];
  var WIDE_KEYS = { address: true };

  function PL() {
    this.report = ''; this.headerAr = ['', '', '', '']; this.headerEn = ['', '', '', ''];
    this.logoLeft = ''; this.logoCenter = LOGO_BUILT_IN; this.logoRight = ''; this.logoW = 26; this.logoH = 24;
    this.titleAr = ''; this.titleEn = ''; this.titleSize = 14; this.headerFont = 'Tahoma'; this.bodyFont = 'Tahoma'; this.headerSize = 9; this.bodySize = 9;
    this.showDate = true; this.showUser = true; this.showPageNo = true; this.fields = [];
    this.photoW = 0; this.photoH = 0; this.photoGap = 2; this.cellGap = 0; this.cellBorder = true; this.cardCols = 3; this.cardRows = 2; this.cardTextAlign = 1;
    this.showFront = true; this.showSide = true; this.frontCaptionAr = ''; this.frontCaptionEn = ''; this.sideCaptionAr = ''; this.sideCaptionEn = '';
    this.orientation = 'portrait'; this.marginL = 10; this.marginR = 10; this.marginT = 10; this.marginB = 10;
    this.footerAr = ''; this.footerEn = ''; this.watermarkAr = ''; this.watermarkEn = ''; this.watermarkImage = ''; this.watermarkImgSize = 60; this.watermarkImgOpacity = 15; this.watermarkImgTilt = false;
    this.sigCount = 0; this.sigAr = ['', '', '', '']; this.sigEn = ['', '', '', '']; this.offsets = {};
  }
  PL.prototype.cardCells = function () { return Math.max(1, this.cardCols) * Math.max(1, this.cardRows); };
  PL.prototype.bodyScale = function () { var d = defaultBodySize(this.report); return this.bodySize > 0 && d > 0 ? this.bodySize / d : 1; };
  PL.prototype.headerScale = function () { return this.headerSize > 0 ? this.headerSize / 9 : 1; };
  PL.prototype.offX = function (b) { var o = this.offsets[b]; return o && o.length > 0 ? o[0] : 0; };
  PL.prototype.offY = function (b) { var o = this.offsets[b]; return o && o.length > 1 ? o[1] : 0; };
  PL.prototype.isLandscape = function (columns) {
    if (this.orientation === 'landscape') return true;
    if (this.orientation === 'auto') return this.report === TABLE && columns > 6;
    return false;
  };
  PL.prototype.linePitch = function () { return 5 * Math.max(1, this.headerScale()); };
  PL.prototype.headerLineY = function () {
    var y = 8 + this.linePitch() * HEADER_LINES + 4;
    var logo = !Txt.empty(this.logoLeft) || !Txt.empty(this.logoCenter) || !Txt.empty(this.logoRight);
    return logo ? Math.max(y, 6 + this.logoH + 2) : y;
  };
  PL.prototype.titleHeight = function () { return 9 * Math.max(1, this.titleSize / 14); };
  PL.prototype.headerBottom = function () { return this.headerLineY() + 5 + this.titleHeight(); };

  function F(k, ar, en) { return new Field(k, ar, en, true); }
  function defaults(report) {
    var l = new PL();
    l.report = report;
    l.headerAr = ['المملكة العربية السعودية', 'وزارة الداخلية - الأمن العام', '{area}', '{department}'];
    l.headerEn = ['Kingdom of Saudi Arabia', 'Ministry of Interior - Public Security', '{area}', '{department}'];
    l.bodySize = defaultBodySize(report);
    var f = l.fields, a, i;
    if (report === PHOTO_CARD) {
      l.titleAr = 'صور السجين'; l.titleEn = 'Prisoner photos'; l.photoW = 84; l.photoH = 108; l.photoGap = 6;
      l.frontCaptionAr = 'الصورة الامامية'; l.frontCaptionEn = 'Front'; l.sideCaptionAr = 'الصورة الجانبية'; l.sideCaptionEn = 'Side';
      f.push(F('number','رقم السجين','Prisoner no.')); f.push(F('name','الاسم','Name')); f.push(F('nat','الجنسية','Nationality'));
      f.push(F('charge','التهمة','Charge')); f.push(F('date_ah','التاريخ','Date')); f.push(F('doc_id','رقم الهوية','ID no.'));
    } else if (report === MULTI_PHOTO) {
      l.titleAr = 'صور السجناء'; l.titleEn = 'Prisoner photos'; l.photoW = 0; l.photoH = 0; l.photoGap = 0;
      f.push(F('number','رقم السجين','Prisoner no.')); f.push(F('name','','')); f.push(F('date_ah','التاريخ','Date'));
    } else if (report === POSTCARD) {
      l.titleAr = ''; l.titleEn = ''; l.orientation = 'landscape'; l.photoW = 0; l.photoH = 0; l.photoGap = 2;
      l.marginL = l.marginR = l.marginT = l.marginB = 3; l.cellGap = 0; l.cellBorder = true; l.cardCols = 3; l.cardRows = 2; l.cardTextAlign = 1;
      l.showDate = l.showUser = l.showPageNo = false;
      f.push(F('number','رقم السجين','Prisoner no.')); f.push(F('name','','')); f.push(F('date_ah','التاريخ','Date'));
    } else if (report === LETTER) {
      l.titleAr = 'تعميم'; l.titleEn = 'Circular'; l.photoW = 48; l.photoH = 62; l.photoGap = 2;
      a = [['number','الرقم','Number'],['add_date_h','التاريخ','Date'],['add_date_g','الموافق','Gregorian'],
        ['investigator','المحقق','Investigator'],['charge','التهمة','Charge'],['arrested_by','جهة القبض','Arrested by'],['case_no','رقم القضية','Case no.'],
        ['-body-','──── أسفل الصور ────','──── Below the photos ────'],
        ['name','الاسم','Name'],['nat','الجنسية','Nationality'],['doc_id','رقم بطاقة الاحوال','ID / Iqama no.'],['doc_date','تاريخ الاصدار','Issue date'],
        ['birth_place','مكان الميلاد','Birth place'],['birth_date','تاريخ الميلاد','Birth date'],['sex','الجنس','Sex'],['height','الطول','Height'],
        ['weight','الوزن','Weight'],['hair','لون الشعر','Hair colour'],['eyes','لون العين','Eye colour'],['glasses','نظارات','Glasses'],['city','المدينة','City'],
        ['region','المنطقة','Region'],['tel','هاتف','Telephone'],['mobile','جوال','Mobile'],['address','العنوان','Address'],
        ['-notes-','──── الملاحظات والمشغل ────','──── Notes and operator ────'],
        ['notes','ملاحظات','Notes'],['operator','اسم المشغل','Operator'],['optel','رقم الهاتف','Telephone']];
      for (i = 0; i < a.length; i++) f.push(F(a[i][0], a[i][1], a[i][2]));
      l.sigCount = 2; l.sigAr[0] = 'التوقيع: ....................................'; l.sigEn[0] = 'Signature: ....................................';
      l.sigAr[1] = 'الختم'; l.sigEn[1] = 'Stamp';
    } else if (report === DETAILS) {
      l.titleAr = 'بيانات سجين'; l.titleEn = 'Prisoner data'; l.photoW = 40; l.photoH = 51; l.photoGap = 2;
      a = [['number','رقم السجين','Prisoner no.'],['year','السنة','Year'],['name','الاسم','Name'],['nat','الجنسية','Nationality'],['charge','التهمة','Charge'],
        ['registered','تاريخ التسجيل','Registered'],['crtby','التسجيل بواسطة','Registered by'],
        ['-body-','──── أسفل الصور ────','──── Below the photos ────'],
        ['#personal','البيانات الشخصية','Personal data'],
        ['name1','الاسم الاول','First name'],['name2','اسم الاب','Father'],['name3','اسم الجد','Grandfather'],['name4','اسم العائلة','Family'],
        ['doc_id','رقم الهوية','ID no.'],['doc_date','تاريخ الاصدار','Issue date'],['doc_place','جهة الاصدار','Issue place'],['passport','رقم الجواز','Passport'],
        ['birth_place','مكان الميلاد','Birth place'],['birth_date','تاريخ الميلاد','Birth date'],['sex','الجنس','Sex'],['height','الطول','Height'],
        ['weight','الوزن','Weight'],['glasses','نظارات','Glasses'],['hair','لون الشعر','Hair'],['eyes','لون العين','Eyes'],
        ['#arrest','بيانات الاعتقال','Arrest data'],
        ['arrest_date','التاريخ','Date'],['case_no','رقم القضية','Case no.'],['investigator','المحقق','Investigator'],['arrested_by','جهة القبض','Arrested by'],
        ['#address','العنوان ومعلومات العمل','Address and work'],
        ['city','المدينة','City'],['region','المنطقة','Region'],['tel','هاتف','Telephone'],['mobile','جوال','Mobile'],
        ['address','العنوان','Address'],['job','الوظيفة','Job'],['work_tel','هاتف العمل','Work phone'],
        ['#relative','معلومات القريب','Relative'],
        ['grant_name','الاسم الكامل','Full name'],['grant_conn','صلة القرابة','Relationship'],['grant_tel','هاتف','Telephone'],['grant_mob','جوال','Mobile'],
        ['grant_jop','الوظيفة','Job'],['grant_adrs','العنوان','Address'],
        ['#vehicle','معلومات المركبة','Vehicle'],
        ['car_dec','وصف المركبة','Description'],['car_id','رقم اللوحة','Plate'],['car_motor_id','رقم المحرك','Engine no.'],['car_doc','رقم الاستمارة','Registration'],
        ['car_model','الموديل','Model'],['car_remask','ملاحظات','Remarks']];
      for (i = 0; i < a.length; i++) f.push(F(a[i][0], a[i][1], a[i][2]));
    } else if (report === TABLE) {
      l.titleAr = ''; l.titleEn = ''; l.orientation = 'auto'; l.showFront = l.showSide = false;
      f.push(F('total','العدد الإجمالي','Total'));
    }
    if (report !== TABLE) {
      var have = {}; f.forEach(function (x) { have[x.key] = true; });
      var at = -1; for (i = 0; i < f.length; i++) if (f[i].key === '-notes-') { at = i; break; }
      if (at < 0) at = f.length;
      CATALOGUE.forEach(function (c) {
        if (have[c[0]]) return;
        if (c[0] === 'notes' && report !== LETTER && report !== DETAILS) return;
        f.splice(at++, 0, new Field(c[0], c[1], c[2], false));
      });
    }
    return l;
  }

  PL.prototype.toDict = function () {
    var t = this, o = {};
    o.report = t.report; o.formatVersion = 1; o.headerAr = t.headerAr.map(Txt.nz); o.headerEn = t.headerEn.map(Txt.nz);
    o.logoLeft = Txt.nz(t.logoLeft); o.logoCenter = Txt.nz(t.logoCenter); o.logoRight = Txt.nz(t.logoRight); o.logoW = t.logoW; o.logoH = t.logoH;
    o.titleAr = Txt.nz(t.titleAr); o.titleEn = Txt.nz(t.titleEn); o.titleSize = t.titleSize;
    o.headerFont = Txt.nz(t.headerFont); o.headerSize = t.headerSize; o.bodyFont = Txt.nz(t.bodyFont); o.bodySize = t.bodySize;
    o.showDate = t.showDate; o.showUser = t.showUser; o.showPageNo = t.showPageNo;
    o.fields = t.fields.map(function (f) { return { key: f.key, show: f.show, ar: Txt.nz(f.ar), en: Txt.nz(f.en) }; });
    o.photoW = t.photoW; o.photoH = t.photoH; o.photoGap = t.photoGap; o.showFront = t.showFront; o.showSide = t.showSide;
    o.cellGap = t.cellGap; o.cellBorder = t.cellBorder; o.cardCols = t.cardCols; o.cardRows = t.cardRows; o.cardTextAlign = t.cardTextAlign;
    o.frontCaptionAr = Txt.nz(t.frontCaptionAr); o.frontCaptionEn = Txt.nz(t.frontCaptionEn); o.sideCaptionAr = Txt.nz(t.sideCaptionAr); o.sideCaptionEn = Txt.nz(t.sideCaptionEn);
    o.orientation = Txt.nz(t.orientation); o.marginL = t.marginL; o.marginR = t.marginR; o.marginT = t.marginT; o.marginB = t.marginB;
    o.footerAr = Txt.nz(t.footerAr); o.footerEn = Txt.nz(t.footerEn); o.watermarkAr = Txt.nz(t.watermarkAr); o.watermarkEn = Txt.nz(t.watermarkEn);
    o.watermarkImage = Txt.nz(t.watermarkImage); o.watermarkImgSize = t.watermarkImgSize; o.watermarkImgOpacity = t.watermarkImgOpacity; o.watermarkImgTilt = t.watermarkImgTilt;
    o.sigCount = t.sigCount; o.sigAr = t.sigAr.map(Txt.nz); o.sigEn = t.sigEn.map(Txt.nz);
    o.offsets = {}; Object.keys(t.offsets).forEach(function (k) { o.offsets[k] = [t.offsets[k][0], t.offsets[k].length > 1 ? t.offsets[k][1] : 0]; });
    return o;
  };
  PL.prototype.toJson = function () { return JSON.stringify(this.toDict()); };

  function S(d, k, def) { var o = d[k]; return o === undefined || o === null ? def : String(o); }
  function N(d, k, def) { var o = d[k]; if (typeof o === 'number') return o; if (typeof o === 'string') { var f = parseFloat(o); if (!isNaN(f)) return f; } return def; }
  function B(d, k, def) {
    var o = d[k];
    if (typeof o === 'boolean') return o;
    if (typeof o === 'string') { if (o.toLowerCase() === 'true') return true; if (o.toLowerCase() === 'false') return false; }
    if (typeof o === 'number') return (o | 0) !== 0;
    return def;
  }
  function clamp(v, min, max) { return isNaN(v) ? min : Math.max(min, Math.min(max, v)); }
  function readArray(src, target) {
    if (!Array.isArray(src)) return;
    for (var i = 0; i < target.length; i++) { var o = i < src.length ? src[i] : null; target[i] = o == null ? '' : String(o); }
  }
  function fromDict(d, report) {
    var def = defaults(report), l = defaults(report);
    if (!d || typeof d !== 'object') return l;
    readArray(d.headerAr, l.headerAr); readArray(d.headerEn, l.headerEn);
    l.logoLeft = S(d, 'logoLeft', l.logoLeft); l.logoCenter = S(d, 'logoCenter', l.logoCenter); l.logoRight = S(d, 'logoRight', l.logoRight);
    l.logoW = clamp(N(d, 'logoW', l.logoW), 1, 150); l.logoH = clamp(N(d, 'logoH', l.logoH), 1, 150);
    l.titleAr = S(d, 'titleAr', l.titleAr); l.titleEn = S(d, 'titleEn', l.titleEn); l.titleSize = clamp(N(d, 'titleSize', l.titleSize), 4, 72);
    l.headerFont = S(d, 'headerFont', l.headerFont); l.headerSize = clamp(N(d, 'headerSize', l.headerSize), 4, 40);
    l.bodyFont = S(d, 'bodyFont', l.bodyFont); l.bodySize = clamp(N(d, 'bodySize', l.bodySize), 4, 40);
    l.showDate = B(d, 'showDate', l.showDate); l.showUser = B(d, 'showUser', l.showUser); l.showPageNo = B(d, 'showPageNo', l.showPageNo);
    if (Array.isArray(d.fields)) {
      var known = {}; def.fields.forEach(function (f) { known[f.key] = f; });
      var list = [], seen = {};
      d.fields.forEach(function (fd) {
        if (!fd || typeof fd !== 'object') return;
        var k = S(fd, 'key', null);
        if (k == null || !known[k] || seen[k]) return;
        seen[k] = true;
        var f = known[k].copy();
        f.show = B(fd, 'show', f.show); f.ar = S(fd, 'ar', f.ar); f.en = S(fd, 'en', f.en);
        if (f.isSeparator()) f.show = true;
        list.push(f);
      });
      def.fields.forEach(function (f) { if (!seen[f.key]) { var c = f.copy(); if (!c.isSeparator()) c.show = false; list.push(c); } });
      var seps = list.filter(function (f) { return f.isSeparator(); }).map(function (f) { return f.key; });
      var defSeps = def.fields.filter(function (f) { return f.isSeparator(); }).map(function (f) { return f.key; });
      if (seps.join('|') !== defSeps.join('|')) {
        var nonSep = list.filter(function (f) { return !f.isSeparator(); }), groupOf = {}, g = 0;
        def.fields.forEach(function (f) { if (f.isSeparator()) g++; else groupOf[f.key] = g; });
        list = [];
        for (var gi = 0; gi <= defSeps.length; gi++) {
          if (gi > 0) for (var j = 0; j < def.fields.length; j++) if (def.fields[j].key === defSeps[gi - 1]) { list.push(def.fields[j].copy()); break; }
          nonSep.forEach(function (f) { var gg = groupOf[f.key]; if ((gg == null ? 0 : gg) === gi) list.push(f); });
        }
      }
      l.fields = list;
    }
    l.photoW = clamp(N(d, 'photoW', l.photoW), 0, 300); l.photoH = clamp(N(d, 'photoH', l.photoH), 0, 300); l.photoGap = clamp(N(d, 'photoGap', l.photoGap), 0, 100);
    l.showFront = B(d, 'showFront', l.showFront); l.showSide = B(d, 'showSide', l.showSide);
    l.cellGap = clamp(N(d, 'cellGap', l.cellGap), 0, 20); l.cellBorder = B(d, 'cellBorder', l.cellBorder);
    l.cardCols = Math.floor(clamp(N(d, 'cardCols', l.cardCols), 1, MAX_CARD_COLS)); l.cardRows = Math.floor(clamp(N(d, 'cardRows', l.cardRows), 1, MAX_CARD_ROWS));
    l.cardTextAlign = Math.floor(clamp(N(d, 'cardTextAlign', l.cardTextAlign), 0, 2));
    l.frontCaptionAr = S(d, 'frontCaptionAr', l.frontCaptionAr); l.frontCaptionEn = S(d, 'frontCaptionEn', l.frontCaptionEn);
    l.sideCaptionAr = S(d, 'sideCaptionAr', l.sideCaptionAr); l.sideCaptionEn = S(d, 'sideCaptionEn', l.sideCaptionEn);
    var o2 = S(d, 'orientation', l.orientation);
    if (o2 === 'portrait' || o2 === 'landscape' || o2 === 'auto') l.orientation = o2;
    if (report === POSTCARD) l.orientation = 'landscape';
    l.marginL = clamp(N(d, 'marginL', l.marginL), 0, 80); l.marginR = clamp(N(d, 'marginR', l.marginR), 0, 80);
    l.marginT = clamp(N(d, 'marginT', l.marginT), 0, 80); l.marginB = clamp(N(d, 'marginB', l.marginB), 0, 80);
    l.footerAr = S(d, 'footerAr', l.footerAr); l.footerEn = S(d, 'footerEn', l.footerEn);
    l.watermarkAr = S(d, 'watermarkAr', l.watermarkAr); l.watermarkEn = S(d, 'watermarkEn', l.watermarkEn);
    l.watermarkImage = S(d, 'watermarkImage', l.watermarkImage); l.watermarkImgSize = clamp(N(d, 'watermarkImgSize', l.watermarkImgSize), 5, 100);
    l.watermarkImgOpacity = clamp(N(d, 'watermarkImgOpacity', l.watermarkImgOpacity), 1, 100); l.watermarkImgTilt = B(d, 'watermarkImgTilt', l.watermarkImgTilt);
    l.sigCount = Math.floor(clamp(N(d, 'sigCount', l.sigCount), 0, MAX_SIGNATURES));
    readArray(d.sigAr, l.sigAr); readArray(d.sigEn, l.sigEn);
    if (d.offsets && typeof d.offsets === 'object') {
      l.offsets = {};
      blocks(report).forEach(function (b) {
        var a = d.offsets[b];
        if (!Array.isArray(a) || a.length < 2) return;
        var x = clamp(+a[0] || 0, -300, 300), y = clamp(+a[1] || 0, -300, 300);
        if (x !== 0 || y !== 0) l.offsets[b] = [x, y];
      });
    }
    return l;
  }
  function blocks(r) {
    if (r === PHOTO_CARD) return ['photos', 'data', 'sig'];
    if (r === LETTER) return ['photos', 'data', 'body', 'sig'];
    return [];
  }
  return {
    PHOTO_CARD: PHOTO_CARD, DETAILS: DETAILS, LETTER: LETTER, MULTI_PHOTO: MULTI_PHOTO, TABLE: TABLE, POSTCARD: POSTCARD, REPORTS: REPORTS,
    MAX_CARD_COLS: MAX_CARD_COLS, MAX_CARD_ROWS: MAX_CARD_ROWS, LOGO_BUILT_IN: LOGO_BUILT_IN, HEADER_LINES: HEADER_LINES, MAX_SIGNATURES: MAX_SIGNATURES,
    FILE_EXTENSION: '.sijnaprint', WIDE_KEYS: WIDE_KEYS, CATALOGUE: CATALOGUE, defaults: defaults, fromDict: fromDict, defaultBodySize: defaultBodySize,
    fromJson: function (json, report) { return fromDict(JSON.parse(json), report); },
    reportName: function (r) {
      var en = L.english;
      if (r === PHOTO_CARD) return en ? 'Prisoner photo card' : 'صور السجين';
      if (r === DETAILS) return en ? 'Prisoner details' : 'بيانات سجين';
      if (r === LETTER) return en ? 'Circular letter' : 'خطاب تعميم';
      if (r === MULTI_PHOTO) return en ? 'Multiple photo print' : 'طباعة متعددة لصور السجناء';
      if (r === TABLE) return en ? 'Lists and reports (tables)' : 'القوائم والتقارير (جداول)';
      if (r === POSTCARD) return en ? 'Postcard 100×148 (SELPHY)' : 'البطاقة البريدية 100×148 (SELPHY)';
      return r;
    },
    get: function (report) {
      try { var json = Db.getSetting(KEY_PREFIX + report, ''); if (!Txt.empty(json)) return fromDict(JSON.parse(json), report); } catch (e) { }
      return defaults(report);
    },
    hasSaved: function (report) { return !Txt.empty(Db.getSetting(KEY_PREFIX + report, '')); },
    save: function (l) { Db.setSetting(KEY_PREFIX + l.report, l.toJson()); },
    reset: function (report) { Db.setSetting(KEY_PREFIX + report, null); },
    /** desktop export file (.sijnaprint: {"sijnaPrintDesign":1, "layouts":[...]}) or a single design; returns {report: layout} */
    importJson: function (text) {
      if (text.length > 0 && text.charCodeAt(0) === 0xFEFF) text = text.substring(1);
      var root = JSON.parse(text), res = {}, items = [], n = 0;
      if (Array.isArray(root.layouts)) root.layouts.forEach(function (x) { if (x && typeof x === 'object') items.push(x); });
      else items.push(root);
      items.forEach(function (it) {
        var r = S(it, 'report', '');
        if (REPORTS.indexOf(r) < 0) return;
        res[r] = fromDict(it, r); n++;
      });
      if (n === 0) throw new Error('no print design found in the file');
      return res;
    }
  };
})();

// ====================================================================== .sijnabak packages: send to PC, receive from PC (MergeService rules), backup / restore
var Exchange = (function () {
  var EXT = '.sijnabak';
  function manifest(photos, records, automatic) {
    return 'SIJNA BACKUP\r\nVersion: ' + Db.SCHEMA_VERSION + '\r\nCreated: ' + Db.now() + '\r\nHijri: ' + Hijri.todayText()
      + '\r\nBy: ' + Session.userCode() + '\r\nMachine: ' + Db.machine() + '\r\nAutomatic: ' + (automatic ? 'True' : 'False')
      + '\r\nPhotos: ' + (photos ? 'True' : 'False') + '\r\nRecords: ' + records + '\r\n';
  }
  function notValid() { return new Error(L.T('الملف ليس نسخة احتياطية صالحة لهذا النظام', 'The file is not a valid Sijna backup')); }
  /** raw rows (null kept, numbers kept) for copying between databases */
  function rawRows(d, sql, args) {
    var st = d.prepare(sql), out = [];
    try { if (args && args.length) st.bind(args); while (st.step()) out.push({ cols: st.getColumnNames(), vals: st.get() }); } finally { st.free(); }
    return out;
  }
  function copyRows(rows, dst, table, orIgnore) {
    rows.forEach(function (r) {
      Db.qExec(dst, 'INSERT ' + (orIgnore ? 'OR IGNORE ' : '') + 'INTO ' + table + '(' + r.cols.join(',') + ') VALUES(' + r.cols.map(function () { return '?'; }).join(',') + ')', r.vals);
    });
  }
  function fileEntry(key) {
    return Store.getFile(key).then(function (f) {
      if (!f) return null;
      if (f.crc != null && f.size === f.blob.size) return f;
      return Bytes.readBlob(f.blob).then(function (b) { return { blob: f.blob, crc: Zip.crc32(b), size: b.length }; });
    });
  }
  function addKey(z, key, name) {
    return fileEntry(key).then(function (f) { if (f) z.add(name || key, f.blob, f.crc, false); return !!f; });
  }
  /** sniffs the picked file; returns {db: Uint8Array, zip: reader|null} */
  function unpack(file) {
    return Bytes.readBlob(file.slice(0, 16)).then(function (h) {
      if (h[0] === 0x50 && h[1] === 0x4B) {
        return Zip.read(file).then(function (z) {
          if (!z.entries['Database/sijna.db'] || !z.entries['manifest.txt']) throw notValid();
          return z.get('Database/sijna.db').then(function (b) { return { db: b, zip: z }; });
        });
      }
      if (h[0] === 0x53 && h[1] === 0x51 && h[2] === 0x4C) return Bytes.readBlob(file).then(function (b) { return { db: b, zip: null }; });
      throw notValid();
    });
  }
  function openSource(bytes) {
    var s;
    try { s = Db.openOther(bytes); } catch (e) { throw notValid(); }
    if (Db.qScalar(s, "SELECT 1 FROM sqlite_master WHERE type='table' AND name='prison'", []) == null) { s.close(); throw notValid(); }
    return s;
  }
  function seq(list, fn) { // sequential async loop
    var i = 0;
    function next() { if (i >= list.length) return Promise.resolve(); var x = list[i++]; return Promise.resolve(fn(x, i)).then(next); }
    return next();
  }
  function maxS(a, b) { a = Txt.nz(a); b = Txt.nz(b); return a >= b ? a : b; }

  return {
    EXT: EXT, manifest: manifest, unpack: unpack,
    /** ids null = every record that is not deleted; resolves {blob, records} */
    exportPackage: function (ids, originals, pr) {
      var x = Db.openOther(null), main = Db.raw(), rows;
      try {
        Db.LOOKUPS.forEach(function (lk) { copyRows(rawRows(main, 'SELECT * FROM ' + lk.table), x, lk.table, true); });
        copyRows(rawRows(main, 'SELECT * FROM years'), x, 'years', true);
        var cols = ['uid'].concat(Db.PRISON_COLUMNS).join(',');
        if (ids == null) copyRows(rawRows(main, 'SELECT ' + cols + " FROM prison WHERE is_delete='N'"), x, 'prison', false);
        else ids.forEach(function (id) { copyRows(rawRows(main, 'SELECT ' + cols + ' FROM prison WHERE id=?', [id]), x, 'prison', true); });
        rows = Db.qQuery(x, 'SELECT pic_front, pic_aside, pic_pri_1, pic_pri_2 FROM prison', []);
        var bytes = x.export();
      } finally { try { x.close(); } catch (e) { } }
      if (pr) pr(L.T('تجهيز الملف...', 'Preparing the file...') + ' (' + rows.length + ')');
      var z = new Zip.Writer(), done = {}, n = 0;
      z.add('Database/sijna.db', bytes, 0, true);
      return seq(rows, function (r) {
        if (pr && ++n % 20 === 0) pr(n + ' / ' + rows.length);
        var jobs = [];
        ['pic_front', 'pic_aside'].forEach(function (col) {
          var k = Photos.finalKey(r[col]);
          if (!k || done['P' + k]) return; done['P' + k] = 1;
          jobs.push(function () { return addKey(z, k).then(function (ok) { if (ok) return addKey(z, Photos.thumbKey(k)); }); });
        });
        if (originals) ['pic_pri_1', 'pic_pri_2'].forEach(function (col) {
          var k = Photos.originalKey(r[col]);
          if (!k || done['O' + k]) return; done['O' + k] = 1;
          jobs.push(function () { return addKey(z, k); });
        });
        return seq(jobs, function (j) { return j(); });
      }).then(function () {
        z.add('manifest.txt', Bytes.utf8(manifest(true, rows.length, false)), 0, false);
        Db.audit('EXPORT_TO_PC', rows.length + ' records');
        return { blob: z.blob(), records: rows.length };
      });
    },

    /** the whole database + photos (same format as the desktop / mobile backup) */
    backup: function (pr) {
      var records = Txt.toInt(Db.scalar('SELECT COUNT(*) FROM prison'), 0);
      Db.audit('BACKUP', 'web');
      return Db.flush().then(function () {
        var bytes = Db.exportBytes(), z = new Zip.Writer();
        z.add('Database/sijna.db', bytes, 0, true);
        if (pr) pr(L.T('نسخ الصور...', 'Copying photos...'));
        return Store.fileKeys().then(function (keys) {
          keys = keys.filter(function (k) { return (k.indexOf('Photos/') === 0 || k.indexOf('Originals/') === 0) && !/\.tmp$/.test(k); }).sort();
          var n = 0;
          return seq(keys, function (k) { if (pr && ++n % 50 === 0) pr(L.T('نسخ الصور...', 'Copying photos...') + ' ' + n + ' / ' + keys.length); return addKey(z, k); });
        }).then(function () {
          z.add('manifest.txt', Bytes.utf8(manifest(true, records, false)), 0, false);
          return { blob: z.blob(), records: records };
        });
      });
    },

    /** checks a backup file without changing anything; resolves the unpacked package */
    check: function (file) {
      return unpack(file).then(function (u) { openSource(u.db).close(); return u; });
    },
    /** replaces the data with a backup (web, mobile or desktop). The current database is kept once in this browser first. */
    restore: function (u, pr) {
      return Db.flush().then(function () {
        return Store.set('db_before_restore', Db.exportBytes());
      }).then(function () {
        if (pr) pr(L.T('استرجاع الصور...', 'Restoring photos...'));
        if (!u.zip) return;
        var list = u.zip.list.filter(function (e) { return !e.dir && (e.name.indexOf('Photos/') === 0 || e.name.indexOf('Originals/') === 0) && !/\.\./.test(e.name); });
        var n = 0;
        return seq(list, function (e) {
          if (pr && ++n % 25 === 0) pr(L.T('استرجاع الصور...', 'Restoring photos...') + ' ' + n + ' / ' + list.length);
          return u.zip.blobOf(e).then(function (b) { return Store.putFile(e.name, new Blob([b], { type: 'image/jpeg' }), e.crc); });
        });
      }).then(function () {
        if (pr) pr(L.T('استرجاع قاعدة البيانات...', 'Restoring the database...'));
        Photos.forgetAll();
        return Db.init(u.db);
      }).then(function () { Db.audit('RESTORE', 'web'); return Db.flush(); });
    },

    /** receive from PC: merge a desktop / mobile package with the desktop MergeService rules */
    merge: function (file, pr) {
      var res = { inserted: 0, updated: 0, duplicates: 0, unchanged: 0, photos: 0, errors: 0 };
      return unpack(file).then(function (u) {
        var s = openSource(u.db), rows;
        try {
          Db.LOOKUPS.forEach(function (lk) {
            if (lk.special || Db.qScalar(s, "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", [lk.table]) == null) return;
            Db.qQuery(s, 'SELECT ' + lk.nameCol + ' AS n FROM ' + lk.table, []).forEach(function (r) {
              var n = r.n.trim();
              if (n.length === 0 || Db.scalar('SELECT 1 FROM ' + lk.table + ' WHERE ' + lk.nameCol + '=?', n) != null) return;
              var next = Txt.toInt(Db.scalar('SELECT IFNULL(MAX(' + lk.codeCol + '),0)+1 FROM ' + lk.table), 1);
              Db.exec('INSERT INTO ' + lk.table + '(' + lk.codeCol + ',' + lk.nameCol + ",modf,crtby,crtda) VALUES(?,?,'N',?,?)", next, n, Session.userCode(), Db.now());
            });
          });
          Db.qQuery(s, 'SELECT * FROM years', []).forEach(function (r) {
            Db.exec("INSERT OR IGNORE INTO years(year_code,year_stat,year_start,year_end,remask,year_def) VALUES(?,'N',?,?,?,'N')", Txt.toInt(r.year_code, 0), r.year_start, r.year_end, r.remask);
          });
          rows = Db.qQuery(s, 'SELECT * FROM prison ORDER BY year_code, pri_id', []);
        } finally { s.close(); }
        var n0 = 0;
        return seq(rows, function (r) {
          n0++;
          if (pr && n0 % 25 === 0) pr(n0 + ' / ' + rows.length);
          var p = Prisoner.from(r);
          if (p.deleted()) return;
          return Exchange.mergeOne(p, u.zip, res).catch(function () { res.errors++; });
        }).then(function () {
          Db.audit('IMPORT_OTHER_PC', Exchange.resultText(res).replace(/\n/g, '; '));
          return Db.flush();
        }).then(function () { return res; });
      });
    },
    mergeOne: function (src, zip, res) {
      var same = Db.query('SELECT * FROM prison WHERE uid=?', src.uid), target = null;
      if (same.length) {
        target = Prisoner.from(same[0]);
        var tStamp = maxS(target.get('chada'), target.get('crtda')), sStamp = maxS(src.get('chada'), src.get('crtda'));
        if (sStamp <= tStamp) { res.unchanged++; return Promise.resolve(); }
      } else {
        var dup = Db.query("SELECT * FROM prison WHERE year_code=? AND pri_id_print=? AND is_delete='N'", src.year(), src.number());
        if (dup.length) { res.duplicates++; return Promise.resolve(); }
      }
      var pairs = [['pic_front', 'Photos', true], ['pic_aside', 'Photos', true], ['pic_pri_1', 'Originals', false], ['pic_pri_2', 'Originals', false]];
      return seq(pairs, function (pp) {
        var rel = src.get(pp[0]);
        if (!zip || Txt.empty(rel) || Photos.rooted(rel)) return;
        var name = pp[1] + '/' + Photos.clean(rel), e = zip.entries[name];
        if (!e) return;
        return zip.blobOf(e).then(function (b) { return Store.putFile(name, new Blob([b], { type: 'image/jpeg' }), e.crc); }).then(function () {
          res.photos++;
          if (!pp[2]) return;
          var tn = Photos.thumbKey(name), te = zip.entries[tn];
          if (te) return zip.blobOf(te).then(function (b) { return Store.putFile(tn, new Blob([b], { type: 'image/jpeg' }), te.crc); });
          return Store.delFile(tn);   // stale thumbnail: rebuilt from the new photo when shown
        });
      }).then(function () {
        if (target == null) {
          src.id = 0; src.setPriId(0);
          Prisoner.insertRaw(Db.raw(), src);
          res.inserted++;
        } else {
          Db.PRISON_COLUMNS.forEach(function (col) {
            if (col !== 'pri_id' && col.indexOf('pic_front') !== 0 && col !== 'pic_aside' && col !== 'pic_pri_1' && col !== 'pic_pri_2') target.set(col, src.get(col));
          });
          ['pic_front', 'pic_aside', 'pic_pri_1', 'pic_pri_2'].forEach(function (col) { if (!Txt.empty(src.get(col))) target.set(col, src.get(col)); });
          Prisoner.updateRaw(Db.raw(), target, true);
          res.updated++;
        }
      });
    },
    resultText: function (r) {
      return L.T('جديد: ', 'New: ') + r.inserted + '\n' + L.T('محدث: ', 'Updated: ') + r.updated + '\n'
        + L.T('مكرر (رقم السجين موجود بنفس السنة) لم يُستورد: ', 'Duplicates (number exists in the same year) skipped: ') + r.duplicates + '\n'
        + L.T('بدون تغيير: ', 'Unchanged: ') + r.unchanged + '\n' + L.T('صور منسوخة: ', 'Photos copied: ') + r.photos + '\n'
        + L.T('أخطاء: ', 'Errors: ') + r.errors;
    }
  };
})();
