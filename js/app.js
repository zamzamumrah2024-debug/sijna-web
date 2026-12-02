/* Sijna Web - screens (MainActivity.java, Forms.java, Admin.java). ES2017. */
'use strict';

var App = {
  stack: [], content: null, blocked: false,
  show: function (s, replaceAll) {
    if (replaceAll) App.stack = [];
    App.stack.push(s);
    try { history.pushState({ d: App.stack.length }, ''); } catch (e) { }
    App.render();
  },
  back: function () { if (App.stack.length > 1) { App.stack.pop(); App.render(); } },
  render: function (keepScroll) {
    var s = App.stack[App.stack.length - 1], root = document.getElementById('app');
    var main = document.getElementById('main'), scroll = keepScroll && main ? main.scrollTop : 0;
    document.documentElement.dir = L.rtl() ? 'rtl' : 'ltr';
    document.documentElement.lang = L.english ? 'en' : 'ar';
    document.title = L.T('سجنى', 'Sijna');
    root.innerHTML = '';
    var t = s.title ? s.title() : null;
    if (t != null) {
      var bar = Ui.el('div', 'topbar');
      if (App.stack.length > 1) bar.appendChild(Ui.button(L.rtl() ? '→' : '←', false, function () { history.back(); }));
      bar.lastChild && (bar.lastChild.className = 'btn back');
      bar.appendChild(Ui.el('div', 'ttl', t));
      var lang = Ui.button(L.english ? 'عربي' : 'EN', false, App.toggleLanguage);
      lang.className = 'btn lang';
      bar.appendChild(lang);
      root.appendChild(bar);
    }
    main = Ui.el('div', 'main'); main.id = 'main';
    root.appendChild(main);
    App.content = s.build();
    main.appendChild(App.content);
    main.scrollTop = scroll;
  },
  /** AR / EN on every screen, live: the screen is rebuilt in the other language and every typed value is put back */
  toggleLanguage: function () {
    var st = App.content ? Ui.capture(App.content) : null;
    L.set(!L.english);
    App.render(true);
    if (st && App.content) Ui.restore(App.content, st);
  },
  /** opens directly as the built-in "User" while no other active user exists; otherwise the sign-in screen */
  startSession: function () {
    Session.user = null;
    return Session.autoLogin().then(function (ok) { App.show(ok ? new MenuScreen() : new LoginScreen(), true); return Db.flush(); });
  },
  showDoc: function (doc) { Preview.show(doc); }
};
window.addEventListener('popstate', function () {
  if (Preview.current && document.querySelector('.preview')) { Preview.current.close(); try { history.pushState({}, ''); } catch (e) { } return; }
  if (App.stack.length > 1) { App.stack.pop(); App.render(); }
  else { try { history.pushState({}, ''); } catch (e) { } }
});

var DEV = 'Anis Ansari', DEV_AR = 'أنيس أنصاري', DEV_MAIL = 'anis.ansari1991@gmail.com';
function lastBackupText() {
  var t = 0; try { t = parseInt(localStorage.getItem('sijna.lastBackup') || '0', 10); } catch (e) { }
  if (!t) return L.T('لم يتم أخذ نسخة احتياطية من هذا المتصفح بعد', 'No backup has been taken from this browser yet');
  var days = Math.floor((Date.now() - t) / 86400000), d = new Date(t);
  return L.T('آخر نسخة احتياطية: ', 'Last backup: ') + d.getFullYear() + '-' + Txt.pad(d.getMonth() + 1, 2) + '-' + Txt.pad(d.getDate(), 2)
    + ' (' + (days === 0 ? L.T('اليوم', 'today') : days + L.T(' يوم', ' day(s) ago')) + ')';
}
function backupDays() { var t = 0; try { t = parseInt(localStorage.getItem('sijna.lastBackup') || '0', 10); } catch (e) { } return t ? Math.floor((Date.now() - t) / 86400000) : 9999; }

