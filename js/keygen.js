/* Sijna Web - activation code generator (keygen.html). Not linked from the app. Contains no secret:
 * the admin picks the private key file (.sijnakey); it can be remembered in this page's own IndexedDB. ES2017. */
'use strict';
(function () {
  var en = false; try { en = localStorage.getItem('sijna.keygen.lang') === 'en'; } catch (e) { }
  function T(ar, e) { return en ? e : ar; }
  var db = LockCore.idb('sijna-keygen');
  var st = { key: null, jwk: null, source: '', remember: false, remembered: false, deviceId: '', code: '', codeFor: '', msg: '', bad: false, keyMsg: '', keyBad: false };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, primary, fn, id) { var b = el('button', 'btn' + (primary ? ' primary' : ''), text); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', function (ev) { ev.preventDefault(); fn(); }); return b; }
  function errText(e) {
    var m = e && e.message ? e.message : String(e);
    if (m === 'KEY_MISMATCH') return T('ملف المفتاح لا يطابق برنامج سجنى ويب هذا. استخدم ملف Sijna_Admin_Key.sijnakey الصحيح.', 'This key file does not match this Sijna Web app. Use the correct Sijna_Admin_Key.sijnakey file.');
    if (m === 'KEY_BAD') return T('هذا الملف ليس ملف مفتاح سجنى صالح (.sijnakey).', 'This file is not a valid Sijna key file (.sijnakey).');
    if (m === 'NO_WEBCRYPTO') return T('هذا المتصفح لا يدعم التشفير المطلوب. افتح الصفحة من رابط https في متصفح حديث.', 'This browser has no WebCrypto. Open the page from its https address in a recent browser.');
    if (m === 'BAD_DEVICE_ID') return T('رقم الجهاز غير صحيح. يجب أن يكون 12 حرفاً/رقماً مثل 7KQ4-M2XD-9HPT', 'The Device ID is not valid. It has 12 letters/digits, like 7KQ4-M2XD-9HPT');
    return m;
  }
  function setKey(r, source) { st.key = r.key; st.jwk = r.jwk; st.source = source; st.keyMsg = ''; st.keyBad = false; }

  function render() {
    document.documentElement.dir = en ? 'ltr' : 'rtl';
    document.documentElement.lang = en ? 'en' : 'ar';
    document.title = T('سجنى - إنشاء رمز التفعيل', 'Sijna - Activation codes');
    document.getElementById('ttl').textContent = T('سجنى - إنشاء رمز التفعيل', 'Sijna - Activation codes');
    document.getElementById('lang').textContent = en ? 'عربي' : 'EN';
    var p = document.getElementById('page'); p.innerHTML = '';
    p.appendChild(el('div', 'label text', T('هذه الصفحة لمدير النظام فقط: تنشئ رمز تفعيل لجهاز واحد من رقم الجهاز. يبقى ملف المفتاح على هذا الجهاز ولا يُرسل إلى أي مكان.',
      'For the administrator only: creates the activation code for one device from its Device ID. The key file stays on this device and is never sent anywhere.')));

    // 1. key file
    p.appendChild(el('div', 'section', T('١- ملف المفتاح (Sijna_Admin_Key.sijnakey)', '1. Key file (Sijna_Admin_Key.sijnakey)')));
    if (st.key) {
      p.appendChild(el('div', 'lockstatus good', st.source === 'remembered' ? T('✓ المفتاح محفوظ على هذا الجهاز وجاهز', '✓ Key remembered on this device and ready') : T('✓ تم تحميل ملف المفتاح وهو مطابق للبرنامج', '✓ Key file loaded and it matches the app')));
    }
    var file = el('input'); file.type = 'file'; file.id = 'keyFile'; file.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        LockCore.importPrivate(String(rd.result)).then(function (r) {
          setKey(r, 'file');
          return st.remember ? db.set('jwk', r.jwk).then(function () { st.remembered = true; st.source = 'remembered'; }) : null;
        }).catch(function (e) { st.key = null; st.jwk = null; st.keyMsg = errText(e); st.keyBad = true; }).then(render);
      };
      rd.onerror = function () { st.keyMsg = T('تعذر قراءة الملف', 'The file could not be read'); st.keyBad = true; render(); };
      rd.readAsText(f);
    });
    p.appendChild(file);
    p.appendChild(btn(st.key ? T('اختيار ملف مفتاح آخر', 'Choose another key file') : T('اختيار ملف المفتاح', 'Choose the key file'), !st.key, function () { file.value = ''; file.click(); }, 'pickKey'));
    var lab = el('label', 'check'); lab.style.display = 'block'; lab.style.margin = '8px 0';
    var cb = el('input'); cb.type = 'checkbox'; cb.id = 'remember'; cb.checked = st.remember || st.remembered;
    cb.addEventListener('change', function () {
      st.remember = cb.checked;
      if (cb.checked && st.jwk && !st.remembered) db.set('jwk', st.jwk).then(function () { st.remembered = true; st.source = 'remembered'; render(); });
    });
    lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + T('تذكّر المفتاح على هذا الجهاز', 'Remember the key on this device')));
    p.appendChild(lab);
    if (st.remembered) p.appendChild(btn(T('نسيان المفتاح من هذا الجهاز', 'Forget the key on this device'), false, function () {
      db.del('jwk').then(function () { st.remembered = false; st.remember = false; st.key = null; st.jwk = null; st.source = ''; st.keyMsg = T('تم حذف المفتاح من هذا الجهاز', 'The key was removed from this device'); st.keyBad = false; render(); });
    }, 'forget'));
    if (st.keyMsg) p.appendChild(el('div', 'lockstatus ' + (st.keyBad ? 'bad' : 'good'), st.keyMsg));
    p.appendChild(el('div', 'grey small', T('لا تحفظ المفتاح على جهاز مشترك. من يملك ملف المفتاح يستطيع تفعيل أي جهاز.', 'Do not remember the key on a shared device. Anyone with the key file can activate any device.')));

    // 2. device id
    p.appendChild(el('div', 'section', T('٢- رقم الجهاز', '2. Device ID')));
    var dev = el('input', 'edit ltr codebox'); dev.type = 'text'; dev.id = 'devId'; dev.dir = 'ltr'; dev.value = st.deviceId;
    dev.autocomplete = 'off'; dev.setAttribute('autocorrect', 'off'); dev.setAttribute('autocapitalize', 'characters'); dev.spellcheck = false;
    dev.placeholder = 'XXXX-XXXX-XXXX';
    dev.addEventListener('input', function () { st.deviceId = dev.value; });
    p.appendChild(dev);

    // 3. generate
    var gen = btn(T('إنشاء رمز التفعيل', 'Generate activation code'), true, function () {
      st.code = ''; st.msg = '';
      if (!st.key) { st.msg = T('اختر ملف المفتاح أولاً', 'Choose the key file first'); st.bad = true; render(); return; }
      var id = LockCore.normalizeDeviceId(st.deviceId);
      if (!id) { st.msg = errText(new Error('BAD_DEVICE_ID')); st.bad = true; render(); return; }
      LockCore.sign(st.key, id).then(function (code) {
        return LockCore.verify(id, code).then(function (ok) {
          if (!ok) throw new Error('KEY_MISMATCH');
          st.code = code; st.codeFor = id; st.deviceId = id; st.msg = ''; st.bad = false;
        });
      }).catch(function (e) { st.msg = errText(e); st.bad = true; }).then(render);
    }, 'generate');
    p.appendChild(gen);
    if (st.msg) p.appendChild(el('div', 'lockstatus ' + (st.bad ? 'bad' : 'good'), st.msg));

    if (st.code) {
      p.appendChild(el('div', 'section', T('رمز التفعيل للجهاز ', 'Activation code for device ') + st.codeFor));
      var out = el('textarea', 'edit multi ltr codebox'); out.id = 'codeOut'; out.readOnly = true; out.dir = 'ltr'; out.rows = 3; out.value = st.code;
      out.addEventListener('focus', function () { out.select(); });
      p.appendChild(out);
      var info = el('div', 'lockstatus');
      function flash(t, bad) { info.textContent = t; info.className = 'lockstatus ' + (bad ? 'bad' : 'good'); }
      var msgText = T('رمز تفعيل سجنى للجهاز ', 'Sijna activation code for device ') + st.codeFor + ':\n' + st.code;
      var row = el('div', 'brow'); row.style.gap = '8px';
      row.appendChild(btn(T('نسخ', 'Copy'), false, function () { LockCore.copyText(st.code).then(function (ok) { flash(ok ? T('تم النسخ', 'Copied') : T('تعذر النسخ، انسخ يدوياً', 'Could not copy, copy by hand'), !ok); }); }, 'copyCode'));
      row.appendChild(btn(T('مشاركة', 'Share'), false, function () {
        LockCore.shareText(msgText, 'Sijna').then(function (r) { if (r === 'copied') flash(T('تم النسخ', 'Copied'), false); else if (r === 'failed') flash(T('تعذر المشاركة', 'Could not share'), true); });
      }, 'shareCode'));
      p.appendChild(row);
      var wa = el('a', 'btn', T('إرسال عبر واتساب', 'Send by WhatsApp')); wa.id = 'waCode';
      wa.href = 'https://wa.me/?text=' + encodeURIComponent(msgText); wa.target = '_blank'; wa.rel = 'noopener noreferrer';
      wa.style.textAlign = 'center'; wa.style.textDecoration = 'none'; wa.style.lineHeight = '28px';
      p.appendChild(wa);
      p.appendChild(info);
    }
    p.appendChild(el('div', 'grey small', T('ملاحظة: الرمز يعمل على جهاز واحد فقط (رقم الجهاز). إذا حُذفت بيانات الموقع على ذلك الجهاز يظهر رقم جهاز جديد ويلزم رمز جديد.',
      'Note: a code works on one device only (its Device ID). If the site data on that device is cleared, it shows a new Device ID and needs a new code.')));
  }

  document.getElementById('lang').addEventListener('click', function () { en = !en; try { localStorage.setItem('sijna.keygen.lang', en ? 'en' : 'ar'); } catch (e) { } render(); });
  render();
  if (!LockCore.hasCrypto()) { st.keyMsg = errText(new Error('NO_WEBCRYPTO')); st.keyBad = true; render(); }
  else db.get('jwk').then(function (j) {
    if (!j) return;
    return LockCore.importPrivate(j).then(function (r) { setKey(r, 'remembered'); st.remembered = true; st.remember = true; }, function (e) {
      st.keyMsg = errText(e); st.keyBad = true; st.remembered = true;   // a stored key that no longer matches: offer Forget
    });
  }).then(render);
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || (location.protocol === 'http:' && local))) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})();
