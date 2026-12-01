/* Sijna Web - device activation lock (before sign-in). Uses LockCore, L, Ui, App. ES2017.
 * The Device ID and the activation code are kept in localStorage AND in their own IndexedDB database
 * ("sijna-lock"), and restored from whichever still has them. */
'use strict';
var Lock = (function () {
  var LS_ID = 'sijna.deviceId', LS_CODE = 'sijna.activation', db = LockCore.idb('sijna-lock');
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

  /** the Device ID of this browser: restored from localStorage or IndexedDB, created once when neither has it */
  function deviceId() {
    return db.get('deviceId').then(function (fromDb) {
      var a = LockCore.normalizeDeviceId(fromDb), b = LockCore.normalizeDeviceId(lsGet(LS_ID)), id = a || b;
      if (!id) id = LockCore.newDeviceId();
      var w = [];
      if (a !== id) w.push(db.set('deviceId', id));
      if (b !== id) lsSet(LS_ID, id);
      return Promise.all(w).then(function () { return id; });
    });
  }
  function storedCodes() {
    return db.get('activation').then(function (c) { var out = []; if (c) out.push(String(c)); var l = lsGet(LS_CODE); if (l && out.indexOf(l) < 0) out.push(l); return out; });
  }
  function save(code) {
    lsSet(LS_CODE, code);
    return db.set('activation', code);
  }
  /** resolves {ok, id}: ok = a stored activation code is valid for this device */
  function check() {
    return deviceId().then(function (id) {
      return storedCodes().then(function (codes) {
        if (!codes.length || !LockCore.hasCrypto()) return { ok: false, id: id };
        var i = 0;
        function next() {
          if (i >= codes.length) return { ok: false, id: id };
          var c = codes[i++];
          return LockCore.verify(id, c).then(function (ok) {
            if (!ok) return next();
            return save(LockCore.cleanCode(c)).then(function () { return { ok: true, id: id }; });   // repair the other copy
          }, function () { return next(); });
        }
        return next();
      });
    });
  }

  function LockScreen(id, done) { this.id = id; this.done = done; }
  LockScreen.prototype.title = function () { return null; };
  LockScreen.prototype.build = function () {
    var self = this, l = Ui.page(); l.className += ' center lockpage';
    var logo = Ui.el('img', 'logo'); logo.src = 'icons/icon-192.png'; logo.alt = '';
    l.appendChild(logo);
    l.appendChild(Ui.el('div', 'apptitle', L.T('سجنى', 'Sijna')));
    l.appendChild(Ui.el('div', 'subtitle', L.T('الأمن العام - نظام وحدة تصوير السجناء', 'Public Security - Prisoner Photography System')));
    l.appendChild(Ui.section(L.T('تفعيل البرنامج على هذا الجهاز', 'Activate Sijna on this device')));
    l.appendChild(Ui.el('div', 'label text', L.T('أرسل رقم الجهاز التالي إلى مدير النظام للحصول على رمز التفعيل، ثم الصق الرمز في الخانة بالأسفل واضغط «تفعيل».',
      'Send the Device ID below to the administrator to get an activation code, then paste the code in the box below and tap "Activate".')));
    l.appendChild(Ui.el('div', 'flabel', L.T('رقم الجهاز', 'Device ID')));
    var idBox = Ui.el('div', 'deviceid', this.id); idBox.dir = 'ltr'; idBox.id = 'deviceId';
    l.appendChild(idBox);
    var status = Ui.el('div', 'lockstatus');
    function flash(text, bad) { status.textContent = text; status.className = 'lockstatus' + (bad ? ' bad' : ' good'); }
    var copyB = Ui.button(L.T('نسخ رقم الجهاز', 'Copy Device ID'), false, function () {
      LockCore.copyText(self.id).then(function (ok) { flash(ok ? L.T('تم نسخ رقم الجهاز', 'Device ID copied') : L.T('تعذر النسخ، انسخ الرقم يدوياً', 'Could not copy, please copy it by hand'), !ok); });
    });
    var shareB = Ui.button(L.T('مشاركة رقم الجهاز', 'Share Device ID'), false, function () {
      LockCore.shareText(L.T('رقم جهاز سجنى: ', 'Sijna Device ID: ') + self.id, L.T('سجنى', 'Sijna')).then(function (r) {
        if (r === 'copied') flash(L.T('تم نسخ رقم الجهاز', 'Device ID copied'), false);
        else if (r === 'failed') flash(L.T('تعذر المشاركة، انسخ الرقم يدوياً', 'Could not share, please copy it by hand'), true);
      });
    });
    copyB.id = 'copyId'; shareB.id = 'shareId';
    l.appendChild(Ui.row(copyB, shareB));
    var code = Ui.el('textarea', 'edit multi ltr codebox'); code.id = 'actCode'; code.rows = 3; code.dir = 'ltr';
    code.autocomplete = 'off'; code.setAttribute('autocorrect', 'off'); code.setAttribute('autocapitalize', 'off'); code.spellcheck = false;
    code.placeholder = L.T('الصق رمز التفعيل هنا', 'Paste the activation code here');
    l.appendChild(Ui.field(L.T('رمز التفعيل', 'Activation code'), code));
    var act = Ui.button(L.T('تفعيل', 'Activate'), true, function () {
      var c = LockCore.cleanCode(code.value);
      if (!c) { flash(L.T('الصق رمز التفعيل أولاً', 'Please paste the activation code first'), true); return; }
      if (!LockCore.hasCrypto()) { flash(L.T('هذا المتصفح لا يستطيع التحقق من الرمز. افتح البرنامج من رابط https.', 'This browser cannot check the code. Open Sijna from its https address.'), true); return; }
      act.disabled = true;
      LockCore.verify(self.id, c).then(function (ok) {
        act.disabled = false;
        if (!ok) { flash(L.T('رمز التفعيل غير صحيح لهذا الجهاز. تأكد أنك أرسلت رقم الجهاز الصحيح ونسخت الرمز كاملاً.', 'This activation code is not valid for this device. Check that the admin got the right Device ID and that the whole code was copied.'), true); return; }
        return save(c).then(function () { flash(L.T('تم التفعيل بنجاح', 'Activated successfully'), false); self.done(); });
      }).catch(function (e) { act.disabled = false; flash(L.T('تعذر التحقق: ', 'Could not check the code: ') + (e && e.message ? e.message : e), true); });
    });
    act.id = 'activate';
    l.appendChild(act);
    l.appendChild(status);
    l.appendChild(Ui.button(L.english ? 'عربي' : 'English', false, App.toggleLanguage));
    l.appendChild(Ui.el('div', 'credit', L.T('برمجة وتطوير: أنيس أنصاري', 'Developed by: Anis Ansari') + '\n' + L.T('الإصدار ', 'Version ') + APP_VERSION + ' (Web)'));
    return l;
  };

  /** resolves once this device is activated (immediately when a valid code is already stored) */
  function ensure() {
    return check().then(function (r) {
      if (r.ok) return;
      return new Promise(function (res) {
        var s = document.getElementById('splash'); if (s && s.parentNode) s.parentNode.removeChild(s);
        App.show(new LockScreen(r.id, function () {
          var app = document.getElementById('app'); if (app) app.innerHTML = '';
          App.stack = [];
          res();
        }), true);
      });
    });
  }
  return { ensure: ensure, check: check, deviceId: deviceId };
})();