// ====================================================================== login
function LoginScreen() { }
LoginScreen.prototype.title = function () { return null; };
LoginScreen.prototype.build = function () {
  var l = Ui.page(); l.className += ' center';
  var logo = Ui.el('img', 'logo'); logo.src = branchLogoUrl(); logo.alt = '';
  l.appendChild(logo);
  l.appendChild(Ui.el('div', 'apptitle', L.T('سجنى', 'Sijna')));
  l.appendChild(Ui.el('div', 'subtitle', L.T('الأمن العام - نظام وحدة تصوير السجناء', 'Public Security - Prisoner Photography System')));
  l.appendChild(Ui.section(L.T('تسجيل الدخول', 'Sign in')));
  var code = Ui.edit('', true, false), pass = Ui.password();
  l.appendChild(Ui.field(L.T('اسم المستخدم', 'User name'), code));
  l.appendChild(Ui.field(L.T('كلمة المرور', 'Password'), pass));
  function go() {
    var c = code.value, p = pass.value;
    Ui.busy(L.T('جاري التحقق...', 'Checking...'), function () { return Session.login(c, p).then(function (e) { return Db.flush().then(function () { return e; }); }); }, function (err) {
      if (err) { Ui.msg(err); pass.value = ''; return; }
      App.show(new MenuScreen(), true);
    });
  }
  Ui.on(pass, 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  l.appendChild(Ui.button(L.T('دخول', 'Sign in'), true, go));
  l.appendChild(Ui.button(L.english ? 'عربي' : 'English', false, App.toggleLanguage));
  l.appendChild(Ui.el('div', 'notice', L.T('للموظفين الحكوميين المخولين فقط\nيُحظر الدخول غير المصرح به أو الاستخدام الشخصي.', 'AUTHORIZED GOVERNMENT PERSONNEL ONLY\nUNAUTHORIZED ACCESS OR PERSONAL USE IS PROHIBITED.')));
  l.appendChild(Ui.el('div', 'credit', L.T('برمجة وتطوير: أنيس أنصاري', 'Developed by: Anis Ansari') + '\n' + L.T('الإصدار ', 'Version ') + APP_VERSION + ' (Web)'));
  return l;
};

// ====================================================================== main menu
function MenuScreen() { }
MenuScreen.prototype.title = function () { return L.T('سجنى - القائمة الرئيسية', 'Sijna - Main menu'); };
MenuScreen.prototype.build = function () {
  var l = Ui.page(), u = Session.user, open = Session.yearOpen(Session.year);
  l.appendChild(Ui.el('div', 'infobox', L.T('المستخدم الحالي : ', 'Current user: ') + Session.userName() + '\n'
    + L.T('مستوى المستخدم : ', 'User level: ') + Session.levelName(u.type) + '\n'
    + L.T('السنة : ', 'Year: ') + Session.year + '  (' + (open ? L.T('مفتوحة', 'open') : L.T('مغلقة', 'closed')) + ')   ' + Hijri.todayText() + L.T(' هـ', ' AH')));
  // backup reminder (web only): the data lives in this browser only
  var rem = Ui.el('div', 'reminder' + (backupDays() > 7 ? ' warn' : ''));
  rem.appendChild(Ui.el('div', 'rtitle', L.T('⚠ تذكير: خذ نسخة احتياطية ‎.sijnabak‎ بانتظام', '⚠ Reminder: take a .sijnabak backup regularly')));
  rem.appendChild(Ui.el('div', 'rtext', L.T('البيانات محفوظة في هذا المتصفح على هذا الجهاز فقط. حذف بيانات الموقع / سجل التصفح أو حذف التطبيق من الشاشة الرئيسية يحذف كل السجلات والصور نهائياً.',
    'The data is kept only in this browser on this device. Clearing the site data / browsing history or removing the app from the home screen deletes every record and photo permanently.')));
  var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (ios && !standalone) rem.appendChild(Ui.el('div', 'rtext b', L.T('آيفون: استخدم البرنامج من أيقونته في الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية). متصفح سفاري يحذف بيانات المواقع غير المستخدمة لمدة 7 أيام. ملاحظة: بيانات الأيقونة منفصلة عن بيانات سفاري.',
    'iPhone: use the app from its Home Screen icon (Share → Add to Home Screen). Safari deletes the data of websites not used for 7 days. Note: the icon keeps its data separately from Safari.')));
  rem.appendChild(Ui.el('div', 'rtext b', lastBackupText()));
  if (Session.canBackupDb()) rem.appendChild(Ui.button(L.T('إنشاء نسخة احتياطية الآن', 'Create a backup now'), false, function () { BackupScreen.doBackup(); }));
  l.appendChild(rem);
  l.appendChild(Ui.button(L.T('ادخال سجل جديد', 'New prisoner record'), true, newRecord));
  l.appendChild(Ui.button(L.T('ادارة السجلات', 'Records management'), true, function () { App.show(new RecordsScreen(false, false)); }));
  l.appendChild(Ui.button(L.T('طباعة متعددة لصور السجناء', 'Multiple photo print'), true, function () { App.show(new MultiPrintScreen()); }));
  l.appendChild(Ui.button(L.T('التقارير', 'Reports'), true, function () { App.show(new ReportsScreen()); }));
  l.appendChild(Ui.button(L.T('الإحصائيات', 'Statistics'), true, function () { App.show(new StatsScreen()); }));
  l.appendChild(Ui.button(L.T('الإعدادات', 'Settings'), false, function () { App.show(new SettingsScreen()); }));
  if (!u.isTech()) l.appendChild(Ui.button(L.T('دخول مدير النظام', 'Admin login'), false, adminLoginDialog));
  l.appendChild(Ui.button(L.T('حول نظام سجنى', 'About Sijna'), false, function () { App.show(new AboutScreen()); }));
  l.appendChild(Ui.button(L.T('إخلاء المسؤولية والإشعار القانوني', 'Legal Disclaimer'), false, function () { App.show(new LegalScreen()); }));
  l.appendChild(Ui.button(L.english ? 'عربي' : 'English', false, App.toggleLanguage));
  l.appendChild(Ui.button(L.T('تسجيل الخروج', 'Log out'), false, function () { Db.audit('LOGOUT', 'web'); App.startSession(); }));
  l.appendChild(Ui.el('div', 'credit', L.T('برمجة وتطوير: أنيس أنصاري', 'Developed by: Anis Ansari')));
  return l;
};

// ====================================================================== about / legal
function ownership(arabic) {
  var v = Db.getSetting(arabic ? 'OwnershipNotice.ar' : 'OwnershipNotice.en', '');
  if (Txt.empty(v)) v = arabic ? 'يتم تحديده وفقاً للاتفاقية المعتمدة والتفويض الصادر من الجهة المختصة.' : 'Must be configured according to the applicable departmental agreement and authorization.';
  return v;
}
function AboutScreen() { }
AboutScreen.prototype.title = function () { return L.T('حول نظام سجنى', 'About Sijna'); };
AboutScreen.prototype.build = function () {
  var l = Ui.page(), ar = !L.english;
  function row(k, v) { l.appendChild(Ui.el('div', 'akey', k + ':')); l.appendChild(Ui.el('div', 'aval', v)); }
  var head = Ui.el('div', 'ahead'), logo = Ui.el('img', 'alogo');
  logo.src = branchLogoUrl(); head.appendChild(logo);
  var nAr = 'سجنى 2.0 – نظام تصوير السجناء', nEn = 'Sijna 2.0 – Prisoner Photography System';
  head.appendChild(Ui.el('div', 'aname', (ar ? nAr : nEn) + '\n' + (ar ? nEn : nAr)));
  l.appendChild(head);
  var b = Branch.get(), dept = !Txt.empty(b.areaName) ? b.areaName : b.departmentName;
  l.appendChild(Ui.section(L.T('معلومات البرنامج', 'Software information')));
  row(L.T('اسم البرنامج', 'Software name'), ar ? nAr : nEn);
  row(L.T('الإصدار', 'Version'), '2.0   (' + L.T('سجنى ويب ', 'Sijna Web ') + APP_VERSION + L.T(' — مطابق لسجنى للجوال ', ' — same functions as Sijna Mobile ') + MOBILE_REF + ')');
  row(L.T('الغرض من البرنامج', 'Application purpose'), L.T('تصوير السجناء وإدارة السجلات والتوثيق الجنائي وإعداد التقارير الرسمية.', 'Prisoner Photography, Records Management, Forensic Documentation and Official Report Generation.'));
  if (!Txt.empty(dept)) row(L.T('الجهة', 'Department'), dept.trim());
  row(L.T('سنة حقوق النشر', 'Copyright year'), '2026');
  row(L.T('تطوير', 'Developer credit'), L.T('تطوير: ' + DEV_AR, 'Developed by ' + DEV));
  l.appendChild(Ui.section(L.T('معلومات المطور', 'Developer Information')));
  row(L.T('تطوير', 'Developed by'), L.T(DEV_AR + '  (' + DEV + ')', DEV));
  row(L.T('البريد الإلكتروني', 'E-mail'), DEV_MAIL);
  row(L.T('الدور', 'Role'), L.T('مطور برمجيات', 'Software Developer'));
  row(L.T('التطبيق', 'Application'), L.T('سجنى 2.0', 'Sijna 2.0'));
  row(L.T('الغرض', 'Purpose'), L.T('نظام تصوير السجناء والتوثيق الجنائي.', 'Prisoner Photography and Forensic Documentation System.'));
  l.appendChild(Ui.section(L.T('التخزين في هذا الجهاز', 'Storage on this device')));
  var st = Ui.el('div', 'aval', '...');
  l.appendChild(st);
  Promise.all([Store.estimate(), navigator.storage && navigator.storage.persisted ? navigator.storage.persisted().catch(function () { return null; }) : Promise.resolve(null)]).then(function (r) {
    var e = r[0], txt = L.T('محرك قاعدة البيانات: ', 'Database engine: ') + 'SQLite (' + Db.engineNote + ')';
    if (e && e.usage != null) txt += '\n' + L.T('المساحة المستخدمة: ', 'Used: ') + (e.usage / 1048576).toFixed(1) + ' MB' + (e.quota ? ' / ' + (e.quota / 1048576).toFixed(0) + ' MB' : '');
    txt += '\n' + L.T('تخزين دائم: ', 'Persistent storage: ') + (r[1] === true ? L.T('نعم', 'yes') : (r[1] === false ? L.T('لا (قد يحذف المتصفح البيانات عند امتلاء الجهاز)', 'no (the browser may delete the data when the device is full)') : L.T('غير معروف', 'unknown')));
    txt += '\n' + L.T('التقويم الهجري: أم القرى (جدول رسمي 1318-1500 هـ)', 'Hijri calendar: Umm al-Qura (official table 1318-1500 AH)');
    st.textContent = txt;
  });
  l.appendChild(Ui.el('div', 'notice', L.T('للاستخدام الرسمي الحكومي من قبل الموظفين المخولين فقط.', 'For authorized government official use only.')));
  l.appendChild(Ui.button(L.T('إخلاء المسؤولية والإشعار القانوني', 'Legal Disclaimer'), false, function () { App.show(new LegalScreen()); }));
  return l;
};
function legalText(arabic) {
  if (!arabic) return [
    ['T', 'SIJNA 2.0'], ['T', 'LEGAL DISCLAIMER & RESTRICTED USE POLICY'], ['S', 'RESTRICTED – FOR AUTHORIZED GOVERNMENT OFFICIAL USE ONLY'],
    ['P', 'Sijna 2.0 – Prisoner Photography System is developed for official government departmental use, including prisoner photography, prisoner record management, forensic documentation and preparation of official reports.'],
    ['H', '1. AUTHORIZED USE'], ['P', 'This software is intended exclusively for authorized personnel of the designated government department and other government authorities specifically authorized to use the system.'],
    ['H', '2. NO PERSONAL OR UNAUTHORIZED USE'], ['P', 'Personal, private, recreational, unauthorized commercial or any other non-official use of this software is strictly prohibited.'],
    ['H', '3. ACCESS CONTROL'], ['P', 'Only personnel granted appropriate authorization by the competent department may access and operate this application.'],
    ['P', 'Users must not share their login credentials or allow unauthorized persons to access the system.'],
    ['H', '4. CONFIDENTIALITY AND DATA PROTECTION'], ['P', 'All prisoner photographs, personal information, identification details, records, documents and reports stored or processed through this application must be treated as confidential.'],
    ['P', 'Users must comply with applicable government regulations, departmental policies and data protection requirements.'],
    ['H', '5. ACCURACY AND VERIFICATION'], ['P', 'The authorized user and concerned department are responsible for verifying the accuracy, authenticity and completeness of information entered into the system and generated reports.'],
    ['H', '6. PURPOSE AND LIMITATIONS'], ['P', 'This application is a documentation, photography and record-management tool.'],
    ['P', 'The information and reports generated by this application do not independently establish criminal guilt, legal liability or judicial findings.'],
    ['P', 'All information must be reviewed and verified by competent authorized personnel.'],
    ['H', '7. UNAUTHORIZED COPYING AND DISTRIBUTION'], ['P', 'Unauthorized copying, modification, redistribution, disclosure or commercial exploitation of this software is prohibited.'],
    ['H', '8. DEVELOPER AND DEPARTMENTAL RESPONSIBILITY'], ['P', 'The developer credit identifies the software developer only. It does not grant access to government records or establish ownership of departmental data.'],
    ['P', "The handling, authorization and use of official records remain subject to the competent department's rules and applicable laws."],
    ['H', 'IMPORTANT NOTICE'], ['P', 'By accessing and using this application, the user acknowledges the restricted official-use nature of the system and agrees to comply with applicable laws, regulations and departmental policies.'],
    ['B', 'Developed By: ' + DEV], ['B', 'Software: Sijna 2.0'], ['B', 'Copyright / Ownership Notice: ' + ownership(false)]];
  return [
    ['T', 'نظام سجنى 2.0'], ['T', 'إخلاء المسؤولية والإشعار القانوني وسياسة الاستخدام المقيد'], ['S', 'مقيد – للاستخدام الرسمي الحكومي من قبل الموظفين المخولين فقط'],
    ['P', 'تم تطوير نظام سجنى 2.0 – نظام تصوير السجناء للاستخدام الرسمي داخل الجهة الحكومية المختصة، بما يشمل تصوير السجناء وإدارة سجلاتهم والتوثيق الجنائي وإعداد التقارير الرسمية.'],
    ['H', '1. الاستخدام المصرح به'], ['P', 'يخصص هذا البرنامج حصرياً للموظفين المخولين من قبل الجهة الحكومية المختصة والجهات الحكومية الأخرى التي تحصل على تصريح رسمي باستخدام النظام.'],
    ['H', '2. منع الاستخدام الشخصي أو غير المصرح به'], ['P', 'يُحظر منعاً باتاً استخدام هذا البرنامج لأغراض شخصية أو خاصة أو ترفيهية أو تجارية غير مصرح بها أو لأي غرض غير رسمي.'],
    ['H', '3. التحكم في صلاحيات الوصول'], ['P', 'يقتصر الدخول إلى هذا البرنامج وتشغيله على الموظفين الذين حصلوا على الصلاحيات اللازمة من الجهة المختصة.'],
    ['P', 'يُمنع مشاركة بيانات تسجيل الدخول أو السماح للأشخاص غير المخولين باستخدام النظام.'],
    ['H', '4. السرية وحماية البيانات'], ['P', 'يجب التعامل مع جميع صور السجناء وبياناتهم الشخصية ومعلومات هويتهم وسجلاتهم ومستنداتهم وتقاريرهم المحفوظة أو المعالجة من خلال هذا البرنامج باعتبارها معلومات سرية.'],
    ['P', 'يجب على المستخدمين الالتزام بالأنظمة الحكومية المعمول بها وسياسات الجهة المختصة ومتطلبات حماية البيانات.'],
    ['H', '5. دقة المعلومات والتحقق منها'], ['P', 'يتحمل المستخدم المخول والجهة المختصة مسؤولية التحقق من دقة وصحة واكتمال المعلومات المدخلة في النظام والتقارير الصادرة عنه.'],
    ['H', '6. الغرض من البرنامج وحدود استخدامه'], ['P', 'يعد هذا البرنامج أداة للتوثيق والتصوير وإدارة السجلات.'],
    ['P', 'لا تُعد المعلومات أو التقارير الصادرة عن هذا البرنامج، بمفردها، دليلاً مستقلاً على الإدانة الجنائية أو المسؤولية القانونية أو الأحكام القضائية.'],
    ['P', 'يجب مراجعة جميع المعلومات والتحقق منها من قبل الموظفين المختصين والمخولين.'],
    ['H', '7. منع النسخ والتوزيع غير المصرح به'], ['P', 'يُحظر نسخ هذا البرنامج أو تعديله أو إعادة توزيعه أو الإفصاح عنه أو استغلاله تجارياً دون تصريح مناسب.'],
    ['H', '8. مسؤولية المطور والجهة الحكومية'], ['P', 'تشير بيانات المطور إلى هوية مطور البرنامج فقط، ولا تمنحه أي صلاحية للوصول إلى السجلات الحكومية أو ملكية بيانات الجهة المختصة.'],
    ['P', 'تخضع إدارة السجلات الرسمية والتصريح باستخدامها للأنظمة والتعليمات المعتمدة لدى الجهة المختصة والأنظمة المعمول بها.'],
    ['H', 'إشعار هام'], ['P', 'يُقر المستخدم عند الدخول إلى هذا البرنامج واستخدامه بطبيعته المخصصة للاستخدام الرسمي المقيد، ويلتزم بالتقيد بالأنظمة واللوائح وسياسات الجهة المختصة.'],
    ['B', 'تطوير: ' + DEV_AR], ['B', 'البرنامج: سجنى 2.0'], ['B', 'إشعار حقوق الملكية: ' + ownership(true)]];
}
function LegalScreen() { this.arabic = !L.english; }
LegalScreen.prototype.title = function () { return L.T('إخلاء المسؤولية والإشعار القانوني', 'Legal Disclaimer'); };
LegalScreen.prototype.build = function () {
  var self = this, l = Ui.page();
  l.className += ' white';
  l.dir = this.arabic ? 'rtl' : 'ltr';
  l.appendChild(Ui.button(this.arabic ? 'English' : 'العربية', false, function () { self.arabic = !self.arabic; App.render(); }));
  legalText(this.arabic).forEach(function (ln) { l.appendChild(Ui.el('div', 'lg lg' + ln[0], ln[1])); });
  if (Session.isAdmin()) l.appendChild(Ui.button(L.T('تعديل إشعار الملكية', 'Edit ownership notice'), false, function () {
    Ui.input(L.T('إشعار حقوق الملكية (عربي) - اتركه فارغاً للنص الافتراضي', 'Ownership notice (Arabic) - leave empty for the default text'), Db.getSetting('OwnershipNotice.ar', ''), false, function (ar) {
      Db.setSetting('OwnershipNotice.ar', ar.trim());
      Ui.input(L.T('إشعار حقوق الملكية (إنجليزي) - اتركه فارغاً للنص الافتراضي', 'Ownership notice (English) - leave empty for the default text'), Db.getSetting('OwnershipNotice.en', ''), true, function (en) {
        Db.setSetting('OwnershipNotice.en', en.trim()); Db.audit('OWNERSHIP_NOTICE', null); App.render();
      });
    });
  }));
  return l;
};

// ====================================================================== linked Hijri / Gregorian date pair
function DatePair(hv, gv) {
  var self = this;
  this.h = Ui.edit(hv, true, true); this.g = Ui.edit(Hijri.gregorianDisplay(gv), true, true);
  this.h.placeholder = '1447/01/15'; this.g.placeholder = 'dd/mm/yyyy';
  this.busy = false;
  Ui.on(this.h, 'blur', function () { self.sync(true); });
  Ui.on(this.g, 'blur', function () { self.sync(false); });
  Ui.on(this.h, 'input', function () { if (Txt.digits(self.h.value).replace(/[^0-9]/g, '').length === 8) self.sync(true); });
  Ui.on(this.g, 'input', function () { if (Txt.digits(self.g.value).replace(/[^0-9]/g, '').length === 8) self.sync(false); });
}
DatePair.prototype.sync = function (fromHijri) {
  if (this.busy) return;
  this.busy = true;
  try {
    var s;
    if (fromHijri) {
      s = this.h.value.trim(); if (!s) return;
      var gg = Hijri.hijriToGregorianText(s);
      this.h.classList.toggle('bad', gg.length === 0);
      if (gg.length) { this.g.value = Hijri.gregorianDisplay(gg); this.g.classList.remove('bad'); }
    } else {
      s = this.g.value.trim(); if (!s) return;
      var hh = Hijri.gregorianToHijriText(s);
      this.g.classList.toggle('bad', hh.length === 0);
      if (hh.length) { this.h.value = hh; this.h.classList.remove('bad'); }
    }
  } finally { this.busy = false; }
};
DatePair.prototype.emptyH = function () { return this.h.value.trim().length === 0; };
DatePair.prototype.emptyG = function () { return this.g.value.trim().length === 0; };
DatePair.prototype.hijri = function () { return this.emptyH() ? '' : Hijri.normalize(this.h.value); };
DatePair.prototype.greg = function () { if (this.emptyG()) return this.hijri().length === 0 ? '' : Hijri.hijriToGregorianText(this.hijri()); return Hijri.gregorianText(this.g.value); };
DatePair.prototype.valid = function () { return (this.emptyH() || this.hijri().length > 0) && (this.emptyG() || this.greg().length > 0); };
DatePair.prototype.clear = function () { this.h.value = ''; this.g.value = ''; };
DatePair.prototype.disable = function () { this.h.disabled = true; this.g.disabled = true; if (this.cal) this.cal.style.display = 'none'; };
DatePair.prototype.view = function (labelH, labelG) {
  var self = this, row = Ui.el('div', 'daterow');
  row.appendChild(Ui.field(labelH, this.h)); row.appendChild(Ui.field(labelG, this.g));
  var cal = Ui.el('label', 'cal'), di = Ui.el('input');
  cal.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="#102e5c" stroke-width="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke="#102e5c" stroke-width="2"/><rect x="7" y="13" width="4" height="4" fill="#102e5c"/></svg>';
  di.type = 'date'; di.className = 'calinput'; di.tabIndex = -1;
  Ui.on(cal, 'click', function () {
    var cur = Hijri.parseGregorian(self.greg());
    di.value = cur ? Txt.pad(cur[0], 4) + '-' + Txt.pad(cur[1], 2) + '-' + Txt.pad(cur[2], 2) : '';
    if (di.showPicker) { try { di.showPicker(); } catch (e) { } }
  });
  Ui.on(di, 'change', function () {
    var g = Hijri.parseGregorian(di.value);
    if (g) { self.g.value = Txt.pad(g[2], 2) + '/' + Txt.pad(g[1], 2) + '/' + g[0]; self.sync(false); }
  });
  cal.appendChild(di);
  this.cal = cal;
  row.appendChild(cal);
  return row;
};

// ====================================================================== prisoner record (add / edit)
function newRecord() {
  if (!Session.yearExists(Session.year)) { Ui.msg(L.T('لا يمكن الحصول علي السنة الافتراضية بقاعدة البيانات.....', 'The default year is not in the database.')); return; }
  if (!Session.yearOpen(Session.year)) { Ui.msg(L.T('السنة الحالية مغلقة ....لايمكن اضافة سجين جديد', 'The current year is closed - a new prisoner cannot be added.')); return; }
  App.show(new PrisonerForm(null));
}
var NUM_COLS = { pri_id_print: 1, doc_id: 1, pri_psaaport: 1, work_tel: 1, pri_leght: 1, weigh: 1, tel: 1, mobil: 1, grant_tel: 1, grant_mob: 1, grant_id: 1, car_motor_id: 1, car_doc: 1 };
function PrisonerForm(p0) {
  this.isNew = p0 == null;
  this.p = p0 || new Prisoner();
  if (this.isNew) {
    this.p.setYear(Session.year); this.p.set('nat_code', 'سعودي');
    this.p.set('pri_id_print', String(Prisoner.nextPriId(Session.year))); this.p.set('six', 'M');
  }
  this.front = null; this.side = null; this.frontOrig = null; this.sideOrig = null;   // new photos (canvases)
  this.f = {}; this.d = {}; this.open = { arrest: 1, personal: 1 }; this.built = false; this.readOnly = false;
}
PrisonerForm.prototype.title = function () {
  return this.isNew ? L.T('اضافة سجين جديد', 'New prisoner') : L.T('تعديل بيانات سجين', 'Edit prisoner data') + (this.readOnly ? L.T(' (عرض فقط)', ' (view only)') : '');
};
PrisonerForm.prototype.store = function () {
  var p = this.p, self = this;
  Object.keys(this.f).forEach(function (col) { var v = self.f[col].value.trim(); if (NUM_COLS[col]) v = Txt.digits(v); p.set(col, v); });
  Object.keys(this.d).forEach(function (k) { var c = k.split('|'); p.set(c[0], self.d[k].hijri()); p.set(c[1], self.d[k].greg()); });
  if (this.female) p.set('six', this.female._box.checked ? 'F' : 'M');
};
PrisonerForm.prototype.build = function () {
  var self = this, p = this.p;
  if (this.built) this.store();
  this.built = true;
  this.f = {}; this.d = {};
  if (!this.isNew) {
    var closed = !Session.yearOpen(p.year());
    this.readOnly = !Session.canModify() || (closed && !Session.user.isTech());
  }
  var l = Ui.page();
  l.appendChild(Ui.el('div', 'serial', L.T('السنة ', 'Year ') + p.year() + (this.isNew ? '' : '  -  ' + L.T('تسلسل ', 'Serial ') + p.priId())));
  var photos = Ui.el('div', 'photos');
  photos.appendChild(this.photoBox(true)); photos.appendChild(this.photoBox(false));
  l.appendChild(photos);
  function tb(col, num) { var e = Ui.edit(p.get(col), num, num); self.f[col] = e; return e; }
  function multi(col) { var e = Ui.multi(p.get(col)); self.f[col] = e; return e; }
  function cb(col, lk) { var e = Ui.combo(p.get(col), Db.names(lk)); self.f[col] = e; return e; }
  function dp(colH, colG) { var x = new DatePair(p.get(colH), p.get(colG)); self.d[colH + '|' + colG] = x; return x; }
  function group(key, title) {
    var open = !!self.open[key], head = Ui.el('div', 'section clickable', (open ? '▾  ' : '▸  ') + title), body = Ui.el('div', 'gbody');
    body.style.display = open ? '' : 'none';
    Ui.on(head, 'click', function () {
      var now = body.style.display === 'none';
      body.style.display = now ? '' : 'none';
      if (now) self.open[key] = 1; else delete self.open[key];
      head.textContent = (now ? '▾  ' : '▸  ') + title;
    });
    l.appendChild(head); l.appendChild(body);
    return body;
  }
  function add(g, label, v) { g.appendChild(Ui.field(label, v)); }
  var g = group('arrest', L.T('بيانات الاعتقال', 'Arrest data'));
  add(g, L.T('رقم السجين', 'Prisoner no.'), tb('pri_id_print', true));
  add(g, L.T('رقم القضية', 'Case no.'), tb('pri_code', false));
  g.appendChild(dp('date_h', 'date_g').view(L.T('التاريخ هـ', 'Date (Hijri)'), L.T('الموافق', 'Gregorian')));
  add(g, L.T('المحقق', 'Investigator'), tb('cartian', false));
  add(g, L.T('التهمة', 'Charge'), cb('sudi_desc', Db.CHARGE));
  add(g, L.T('جهة القبض', 'Arrested by'), cb('sid_code', Db.ARREST));

  g = group('personal', L.T('بيانات شخصية', 'Personal data'));
  add(g, L.T('الاسم الاول', 'First name'), tb('pri_name_1', false));
  add(g, L.T('اسم الاب', 'Father name'), tb('pri_name_2', false));
  add(g, L.T('اسم الجد', 'Grandfather name'), tb('pri_name_3', false));
  add(g, L.T('اسم العائلة', 'Family name'), tb('pri_name_4', false));
  var nat = cb('nat_code', Db.NATION);
  add(g, L.T('الجنسية', 'Nationality'), nat);
  var docField = Ui.field('', tb('doc_id', true));
  this.docLabel = docField._label;
  g.appendChild(docField);
  Ui.on(nat, 'input', function () { self.updateDocLabel(); });
  Ui.on(nat, 'change', function () { self.updateDocLabel(); });
  this.updateDocLabel();
  g.appendChild(dp('doc_date', 'doc_date_g').view(L.T('تاريخ صدورها هـ', 'Issue date (Hijri)'), L.T('الموافق', 'Gregorian')));
  add(g, L.T('جهة الاصدار', 'Issue place'), tb('doc_place', false));
  add(g, L.T('رقم الجواز', 'Passport no.'), tb('pri_psaaport', true));
  add(g, L.T('مكان الميلاد', 'Birth place'), tb('chirst_place', false));
  g.appendChild(dp('chirset_date', 'hirset_date_g').view(L.T('تاريخ الميلاد هـ', 'Birth date (Hijri)'), L.T('الموافق', 'Gregorian')));
  var sex = Ui.el('div', 'radios'), rn = 'sex' + Date.now();
  this.male = Ui.radio(rn, L.T('ذكر', 'Male'), p.get('six') !== 'F'); this.female = Ui.radio(rn, L.T('انثي', 'Female'), p.get('six') === 'F');
  sex.appendChild(this.male); sex.appendChild(this.female);
  add(g, L.T('الجنس', 'Sex'), sex);
  add(g, L.T('الوظيفة', 'Job'), cb('jop_code', Db.JOB));
  add(g, L.T('تليفون', 'Telephone'), tb('work_tel', true));
  add(g, L.T('الطول', 'Height (cm)'), tb('pri_leght', true));
  add(g, L.T('الوزن', 'Weight'), tb('weigh', true));
  add(g, L.T('لون الشعر', 'Hair colour'), cb('hier_code', Db.HAIR));
  add(g, L.T('لون العين', 'Eye colour'), cb('eye_code', Db.EYE));
  add(g, L.T('نظارات', 'Glasses'), tb('pri_eye_galss', false));

  g = group('address', L.T('بيانات العنوان', 'Address'));
  add(g, L.T('العنوان', 'Address'), multi('pri_adres'));
  add(g, L.T('المنطقة', 'Region'), tb('pri_area', false));
  add(g, L.T('المدينة', 'City'), cb('city_code', Db.CITY));
  add(g, L.T('تليفون', 'Telephone'), tb('tel', true));
  add(g, L.T('جوال', 'Mobile'), tb('mobil', true));

  g = group('relative', L.T('بيانات القريب', 'Relative'));
  add(g, L.T('الاسم بالكامل', 'Full name'), tb('grant_name', false));
  add(g, L.T('صلة القرابة', 'Relationship'), tb('grant_conn', false));
  add(g, L.T('الوظيفة', 'Job'), tb('grant_jop', false));
  add(g, L.T('تليفون', 'Telephone'), tb('grant_tel', true));
  add(g, L.T('جوال', 'Mobile'), tb('grant_mob', true));
  add(g, L.T('رقم الهوية', 'ID number'), tb('grant_id', true));
  add(g, L.T('العنوان', 'Address'), tb('grant_adrs', false));

  g = group('vehicle', L.T('بيانات المركبة', 'Vehicle'));
  add(g, L.T('الوصف', 'Description'), tb('car_dec', false));
  add(g, L.T('رقم اللوحة', 'Plate no.'), tb('car_id', false));
  add(g, L.T('رقم المحرك', 'Engine no.'), tb('car_motor_id', true));
  add(g, L.T('رقم الاستمارة', 'Registration no.'), tb('car_doc', true));
  add(g, L.T('الموديل', 'Model'), tb('car_model', false));
  add(g, L.T('اللون', 'Colour'), tb('car_color', false));
  add(g, L.T('ملاحظات', 'Remarks'), tb('car_remask', false));

  g = group('notes', L.T('ملاحظات خطاب التعميم', 'Circular-letter notes'));
  add(g, L.T('ملاحظات', 'Notes'), multi('letter_notes'));

  if (this.readOnly) {
    Object.keys(this.f).forEach(function (k) { self.f[k].disabled = true; });
    Object.keys(this.d).forEach(function (k) { self.d[k].disable(); });
    this.male._box.disabled = true; this.female._box.disabled = true;
  }
  l.appendChild(Ui.el('div', 'spacer'));
  if (!this.readOnly) l.appendChild(Ui.button(L.T('حفظ', 'Save'), true, function () { self.save(); }));
  if (!this.isNew) {
    l.appendChild(Ui.row(
      Ui.button(L.T('صور للطباعة', 'Print photos'), false, function () { self.store(); App.showDoc(Reports.photoCard(self.p)); }),
      Ui.button(L.T('تفاصيل', 'Details'), false, function () { self.store(); App.showDoc(Reports.details([self.p])); })));
    l.appendChild(Ui.button(L.T('طباعة بطاقة بريدية', 'Postcard print'), false, function () { self.postcard(); }));
    l.appendChild(Ui.row(
      Ui.button(L.T('خطاب تعميم', 'Circular letter'), false, function () { self.store(); printLetter(self.p); }),
      Ui.button(L.T('حذف', 'Delete'), false, function () { self.del(); })));
    l.appendChild(Ui.button(L.T('ادخال سجل جديد', 'New prisoner record'), false, function () { App.stack.pop(); newRecord(); }));
  }
  return l;
};
PrisonerForm.prototype.postcard = function () {
  if (this.isNew || this.p.id === 0 || this.frontOrig || this.sideOrig) { Ui.msg(L.T('يجب حفظ السجل أولاً ثم طباعة البطاقة البريدية', 'Save the record first, then print the postcard')); return; }
  var saved = Prisoner.load(this.p.id);
  if (!saved) { Ui.msg(L.T('يجب حفظ السجل أولاً ثم طباعة البطاقة البريدية', 'Save the record first, then print the postcard')); return; }
  App.showDoc(Reports.singlePostcard(saved));
};
PrisonerForm.prototype.photoBox = function (isFront) {
  var self = this, b = Ui.el('div', 'pbox');
  b.appendChild(Ui.el('div', 'ptitle', isFront ? L.T('الصورة الامامية', 'Front photo') : L.T('الصورة الجانبية', 'Side photo')));
  var frame = Ui.el('div', 'pframe'), cv = isFront ? this.front : this.side;
  if (cv) { cv.className = 'pimg'; frame.appendChild(cv); }
  else if (!this.isNew) {
    Photos.finalUrl(this.p, isFront).then(function (u) { if (u && !(isFront ? self.front : self.side)) { var im = Ui.el('img', 'pimg'); im.src = u; frame.appendChild(im); } });
  }
  b.appendChild(frame);
  if (!this.readOnly) {
    Ui.on(frame, 'click', function () { self.editPhoto(isFront); });
    function done(fin, orig) { self.setPhoto(isFront, fin, orig); }
    b.appendChild(Ui.button(L.T('الكاميرا', 'Camera'), true, function () { acquirePhoto(IS_TOUCH || !LiveCam.available() ? 'camera' : 'live', done); }));
    b.appendChild(Ui.button(L.T('من المعرض', 'Gallery'), false, function () { acquirePhoto('file', done); }));
    if (IS_TOUCH && LiveCam.available()) b.appendChild(Ui.button(L.T('كاميرا مباشرة', 'Live camera'), false, function () { acquirePhoto('live', done); }));
  }
  if (isFront) this.frontFrame = frame; else this.sideFrame = frame;
  return b;
};
PrisonerForm.prototype.setPhoto = function (isFront, fin, orig) {
  if (isFront) { this.front = fin; this.frontOrig = orig; } else { this.side = fin; this.sideOrig = orig; }
  var frame = isFront ? this.frontFrame : this.sideFrame;
  frame.innerHTML = ''; fin.className = 'pimg'; frame.appendChild(fin);
};
PrisonerForm.prototype.editPhoto = function (isFront) {
  var self = this, src = isFront ? this.frontOrig : this.sideOrig;
  if (src) { Crop.open(src, function (fin, orig) { self.setPhoto(isFront, fin, orig); }); return; }
  if (this.isNew) { Ui.msg(L.T('يجب  جلب الصور من الكاميرا .....اولا', 'Get the photos first (camera or file).')); return; }
  Ui.busy(L.T('تحميل الصورة...', 'Loading the picture...'), function () { return Photos.loadOriginal(self.p, isFront); }, function (c) {
    if (!c) { Ui.msg(L.T('يجب  جلب الصور من الكاميرا .....اولا', 'Get the photos first (camera or file).')); return; }
    Crop.open(c, function (fin, orig) { self.setPhoto(isFront, fin, orig); });
  });
};
PrisonerForm.prototype.updateDocLabel = function () {
  var nat = this.f.nat_code, saudi = !nat || Txt.norm(nat.value).indexOf(Txt.norm('سعودي')) === 0;
  if (this.docLabel) this.docLabel.textContent = saudi ? L.T('رقم الهوية', 'ID number') : L.T('رقم الاقامة', 'Iqama (residence) no.');
};
PrisonerForm.prototype.save = function () {
  var self = this, p = this.p;
  if (this.isNew && !Session.yearOpen(p.year())) { Ui.msg(L.T('السنة الحالية مغلقة ....لايمكن اضافة سجين جديد', 'The current year is closed - a new prisoner cannot be added.')); return; }
  var hints = [];
  Object.keys(this.d).forEach(function (k) { var x = self.d[k]; if (!x.valid()) { x.clear(); if (hints.indexOf('d') < 0) hints.push('d'); } });
  this.store();
  var num = p.number();
  if (num.length > 0 && Prisoner.numberExists(p.year(), num, p.id)) {
    var n = Math.max(Prisoner.nextPriId(p.year()), Txt.toInt(num, 0) + 1);
    while (Prisoner.numberExists(p.year(), String(n), p.id)) n++;
    var next = String(n);
    Ui.confirm(L.T('رقم السجين ', 'Prisoner number ') + num + L.T(' موجود بنفس السنة.\nهل تريد استخدام الرقم التالي المتاح ', ' already exists in this year.\nUse the next free number ') + next + L.T(' ؟\n(لا = الحفظ بنفس الرقم)', '?\n(No = keep the same number)'),
      function () { self.f.pri_id_print.value = next; p.set('pri_id_print', next); self.doSave(hints); }, function () { self.doSave(hints); });
    return;
  }
  this.doSave(hints);
};
PrisonerForm.prototype.doSave = function (hints) {
  var self = this, p = this.p;
  Ui.busy(L.T('جاري الحفظ...', 'Saving...'), function () {
    if (Txt.empty(p.uid)) p.uid = Prisoner.newUid();
    var w = Promise.resolve();
    if (self.front && self.frontOrig) w = w.then(function () { return Photos.save(p, true, self.front, self.frontOrig); });
    if (self.side && self.sideOrig) w = w.then(function () { return Photos.save(p, false, self.side, self.sideOrig); });
    return w.then(function () {
      [[Db.NATION, 'nat_code'], [Db.CHARGE, 'sudi_desc'], [Db.ARREST, 'sid_code'], [Db.JOB, 'jop_code'], [Db.CITY, 'city_code'], [Db.EYE, 'eye_code'], [Db.HAIR, 'hier_code']]
        .forEach(function (x) { if (Session.canAddDefs()) Db.ensureName(x[0], p.get(x[1])); });
      var wasNew = p.id === 0, changes = wasNew ? '' : self.changedFields();
      p.save();
      Db.audit(wasNew ? 'ADD_PRISONER' : 'EDIT_PRISONER', p.year() + '/' + p.number() + ' ' + p.fullName() + (changes ? ' | ' + changes : ''));
      return Db.flush().then(function () { return wasNew; });
    });
  }, function () {
    var hasF = !!self.front || !Txt.empty(p.get('pic_front')), hasS = !!self.side || !Txt.empty(p.get('pic_aside'));
    self.frontOrig = null; self.sideOrig = null; self.front = null; self.side = null;
    var msg = L.T('عملية الحفظ تمت ....بنجاح', 'Saved successfully.') + L.T('\nرقم السجين: ', '\nPrisoner number: ') + p.number();
    if (hints.indexOf('d') >= 0) msg += '\n' + L.T('تم تجاهل تاريخ غير صحيح', 'An invalid date was left empty');
    if (!hasF || !hasS) msg += '\n' + L.T('ملاحظة: لم يتم إرفاق الصورة الامامية و/أو الجانبية', 'Note: front and/or side photo not attached');
    self.isNew = false; self.built = false;
    self.p = Prisoner.load(p.id);
    Ui.msg(msg, L.T('الحفظ', 'Save'));
    App.render(true);
  });
};
/** 1.2.0 audit: names of the fields that differ from the stored record (labels as shown on the form) */
PrisonerForm.prototype.changedFields = function () {
  var self = this, p = this.p, old = null, out = [];
  try { old = p.id ? Prisoner.load(p.id) : null; } catch (e) { old = null; }
  function labelOf(input, fallback) { var f = input && input.closest ? input.closest('.field') : null, l = f ? f.querySelector('.flabel') : null; return l && l.textContent.trim() ? l.textContent.trim() : fallback; }
  if (old) {
    Object.keys(this.f).forEach(function (col) { if (old.get(col) !== p.get(col)) out.push(labelOf(self.f[col], col)); });
    Object.keys(this.d).forEach(function (k) { var c = k.split('|'); if (old.get(c[0]) !== p.get(c[0]) || old.get(c[1]) !== p.get(c[1])) out.push(labelOf(self.d[k].h, c[0])); });
  }
  if (this.front) out.push(L.T('الصورة الامامية', 'front photo'));
  if (this.side) out.push(L.T('الصورة الجانبية', 'side photo'));
  return out.length ? L.T('الحقول المعدلة: ', 'changed: ') + out.join(L.T('، ', ', ')) : '';
};
PrisonerForm.prototype.del = function () {
  var p = this.p;
  if (!Session.canDelete() || this.readOnly) { Ui.msg(L.T('ليس لديك صلاحية الحذف', 'You do not have the delete permission')); return; }
  Ui.confirm(L.T('هل انت متأكد ....من حذف السجل الحالي', 'Are you sure you want to delete this record?'), function () {
    Prisoner.softDelete(p.id);
    Db.audit('DELETE_PRISONER', p.year() + '/' + p.number() + ' ' + p.fullName());
    Db.flush();
    Ui.msg(L.T('تم حذف السجين  رقم ', 'Deleted prisoner no. ') + p.number(), null, function () { App.back(); });
  });
};
function printLetter(p) {
  Ui.input(L.T('ملاحظات تظهر في خطاب التعميم', 'Notes shown in the circular letter'), p.get('letter_notes'), false, function (notes) { App.showDoc(Reports.letter(p, notes)); });
}

// ====================================================================== records (search / list / picker)
var MULTI = [];
function RecordsScreen(deleted, picker) {
  this.deleted = deleted; this.picker = picker; this.number = ''; this.name = ''; this.charge = ''; this.doc = '';
  this.yearSel = -1; this.natSel = 0; this.more = false; this.data = []; this.picked = {};
}
RecordsScreen.prototype.title = function () {
  return this.deleted ? L.T('استعادة سجين محذوف', 'Restore deleted prisoner') : (this.picker ? L.T('بحث عن سجين', 'Find prisoners') : L.T('ادارة السجلات', 'Records management'));
};
RecordsScreen.prototype.build = function () {
  var self = this, root = Ui.el('div', 'records');
  var top = Ui.el('div', 'rtop');
  var eNum = Ui.edit(this.number, true, true), eName = Ui.edit(this.name, false, false);
  eNum.placeholder = L.T('رقم السجين', 'Prisoner no.'); eName.placeholder = L.T('اسم السجين', 'Name');
  var r1 = Ui.el('div', 'r1'); eNum.className += ' wnum'; r1.appendChild(eNum); r1.appendChild(eName);
  top.appendChild(r1);
  var extra = Ui.el('div', 'extra'), years = [L.T('كل السنوات', 'All years')];
  Session.allYears().forEach(function (y) { years.push(String(y)); });
  if (this.yearSel < 0) this.yearSel = this.deleted ? 0 : Math.max(0, years.indexOf(String(Session.year)));
  var sYear = Ui.spinner(years, this.yearSel), nats = [L.T('كل الجنسيات', 'All nationalities')].concat(Db.names(Db.NATION));
  var sNat = Ui.spinner(nats, this.natSel), eCharge = Ui.edit(this.charge, false, false), eDoc = Ui.edit(this.doc, true, true);
  extra.appendChild(Ui.field(L.T('السنة', 'Year'), sYear));
  extra.appendChild(Ui.field(L.T('الجنسية', 'Nationality'), sNat));
  extra.appendChild(Ui.field(L.T('التهمة', 'Charge'), eCharge));
  extra.appendChild(Ui.field(L.T('الهوية/الجواز', 'ID/Passport'), eDoc));
  extra.style.display = this.more ? '' : 'none';
  var r2 = Ui.el('div', 'r2'), toggle = Ui.el('div', 'toggle', (this.more ? '▾ ' : '▸ ') + L.T('خيارات بحث أكثر', 'More search options')), count = Ui.el('div', 'count');
  Ui.on(toggle, 'click', function () { self.more = !self.more; extra.style.display = self.more ? '' : 'none'; toggle.textContent = (self.more ? '▾ ' : '▸ ') + L.T('خيارات بحث أكثر', 'More search options'); });
  r2.appendChild(toggle); r2.appendChild(count);
  top.appendChild(extra); top.appendChild(r2);
  root.appendChild(top);
  var list = Ui.el('div', 'rlist');
  root.appendChild(list);
  var io = window.IntersectionObserver ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); loadThumb(e.target); } });
  }, { rootMargin: '300px' }) : null;
  function loadThumb(img) { Photos.thumbUrl(img._rel).then(function (u) { if (u) img.src = u; }); }
  function rowView(r) {
    var row = Ui.el('div', 'rrow');
    if (self.picker) { var c = Ui.el('input'); c.type = 'checkbox'; c.checked = !!self.picked[r.id]; c.tabIndex = -1; c.className = 'rchk'; row.appendChild(c); row._chk = c; }
    var im = Ui.el('img', 'thumb'); im.alt = '';
    if (r.pic_front) { im._rel = r.pic_front; if (io) io.observe(im); else loadThumb(im); }
    row.appendChild(im);
    var txt = Ui.el('div', 'rtxt');
    txt.appendChild(Ui.el('div', 'rnum', r.pri_id_print + '   (' + r.year_code + ')'));
    txt.appendChild(Ui.el('div', 'rname', r.pri_name));
    var sub = Txt.join(r.nat_code, r.sudi_desc.length ? '• ' + r.sudi_desc : '', '• ' + r.add_date_h);
    if (self.deleted) sub = L.T('الحذف بواسطة ', 'Deleted by ') + r.del_by + '  ' + r.del_da;
    txt.appendChild(Ui.el('div', 'rsub', sub));
    row.appendChild(txt);
    if (!self.picker && !self.deleted) {
      var more = Ui.button('⋮', false, function (e) { e.stopPropagation(); self.actions(r); });
      more.className = 'btn more'; row.appendChild(more);
    }
    Ui.on(row, 'click', function () {
      if (self.picker) { if (self.picked[r.id]) delete self.picked[r.id]; else self.picked[r.id] = 1; row._chk.checked = !!self.picked[r.id]; }
      else if (self.deleted) self.deletedActions(r);
      else { var p = Prisoner.load(r.id); if (p) App.show(new PrisonerForm(p)); }
    });
    return row;
  }
  var tmr = null;
  function search() {
    self.number = eNum.value; self.name = eName.value; self.charge = eCharge.value; self.doc = eDoc.value;
    self.yearSel = sYear.selectedIndex; self.natSel = sNat.selectedIndex;
    var fl = Prisoner.filter();
    fl.deleted = self.deleted;
    fl.year = self.yearSel <= 0 ? null : parseInt(years[self.yearSel], 10);
    fl.number = self.number; fl.name = self.name; fl.charge = self.charge; fl.docId = self.doc;
    fl.nationality = self.natSel <= 0 ? null : nats[self.natSel];
    self.data = Prisoner.search(fl);
    count.textContent = L.T('عدد السجناء: ', 'Prisoners: ') + self.data.length + (self.data.length >= fl.limit ? L.T(' (حدد البحث أكثر)', ' (narrow the search)') : '');
    if (io) io.disconnect();
    list.innerHTML = '';
    var frag = document.createDocumentFragment();
    self.data.forEach(function (r) { frag.appendChild(rowView(r)); });
    list.appendChild(frag);
  }
  function later() { if (tmr) clearTimeout(tmr); tmr = setTimeout(search, 220); }
  [eNum, eName, eCharge, eDoc].forEach(function (e) { Ui.on(e, 'input', later); });
  Ui.on(sYear, 'change', search); Ui.on(sNat, 'change', search);
  var bar = Ui.el('div', 'rbar');
  if (this.picker) bar.appendChild(Ui.button(L.T('إضافة المحدد', 'Add selected'), true, function () {
    self.data.forEach(function (r) { if (self.picked[r.id]) MULTI.push(Txt.toInt(r.id, 0)); });
    history.back();
  }));
  else if (!this.deleted) bar.appendChild(Ui.row(
    Ui.button(L.T('طباعة القائمة', 'Print list'), false, function () {
      if (!self.data.length) { Ui.msg(L.T('لا يوجد بيانات', 'No data')); return; }
      App.showDoc(Reports.table(L.T('قائمة السجناء', 'Prisoner list'), '', self.data, Reports.listCols()));
    }),
    Ui.button(L.T('إرسال للكمبيوتر', 'Send to PC'), false, function () { sendToPc(self.data.map(function (r) { return Txt.toInt(r.id, 0); })); })));
  if (bar.firstChild) root.appendChild(bar);
  search();
  return root;
};
RecordsScreen.prototype.actions = function (r) {
  var p = Prisoner.load(r.id);
  if (!p) return;
  var items = [L.T('فتح / تعديل', 'Open / edit'), L.T('صور للطباعة', 'Print photos'), L.T('تفاصيل', 'Details'), L.T('خطاب تعميم', 'Circular letter'),
    L.T('إضافة للطباعة المتعددة', 'Add to multiple photo print'), L.T('طباعة بطاقة بريدية', 'Postcard print')];
  Ui.choose(p.number() + '  ' + p.fullName(), items, function (i) {
    if (i === 0) App.show(new PrisonerForm(p));
    else if (i === 1) App.showDoc(Reports.photoCard(p));
    else if (i === 2) App.showDoc(Reports.details([p]));
    else if (i === 3) printLetter(p);
    else if (i === 4) { MULTI.push(p.id); Ui.msg(L.T('تمت الإضافة', 'Added') + ' (' + MULTI.length + ')'); }
    else App.showDoc(Reports.singlePostcard(p));
  });
};
RecordsScreen.prototype.deletedActions = function (r) {
  Ui.choose(r.pri_id_print + '  ' + r.pri_name, [L.T('استعادة السجين', 'Restore prisoner'), L.T('حذف نهائي', 'Delete permanently')], function (i) {
    if (i === 0) {
      if (Prisoner.restore(r.id)) { Db.audit('RESTORE_PRISONER', r.year_code + '/' + r.pri_id_print); Ui.msg(L.T('تم استعادة السجين ....بنجاح', 'Prisoner restored successfully')); }
      else Ui.msg(L.T('لم يتم استعادة السجين لأن رقم السجين مستخدم في نفس السنة', 'Not restored: the number is used again in the same year'));
      Db.flush(); App.render(true);
    } else Ui.confirm(L.T('سيتم حذف السجل وصوره نهائياً ولا يمكن استرجاعه.\nهل انت متأكد؟', 'The record and its photos will be deleted permanently.\nAre you sure?'), function () {
      Prisoner.purge(r.id).then(function () { Db.audit('PURGE_PRISONER', r.year_code + '/' + r.pri_id_print); return Db.flush(); }).then(function () { App.render(true); });
    });
  });
};

