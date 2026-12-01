/* Sijna Web - device activation core (shared by the app lock and keygen.html). ES2017, no dependencies.
 * Activation code = ECDSA P-256 / SHA-256 signature (raw r||s, 64 bytes, as WebCrypto produces) over
 * "SIJNA-WEB-1|" + deviceId, written as base64url. Only the PUBLIC key is in this file. */
'use strict';
var LockCore = (function () {
  var PREFIX = 'SIJNA-WEB-1|';
  var PUBLIC_JWK = { kty: 'EC', crv: 'P-256', x: 'TnlFHhjNosDrG2Q-X6t2OMerZF4WHcHem2xGjiWhw2I', y: 'OOJOE4SWiGaz6Ti3h5ldfqLTnEHgMIrazFkTkzJOznw' };
  var ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // no 0/O, 1/I/L: easy to read aloud and type
  var ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: { name: 'SHA-256' } };

  function subtle() { return (window.crypto && window.crypto.subtle) || null; }
  function utf8(s) {
    if (window.TextEncoder) return new TextEncoder().encode(s);
    var b = unescape(encodeURIComponent(s)), a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return a;
  }
  function b64urlEncode(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(t) {
    t = t.replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    var s = atob(t), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  /** new random Device ID, e.g. 7KQ4-M2XD-9HPT */
  function newDeviceId() {
    var r = new Uint8Array(12), out = '';
    window.crypto.getRandomValues(r);
    for (var i = 0; i < 12; i++) { if (i && i % 4 === 0) out += '-'; out += ALPHA.charAt(r[i] % ALPHA.length); }
    return out;
  }
  /** canonical Device ID (upper case, XXXX-XXXX-XXXX) or '' when it is not a valid ID */
  function normalizeDeviceId(s) {
    var t = String(s == null ? '' : s).toUpperCase().replace(/[\s\-_.\u200e\u200f\u202a-\u202e]/g, '');
    if (t.length !== 12) return '';
    for (var i = 0; i < 12; i++) if (ALPHA.indexOf(t.charAt(i)) < 0) return '';
    return t.substr(0, 4) + '-' + t.substr(4, 4) + '-' + t.substr(8, 4);
  }
  /** the pasted code with spaces / new lines / invisible marks removed; standard base64 is accepted too */
  function cleanCode(s) {
    return String(s == null ? '' : s).replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069"'<>]/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function sigBytes(t) {
    if (!/^[A-Za-z0-9_\-]+$/.test(t)) return null;
    try { var b = b64urlDecode(t); return b.length === 64 ? b : null; } catch (e) { return null; }
  }
  var pubKeyP = null;
  function publicKey() {
    if (!pubKeyP) pubKeyP = subtle().importKey('jwk', { kty: 'EC', crv: 'P-256', x: PUBLIC_JWK.x, y: PUBLIC_JWK.y, ext: true }, ALG, false, ['verify']);
    return pubKeyP;
  }
  function verifyOne(key, deviceId, t) {
    var sig = sigBytes(t);
    if (!sig) return Promise.resolve(false);
    return subtle().verify(SIG, key, sig, utf8(PREFIX + deviceId)).then(function (ok) { return !!ok; }, function () { return false; });
  }
  /** true when code is a valid activation code for deviceId. Dashes typed as separators are tried both ways. */
  function verify(deviceId, code) {
    if (!subtle()) return Promise.reject(new Error('NO_WEBCRYPTO'));
    var id = normalizeDeviceId(deviceId), t = cleanCode(code);
    if (!id || !t) return Promise.resolve(false);
    return publicKey().then(function (key) {
      return verifyOne(key, id, t).then(function (ok) {
        if (ok || t.indexOf('-') < 0) return ok;
        return verifyOne(key, id, t.replace(/-/g, ''));
      });
    });
  }
  /** keygen: import the private JWK from a .sijnakey file (object or text); rejects with Error('KEY_MISMATCH') / Error('KEY_BAD') */
  function importPrivate(fileOrJwk) {
    if (!subtle()) return Promise.reject(new Error('NO_WEBCRYPTO'));
    var o = fileOrJwk;
    try { if (typeof o === 'string') o = JSON.parse(o.replace(/^\uFEFF/, '')); } catch (e) { return Promise.reject(new Error('KEY_BAD')); }
    var j = o && o.jwk ? o.jwk : o;
    if (!j || j.kty !== 'EC' || j.crv !== 'P-256' || !j.d || !j.x || !j.y) return Promise.reject(new Error('KEY_BAD'));
    if (j.x !== PUBLIC_JWK.x || j.y !== PUBLIC_JWK.y) return Promise.reject(new Error('KEY_MISMATCH'));
    var clean = { kty: 'EC', crv: 'P-256', x: j.x, y: j.y, d: j.d, ext: true };
    return subtle().importKey('jwk', clean, ALG, false, ['sign']).then(function (key) {
      // prove the private part really belongs to the app's public key
      var test = newDeviceId();
      return sign(key, test).then(function (code) { return verify(test, code); }).then(function (ok) {
        if (!ok) throw new Error('KEY_MISMATCH');
        return { key: key, jwk: clean };
      });
    }, function () { throw new Error('KEY_BAD'); });
  }
  function sign(key, deviceId) {
    var id = normalizeDeviceId(deviceId);
    if (!id) return Promise.reject(new Error('BAD_DEVICE_ID'));
    // ECDSA signatures are random: sign again until the code has no '-', so dashes typed or added by chat apps can always be ignored
    var tries = 0;
    function once() {
      return subtle().sign(SIG, key, utf8(PREFIX + id)).then(function (sig) {
        var c = b64urlEncode(new Uint8Array(sig));
        return c.indexOf('-') >= 0 && ++tries < 300 ? once() : c;
      });
    }
    return once();
  }
  /** tiny IndexedDB key/value helper (own database per page, separate from the app data) */
  function idb(name) {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res, rej) {
        if (!window.indexedDB) { rej(new Error('no IndexedDB')); return; }
        var rq = indexedDB.open(name, 1);
        rq.onupgradeneeded = function () { if (!rq.result.objectStoreNames.contains('kv')) rq.result.createObjectStore('kv'); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error || new Error('IndexedDB error')); };
        rq.onblocked = function () { rej(new Error('IndexedDB blocked')); };
      });
      return dbp;
    }
    function run(mode, fn) {
      return open().then(function (d) {
        return new Promise(function (res, rej) {
          var tx = d.transaction('kv', mode), r = fn(tx.objectStore('kv')), out;
          if (r) r.onsuccess = function () { out = r.result; };
          tx.oncomplete = function () { res(out); };
          tx.onerror = tx.onabort = function () { rej(tx.error || new Error('IndexedDB error')); };
        });
      });
    }
    return {
      get: function (k) { return run('readonly', function (os) { return os.get(k); }).catch(function () { return undefined; }); },
      set: function (k, v) { return run('readwrite', function (os) { os.put(v, k); }).catch(function () { }); },
      del: function (k) { return run('readwrite', function (os) { os.delete(k); }).catch(function () { }); }
    };
  }
  /** copy text to the clipboard (Clipboard API, then the old execCommand way) */
  function copyText(text) {
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) { }
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacy(); });
    return Promise.resolve(legacy());
  }
  /** share sheet when available (iPhone / Android), else copy. Resolves 'shared' | 'copied' | 'cancelled' | 'failed' */
  function shareText(text, title) {
    if (navigator.share) {
      return navigator.share({ title: title || 'Sijna', text: text }).then(function () { return 'shared'; }, function (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
        return copyText(text).then(function (ok) { return ok ? 'copied' : 'failed'; });
      });
    }
    return copyText(text).then(function (ok) { return ok ? 'copied' : 'failed'; });
  }
  return {
    PREFIX: PREFIX, PUBLIC_JWK: PUBLIC_JWK, newDeviceId: newDeviceId, normalizeDeviceId: normalizeDeviceId, cleanCode: cleanCode,
    verify: verify, importPrivate: importPrivate, sign: sign, idb: idb, copyText: copyText, shareText: shareText,
    hasCrypto: function () { return !!subtle(); }
  };
})();