// ====================================================================== multiple photo print
function MultiPrintScreen() { }
MultiPrintScreen.prototype.title = function () { return L.T('طباعة متعددة لصور السجناء', 'Multiple photo print') + '  (' + MULTI.length + ')'; };
MultiPrintScreen.prototype.build = function () {
  var l = Ui.page(), num = Ui.edit('', true, true);
  l.appendChild(Ui.field(L.T('رقم السجين (السنة الحالية):', 'Prisoner no. (current year):'), num));
  function addNum() {
    var p = Prisoner.byNumber(Session.year, Txt.digits(num.value.trim()));
    if (!p) { Ui.msg(L.T('رقم السجين غير موجود في السنة الحالية', 'Prisoner number not found in the current year')); return; }
    MULTI.push(p.id); App.render(true);
  }
  Ui.on(num, 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addNum(); } });
  l.appendChild(Ui.row(Ui.button(L.T('إضافة', 'Add'), true, addNum), Ui.button(L.T('بحث واختيار...', 'Search and pick...'), false, function () { App.show(new RecordsScreen(false, true)); })));
  l.appendChild(Ui.section(L.T('الورق:', 'Paper:')));
  var isA4 = Db.getSetting('MultiPrintPaper', 'postcard') === 'a4', rn = 'paper' + Date.now();
  var post = Ui.radio(rn, L.T('بطاقة بريدية 100×148 مم (Canon SELPHY)', 'Postcard 100×148 mm (Canon SELPHY)'), !isA4), a4 = Ui.radio(rn, 'A4', isA4);
  Ui.on(post._box, 'change', function () { Db.setSetting('MultiPrintPaper', 'postcard'); });
  Ui.on(a4._box, 'change', function () { Db.setSetting('MultiPrintPaper', 'a4'); });
  var rg = Ui.el('div', 'radios col'); rg.appendChild(post); rg.appendChild(a4); l.appendChild(rg);
  l.appendChild(Ui.button(L.T('طباعة', 'Print'), true, function () {
    if (!MULTI.length) { Ui.msg(L.T('لم يتم إختيار أي سجل', 'No record selected')); return; }
    var list = []; MULTI.forEach(function (id) { var p = Prisoner.load(id); if (p) list.push(p); });
    App.showDoc(a4._box.checked ? Reports.multiPhoto(list) : Reports.multiPhotoPostcard(list));
  }));
  l.appendChild(Ui.section(L.T('القائمة', 'List') + ' (' + MULTI.length + ')  —  ' + L.T('اضغط للحذف، و+1 لنسخة أخرى', 'tap to remove, +1 for another copy')));
  MULTI.slice().forEach(function (id, idx) {
    var p = Prisoner.load(id);
    if (!p) { var k = MULTI.indexOf(id); if (k >= 0) MULTI.splice(k, 1); return; }
    var row = Ui.el('div', 'mrow');
    var t = Ui.item('✕   ' + p.number() + '  (' + p.year() + ')   ' + p.fullName(), function () { MULTI.splice(MULTI.indexOf(id), 1); App.render(true); });
    var dup = Ui.button('+1', true, function () { MULTI.splice(MULTI.indexOf(id) + 1, 0, id); App.render(true); });
    dup.className = 'btn primary dup';
    row.appendChild(t); row.appendChild(dup);
    l.appendChild(row);
  });
  if (MULTI.length) l.appendChild(Ui.button(L.T('مسح القائمة', 'Clear list'), false, function () { MULTI.length = 0; App.render(true); }));
  return l;
};

// ====================================================================== reports
function ReportsScreen() { }
ReportsScreen.prototype.title = function () { return L.T('تقارير عن السجناء', 'Reports'); };
ReportsScreen.prototype.build = function () {
  var l = Ui.page(), years = [L.T('كل السنوات', 'All years')];
  Session.allYears().forEach(function (y) { years.push(String(y)); });
  var sy = Ui.spinner(years, Math.max(0, years.indexOf(String(Session.year))));
  l.appendChild(Ui.field(L.T('السنة', 'Year'), sy));
  function filter() { var f = Prisoner.filter(); f.year = sy.selectedIndex <= 0 ? null : parseInt(years[sy.selectedIndex], 10); f.limit = 100000; return f; }
  function show(title, sub, t) {
    if (!t.length) { Ui.msg(L.T('لا يوجد بيانات بهذا التقرير لهذه المعطيات', 'No data for these criteria')); return; }
    App.showDoc(Reports.table(title, sub, t, Reports.listCols()));
  }
  l.appendChild(Ui.section(L.T('السجناء خلال فترة', 'Prisoners during a period')));
  var from = Ui.edit(Hijri.fmt(Hijri.todayYear(), 1, 1), true, true), to = Ui.edit(Hijri.todayText(), true, true), r = Ui.el('div', 'daterow');
  r.appendChild(Ui.field(L.T('من (هـ)', 'From (Hijri)'), from)); r.appendChild(Ui.field(L.T('الي (هـ)', 'To (Hijri)'), to));
  l.appendChild(r);
  l.appendChild(Ui.button(L.T('عرض', 'Show'), true, function () {
    var f = filter(); f.fromHijri = Hijri.normalize(from.value); f.toHijri = Hijri.normalize(to.value);
    show(L.T('السجناء خلال فترة', 'Prisoners during a period'), L.T('من ', 'From ') + f.fromHijri + L.T(' الي ', ' to ') + f.toHijri, Prisoner.search(f));
  }));
  l.appendChild(Ui.section(L.T('جنسيات السجناء', 'Prisoners by nationality')));
  var nats = [L.T('كل الجنسيات', 'All nationalities')];
  Db.query("SELECT DISTINCT nat_code FROM prison WHERE IFNULL(nat_code,'')<>'' ORDER BY nat_code").forEach(function (x) { nats.push(x.nat_code); });
  var sn = Ui.spinner(nats, 0);
  l.appendChild(Ui.field(L.T('تحديد جنسية', 'Nationality'), sn));
  l.appendChild(Ui.button(L.T('عرض', 'Show'), true, function () {
    var f = filter();
    f.nationality = sn.selectedIndex <= 0 ? null : nats[sn.selectedIndex];
    var t = Prisoner.search(f);
    t.sort(function (x, y) { var c = x.nat_code < y.nat_code ? -1 : (x.nat_code > y.nat_code ? 1 : 0); return c !== 0 ? c : Txt.toInt(x.pri_id, 0) - Txt.toInt(y.pri_id, 0); });
    show(L.T('جنسيات السجناء', 'Prisoners by nationality'), (f.nationality == null ? L.T('كل الجنسيات', 'All nationalities') : f.nationality) + (f.year != null ? '  -  ' + f.year : ''), t);
  }));
  l.appendChild(Ui.section(L.T('تقرير بيانات السجناء (صفحة لكل سجين)', 'Prisoner data report (one page per prisoner)')));
  var n1 = Ui.edit('', true, true), n2 = Ui.edit('', true, true), r3 = Ui.el('div', 'daterow');
  r3.appendChild(Ui.field(L.T('من رقم', 'From no.'), n1)); r3.appendChild(Ui.field(L.T('الي', 'To'), n2));
  l.appendChild(r3);
  l.appendChild(Ui.button(L.T('عرض', 'Show'), true, function () {
    var t = Prisoner.search(filter()), lo = Txt.toInt(n1.value, -2147483648), hi = Txt.toInt(n2.value, 2147483647);
    var sel = t.filter(function (x) { var n = Txt.toInt(x.pri_id_print, Txt.toInt(x.pri_id, 0)); return n >= lo && n <= hi; });
    sel.sort(function (x, y) { var c = Txt.toInt(x.year_code, 0) - Txt.toInt(y.year_code, 0); return c !== 0 ? c : Txt.toInt(x.pri_id, 0) - Txt.toInt(y.pri_id, 0); });
    var list = [];
    for (var i = 0; i < sel.length && list.length < 500; i++) { var p = Prisoner.load(sel[i].id); if (p) list.push(p); }
    if (!list.length) { Ui.msg(L.T('لا يوجد بيانات بهذا التقرير لهذه المعطيات', 'No data for these criteria')); return; }
    App.showDoc(Reports.details(list));
  }));
  return l;
};

// ====================================================================== statistics
function StatsScreen() { }
StatsScreen.prototype.title = function () { return L.T('الإحصائيات', 'Statistics'); };
StatsScreen.prototype.build = function () {
  var l = Ui.page(), own = Session.seesAll() ? '' : " AND crtby='" + Session.userCode().replace(/'/g, "''") + "'";
  var total = Txt.toInt(Db.scalar("SELECT COUNT(*) FROM prison WHERE is_delete='N'" + own), 0);
  var year = Txt.toInt(Db.scalar("SELECT COUNT(*) FROM prison WHERE is_delete='N' AND year_code=?" + own, Session.year), 0);
  var today = Txt.toInt(Db.scalar("SELECT COUNT(*) FROM prison WHERE is_delete='N' AND add_date_g=?" + own, Hijri.todayGregorian()), 0);
  var del = Txt.toInt(Db.scalar("SELECT COUNT(*) FROM prison WHERE is_delete='Y'" + own), 0);
  function tile(t, v) { var d = Ui.el('div', 'tile'); d.appendChild(Ui.el('div', 'tt', t)); d.appendChild(Ui.el('div', 'tv', String(v))); return d; }
  l.appendChild(Ui.row(tile(L.T('إجمالي السجناء', 'Total prisoners'), total), tile(L.T('السنة ', 'Year ') + Session.year, year)));
  l.appendChild(Ui.row(tile(L.T('اليوم', 'Today'), today), tile(L.T('المحذوفون', 'Deleted'), del)));
  function bars(title, sql) {
    l.appendChild(Ui.section(title));
    var rows = Db.query(sql), max = 1;
    rows.forEach(function (r) { max = Math.max(max, Txt.toInt(r.v, 0)); });
    if (!rows.length) l.appendChild(Ui.label(L.T('لا يوجد بيانات', 'No data'), 'grey'));
    rows.forEach(function (r) {
      var row = Ui.el('div', 'bar'), k = Ui.el('div', 'bk', r.k), tr = Ui.el('div', 'btrack'), b = Ui.el('div', 'bfill'), v = Ui.el('div', 'bv', r.v);
      b.style.width = Math.max(1, Math.round(Txt.toInt(r.v, 0) * 100 / max)) + '%';
      tr.appendChild(b); row.appendChild(k); row.appendChild(tr); row.appendChild(v); l.appendChild(row);
    });
  }
  bars(L.T('حسب السنة', 'By year'), "SELECT year_code AS k, COUNT(*) AS v FROM prison WHERE is_delete='N'" + own + ' GROUP BY year_code ORDER BY year_code');
  bars(L.T('حسب الجنسية (أعلى 10)', 'By nationality (top 10)'), "SELECT IFNULL(NULLIF(nat_code,''),'-') AS k, COUNT(*) AS v FROM prison WHERE is_delete='N'" + own + ' GROUP BY k ORDER BY v DESC LIMIT 10');
  bars(L.T('حسب الشهر الهجري - السنة الحالية', 'By Hijri month - current year'), "SELECT SUBSTR(add_date_h,6,2) AS k, COUNT(*) AS v FROM prison WHERE is_delete='N' AND year_code=" + (Session.year | 0) + own + ' GROUP BY k ORDER BY k');
  bars(L.T('حسب المستخدم', 'By user'), "SELECT IFNULL(crtby,'-') AS k, COUNT(*) AS v FROM prison WHERE is_delete='N'" + own + ' GROUP BY k ORDER BY v DESC LIMIT 15');
  return l;
};

// ====================================================================== settings
function SettingsScreen() { }
SettingsScreen.prototype.title = function () { return L.T('الإعدادات', 'Settings'); };
SettingsScreen.prototype.build = function () {
  var l = Ui.page(), u = Session.user, admin = Session.isAdmin();
  function go(Screen) { return function () { App.show(new Screen()); }; }
  if (admin || Session.canRestoreDb()) l.appendChild(Ui.button(L.T('تبادل البيانات مع الكمبيوتر', 'Data exchange with the PC'), true, go(ExchangeScreen)));
  if (admin || Session.canBackupDb() || Session.canRestoreDb()) l.appendChild(Ui.button(Session.canRestoreDb() ? L.T('النسخ الاحتياطي والاسترجاع', 'Backup and restore') : L.T('النسخ الاحتياطي لقاعدة البيانات', 'Database backup'), true, go(BackupScreen)));
  l.appendChild(Ui.button(L.T('تصميم الطباعة', 'Print design'), true, go(PrintDesignScreen)));
  if (admin) l.appendChild(Ui.button(L.T('معلومات الشعبة \\ الادارة', 'Branch / department info'), true, go(BranchInfoScreen)));
  if (admin) l.appendChild(Ui.button(L.T('إدارة حسابات المستخدمين', 'User accounts'), true, go(UsersScreen)));
  if (admin || Session.canOpenYear()) l.appendChild(Ui.button(L.T('السنوات', 'Years'), true, go(YearsScreen)));
  if (admin || Session.canAddDefs()) l.appendChild(Ui.button(L.T('تعريفات', 'Definitions'), true, go(DefinitionsScreen)));
  if (admin || Session.canDelete()) l.appendChild(Ui.button(L.T('استعادة سجين محذوف', 'Restore deleted prisoner'), true, function () { App.show(new RecordsScreen(true, false)); }));
  if (admin) l.appendChild(Ui.button(L.T('سجل العمليات', 'Audit log'), true, go(AuditScreen)));
  if (admin) l.appendChild(Ui.button(L.T('تعديل التاريخ الهجري', 'Hijri date adjustment'), true, go(HijriAdjustScreen)));
  if (Session.canChangePass()) l.appendChild(Ui.button(u.isAdmin() ? L.T('تغير كلمة مرور مدير النظام', 'Change administrator password') : L.T('تغير كلمة المرور', 'Change password'), false, go(ChangePasswordScreen)));
  if (!u.isTech()) l.appendChild(Ui.button(L.T('دخول مدير النظام', 'Admin login'), false, adminLoginDialog));
  l.appendChild(Ui.button(L.english ? 'عربي' : 'English', false, App.toggleLanguage));
  return l;
};

function ChangePasswordScreen() { }
ChangePasswordScreen.prototype.title = function () { return L.T('تغير كلمة المرور', 'Change password'); };
ChangePasswordScreen.prototype.build = function () {
  var l = Ui.page(), old = Ui.password(), nw = Ui.password(), cf = Ui.password();
  l.appendChild(Ui.field(L.T('كلمة المرور الحالية', 'Current password'), old));
  l.appendChild(Ui.field(L.T('كلمة المرور الجديدة', 'New password'), nw));
  l.appendChild(Ui.field(L.T('تأكيد كلمة المرور الجديدة', 'Confirm new password'), cf));
  l.appendChild(Ui.button(L.T('موافق', 'OK'), true, function () {
    var o = old.value, n = nw.value;
    if (n !== cf.value) { Ui.msg(L.T('يوجد خطأ في تطابق كلمة المرور', 'The passwords do not match')); return; }
    Ui.busy(L.T('جاري الحفظ...', 'Saving...'), function () {
      return Session.checkPassword(Session.userCode(), o).then(function (ok) {
        if (!ok) return false;
        return Session.setPassword(Session.userCode(), n, false).then(function () { Session.user.mustChange = false; Db.audit('CHANGE_PASSWORD', null); return Db.flush(); }).then(function () { return true; });
      });
    }, function (ok) {
      if (!ok) { Ui.msg(L.T('كلمة المرور المدخلة غير صحيحة', 'The current password is wrong')); return; }
      var pol = Sec.policyHint(Session.userCode(), n);
      Ui.msg(L.T('تم تغير كلمة المرور بنجاح', 'Password changed successfully') + (pol == null ? '' : '\n\n' + L.T('نصيحة: ', 'Tip: ') + pol), null, function () { history.back(); });
    });
  }));
  return l;
};

// ====================================================================== admin login
function adminLoginDialog() {
  var box = Ui.el('div'), name = Ui.edit('', true, false), pass = Ui.password();
  box.appendChild(Ui.field(L.T('اسم المستخدم (مدير النظام)', 'Administrator user name'), name));
  box.appendChild(Ui.field(L.T('كلمة المرور', 'Password'), pass));
  function go() {
    var n = name.value, pp = pass.value;
    Ui.busy(L.T('جاري التحقق...', 'Checking...'), function () { return Session.adminLogin(n, pp).then(function (e) { return Db.flush().then(function () { return e; }); }); }, function (err) {
      if (err) { Ui.msg(err); return; }
      App.show(new MenuScreen(), true);
    });
  }
  Ui.dialog(L.T('دخول مدير النظام', 'Admin login'), box, [{ text: L.T('الغاء', 'Cancel') }, { text: L.T('دخول', 'Sign in'), primary: true, fn: go }], { onEnter: go, onEscape: function () { } });
}

// ====================================================================== data exchange with the PC
function sendToPc(ids) {
  if (ids != null && !ids.length) { Ui.msg(L.T('لم يتم إختيار أي سجل', 'No record selected')); return; }
  var name = 'Sijna_Web_' + Ui.stamp() + Exchange.EXT;
  Ui.busy(L.T('تجهيز الملف...', 'Preparing the file...'), function (pr) { return Exchange.exportPackage(ids, true, pr).then(function (r) { return Db.flush().then(function () { return r; }); }); }, function (r) {
    Ui.saveFile(r.blob, name, function () {
      Ui.msg(L.T('تم حفظ الملف.\nفي الكمبيوتر: إحضار بيانات خارجية ← اختيار هذا الملف.', 'The file was saved.\nOn the PC: Import data (other PC) → choose this file.'));
    });
  });
}
function ExchangeScreen() { }
ExchangeScreen.prototype.title = function () { return L.T('تبادل البيانات مع الكمبيوتر', 'Data exchange with the PC'); };
ExchangeScreen.prototype.build = function () {
  var l = Ui.page();
  l.appendChild(Ui.label(L.T('الإرسال: يُنشئ ملف ‎.sijnabak‎ يُفتح في برنامج الكمبيوتر من شاشة «احضار بيانات خارجية».\nالاستقبال: اختر نسخة احتياطية ‎.sijnabak‎ من الكمبيوتر (مع الصور) أو ملف sijna.db، وتُدمج السجلات هنا (المكرر لا يُستورد).',
    'Send: creates a .sijnabak file that the PC program opens in «Import data (other PC)».\nReceive: choose a .sijnabak backup made on the PC (with photos) or a sijna.db file; records are merged here (duplicates are skipped).'), 'text'));
  l.appendChild(Ui.button(L.T('إرسال كل السجلات للكمبيوتر', 'Send all records to the PC'), true, function () { sendToPc(null); }));
  l.appendChild(Ui.button(L.T('إرسال سجلات محددة (من البحث)', 'Send selected records (from a search)'), false, function () { App.show(new RecordsScreen(false, false)); }));
  l.appendChild(Ui.button(L.T('استقبال بيانات من الكمبيوتر', 'Receive data from the PC'), true, function () {
    Ui.pickFile('', function (f) {
      Ui.busy(L.T('إحضار ملف البيانات', 'Importing'), function (pr) { return Exchange.merge(f, pr); }, function (res) { Ui.msg(Exchange.resultText(res), L.T('إحضار ملف البيانات', 'Import')); });
    });
  }));
  return l;
};

// ====================================================================== backup / restore
function BackupScreen() { }
BackupScreen.doBackup = function () {
  var name = 'Sijna_Web_Backup_' + Ui.stamp() + Exchange.EXT;
  Ui.busy(L.T('جاري إنشاء النسخة الاحتياطية...', 'Creating the backup...'), function (pr) { return Exchange.backup(pr).then(function (r) { return Db.flush().then(function () { return r; }); }); }, function (r) {
    Ui.saveFile(r.blob, name, function () {
      try { localStorage.setItem('sijna.lastBackup', String(Date.now())); } catch (e) { }
      Ui.msg(L.T('تم إنشاء النسخة الاحتياطية بنجاح', 'The backup was created successfully') + '\n' + name + '\n' + L.T('احفظ الملف في مكان آمن خارج المتصفح (الملفات / التنزيلات / الكمبيوتر).', 'Keep the file somewhere safe outside the browser (Files / Downloads / PC).'),
        null, function () { if (App.stack.length) App.render(true); });
    });
  });
};
BackupScreen.prototype.title = function () { return Session.canRestoreDb() ? L.T('النسخ الاحتياطي والاسترجاع', 'Backup and restore') : L.T('النسخ الاحتياطي لقاعدة البيانات', 'Database backup'); };
BackupScreen.prototype.build = function () {
  var l = Ui.page();
  l.appendChild(Ui.label(L.T('النسخة الاحتياطية تحفظ قاعدة البيانات كاملة مع الصور في ملف ‎.sijnabak‎ (يمكن استرجاعه في المتصفح أو الجوال أو الكمبيوتر). البيانات في هذا المتصفح فقط، فاحفظ نسخة خارجه بانتظام.',
    'The backup saves the whole database with the photos in a .sijnabak file (it can be restored in the browser, on the phone or on the PC). The data is only in this browser: keep a copy outside it regularly.'), 'text'));
  l.appendChild(Ui.label(lastBackupText(), 'text b'));
  l.appendChild(Ui.button(L.T('إنشاء نسخة احتياطية', 'Create a backup'), true, BackupScreen.doBackup));
  if (Session.canRestoreDb()) l.appendChild(Ui.button(L.T('استرجاع نسخة احتياطية', 'Restore a backup'), false, function () {
    Ui.pickFile('', function (f) {
      Ui.busy(L.T('فحص الملف...', 'Checking the file...'), function () { return Exchange.check(f); }, function (u) {
        Ui.confirm(L.T('سيتم استبدال جميع البيانات الحالية في هذا المتصفح بمحتوى النسخة الاحتياطية.\nهل تريد المتابعة؟', 'All current data in this browser will be replaced by the backup.\nContinue?'), function () {
          Ui.busy(L.T('استرجاع قاعدة البيانات...', 'Restoring the database...'), function (pr) { return Exchange.restore(u, pr); }, function () {
            Ui.msg(L.T('تم الاسترجاع بنجاح. الرجاء تسجيل الدخول مرة أخرى.', 'Restored successfully. Please sign in again.'), null, function () { App.startSession(); });
          });
        });
      });
    });
  }));
  return l;
};

// ====================================================================== print design (only the 4 header lines of the photo card + .sijnaprint import; shared by every user)
function samplePrisoner() {
  var id = Db.scalar("SELECT id FROM prison WHERE is_delete='N' ORDER BY id DESC LIMIT 1");
  if (id != null) { var q = Prisoner.load(Txt.toInt(id, 0)); if (q) return q; }
  var p = new Prisoner();
  p.setYear(Session.year); p.set('pri_id_print', '123');
  p.set('pri_name_1', L.T('محمد', 'Mohammed')); p.set('pri_name_2', L.T('عبدالله', 'Abdullah')); p.set('pri_name_4', L.T('الأحمد', 'Al-Ahmad')); p.buildName();
  p.set('nat_code', 'سعودي'); p.set('sudi_desc', L.T('تهمة تجريبية', 'Sample charge')); p.set('add_date_h', Hijri.todayText()); p.set('add_date_g', Hijri.todayGregorian());
  p.set('doc_id', '1000000000');
  return p;
}
function PrintDesignScreen() { }
PrintDesignScreen.prototype.title = function () { return L.T('تصميم الطباعة', 'Print design'); };
PrintDesignScreen.prototype.build = function () {
  var l = Ui.page(), card = PrintLayout.get(PrintLayout.PHOTO_CARD), ar = [], en = [], i;
  l.appendChild(Ui.section(L.T('أسطر رأس صفحة «صور السجين»', 'Header lines of the «Prisoner photo card»')));
  l.appendChild(Ui.label(L.T('الأسطر الأربعة أعلى الصفحة (جهة بداية القراءة). يمكن استخدام {area} و{department}. التصميم مشترك لجميع المستخدمين.',
    'The 4 lines at the top of the page (reading-start side). {area} and {department} can be used. The design is shared by every user.'), 'grey'));
  for (i = 0; i < PrintLayout.HEADER_LINES; i++) { ar[i] = Ui.edit(card.headerAr[i], false, false); ar[i].dir = 'rtl'; l.appendChild(Ui.field(L.T('السطر ', 'Line ') + (i + 1) + L.T(' (عربي)', ' (Arabic)'), ar[i])); }
  for (i = 0; i < PrintLayout.HEADER_LINES; i++) { en[i] = Ui.edit(card.headerEn[i], true, false); l.appendChild(Ui.field(L.T('السطر ', 'Line ') + (i + 1) + L.T(' (إنجليزي)', ' (English)'), en[i])); }
  function current() { var x = PrintLayout.get(PrintLayout.PHOTO_CARD); for (var k = 0; k < PrintLayout.HEADER_LINES; k++) { x.headerAr[k] = ar[k].value.trim(); x.headerEn[k] = en[k].value.trim(); } return x; }
  l.appendChild(Ui.row(
    Ui.button(L.T('حفظ أسطر الرأس', 'Save header lines'), true, function () {
      PrintLayout.save(current()); Db.audit('PRINT_DESIGN_HEADER', PrintLayout.PHOTO_CARD);
      Db.flush().then(function () { Ui.msg(L.T('تم الحفظ بنجاح', 'Saved successfully')); });
    }),
    Ui.button(L.T('الأسطر الافتراضية', 'Default lines'), false, function () {
      var d = PrintLayout.defaults(PrintLayout.PHOTO_CARD);
      for (var k = 0; k < PrintLayout.HEADER_LINES; k++) { ar[k].value = d.headerAr[k]; en[k].value = d.headerEn[k]; }
    })));
  l.appendChild(Ui.button(L.T('معاينة (صور السجين)', 'Preview (photo card)'), false, function () { App.showDoc(Reports.photoCard(samplePrisoner(), current())); }));
  l.appendChild(Ui.section(L.T('استيراد تصميم من الكمبيوتر', 'Import a design from the PC')));
  l.appendChild(Ui.label(L.T('باقي التصميم (الشعارات، الحقول، الأحجام، البطاقة البريدية ...) يُعد في برنامج الكمبيوتر (تصميم الطباعة ← تصدير)، ثم يُستورد ملف ‎.sijnaprint‎ هنا.',
    'Everything else (logos, fields, sizes, postcard ...) is designed in the PC program (Print design → Export); import the .sijnaprint file here.'), 'text'));
  if (Session.canImportPrintDesign()) l.appendChild(Ui.button(L.T('استيراد ملف تصميم الطباعة', 'Import print design file'), true, function () {
    Ui.pickFile('', function (f) {
      Bytes.readText(f).then(function (text) {
        var m = PrintLayout.importJson(text), names = '';
        Object.keys(m).forEach(function (k) { PrintLayout.save(m[k]); names += '• ' + PrintLayout.reportName(k) + '\n'; });
        Db.audit('PRINT_DESIGN_IMPORT', String(Object.keys(m).length));
        return Db.flush().then(function () { Ui.msg(names, L.T('تم استيراد التصميم', 'Design imported')); App.render(true); });
      }).catch(function (e) { Ui.msg(L.T('الملف ليس ملف تصميم طباعة صالح', 'The file is not a valid print design file') + '\n' + (e && e.message)); });
    });
  }));
  l.appendChild(Ui.section(L.T('التقارير', 'Reports')));
  PrintLayout.REPORTS.forEach(function (r) {
    var saved = PrintLayout.hasSaved(r);
    l.appendChild(Ui.el('div', 'item' + (saved ? ' b' : ' grey'), PrintLayout.reportName(r) + '  —  ' + (saved ? L.T('تصميم محفوظ', 'saved design') : L.T('التصميم الافتراضي', 'default design'))));
  });
  l.appendChild(Ui.button(L.T('معاينة (البطاقة البريدية)', 'Preview (postcard)'), false, function () { App.showDoc(Reports.singlePostcard(samplePrisoner())); }));
  if (Session.isAdmin()) l.appendChild(Ui.button(L.T('إعادة التصميم الافتراضي', 'Reset to default'), false, function () {
    Ui.confirm(L.T('إعادة جميع التصاميم إلى الافتراضي؟', 'Reset every design to the default?'), function () {
      PrintLayout.REPORTS.forEach(function (r) { PrintLayout.reset(r); }); Db.audit('PRINT_DESIGN_RESET', null); Db.flush(); App.render(true);
    });
  }));
  return l;
};

// ====================================================================== branch / department info
function BranchInfoScreen() { }
BranchInfoScreen.prototype.title = function () { return L.T('معلومات الشعبة \\ الادارة', 'Branch / department info'); };
BranchInfoScreen.prototype.build = function () {
  var l = Ui.page(), t = Db.query('SELECT * FROM area ORDER BY area_code LIMIT 1'), r = t.length ? t[0] : {};
  var name = Ui.edit(r.area_name || '', false, false), addr = Ui.edit(r.adrss || '', false, false), person = Ui.edit(r.person || '', false, false), tel = Ui.edit(r.tel || '', true, true);
  var dept = Ui.edit(Txt.nz(Db.scalar('SELECT man_name FROM mainger WHERE man_code=?', Session.department())), false, false);
  l.appendChild(Ui.field(L.T('اسم الادارة / الشعبة', 'Branch name'), name));
  l.appendChild(Ui.field(L.T('عنوان الادارة', 'Address'), addr));
  l.appendChild(Ui.field(L.T('اسم المشغل', 'Operator name'), person));
  l.appendChild(Ui.field(L.T('رقم الهاتف', 'Telephone'), tel));
  l.appendChild(Ui.field(L.T('الإدارة الحالية', 'Current department'), dept));
  l.appendChild(Ui.section(L.T('الشعار', 'Logo')));
  var iv = Ui.el('img', 'blogo'); iv.src = branchLogoUrl(); l.appendChild(iv);
  l.appendChild(Ui.row(
    Ui.button(L.T('اختيار شعار', 'Choose logo'), false, function () {
      Ui.pickFile('image/*', function (f) {
        Ui.busy('...', function () {
          return Photos.loadForEditing(f).then(function (c) {
            c = Photos.limitCanvas(c, 600);
            var d = c.toDataURL('image/png');
            Db.setSetting('BranchLogo', 'b64:' + d.split(',')[1]);
            return Db.flush();
          });
        }, function () { App.render(true); });
      });
    }),
    Ui.button(L.T('الشعار الافتراضي', 'Default logo'), false, function () { Db.setSetting('BranchLogo', null); Db.flush(); App.render(true); })));
  l.appendChild(Ui.button(L.T('تخزين وتحديث', 'Save'), true, function () {
    var code = Db.scalar('SELECT area_code FROM area ORDER BY area_code LIMIT 1');
    if (Txt.empty(code)) { code = '001'; Db.exec("INSERT OR IGNORE INTO area(area_code) VALUES('001')"); }
    Db.exec('UPDATE area SET area_name=?, adrss=?, person=?, tel=? WHERE area_code=?', name.value.trim(), addr.value.trim(), person.value.trim(), Txt.digits(tel.value.trim()), code);
    if (!Db.exists('SELECT 1 FROM mainger WHERE man_code=?', Session.department())) Db.exec('INSERT INTO mainger(man_code,man_name,area_code) VALUES(?,?,?)', Session.department(), dept.value.trim(), code);
    else Db.exec('UPDATE mainger SET man_name=? WHERE man_code=?', dept.value.trim(), Session.department());
    Db.audit('BRANCH_INFO', null);
    Db.flush().then(function () { Ui.msg(L.T('تم التعديل بنجاح', 'Saved successfully')); });
  }));
  return l;
};

// ====================================================================== users
function UsersScreen() { }
UsersScreen.prototype.title = function () { return L.T('المستخدمين', 'User accounts'); };
UsersScreen.prototype.build = function () {
  var l = Ui.page();
  l.appendChild(Ui.button(L.T('مستخدم جديد', 'New user'), true, function () { App.show(new UserEditScreen(null)); }));
  var order = " ORDER BY CASE user_code WHEN 'Administrator' THEN 0 WHEN 'User' THEN 1 ELSE 2 END, user_code COLLATE NOCASE";
  var sql = Session.user.isTech() ? 'SELECT * FROM users WHERE IFNULL(hidden,0)=0' + order : "SELECT * FROM users WHERE type_user<>'S' AND IFNULL(hidden,0)=0" + order;
  Db.query(sql).forEach(function (r) {
    l.appendChild(Ui.item(r.user_code + '   ' + r.user_name_1 + '\n' + Session.levelName(r.type_user) + (r.is_stat === 'Y' ? '' : L.T('  (غير نشط)', '  (inactive)')),
      function () { App.show(new UserEditScreen(r.user_code)); }, 'card'));
  });
  return l;
};
var PERMS = [['is_stat', 'نشط', 'Active'], ['all_data', 'عرض كل البيانات', 'See all records'], ['is_modf', 'تعديل بيانات السجناء', 'Modify prisoner data'],
  ['is_del', 'حذف سجين', 'Delete prisoner'], ['chan_pass', 'تغير كلمة المرور', 'Change own password'], ['add_driver', 'اضافة تعريفات جديدة', 'Add definitions'],
  ['db_bak', 'النسخ الاحتياطي لقاعدة البيانات', 'Database backup'], ['db_rec', 'استرجاع قاعدة البيانات', 'Database restore'],
  ['print_imp', 'استيراد تصميم الطباعة', 'Import print design'], ['open_year', 'فتح سنة جديدة', 'Open new year']];
function UserEditScreen(code) { this.code0 = code; }
UserEditScreen.builtIn = function (c) { return Session.ADMIN_NAME.toLowerCase() === String(c).toLowerCase() || Session.DEFAULT_USER_NAME.toLowerCase() === String(c).toLowerCase(); };
UserEditScreen.prototype.title = function () { return this.code0 == null ? L.T('مستخدم جديد', 'New user') : L.T('المستخدم ', 'User ') + this.code0; };
UserEditScreen.prototype.build = function () {
  var code0 = this.code0, l = Ui.page(), r;
  if (code0 != null) { var t = Db.query('SELECT * FROM users WHERE user_code=?', code0); r = t.length ? t[0] : {}; }
  else r = { user_code: '', type_user: 'G', is_stat: 'Y', is_modf: 'Y', chan_pass: 'Y', all_data: 'Y' };
  var isAdminAcc = code0 != null && Session.ADMIN_NAME.toLowerCase() === code0.toLowerCase();
  var isDefaultUser = code0 != null && Session.DEFAULT_USER_NAME.toLowerCase() === code0.toLowerCase();
  var code = Ui.edit(r.user_code || '', true, false), pass = Ui.password(), name = Ui.edit(r.user_name_1 || '', false, false), shortName = Ui.edit(r.user_short_name || '', false, false);
  code.disabled = code0 != null;
  l.appendChild(Ui.field(L.T('اسم المستخدم (للدخول - أرقام أو حروف)', 'User name (for sign-in - digits or letters)'), code));
  if (!isDefaultUser) l.appendChild(Ui.field(L.T('كلمة المرور (أي أحرف أو أرقام أو رموز)', 'Password (any letters, digits or symbols)') + (code0 == null ? L.T(' (فارغ = اسم المستخدم)', ' (empty = user name)') : L.T(' (فارغ = بدون تغيير)', ' (empty = unchanged)')), pass));
  l.appendChild(Ui.field(L.T('الاسم', 'Name'), name));
  l.appendChild(Ui.field(L.T('اسم مختصر', 'Short name'), shortName));
  var types = [];
  if (isAdminAcc) types.push('S'); else if (isDefaultUser) types.push('G'); else { types.push('G'); types.push('A'); if (Session.user.isTech()) types.push('S'); }
  var type = Ui.spinner(types.map(Session.levelName), Math.max(0, types.indexOf(r.type_user)));
  type.disabled = types.length <= 1;
  l.appendChild(Ui.field(L.T('مستوى المستخدم', 'Level'), type));
  l.appendChild(Ui.section(L.T('صلاحيات المستخدم', 'Permissions')));
  var boxes = PERMS.map(function (pm, i) {
    var c = Ui.check(L.T(pm[1], pm[2]), r[pm[0]] === 'Y');
    if (isAdminAcc) { c._box.checked = true; c._box.disabled = true; }
    if (isDefaultUser && i === 0) { c._box.checked = true; c._box.disabled = true; }
    l.appendChild(c);
    return c._box;
  });
  l.appendChild(Ui.label(L.T('مدير النظام لديه كل الصلاحيات دائماً. حساب «User» مدمج ويُفتح بدون كلمة مرور ما دام لا يوجد مستخدم آخر.',
    'Administrators always have every right. «User» is built in and opens without a password while no other user exists.'), 'grey small'));
  l.appendChild(Ui.button(L.T('حفظ', 'Save'), true, function () {
    var c = Txt.digits(code.value).trim();
    if (!c.length) { Ui.msg(L.T('أدخل اسم المستخدم', 'Enter the user name')); return; }
    var isNew = code0 == null;
    if (isNew && Db.exists('SELECT 1 FROM users WHERE user_code=? COLLATE NOCASE', c)) { Ui.msg(L.T('اسم المستخدم موجود من قبل', 'This user name already exists')); return; }
    var tp = types[type.selectedIndex], p = pass.value, yn = boxes.map(function (b) { return b.checked ? 'Y' : 'N'; });
    var nm = name.value.trim(), sn = shortName.value.trim();
    Ui.busy(L.T('جاري الحفظ...', 'Saving...'), function () {
      var w = Promise.resolve();
      if (isNew) w = Db.addUser(c, nm, sn, p.length === 0 ? c : p, tp, Db.now()).then(function () {
        Db.exec('UPDATE users SET must_change=0, crtby=?, man_conde=? WHERE user_code=?', Session.userCode(), Session.department(), c);
      });
      else if (p.length > 0 && !isDefaultUser) w = Session.setPassword(c, p, false);
      return w.then(function () {
        Db.exec('UPDATE users SET user_name_1=?,user_short_name=?,type_user=?,is_stat=?,all_data=?,is_modf=?,is_del=?,chan_pass=?,add_driver=?,db_bak=?,db_rec=?,print_imp=?,open_year=?,hidden=0,must_change=0 WHERE user_code=?',
          nm, sn, tp, yn[0], yn[1], yn[2], yn[3], yn[4], yn[5], yn[6], yn[7], yn[8], yn[9], c);
        Db.audit(isNew ? 'ADD_USER' : 'EDIT_USER', c);
        return Db.flush();
      });
    }, function () {
      Ui.msg(L.T('تم الحفظ بنجاح', 'Saved successfully') + (isNew ? L.T('\nاسم المستخدم: ', '\nUser name: ') + c + (p.length === 0 ? L.T('\nكلمة المرور المبدئية = اسم المستخدم.', '\nInitial password = user name.') : '')
        + L.T('\nستظهر شاشة الدخول عند تسجيل الخروج أو التشغيل القادم.', '\nThe sign-in screen appears from the next log out / start.') : ''), null, function () { history.back(); });
    });
  }));
  if (code0 != null && !isDefaultUser) l.appendChild(Ui.button(L.T('إعادة تعيين كلمة المرور', 'Reset password'), false, function () {
    Ui.input(L.T('كلمة المرور الجديدة للمستخدم ', 'New password for user ') + code0, '', true, function (np) {
      Ui.busy('...', function () { return Session.setPassword(code0, np.length === 0 ? code0 : np, false).then(function () { Db.audit('RESET_PASSWORD', code0); return Db.flush(); }); },
        function () { Ui.msg(L.T('تم تغير كلمة المرور بنجاح', 'Password reset')); });
    });
  }));
  if (code0 != null && !UserEditScreen.builtIn(code0)) l.appendChild(Ui.button(L.T('حذف', 'Delete'), false, function () {
    var tp = Txt.nz(Db.scalar('SELECT type_user FROM users WHERE user_code=?', code0));
    if (code0.toLowerCase() === Session.userCode().toLowerCase() || (tp === 'S' && !Session.user.isTech())) { Ui.msg(L.T('هذا المستخدم مدير النظام لا يجوز حذفة', 'This user cannot be deleted (system administrator / current user).')); return; }
    Ui.confirm(L.T('هل تريد حذف هذا المستخدم', 'Delete this user?'), function () { Db.exec('DELETE FROM users WHERE user_code=?', code0); Db.audit('DELETE_USER', code0); Db.flush(); history.back(); });
  }));
  return l;
};

// ====================================================================== years
function YearsScreen() { }
YearsScreen.prototype.title = function () { return L.T('السنوات', 'Years') + '  —  ' + L.T('سنة العمل: ', 'Working year: ') + Session.year; };
YearsScreen.prototype.build = function () {
  var self = this, l = Ui.page();
  l.appendChild(Ui.button(L.T('إضافة سنة جديدة', 'Add new year'), true, function () { self.addYear(); }));
  Db.query("SELECT y.*, (SELECT COUNT(*) FROM prison p WHERE p.year_code=y.year_code AND p.is_delete='N') AS cnt FROM years y ORDER BY year_code DESC").forEach(function (r) {
    var y = Txt.toInt(r.year_code, 0);
    l.appendChild(Ui.item(y + '   ' + (r.year_stat === 'Y' ? L.T('مفتوحة', 'Open') : L.T('مغلقة', 'Closed')) + (r.year_def === 'Y' ? L.T('  • افتراضية', '  • default') : '')
      + (y === Session.year ? L.T('  • سنة العمل', '  • working year') : '') + '\n' + L.T('اجمالي عدد السجناء: ', 'Prisoners: ') + r.cnt + '   ' + r.year_start + ' - ' + r.year_end,
      function () { self.actions(y); }, 'card'));
  });
  return l;
};
YearsScreen.prototype.actions = function (y) {
  function done() { Db.flush(); App.render(true); }
  Ui.choose(String(y), [L.T('اختيار كسنة العمل', 'Use as working year'), L.T('سنة افتراضية', 'Set as default year'), L.T('اغلاق السنة', 'Close year'), L.T('اعادة فتح السنة', 'Re-open year'), L.T('حذف السنة', 'Delete year')], function (i) {
    if (i === 0) { Session.year = y; App.render(true); }
    else if (i === 1) { Db.exec("UPDATE years SET year_def='N'"); Db.exec("UPDATE years SET year_def='Y' WHERE year_code=?", y); Db.audit('DEFAULT_YEAR', String(y)); done(); }
    else if (i === 2) Ui.confirm(L.T('هل تريد باتأكيد اغلاق السنة ', 'Close year ') + y + '?', function () { Db.exec("UPDATE years SET year_stat='N' WHERE year_code=?", y); Db.audit('CLOSE_YEAR', String(y)); done(); });
    else if (i === 3) Ui.confirm(L.T('هل تريد بتأكيد اعادة فتح السنة ', 'Re-open year ') + y + L.T('؟\n(سيتم اغلاق أي سنة أخرى مفتوحة)', '?\n(any other open year is closed)'), function () {
      Db.exec("UPDATE years SET year_stat=CASE WHEN year_code=? THEN 'Y' ELSE 'N' END", y); Db.audit('REOPEN_YEAR', String(y)); done(); });
    else {
      if (Db.exists('SELECT 1 FROM prison WHERE year_code=? LIMIT 1', y)) { Ui.msg(L.T('هذا السجل مستخدم في ملفات أخري\nلا يمكن حذفه', 'This year contains records and cannot be deleted.')); return; }
      Ui.confirm(L.T('هل تريد بالتأكيد حذف السنة ', 'Delete year ') + y + '?', function () { Db.exec('DELETE FROM years WHERE year_code=?', y); if (Session.year === y) Session.year = Session.defaultYear(); done(); });
    }
  });
};
YearsScreen.prototype.addYear = function () {
  var def = Math.max(Hijri.todayYear(), Txt.toInt(Db.scalar('SELECT MAX(year_code) FROM years'), 0) + 1);
  function insert(y, open) {
    Db.exec("INSERT INTO years(year_code,year_stat,year_start,year_end,remask,year_def) VALUES(?,?,?,?,'','N')", y, open ? 'Y' : 'N', Hijri.firstDayOfYear(y), Hijri.lastDayOfYear(y));
    Db.audit('ADD_YEAR', String(y)); Db.flush(); App.render(true);
  }
  Ui.input(L.T('السنة الهجرية الجديدة:', 'New Hijri year:'), String(def), true, function (s) {
    var y = Txt.toInt(s, 0);
    if (y < Hijri.MIN_YEAR || y > Hijri.MAX_YEAR) { Ui.msg(L.T('سنة غير صحيحة', 'Invalid year')); return; }
    if (Session.yearExists(y)) { Ui.msg(L.T('هذه السنة موجودة من قبل', 'This year already exists')); return; }
    var open = Db.scalar("SELECT year_code FROM years WHERE year_stat='Y' LIMIT 1");
    if (open == null) { insert(y, true); return; }
    Ui.confirm(L.T('يوجد سنة اخري مفتوحة (', 'Another year is open (') + open + L.T(').\nهل تريد اغلاقها وفتح السنة الجديدة؟\n(لا = إضافة السنة الجديدة مغلقة)', ').\nClose it and open the new year?\n(No = add the new year closed)'),
      function () { Db.exec("UPDATE years SET year_stat='N'"); insert(y, true); }, function () { insert(y, false); });
  });
};

// ====================================================================== definitions
function DefinitionsScreen() { this.sel = 0; }
DefinitionsScreen.prototype.title = function () { return L.T('تعريفات', 'Definitions'); };
DefinitionsScreen.prototype.build = function () {
  var self = this, l = Ui.page(), sp = Ui.spinner(Db.EDITABLE.map(function (lk) { return lk.title(); }), this.sel);
  l.appendChild(Ui.field(L.T('القائمة', 'List'), sp));
  var items = Ui.el('div');
  function fill() {
    items.innerHTML = '';
    var lk = Db.EDITABLE[self.sel];
    items.appendChild(Ui.button(L.T('إضافة', 'Add'), true, function () {
      Ui.input(lk.title(), '', false, function (s) { if (s.trim().length) { Db.ensureName(lk, s); Db.flush(); App.render(true); } });
    }));
    Db.names(lk).forEach(function (n) {
      items.appendChild(Ui.item(n, function () {
        Ui.choose(n, [L.T('تعديل الاسم', 'Rename'), L.T('حذف', 'Delete')], function (i) {
          if (i === 0) Ui.input(L.T('تعديل الاسم', 'Rename'), n, false, function (s) {
            var nn = s.trim();
            if (!nn.length || nn === n) return;
            if (Db.exists('SELECT 1 FROM ' + lk.table + ' WHERE ' + lk.nameCol + '=?', nn)) { Ui.msg(L.T('الاسم موجود من قبل', 'This name already exists')); return; }
            Db.exec('UPDATE ' + lk.table + ' SET ' + lk.nameCol + '=?, chaby=?, chada=? WHERE ' + lk.nameCol + '=?', nn, Session.userCode(), Db.now(), n);
            if (lk.prisonCol) Db.exec('UPDATE prison SET ' + lk.prisonCol + '=? WHERE ' + lk.prisonCol + '=?', nn, n);
            Db.flush(); App.render(true);
          });
          else {
            if (Db.inUse(lk, n)) { Ui.msg(L.T('هذا السجل مستخدم في ملفات أخري\nلا يمكن حذفه', 'This value is used by other records and cannot be deleted.')); return; }
            Ui.confirm(L.T('هل انت متأكد ....من حذف السجل الحالي', 'Delete this entry?'), function () { Db.exec('DELETE FROM ' + lk.table + ' WHERE ' + lk.nameCol + '=?', n); Db.flush(); App.render(true); });
          }
        });
      }));
    });
  }
  Ui.on(sp, 'change', function () { self.sel = sp.selectedIndex; fill(); });
  l.appendChild(items);
  fill();
  return l;
};

// ====================================================================== start
var Boot = {
  start: function () {
    L.load();
    document.documentElement.dir = L.rtl() ? 'rtl' : 'ltr';
    document.documentElement.lang = L.english ? 'en' : 'ar';
    var splash = document.getElementById('splashText');
    if (splash) splash.textContent = L.T('جاري التحميل...', 'Loading...');
    // one tab at a time: a second tab of Sijna would overwrite this tab's data
    try { localStorage.setItem('sijna.tabOpen', Db.tabId + ':' + Date.now()); } catch (e) { }
    window.addEventListener('storage', function (e) {
      if ((e.key === 'sijna.tabOpen' || e.key === 'sijna.dbStamp') && e.newValue && e.newValue.indexOf(Db.tabId + ':') !== 0) Boot.block();
    });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Db.flush(); });
    window.addEventListener('pagehide', function () { Db.flush(); });
    Db.onSaveError = function (e) { Ui.msg(L.T('تعذر حفظ البيانات في المتصفح: ', 'The data could not be saved in the browser: ') + (e && e.message ? e.message : e)); };
    Store.persist();
    try { history.replaceState({ d: 0 }, ''); history.pushState({ d: 1 }, ''); } catch (e) { }
    return Lock.ensure().then(function () { return Db.init(); }).then(function () { return App.startSession(); }).then(function () {
      var s = document.getElementById('splash'); if (s && s.parentNode) s.parentNode.removeChild(s);
    }).catch(function (e) {
      console.error(e);
      var s = document.getElementById('splashText');
      if (s) s.textContent = L.T('تعذر تشغيل البرنامج: ', 'Sijna could not start: ') + (e && e.message ? e.message : e);
    });
  },
  block: function () {
    if (App.blocked) return;
    App.blocked = true;
    var ov = Ui.el('div', 'overlay blocked'), box = Ui.el('div', 'dialog');
    box.appendChild(Ui.el('div', 'dtext', L.T('تم فتح سجنى في نافذة أو تبويب آخر. تم إيقاف هذه النافذة لحماية البيانات.', 'Sijna was opened in another window or tab. This one was stopped to protect the data.')));
    box.appendChild(Ui.button(L.T('إعادة التحميل', 'Reload'), true, function () { location.reload(); }));
    ov.appendChild(box); document.body.appendChild(ov);
  }
};

// ====================================================================== 1.2.0 audit log (administrator only)
var AUDIT_GROUPS = [
  { ar: 'كل العمليات', en: 'All actions', acts: null },
  { ar: 'إضافة سجين', en: 'Added records', acts: ['ADD_PRISONER'] },
  { ar: 'تعديل سجين', en: 'Edited records', acts: ['EDIT_PRISONER'] },
  { ar: 'حذف سجين', en: 'Deleted records', acts: ['DELETE_PRISONER', 'PURGE_PRISONER'] },
  { ar: 'استعادة سجين محذوف', en: 'Restored records', acts: ['RESTORE_PRISONER'] },
  { ar: 'الطباعة', en: 'Printing', acts: ['PRINT', 'PRINT_POSTCARD', 'PDF'] },
  { ar: 'الدخول والخروج', en: 'Sign-in / sign-out', acts: ['LOGIN', 'ADMIN_LOGIN', 'LOGOUT'] },
  { ar: 'المستخدمون وكلمات المرور', en: 'Users and passwords', acts: ['ADD_USER', 'EDIT_USER', 'DELETE_USER', 'RESET_PASSWORD', 'CHANGE_PASSWORD', 'REPLACE_OLD_USER', 'USERS_MIGRATION'] },
  { ar: 'النسخ الاحتياطي وتبادل البيانات', en: 'Backup and data exchange', acts: ['BACKUP', 'AUTO_BACKUP', 'BACKUP_COPY', 'RESTORE', 'EXPORT', 'EXPORT_TO_PC', 'IMPORT_OTHER_PC', 'IMPORT_EXTERNAL_BASIC', 'IMPORT_EXTERNAL_CHARGES', 'LEGACY_MIGRATION'] },
  { ar: 'الإعدادات والسنوات', en: 'Settings and years', acts: ['HIJRI_ADJUST', 'BRANCH_INFO', 'OWNERSHIP_NOTICE', 'PRINT_DESIGN', 'PRINT_DESIGN_HEADER', 'PRINT_DESIGN_IMPORT', 'PRINT_DESIGN_RESET', 'DEFINITIONS', 'LOCATIONS', 'LANGUAGE',
    'ADD_YEAR', 'DEFAULT_YEAR', 'CLOSE_YEAR', 'REOPEN_YEAR', 'DELETE_YEAR', 'KIOSK_ON', 'KIOSK_OFF', 'KIOSK_EXIT_BY'] }
];
var AUDIT_NAMES = {
  ADD_PRISONER: ['إضافة سجين', 'Record added'], EDIT_PRISONER: ['تعديل سجين', 'Record edited'], DELETE_PRISONER: ['حذف سجين', 'Record deleted'],
  PURGE_PRISONER: ['حذف نهائي لسجين', 'Record deleted permanently'], RESTORE_PRISONER: ['استعادة سجين', 'Record restored'],
  PRINT: ['طباعة', 'Printed'], PRINT_POSTCARD: ['طباعة بطاقة بريدية', 'Postcard printed'], PDF: ['حفظ PDF', 'Saved as PDF'],
  LOGIN: ['تسجيل دخول', 'Signed in'], ADMIN_LOGIN: ['دخول مدير النظام', 'Administrator sign-in'], LOGOUT: ['تسجيل خروج', 'Signed out'],
  ADD_USER: ['إضافة مستخدم', 'User added'], EDIT_USER: ['تعديل مستخدم', 'User edited'], DELETE_USER: ['حذف مستخدم', 'User deleted'],
  RESET_PASSWORD: ['إعادة تعيين كلمة المرور', 'Password reset'], CHANGE_PASSWORD: ['تغيير كلمة المرور', 'Password changed'],
  BACKUP: ['نسخة احتياطية', 'Backup'], AUTO_BACKUP: ['نسخة احتياطية تلقائية', 'Automatic backup'], RESTORE: ['استرجاع نسخة احتياطية', 'Backup restored'],
  EXPORT_TO_PC: ['إرسال للكمبيوتر', 'Sent to the PC'], IMPORT_OTHER_PC: ['استلام بيانات', 'Data received'],
  HIJRI_ADJUST: ['تعديل التاريخ الهجري', 'Hijri date adjustment'], BRANCH_INFO: ['معلومات الشعبة', 'Branch info'],
  ADD_YEAR: ['إضافة سنة', 'Year added'], DEFAULT_YEAR: ['سنة افتراضية', 'Default year'], CLOSE_YEAR: ['اغلاق سنة', 'Year closed'], REOPEN_YEAR: ['اعادة فتح سنة', 'Year re-opened'], DELETE_YEAR: ['حذف سنة', 'Year deleted']
};
function auditName(a) { var n = AUDIT_NAMES[a]; return n ? L.T(n[0], n[1]) : a; }
function auditClass(a) { return /^(ADD_PRISONER|RESTORE_PRISONER)$/.test(a) ? 'add' : (/^(DELETE_|PURGE_)/.test(a) ? 'del' : (/^(PRINT|PDF)/.test(a) && a.indexOf('PRINT_DESIGN') < 0 ? 'print' : '')); }
function isoDate(s) { var g = Hijri.parseGregorian(s || ''); return g ? Txt.pad(g[0], 4) + '-' + Txt.pad(g[1], 2) + '-' + Txt.pad(g[2], 2) : ''; }

function AuditScreen() { this.flt = { group: 0, user: '', from: '', to: '', text: '' }; this.limit = 200; }
AuditScreen.prototype.title = function () { return L.T('سجل العمليات', 'Audit log'); };
AuditScreen.prototype.where = function () {
  var f = this.flt, w = [], a = [], g = AUDIT_GROUPS[f.group] || AUDIT_GROUPS[0];
  if (g.acts) { w.push('action IN (' + g.acts.map(function () { return '?'; }).join(',') + ')'); a = a.concat(g.acts); }
  if (f.user) { w.push('user_code=? COLLATE NOCASE'); a.push(f.user); }
  var from = isoDate(f.from), to = isoDate(f.to);
  if (from) { w.push('time>=?'); a.push(from + ' 00:00:00'); }
  if (to) { w.push('time<=?'); a.push(to + ' 23:59:59'); }
  var t = Txt.digits(f.text || '').trim();
  if (t) { var like = '%' + t.replace(/[%_\\]/g, '\\$&') + '%'; w.push("(IFNULL(details,'') LIKE ? ESCAPE '\\' OR action LIKE ? ESCAPE '\\' OR IFNULL(pc,'') LIKE ? ESCAPE '\\')"); a.push(like, like, like); }
  return { sql: w.length ? ' WHERE ' + w.join(' AND ') : '', args: a };
};
AuditScreen.prototype.rows = function (limit) {
  var q = this.where();
  return Db.query.apply(null, ['SELECT id,time,user_code,pc,action,details FROM audit_log' + q.sql + ' ORDER BY time DESC, id DESC' + (limit ? ' LIMIT ' + (limit | 0) : '')].concat(q.args));
};
AuditScreen.prototype.count = function () { var q = this.where(); return Txt.toInt(Db.scalar.apply(null, ['SELECT COUNT(*) FROM audit_log' + q.sql].concat(q.args)), 0); };
AuditScreen.prototype.build = function () {
  var self = this, l = Ui.page(), f = this.flt;
  if (!Session.isAdmin()) { l.appendChild(Ui.label(L.T('غير مصرح: يلزم حساب مدير النظام', 'Not allowed: an administrator account is needed'), 'grey')); return l; }
  var box = Ui.el('div', 'auditfilters');
  var grp = Ui.spinner(AUDIT_GROUPS.map(function (g) { return L.T(g.ar, g.en); }), f.group);
  var users = [''].concat(Db.query("SELECT DISTINCT user_code AS u FROM audit_log WHERE IFNULL(user_code,'')<>'' ORDER BY user_code COLLATE NOCASE").map(function (r) { return r.u; }));
  var usel = Ui.spinner(users.map(function (u) { return u === '' ? L.T('كل المستخدمين', 'All users') : u; }), Math.max(0, users.indexOf(f.user)));
  var from = Ui.el('input', 'edit ltr auditfrom'), to = Ui.el('input', 'edit ltr auditto'), text = Ui.edit(f.text, false, false);
  from.type = 'date'; to.type = 'date'; from.dir = 'ltr'; to.dir = 'ltr'; from.value = isoDate(f.from); to.value = isoDate(f.to);
  text.className += ' audittext';
  box.appendChild(Ui.field(L.T('نوع العملية', 'Action'), grp));
  box.appendChild(Ui.field(L.T('المستخدم', 'User'), usel));
  var dr = Ui.el('div', 'daterow');
  dr.appendChild(Ui.field(L.T('من تاريخ (ميلادي)', 'From (Gregorian)'), from)); dr.appendChild(Ui.field(L.T('الى تاريخ (ميلادي)', 'To (Gregorian)'), to));
  box.appendChild(dr);
  box.appendChild(Ui.field(L.T('بحث (رقم السجين، الاسم، التفاصيل)', 'Search (prisoner no., name, details)'), text));
  l.appendChild(box);
  var cnt = Ui.el('div', 'count'), list = Ui.el('div', 'aulist'), moreBtn = Ui.button(L.T('عرض المزيد', 'Show more'), false, function () { self.limit += 200; fill(); });
  l.appendChild(Ui.row(Ui.button(L.T('مسح عوامل التصفية', 'Clear filters'), false, function () { self.flt = { group: 0, user: '', from: '', to: '', text: '' }; self.limit = 200; App.render(true); }),
    Ui.button(L.T('طباعة السجل', 'Print log'), false, function () { self.print(); })));
  l.appendChild(cnt); l.appendChild(list); l.appendChild(moreBtn);
  function fill() {
    var total = self.count(), rows = self.rows(self.limit);
    cnt.textContent = L.T('عدد العمليات: ', 'Entries: ') + total + (rows.length < total ? L.T('  (المعروض ', '  (showing ') + rows.length + ')' : '');
    list.innerHTML = '';
    if (!rows.length) list.appendChild(Ui.label(L.T('لا توجد عمليات مطابقة', 'No matching entries'), 'grey'));
    var frag = document.createDocumentFragment();
    rows.forEach(function (r) {
      var row = Ui.el('div', 'aurow'), head = Ui.el('div', 'auhead');
      var hj = Hijri.gregorianToHijriText(String(r.time || '').substring(0, 10));
      head.appendChild(Ui.el('span', 'auact ' + auditClass(r.action), auditName(r.action)));
      head.appendChild(Ui.el('span', 'auuser', L.T('المستخدم: ', 'User: ') + (r.user_code || '-')));
      head.appendChild(Ui.el('span', 'autime', r.time || ''));
      if (hj) { var hs = Ui.el('span', 'autime auhj', hj + L.T(' هـ', ' AH')); hs.dir = L.rtl() ? 'rtl' : 'ltr'; head.appendChild(hs); }
      row.appendChild(head);
      if (!Txt.empty(r.details)) row.appendChild(Ui.el('div', 'audet', r.details));
      if (!Txt.empty(r.pc)) row.appendChild(Ui.el('div', 'aupc', r.pc));
      frag.appendChild(row);
    });
    list.appendChild(frag);
    moreBtn.style.display = rows.length < total ? '' : 'none';
  }
  var timer = null;
  function changed() { f.group = grp.selectedIndex; f.user = users[usel.selectedIndex] || ''; f.from = from.value; f.to = to.value; f.text = text.value; self.limit = 200; fill(); }
  Ui.on(grp, 'change', changed); Ui.on(usel, 'change', changed); Ui.on(from, 'change', changed); Ui.on(to, 'change', changed);
  Ui.on(from, 'input', changed); Ui.on(to, 'input', changed);
  Ui.on(text, 'input', function () { clearTimeout(timer); timer = setTimeout(changed, 250); });
  fill();
  return l;
};
AuditScreen.prototype.print = function () {
  var rows = this.rows(5000).map(function (r) { return { time: r.time, user_code: r.user_code, action: auditName(r.action), details: r.details || '' }; });
  var g = AUDIT_GROUPS[this.flt.group] || AUDIT_GROUPS[0], sub = L.T(g.ar, g.en) + (this.flt.user ? '  •  ' + this.flt.user : '')
    + (isoDate(this.flt.from) ? '  •  ' + L.T('من ', 'from ') + isoDate(this.flt.from) : '') + (isoDate(this.flt.to) ? '  •  ' + L.T('الى ', 'to ') + isoDate(this.flt.to) : '');
  App.showDoc(Reports.table(L.T('سجل العمليات', 'Audit log'), sub, rows, [{ key: '#', caption: '#', weight: 5 }, { key: 'time', caption: L.T('الوقت', 'Time'), weight: 20 },
    { key: 'user_code', caption: L.T('المستخدم', 'User'), weight: 14 }, { key: 'action', caption: L.T('العملية', 'Action'), weight: 18 }, { key: 'details', caption: L.T('التفاصيل', 'Details'), weight: 43 }]));
};

// ====================================================================== 1.2.0 Hijri date adjustment (administrator only)
function HijriAdjustScreen() { }
HijriAdjustScreen.prototype.title = function () { return L.T('تعديل التاريخ الهجري', 'Hijri date adjustment'); };
HijriAdjustScreen.prototype.build = function () {
  var l = Ui.page(), cur = Hijri.getAdjust();
  if (!Session.isAdmin()) { l.appendChild(Ui.label(L.T('غير مصرح: يلزم حساب مدير النظام', 'Not allowed: an administrator account is needed'), 'grey')); return l; }
  l.appendChild(Ui.label(L.T('يُستخدم تقويم أم القرى. إذا اختلف التاريخ الهجري المعتمد لديكم بيوم (رؤية الهلال)، اختر التعديل المناسب. يطبق التعديل على تاريخ اليوم وعلى تحويل التواريخ بين الهجري والميلادي في هذا الجهاز، ولا يغير السجلات المحفوظة.',
    'Sijna uses the Umm al-Qura calendar. If your official Hijri date differs by one day (moon sighting), choose the correction. It applies to today\'s date and to every Hijri / Gregorian conversion on this device; saved records are not changed.'), 'text'));
  l.appendChild(Ui.label(L.T('التاريخ الميلادي اليوم: ', 'Gregorian date today: ') + Hijri.gregorianDisplay(Hijri.todayGregorian()), 'b'));
  var opts = Ui.el('div', 'hijriopt');
  [[-1, L.T('يوم واحد قبل (−1)', 'One day earlier (−1)')], [0, L.T('بدون تعديل (أم القرى)', 'No correction (Umm al-Qura)')], [1, L.T('يوم واحد بعد (+1)', 'One day later (+1)')]].forEach(function (o) {
    var t = Ui.item((o[0] === cur ? '✔ ' : '') + o[1] + '\n' + L.T('التاريخ الهجري اليوم: ', 'Hijri date today: ') + Hijri.todayTextWith(o[0]) + L.T(' هـ', ' AH'), function () {
      if (o[0] === Hijri.getAdjust()) return;
      Db.setSetting('HijriAdjust', o[0] === 0 ? null : String(o[0]));
      Hijri.setAdjust(o[0]);
      Db.audit('HIJRI_ADJUST', (o[0] > 0 ? '+' : '') + o[0] + ' -> ' + Hijri.todayText());
      Db.flush();
      Ui.msg(L.T('تم الحفظ. التاريخ الهجري اليوم: ', 'Saved. Hijri date today: ') + Hijri.todayText() + L.T(' هـ', ' AH'), null, function () { App.render(true); });
    }, 'card' + (o[0] === cur ? ' sel' : ''));
    t.setAttribute('data-adj', String(o[0]));
    opts.appendChild(t);
  });
  l.appendChild(opts);
  return l;
};
