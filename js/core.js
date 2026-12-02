/* Sijna Web 1.2.0 - core (port of Sijna Mobile 1.0.3: L, Txt, Hijri, Sec, Db, Session, Prisoner, Photos, PrintLayout, Exchange).
 * Plain ES2017 (iOS 13 Safari, Chrome 109 / Win7). Everything stays on this device (IndexedDB). */
'use strict';
var APP_VERSION = '1.2.0', MOBILE_REF = '1.0.3';

// ====================================================================== language
var L = {
  english: false,
  load: function () { try { L.english = localStorage.getItem('sijna.lang') === 'en'; } catch (e) { L.english = false; } },
  set: function (en) { L.english = !!en; try { localStorage.setItem('sijna.lang', en ? 'en' : 'ar'); } catch (e) { } },
  T: function (ar, en) { return L.english ? en : ar; },
  rtl: function () { return !L.english; }
};

// ====================================================================== text helpers (Txt.java)
var Txt = {
  digits: function (s) {
    if (s == null) return '';
    s = String(s);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0x660 && c <= 0x669) out += String.fromCharCode(48 + c - 0x660);
      else if (c >= 0x6F0 && c <= 0x6F9) out += String.fromCharCode(48 + c - 0x6F0);
      else out += s.charAt(i);
    }
    return out;
  },
  norm: function (s) {
    if (s == null || s === '') return '';
    s = Txt.digits(s);
    var sb = '', space = false;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i), k = s.charCodeAt(i);
      if (k >= 0x64B && k <= 0x65F) continue;
      if (k === 0x670 || k === 0x640) continue;
      if (k === 0x623 || k === 0x625 || k === 0x622 || k === 0x671) c = '\u0627';
      else if (k === 0x649 || k === 0x626) c = '\u064A';
      else if (k === 0x629) c = '\u0647';
      else if (k === 0x624) c = '\u0648';
      else if (k === 0x621) continue;
      if (/\s/.test(c)) { space = sb.length > 0; continue; }
      if (space) { sb += ' '; space = false; }
      sb += c.toLowerCase();
    }
    return sb;
  },
  join: function () {
    var parts = Array.prototype.slice.call(arguments), r = [];
    for (var i = 0; i < parts.length; i++) { var p = parts[i]; if (p == null || String(p).trim() === '') continue; r.push(String(p).trim()); }
    return r.join(' ');
  },
  empty: function (s) { return s == null || String(s).trim().length === 0; },
  nz: function (s) { return s == null ? '' : String(s); },
  toInt: function (s, def) {
    if (s == null) return def;
    var t = Txt.digits(String(s)).trim();
    if (!/^[-+]?\d+$/.test(t)) return def;
    var n = parseInt(t, 10);
    return (n > 2147483647 || n < -2147483648) ? def : n;
  },
  safeName: function (s) { return Txt.nz(s).replace(/[\\\/:*?"<>|]/g, '_').trim(); },
  pad: function (v, n) { var s = String(v); while (s.length < n) s = '0' + s; return s; }
};

// ====================================================================== Umm al-Qura Hijri (Hijri.java, same table as the desktop .NET UmAlQuraCalendar)
var Hijri = (function () {
  var START = 1318, MIN_YEAR = 1318, MAX_YEAR = 1500;
  var RAW = [0x2EA,1900,4,30,0x6E9,1901,4,19,0xED2,1902,4,9,0xEA4,1903,3,30,0xD4A,1904,3,18,0xA96,1905,3,7,0x536,1906,2,24,0xAB5,1907,2,13,0xDAA,1908,2,3,0xBA4,1909,1,23,
    0xB49,1910,1,12,0xA93,1911,1,1,0x52B,1911,12,21,0xA57,1912,12,9,0x4B6,1913,11,29,0xAB5,1914,11,18,0x5AA,1915,11,8,0xD55,1916,10,27,0xD2A,1917,10,17,0xA56,1918,10,6,
    0x4AE,1919,9,25,0x95D,1920,9,13,0x2EC,1921,9,3,0x6D5,1922,8,23,0x6AA,1923,8,13,0x555,1924,8,1,0x4AB,1925,7,21,0x95B,1926,7,10,0x2BA,1927,6,30,0x575,1928,6,18,
    0xBB2,1929,6,8,0x764,1930,5,29,0x749,1931,5,18,0x655,1932,5,6,0x2AB,1933,4,25,0x55B,1934,4,14,0xADA,1935,4,4,0x6D4,1936,3,24,0xEC9,1937,3,13,0xD92,1938,3,3,
    0xD25,1939,2,20,0xA4D,1940,2,9,0x2AD,1941,1,28,0x56D,1942,1,17,0xB6A,1943,1,7,0xB52,1943,12,28,0xAA5,1944,12,16,0xA4B,1945,12,5,0x497,1946,11,24,0x937,1947,11,13,
    0x2B6,1948,11,2,0x575,1949,10,22,0xD6A,1950,10,12,0xD52,1951,10,2,0xA96,1952,9,20,0x92D,1953,9,9,0x25D,1954,8,29,0x4DD,1955,8,18,0xADA,1956,8,7,0x5D4,1957,7,28,
    0xDA9,1958,7,17,0xD52,1959,7,7,0xAAA,1960,6,25,0x4D6,1961,6,14,0x9B6,1962,6,3,0x374,1963,5,24,0x769,1964,5,12,0x752,1965,5,2,0x6A5,1966,4,21,0x54B,1967,4,10,
    0xAAB,1968,3,29,0x55A,1969,3,19,0xAD5,1970,3,8,0xDD2,1971,2,26,0xDA4,1972,2,16,0xD49,1973,2,4,0xA95,1974,1,24,0x52D,1975,1,13,0xA5D,1976,1,2,0x55A,1976,12,22,
    0xAD5,1977,12,11,0x6AA,1978,12,1,0x695,1979,11,20,0x52B,1980,11,8,0xA57,1981,10,28,0x4AE,1982,10,18,0x976,1983,10,7,0x56C,1984,9,26,0xB55,1985,9,15,0xAAA,1986,9,5,
    0xA55,1987,8,25,0x4AD,1988,8,13,0x95D,1989,8,2,0x2DA,1990,7,23,0x5D9,1991,7,12,0xDB2,1992,7,1,0xBA4,1993,6,21,0xB4A,1994,6,10,0xA55,1995,5,30,0x2B5,1996,5,18,
    0x575,1997,5,7,0xB6A,1998,4,27,0xBD2,1999,4,17,0xBC4,2000,4,6,0xB89,2001,3,26,0xA95,2002,3,15,0x52D,2003,3,4,0x5AD,2004,2,21,0xB6A,2005,2,10,0x6D4,2006,1,31,
    0xDC9,2007,1,20,0xD92,2008,1,10,0xAA6,2008,12,29,0x956,2009,12,18,0x2AE,2010,12,7,0x56D,2011,11,26,0x36A,2012,11,15,0xB55,2013,11,4,0xAAA,2014,10,25,0x94D,2015,10,14,
    0x49D,2016,10,2,0x95D,2017,9,21,0x2BA,2018,9,11,0x5B5,2019,8,31,0x5AA,2020,8,20,0xD55,2021,8,9,0xA9A,2022,7,30,0x92E,2023,7,19,0x26E,2024,7,7,0x55D,2025,6,26,
    0xADA,2026,6,16,0x6D4,2027,6,6,0x6A5,2028,5,25,0x54B,2029,5,14,0xA97,2030,5,3,0x54E,2031,4,23,0xAAE,2032,4,11,0x5AC,2033,4,1,0xBA9,2034,3,21,0xD92,2035,3,11,
    0xB25,2036,2,28,0x64B,2037,2,16,0xCAB,2038,2,5,0x55A,2039,1,26,0xB55,2040,1,15,0x6D2,2041,1,4,0xEA5,2041,12,24,0xE4A,2042,12,14,0xA95,2043,12,3,0x52D,2044,11,21,
    0xAAD,2045,11,10,0x36C,2046,10,31,0x759,2047,10,20,0x6D2,2048,10,9,0x695,2049,9,28,0x52D,2050,9,17,0xA5B,2051,9,6,0x4BA,2052,8,26,0x9BA,2053,8,15,0x3B4,2054,8,5,
    0xB69,2055,7,25,0xB52,2056,7,14,0xAA6,2057,7,3,0x4B6,2058,6,22,0x96D,2059,6,11,0x2EC,2060,5,31,0x6D9,2061,5,20,0xEB2,2062,5,10,0xD54,2063,4,30,0xD2A,2064,4,18,
    0xA56,2065,4,7,0x4AE,2066,3,27,0x96D,2067,3,16,0xD6A,2068,3,5,0xB54,2069,2,23,0xB29,2070,2,12,0xA93,2071,2,1,0x52B,2072,1,21,0xA57,2073,1,9,0x536,2073,12,30,
    0xAB5,2074,12,19,0x6AA,2075,12,9,0xE93,2076,11,27,0x000,2077,11,17];
  var N = RAW.length / 4, ML = [], YS = [];
  function epochDay(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor((y >= 0 ? y : y - 399) / 400);
    var yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function fromEpochDay(z) {
    z += 719468;
    var era = Math.floor((z >= 0 ? z : z - 146096) / 146097);
    var doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400;
    var doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153);
    var d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    var m = mp + (mp < 10 ? 3 : -9);
    return [y + (m <= 2 ? 1 : 0), m, d];
  }
  for (var i = 0; i < N; i++) { ML.push(RAW[i * 4]); YS.push(epochDay(RAW[i * 4 + 1], RAW[i * 4 + 2], RAW[i * 4 + 3])); }
  function monthLength(y, m) { return (ML[y - START] & (1 << (m - 1))) !== 0 ? 30 : 29; }
  function fmt(y, m, d) { return Txt.pad(y, 4) + '/' + Txt.pad(m, 2) + '/' + Txt.pad(d, 2); }
  function gText(y, m, d) { return Txt.pad(y, 4) + '-' + Txt.pad(m, 2) + '-' + Txt.pad(d, 2); }
  // Intl Umm al-Qura is used only as a fallback outside the official table (1318-1500 AH), where the table cannot answer.
  var intlFmt = null;
  try { intlFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
        if (intlFmt.resolvedOptions().calendar !== 'islamic-umalqura') intlFmt = null; } catch (e) { intlFmt = null; }
  function intlHijri(day) {
    if (!intlFmt) return null;
    try {
      var parts = intlFmt.formatToParts(new Date(day * 86400000)), y = 0, m = 0, d = 0;
      for (var k = 0; k < parts.length; k++) {
        if (parts[k].type === 'year') y = parseInt(parts[k].value, 10);
        else if (parts[k].type === 'month') m = parseInt(parts[k].value, 10);
        else if (parts[k].type === 'day') d = parseInt(parts[k].value, 10);
      }
      return y > 0 && m > 0 && d > 0 ? [y, m, d] : null;
    } catch (e) { return null; }
  }
  function hijriOf(day) {
    if (day < YS[MIN_YEAR - START] || day >= YS[MAX_YEAR - START + 1]) return intlHijri(day);
    var i = MIN_YEAR - START;
    while (YS[i + 1] <= day) i++;
    var y = START + i, rest = day - YS[i], m = 1;
    while (rest >= monthLength(y, m)) { rest -= monthLength(y, m); m++; }
    return [y, m, rest + 1];
  }
  function dayOfHijri(y, m, d) { var r = YS[y - START]; for (var k = 1; k < m; k++) r += monthLength(y, k); return r + d - 1; }
  function valid(y, m, d) { return y >= MIN_YEAR && y <= MAX_YEAR && m >= 1 && m <= 12 && d >= 1 && d <= monthLength(y, m); }
  function todayEpochDay() { var c = new Date(); return epochDay(c.getFullYear(), c.getMonth() + 1, c.getDate()); }
  // 1.2.0: administrator correction of -1 / 0 / +1 day (moon sighting vs. Umm al-Qura). hijriOf/dayOfHijri stay the pure
  // Umm al-Qura table; the adjustment is applied to today's date and to every Hijri <-> Gregorian conversion of the app.
  var adjust = 0;
  function setAdjust(n) { n = parseInt(n, 10); adjust = n === 1 || n === -1 ? n : 0; return adjust; }
  function adjHijri(day) { return hijriOf(day + adjust); }
  function today() { var h = adjHijri(todayEpochDay()); return h || [1447, 1, 1]; }
  function parse(s) {
    if (s == null) return null;
    s = Txt.digits(s).trim().replace(/\\/g, '/');
    if (s.length === 0) return null;
    var y, m, d, p = s.split(/[\/\-. ]+/);
    if (p.length === 3 && /^\d+$/.test(p[0]) && /^\d+$/.test(p[1]) && /^\d+$/.test(p[2])) {
      y = parseInt(p[0], 10); m = parseInt(p[1], 10); d = parseInt(p[2], 10);
      if (y < 100 && d > 1000) { var t = y; y = d; d = t; }
    } else if (/^\d{8}$/.test(s)) { y = parseInt(s.substring(0, 4), 10); m = parseInt(s.substring(4, 6), 10); d = parseInt(s.substring(6, 8), 10); }
    else return null;
    return valid(y, m, d) ? [y, m, d] : null;
  }
  function parseGregorian(s) {
    if (s == null) return null;
    s = Txt.digits(s).trim();
    if (s.length > 10 && s.charAt(4) === '-') s = s.substring(0, 10);
    var y, m, d, p = s.split(/[\/\-.]/);
    if (p.length === 3 && /^\d+$/.test(p[0]) && /^\d+$/.test(p[1]) && /^\d+$/.test(p[2])) {
      if (p[0].length === 4) { y = +p[0]; m = +p[1]; d = +p[2]; }
      else { d = +p[0]; m = +p[1]; y = +p[2]; if (p[2].length !== 4) return null; }
    } else if (/^\d{8}$/.test(s)) { y = +s.substring(0, 4); m = +s.substring(4, 6); d = +s.substring(6, 8); }
    else return null;
    if (y < 1800 || y > 2200 || m < 1 || m > 12 || d < 1) return null;
    var back = fromEpochDay(epochDay(y, m, d));
    if (back[1] !== m || back[2] !== d) return null;
    return [y, m, d];
  }
  var H = {
    MIN_YEAR: MIN_YEAR, MAX_YEAR: MAX_YEAR, monthLength: monthLength, fmt: fmt, epochDay: epochDay, fromEpochDay: fromEpochDay,
    hijriOf: hijriOf, dayOfHijri: dayOfHijri, valid: valid, parse: parse, parseGregorian: parseGregorian, intlAvailable: !!intlFmt,
    today: today,
    todayText: function () { var h = today(); return fmt(h[0], h[1], h[2]); },
    todayYear: function () { return today()[0]; },
    todayGregorian: function () { var g = fromEpochDay(todayEpochDay()); return gText(g[0], g[1], g[2]); },
    firstDayOfYear: function (y) { return fmt(y, 1, 1); },
    lastDayOfYear: function (y) { try { return fmt(y, 12, monthLength(y, 12)); } catch (e) { return fmt(y, 12, 29); } },
    normalize: function (s) { var h = parse(s); return h ? fmt(h[0], h[1], h[2]) : ''; },
    gregorianText: function (s) { var g = parseGregorian(s); return g ? gText(g[0], g[1], g[2]) : ''; },
    gregorianDisplay: function (iso) { var g = parseGregorian(iso); return g ? Txt.pad(g[2], 2) + '/' + Txt.pad(g[1], 2) + '/' + Txt.pad(g[0], 4) : ''; },
    hijriToGregorianText: function (hj) { var h = parse(hj); if (!h) return ''; var g = fromEpochDay(dayOfHijri(h[0], h[1], h[2]) - adjust); return gText(g[0], g[1], g[2]); },
    gregorianToHijriText: function (gr) { var g = parseGregorian(gr); if (!g) return ''; var h = adjHijri(epochDay(g[0], g[1], g[2])); return h ? fmt(h[0], h[1], h[2]) : ''; },
    setAdjust: setAdjust,
    getAdjust: function () { return adjust; },
    /** today's Hijri text for a given adjustment (used by the settings screen to preview each choice) */
    todayTextWith: function (n) { var h = hijriOf(todayEpochDay() + (n === 1 || n === -1 ? n : 0)) || [1447, 1, 1]; return fmt(h[0], h[1], h[2]); },
    key: function (hj) { var h = parse(hj); return h ? Txt.pad(h[0], 4) + Txt.pad(h[1], 2) + Txt.pad(h[2], 2) : ''; },
    pad: Txt.pad
  };
  return H;
})();

// ====================================================================== bytes / base64 / utf8
var Bytes = {
  utf8: function (s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    var u = unescape(encodeURIComponent(s)), b = new Uint8Array(u.length);
    for (var i = 0; i < u.length; i++) b[i] = u.charCodeAt(i);
    return b;
  },
  fromUtf8: function (b) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b);
    var s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return decodeURIComponent(escape(s));
  },
  b64: function (b) { var s = ''; for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); },
  unb64: function (s) { var t = atob(String(s).replace(/\s+/g, '')), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; },
  readBlob: function (blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(new Uint8Array(fr.result)); };
      fr.onerror = function () { rej(fr.error || new Error('read error')); };
      fr.readAsArrayBuffer(blob);
    });
  },
  readText: function (blob) { return Bytes.readBlob(blob).then(function (b) { return Bytes.fromUtf8(b); }); },
  random: function (n) {
    var b = new Uint8Array(n), c = window.crypto || window.msCrypto;
    if (c && c.getRandomValues) c.getRandomValues(b); else for (var i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
    return b;
  }
};

// ====================================================================== PBKDF2-HMAC-SHA256, 100000 iterations (Sec.java, = desktop PasswordHasher)
var Sec = (function () {
  var ITER = 100000;
  var K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,
    0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,
    0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,
    0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  var IV = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  var W = new Uint32Array(64);
  function compress(st, blk) { // blk: Uint32Array(16)
    var i, a = st[0], b = st[1], c = st[2], d = st[3], e = st[4], f = st[5], g = st[6], h = st[7];
    for (i = 0; i < 16; i++) W[i] = blk[i];
    for (i = 16; i < 64; i++) {
      var x = W[i - 15], y = W[i - 2];
      var s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3);
      var s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
    }
    for (i = 0; i < 64; i++) {
      var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      var t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    st[0] = (st[0] + a) | 0; st[1] = (st[1] + b) | 0; st[2] = (st[2] + c) | 0; st[3] = (st[3] + d) | 0;
    st[4] = (st[4] + e) | 0; st[5] = (st[5] + f) | 0; st[6] = (st[6] + g) | 0; st[7] = (st[7] + h) | 0;
  }
  function sha256(bytes) { // full hash of a byte array
    var st = new Int32Array(IV), len = bytes.length, total = ((len + 9 + 63) >> 6) << 6, buf = new Uint8Array(total);
    buf.set(bytes); buf[len] = 0x80;
    var bits = len * 8; buf[total - 4] = (bits >>> 24) & 255; buf[total - 3] = (bits >>> 16) & 255; buf[total - 2] = (bits >>> 8) & 255; buf[total - 1] = bits & 255;
    buf[total - 5] = Math.floor(len / 0x20000000) & 255;
    var blk = new Uint32Array(16);
    for (var o = 0; o < total; o += 64) { for (var i = 0; i < 16; i++) blk[i] = (buf[o + i * 4] << 24) | (buf[o + i * 4 + 1] << 16) | (buf[o + i * 4 + 2] << 8) | buf[o + i * 4 + 3]; compress(st, blk); }
    var out = new Uint8Array(32);
    for (var j = 0; j < 8; j++) { out[j * 4] = st[j] >>> 24; out[j * 4 + 1] = st[j] >>> 16; out[j * 4 + 2] = st[j] >>> 8; out[j * 4 + 3] = st[j]; }
    return out;
  }
  function pbkdf2js(pw, salt, iter) {
    var key = pw.length > 64 ? sha256(pw) : pw, kp = new Uint8Array(64); kp.set(key);
    var ist = new Int32Array(IV), ost = new Int32Array(IV), blk = new Uint32Array(16), i, j;
    for (i = 0; i < 16; i++) blk[i] = ((kp[i * 4] ^ 0x36) << 24) | ((kp[i * 4 + 1] ^ 0x36) << 16) | ((kp[i * 4 + 2] ^ 0x36) << 8) | (kp[i * 4 + 3] ^ 0x36);
    compress(ist, blk);
    for (i = 0; i < 16; i++) blk[i] = ((kp[i * 4] ^ 0x5c) << 24) | ((kp[i * 4 + 1] ^ 0x5c) << 16) | ((kp[i * 4 + 2] ^ 0x5c) << 8) | (kp[i * 4 + 3] ^ 0x5c);
    compress(ost, blk);
    // U1 = HMAC(salt || INT(1)) computed generically
    var msg = new Uint8Array(salt.length + 4); msg.set(salt); msg[msg.length - 1] = 1;
    var ipad = new Uint8Array(64 + msg.length), opad = new Uint8Array(96);
    for (i = 0; i < 64; i++) { ipad[i] = kp[i] ^ 0x36; opad[i] = kp[i] ^ 0x5c; }
    ipad.set(msg, 64);
    opad.set(sha256(ipad), 64);
    var u = sha256(opad), U = new Int32Array(8), R = new Int32Array(8);
    for (j = 0; j < 8; j++) { U[j] = (u[j * 4] << 24) | (u[j * 4 + 1] << 16) | (u[j * 4 + 2] << 8) | u[j * 4 + 3]; R[j] = U[j]; }
    // following iterations: 32-byte message after the precomputed pad states (fixed padding for 64+32 bytes)
    var b2 = new Uint32Array(16), st = new Int32Array(8);
    for (var it = 1; it < iter; it++) {
      for (j = 0; j < 8; j++) b2[j] = U[j];
      b2[8] = 0x80000000; for (j = 9; j < 15; j++) b2[j] = 0; b2[15] = 768;
      st.set(ist); compress(st, b2);
      for (j = 0; j < 8; j++) b2[j] = st[j];
      st.set(ost); compress(st, b2);
      for (j = 0; j < 8; j++) { U[j] = st[j]; R[j] ^= st[j]; }
    }
    var out = new Uint8Array(32);
    for (j = 0; j < 8; j++) { out[j * 4] = R[j] >>> 24; out[j * 4 + 1] = R[j] >>> 16; out[j * 4 + 2] = R[j] >>> 8; out[j * 4 + 3] = R[j]; }
    return out;
  }
  var subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
  function derive(password, salt, iter) {
    var pw = Bytes.utf8(password == null ? '' : String(password));
    if (pw.length === 0) pw = new Uint8Array(1);   // an empty HMAC key equals a single zero byte (as in Sec.java)
    if (!subtle) return Promise.resolve(pbkdf2js(pw, salt, iter));
    return Promise.resolve().then(function () {
      return subtle.importKey('raw', pw, { name: 'PBKDF2' }, false, ['deriveBits']);
    }).then(function (k) {
      return subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: iter, hash: { name: 'SHA-256' } }, k, 256);
    }).then(function (bits) { return new Uint8Array(bits); }, function () { return pbkdf2js(pw, salt, iter); });
  }
  return {
    ITERATIONS: ITER, sha256: sha256, pbkdf2js: pbkdf2js, derive: derive,
    /** resolves [hash, salt, iterations] (base64) */
    hash: function (password) {
      var s = Bytes.random(16);
      return derive(password, s, ITER).then(function (h) { return [Bytes.b64(h), Bytes.b64(s), String(ITER)]; });
    },
    verify: function (password, hash, salt, iter) {
      var exp, sb;
      try { exp = Bytes.unb64(hash); sb = Bytes.unb64(salt); } catch (e) { return Promise.resolve(false); }
      if (!(iter > 0)) return Promise.resolve(false);
      return derive(password, sb, iter).then(function (act) {
        if (exp.length !== act.length) return false;
        var diff = 0; for (var i = 0; i < exp.length; i++) diff |= exp[i] ^ act[i];
        return diff === 0;
      }, function () { return false; });
    },
    policyHint: function (userCode, p) {
      if (p == null || p.length < 6) return L.T('يُفضّل أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.', 'A password of at least 6 characters is recommended.');
      if (p.toLowerCase() === String(userCode).toLowerCase()) return L.T('يُفضّل ألا تكون كلمة المرور مطابقة لرمز المستخدم.', 'It is better not to use the user code as the password.');
      return null;
    }
  };
})();

// ====================================================================== IndexedDB store (database file + photo files). Nothing leaves the device.
var Store = (function () {
  var NAME = 'sijna-web', VER = 1, dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      if (!window.indexedDB) { rej(new Error(L.T('المتصفح لا يدعم التخزين المحلي (IndexedDB)', 'This browser has no IndexedDB storage'))); return; }
      var rq = indexedDB.open(NAME, VER);
      rq.onupgradeneeded = function () {
        var d = rq.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files');
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error || new Error('IndexedDB error')); };
      rq.onblocked = function () { rej(new Error('IndexedDB blocked (close the other tabs of Sijna)')); };
    });
    return dbp;
  }
  function req(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var tx = d.transaction(store, mode), os = tx.objectStore(store), out;
        var r = fn(os);
        if (r) r.onsuccess = function () { out = r.result; };
        tx.oncomplete = function () { res(out); };
        tx.onerror = function () { rej(tx.error || new Error('IndexedDB write error')); };
        tx.onabort = function () { rej(tx.error || new Error(L.T('تعذر الحفظ: مساحة التخزين ممتلئة؟', 'Could not save: storage full?'))); };
      });
    });
  }
  var blobOk = null;   // whether this browser stores Blobs in IndexedDB (falls back to ArrayBuffer)
  function toStored(blob) {
    if (blobOk !== false) return Promise.resolve(blob);
    return Bytes.readBlob(blob).then(function (b) { return b.buffer; });
  }
  function fromStored(v) {
    if (!v) return null;
    var d = v.data;
    if (d instanceof Blob) return { blob: d, crc: v.crc, size: v.size };
    if (d) return { blob: new Blob([d], { type: v.type || 'application/octet-stream' }), crc: v.crc, size: v.size };
    return null;
  }
  return {
    open: open,
    get: function (k) { return req('kv', 'readonly', function (os) { return os.get(k); }); },
    set: function (k, v) { return req('kv', 'readwrite', function (os) { os.put(v, k); }); },
    del: function (k) { return req('kv', 'readwrite', function (os) { os.delete(k); }); },
    /** file = {blob, crc, size}; key = path inside a .sijnabak, e.g. Photos/1447/<uid>/front.jpg */
    putFile: function (key, blob, crc) {
      return toStored(blob).then(function (data) {
        var v = { data: data, crc: crc >>> 0, size: blob.size, type: blob.type || 'image/jpeg' };
        return req('files', 'readwrite', function (os) { os.put(v, key); }).then(function () { if (blobOk === null) blobOk = true; }, function (e) {
          if (blobOk === null && data instanceof Blob) { blobOk = false; return Store.putFile(key, blob, crc); }
          throw e;
        });
      });
    },
    getFile: function (key) { return req('files', 'readonly', function (os) { return os.get(key); }).then(fromStored); },
    hasFile: function (key) { return req('files', 'readonly', function (os) { return os.count(key); }).then(function (n) { return n > 0; }); },
    delFile: function (key) { return req('files', 'readwrite', function (os) { os.delete(key); }); },
    delPrefix: function (prefix) { return req('files', 'readwrite', function (os) { os.delete(IDBKeyRange.bound(prefix, prefix + '\uffff')); }); },
    fileKeys: function (prefix) {
      return req('files', 'readonly', function (os) {
        if (os.getAllKeys) return prefix ? os.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff')) : os.getAllKeys();
        return null;
      }).then(function (r) {
        if (r) return r;
        return open().then(function (d) {   // old engines without getAllKeys
          return new Promise(function (res, rej) {
            var keys = [], tx = d.transaction('files', 'readonly'), cur = tx.objectStore('files').openCursor(prefix ? IDBKeyRange.bound(prefix, prefix + '\uffff') : null);
            cur.onsuccess = function () { var c = cur.result; if (c) { keys.push(c.key); c.continue(); } };
            tx.oncomplete = function () { res(keys); };
            tx.onerror = function () { rej(tx.error); };
          });
        });
      });
    },
    clearFiles: function () { return req('files', 'readwrite', function (os) { os.clear(); }); },
    estimate: function () {
      if (navigator.storage && navigator.storage.estimate) return navigator.storage.estimate().catch(function () { return null; });
      return Promise.resolve(null);
    },
    persist: function () {
      if (navigator.storage && navigator.storage.persist) {
        return navigator.storage.persisted().then(function (p) { return p ? true : navigator.storage.persist(); }).catch(function () { return false; });
      }
      return Promise.resolve(null);
    }
  };
})();

// ====================================================================== ZIP (.sijnabak) reader / writer: stored JPEGs are never copied in memory
var Zip = (function () {
  var TABLE = (function () { var t = new Int32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
  function crc32(b, crc) { var c = (crc === undefined ? 0 : crc) ^ -1; for (var i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function dosTime(d) {
    return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
             date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
  }
  function Writer() { this.parts = []; this.central = []; this.offset = 0; this.count = 0; this.dt = dosTime(new Date()); }
  /** data: Uint8Array or Blob; crc must be given for a Blob; compress only for Uint8Array */
  Writer.prototype.add = function (name, data, crc, compress) {
    var nameB = Bytes.utf8(name), method = 0, size, comp = data, csize;
    if (data instanceof Uint8Array) {
      size = data.length; crc = crc32(data);
      if (compress && size > 64) { var z = fflate.deflateSync(data, { level: 6 }); if (z.length < size) { comp = z; method = 8; } }
      csize = comp.length;
    } else { size = data.size; csize = size; crc = crc >>> 0; }
    if (this.offset + csize > 0xFFFFFFF0) throw new Error(L.T('حجم النسخة الاحتياطية أكبر من 4 جيجابايت', 'The backup is larger than 4 GB'));
    var h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true);
    h.setUint16(10, this.dt.time, true); h.setUint16(12, this.dt.date, true); h.setUint32(14, crc, true);
    h.setUint32(18, csize, true); h.setUint32(22, size, true); h.setUint16(26, nameB.length, true); h.setUint16(28, 0, true);
    this.parts.push(new Uint8Array(h.buffer), nameB, comp);
    var c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true);
    c.setUint16(12, this.dt.time, true); c.setUint16(14, this.dt.date, true); c.setUint32(16, crc, true); c.setUint32(20, csize, true); c.setUint32(24, size, true);
    c.setUint16(28, nameB.length, true); c.setUint32(42, this.offset, true);
    this.central.push(new Uint8Array(c.buffer), nameB);
    this.offset += 30 + nameB.length + csize;
    this.count++;
    if (this.count > 65000) throw new Error('too many files for one backup');
  };
  Writer.prototype.blob = function () {
    var cdSize = 0; for (var i = 0; i < this.central.length; i++) cdSize += this.central[i].length;
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, this.count, true); e.setUint16(10, this.count, true); e.setUint32(12, cdSize, true); e.setUint32(16, this.offset, true);
    return new Blob(this.parts.concat(this.central, [new Uint8Array(e.buffer)]), { type: 'application/octet-stream' });
  };

  /** Reads the central directory of a zip Blob/File. Returns {entries: {name: entry}, get(name) -> Promise<Uint8Array>, blobOf(name) -> Promise<Blob>} */
  function read(file) {
    var size = file.size, tailLen = Math.min(size, 66000);
    return Bytes.readBlob(file.slice(size - tailLen)).then(function (tail) {
      var p = -1;
      for (var i = tail.length - 22; i >= 0; i--) if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) { p = i; break; }
      if (p < 0) throw new Error('zip: end record not found');
      var dv = new DataView(tail.buffer, tail.byteOffset + p);
      var count = dv.getUint16(10, true), cdSize = dv.getUint32(12, true), cdOff = dv.getUint32(16, true);
      if (cdOff === 0xFFFFFFFF || count === 0xFFFF) throw new Error('ZIP64 backups are not supported in the browser');
      return Bytes.readBlob(file.slice(cdOff, cdOff + cdSize)).then(function (cd) {
        var v = new DataView(cd.buffer, cd.byteOffset), o = 0, entries = {}, list = [];
        for (var n = 0; n < count && o + 46 <= cd.length; n++) {
          if (v.getUint32(o, true) !== 0x02014b50) break;
          var flags = v.getUint16(o + 8, true), method = v.getUint16(o + 10, true), crc = v.getUint32(o + 16, true), csize = v.getUint32(o + 20, true), usize = v.getUint32(o + 24, true);
          var nl = v.getUint16(o + 28, true), el = v.getUint16(o + 30, true), kl = v.getUint16(o + 32, true), lo = v.getUint32(o + 42, true);
          var nb = cd.subarray(o + 46, o + 46 + nl), name;
          if (flags & 0x800) name = Bytes.fromUtf8(nb); else { name = ''; for (var q = 0; q < nb.length; q++) name += String.fromCharCode(nb[q]); try { name = Bytes.fromUtf8(nb); } catch (e) { } }
          name = name.replace(/\\/g, '/');
          var ent = { name: name, method: method, crc: crc, csize: csize, size: usize, local: lo, dir: /\/$/.test(name) };
          entries[name] = ent; list.push(ent);
          o += 46 + nl + el + kl;
        }
        function dataStart(ent) {
          return Bytes.readBlob(file.slice(ent.local, ent.local + 30)).then(function (h) {
            var hv = new DataView(h.buffer, h.byteOffset);
            if (hv.getUint32(0, true) !== 0x04034b50) throw new Error('zip: bad local header');
            return ent.local + 30 + hv.getUint16(26, true) + hv.getUint16(28, true);
          });
        }
        function blobOf(ent) {
          if (typeof ent === 'string') ent = entries[ent];
          return dataStart(ent).then(function (s) {
            var raw = file.slice(s, s + ent.csize);
            if (ent.method === 0) return raw;
            if (ent.method !== 8) throw new Error('zip: unsupported compression ' + ent.method);
            return Bytes.readBlob(raw).then(function (b) { return new Blob([fflate.inflateSync(b)]); });
          });
        }
        function get(ent) {
          if (typeof ent === 'string') ent = entries[ent];
          return dataStart(ent).then(function (s) { return Bytes.readBlob(file.slice(s, s + ent.csize)); }).then(function (b) {
            if (ent.method === 0) return b;
            if (ent.method !== 8) throw new Error('zip: unsupported compression ' + ent.method);
            return fflate.inflateSync(b, new Uint8Array(ent.size));
          });
        }
        return { entries: entries, list: list, get: get, blobOf: blobOf };
      });
    });
  }
  return { crc32: crc32, Writer: Writer, read: read };
})();

// ====================================================================== SQLite database (exact desktop schema, Db.java) via sql.js, saved in IndexedDB
var Db = (function () {
  var SQL = null, db = null, dirty = false, timer = null, saving = null, inTx = 0;
  var PRISON_COLUMNS = ['pri_id','year_code','pri_id_print','pri_code','pri_name_1','pri_name_2','pri_name_3','pri_name_4','pri_name','name_norm',
    'doc_id','doc_date','doc_date_g','doc_place','chirst_place','chirset_date','hirset_date_g','six','pri_leght','weigh',
    'pri_adres','tel','mobil','city_code','sid_code','nat_code','suit_code','eye_code','hier_code',
    'pic_aside','pic_front','pic_pri_1','pic_pri_2','pic_1_mod','pic_2_mod',
    'grant_name','grant_conn','grant_adrs','grant_tel','grant_mob','grant_jop','grant_id','grant_pic',
    'work_name','jop_code','work_tel','car_dec','car_doc','car_motor_id','car_pic','car_color','car_id','car_model','car_remask',
    'date_h','date_g','time_write','sudi_desc','pri_area','pri_eye_galss','pri_psaaport','cartian','col_colo','main_code',
    'letter_notes','is_delete','del_by','del_da','crtby','crtda','chaby','chada','add_date_g','add_date_h'];
  function Lookup(t, c, n, ar, en, pc, sp) { this.table = t; this.codeCol = c; this.nameCol = n; this.titleAr = ar; this.titleEn = en; this.prisonCol = pc; this.special = sp; }
  Lookup.prototype.title = function () { return L.T(this.titleAr, this.titleEn); };
  var NATION = new Lookup('nation', 'nat_code', 'nat_name', 'الجنسيات', 'Nationalities', 'nat_code', false);
  var CITY = new Lookup('city', 'city_code', 'city_name', 'المدن', 'Cities', 'city_code', false);
  var JOB = new Lookup('jops', 'jop_code', 'jop_name', 'الوظائف', 'Jobs', 'jop_code', false);
  var ARREST = new Lookup('side_arrest', 'sid_code', 'side_name', 'جهات القبض', 'Arresting authorities', 'sid_code', false);
  var CHARGE = new Lookup('suit', 'suit_code', 'suit_name', 'التهم', 'Charges', 'sudi_desc', false);
  var EYE = new Lookup('col_eye', 'eye_code', 'eye_name', 'لون العين', 'Eye colours', 'eye_code', false);
  var HAIR = new Lookup('col_hire', 'hire_code', 'hire_name', 'لون الشعر', 'Hair colours', 'hier_code', false);
  var PART = new Lookup('parts', 'part_code', 'part_name', 'الشعب', 'Branches (sections)', null, false);
  var DEPT = new Lookup('mainger', 'man_code', 'man_name', 'الإدارات', 'Departments', null, true);
  var AREA = new Lookup('area', 'area_code', 'area_name', 'المناطق', 'Areas', null, true);
  var LOOKUPS = [NATION, CITY, JOB, ARREST, CHARGE, EYE, HAIR, PART, DEPT, AREA];
  var EDITABLE = [NATION, CHARGE, CITY, JOB, ARREST, EYE, HAIR];

  function schema() {
    var s = [];
    s.push("CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT)");
    s.push("CREATE TABLE IF NOT EXISTS years(year_code INTEGER PRIMARY KEY, year_stat TEXT NOT NULL DEFAULT 'Y', year_start TEXT, year_end TEXT, remask TEXT, year_def TEXT NOT NULL DEFAULT 'N')");
    s.push("CREATE TABLE IF NOT EXISTS area(area_code TEXT PRIMARY KEY, area_name TEXT, tel TEXT, fax TEXT, person TEXT, adrss TEXT, remask TEXT, pic TEXT)");
    s.push("CREATE TABLE IF NOT EXISTS mainger(man_code TEXT PRIMARY KEY, man_name TEXT NOT NULL, adrrs TEXT, tel TEXT, fax TEXT, area_code TEXT, part_code INTEGER, personal TEXT, remask TEXT, man_picr TEXT)");
    s.push("CREATE TABLE IF NOT EXISTS loc_pic(man_code TEXT PRIMARY KEY, pic TEXT, poho TEXT, temp_1 TEXT, loc_back TEXT)");
    s.push("CREATE TABLE IF NOT EXISTS users(user_code TEXT PRIMARY KEY COLLATE NOCASE, user_name_1 TEXT, user_short_name TEXT, "
      + "pass_hash TEXT NOT NULL, pass_salt TEXT NOT NULL, pass_iter INTEGER NOT NULL, must_change INTEGER NOT NULL DEFAULT 0, "
      + "is_stat TEXT NOT NULL DEFAULT 'Y', all_data TEXT NOT NULL DEFAULT 'N', man_conde TEXT, user_pic TEXT, "
      + "is_modf TEXT NOT NULL DEFAULT 'N', is_del TEXT NOT NULL DEFAULT 'N', chan_pass TEXT NOT NULL DEFAULT 'Y', "
      + "add_driver TEXT NOT NULL DEFAULT 'N', db_rec TEXT NOT NULL DEFAULT 'N', open_year TEXT NOT NULL DEFAULT 'N', "
      + "type_user TEXT NOT NULL DEFAULT 'G' CHECK(type_user IN ('S','A','G')), "
      + "failed_logins INTEGER NOT NULL DEFAULT 0, crtby TEXT, crtda TEXT, last_login TEXT, "
      + "print_imp TEXT NOT NULL DEFAULT 'N', db_bak TEXT NOT NULL DEFAULT 'N', hidden INTEGER NOT NULL DEFAULT 0)");
    s.push("CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY AUTOINCREMENT, time TEXT NOT NULL, user_code TEXT, pc TEXT, action TEXT NOT NULL, details TEXT)");
    s.push("CREATE INDEX IF NOT EXISTS ix_audit_time ON audit_log(time)");
    LOOKUPS.forEach(function (lk) {
      if (lk.special) return;
      s.push("CREATE TABLE IF NOT EXISTS " + lk.table + "(" + lk.codeCol + " INTEGER PRIMARY KEY, " + lk.nameCol + " TEXT NOT NULL, modf TEXT, crtby TEXT, crtda TEXT, chaby TEXT, chada TEXT)");
      s.push("CREATE UNIQUE INDEX IF NOT EXISTS ux_" + lk.table + "_name ON " + lk.table + "(" + lk.nameCol + ")");
    });
    var sb = "CREATE TABLE IF NOT EXISTS prison(id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL UNIQUE";
    PRISON_COLUMNS.forEach(function (c) {
      var type = (c === 'pri_id' || c === 'year_code') ? 'INTEGER NOT NULL' : (c === 'is_delete' ? "TEXT NOT NULL DEFAULT 'N'" : 'TEXT');
      if (c === 'year_code') type += ' REFERENCES years(year_code)';
      sb += ', ' + c + ' ' + type;
    });
    sb += ', UNIQUE(year_code, pri_id))';
    s.push(sb);
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_print ON prison(year_code, pri_id_print)");
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_name ON prison(name_norm)");
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_doc ON prison(doc_id)");
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_nat ON prison(nat_code)");
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_del ON prison(is_delete, year_code)");
    s.push("CREATE INDEX IF NOT EXISTS ix_prison_add ON prison(add_date_g)");
    return s;
  }

  function norm(args) {
    var a = [];
    for (var i = 0; i < args.length; i++) { var v = args[i]; a.push(v === undefined ? null : (typeof v === 'boolean' ? (v ? 1 : 0) : v)); }
    return a;
  }
  function str(v) { return v == null ? '' : (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(v)) : (v instanceof Uint8Array ? '' : String(v))); }

  // ----- helpers that work on any sql.js Database (main or a package)
  function qExec(d, sql, args) {
    if (!args || args.length === 0) d.run(sql); else d.run(sql, norm(args));
    if (d === db && !/^\s*(SELECT|PRAGMA)/i.test(sql)) markDirty();
  }
  function qQuery(d, sql, args) {
    var st = d.prepare(sql), out = [];
    try {
      if (args && args.length) st.bind(norm(args));
      var cols = null;
      while (st.step()) {
        if (!cols) cols = st.getColumnNames();
        var v = st.get(), r = {};
        for (var i = 0; i < cols.length; i++) r[cols[i]] = str(v[i]);
        out.push(r);
      }
    } finally { st.free(); }
    return out;
  }
  function qScalar(d, sql, args) {
    var st = d.prepare(sql);
    try {
      if (args && args.length) st.bind(norm(args));
      if (!st.step()) return null;
      var v = st.get();
      return str(v[0]);
    } finally { st.free(); }
  }
  function markDirty() {
    dirty = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; Db.flush(); }, 600);
  }

  function loadEngine() {
    if (SQL) return Promise.resolve(SQL);
    function viaAsm() {
      return new Promise(function (res, rej) {
        var s = document.createElement('script'); s.src = 'lib/sql-asm.js';
        s.onload = function () { window.initSqlJs({}).then(res, rej); };
        s.onerror = function () { rej(new Error('sql-asm.js could not be loaded')); };
        document.head.appendChild(s);
      });
    }
    var p;
    if (typeof WebAssembly === 'object' && window.initSqlJs && window.SQL_WASM_B64) {
      p = Promise.resolve().then(function () {
        var bin = Bytes.unb64(window.SQL_WASM_B64);
        return window.initSqlJs({ wasmBinary: bin.buffer, locateFile: function (f) { return 'lib/' + f; } });
      }).catch(function (e) { window.initSqlJs = null; Db.engineNote = 'asm.js (' + (e && e.message) + ')'; return viaAsm(); });
    } else { Db.engineNote = 'asm.js'; window.initSqlJs = null; p = viaAsm(); }
    return p.then(function (S) { SQL = S; if (!Db.engineNote) Db.engineNote = 'WebAssembly'; return S; });
  }

  var Db = {
    SCHEMA_VERSION: 1, PRISON_COLUMNS: PRISON_COLUMNS, LOOKUPS: LOOKUPS, EDITABLE: EDITABLE,
    NATION: NATION, CITY: CITY, JOB: JOB, ARREST: ARREST, CHARGE: CHARGE, EYE: EYE, HAIR: HAIR, PART: PART, DEPT: DEPT, AREA: AREA,
    engineNote: '', schema: schema, loadEngine: loadEngine,
    qExec: qExec, qQuery: qQuery, qScalar: qScalar,
    raw: function () { return db; },
    /** opens a separate database from bytes (a package / backup); null bytes = new empty database with the schema */
    openOther: function (bytes) {
      var d = bytes ? new SQL.Database(bytes) : new SQL.Database();
      if (!bytes) schema().forEach(function (q) { d.run(q); });
      return d;
    },
    exec: function (sql) { qExec(db, sql, Array.prototype.slice.call(arguments, 1)); },
    query: function (sql) { return qQuery(db, sql, Array.prototype.slice.call(arguments, 1)); },
    scalar: function (sql) { return qScalar(db, sql, Array.prototype.slice.call(arguments, 1)); },
    exists: function (sql) { return qScalar(db, sql, Array.prototype.slice.call(arguments, 1)) != null; },
    tx: function (fn) {
      db.run('BEGIN'); inTx++;
      try { var r = fn(); db.run('COMMIT'); inTx--; markDirty(); return r; }
      catch (e) { try { db.run('ROLLBACK'); } catch (x) { } inTx--; throw e; }
    },
    now: function () { var d = new Date(); return d.getFullYear() + '-' + Txt.pad(d.getMonth() + 1, 2) + '-' + Txt.pad(d.getDate(), 2) + ' ' + Txt.pad(d.getHours(), 2) + ':' + Txt.pad(d.getMinutes(), 2) + ':' + Txt.pad(d.getSeconds(), 2); },
    machine: function () { return 'Web ' + (navigator.platform || '') + ' ' + (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'iOS' : (/Android/.test(navigator.userAgent) ? 'Android' : 'PC')); },

    /** bytes of the whole database file (sqlite format, same as the desktop / mobile sijna.db) */
    exportBytes: function () {
      if (inTx) throw new Error('export inside a transaction');
      var b = db.export();
      try { db.run('PRAGMA foreign_keys=ON'); } catch (e) { }
      return b;
    },
    /** saves the database file to IndexedDB now (returns a promise) */
    flush: function () {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!db) return Promise.resolve();
      if (saving) return saving.then(function () { return dirty ? Db.flush() : null; });
      if (!dirty) return Promise.resolve();
      if (inTx) { markDirty(); return Promise.resolve(); }
      dirty = false;
      var bytes = Db.exportBytes();
      saving = Store.set('db', bytes).then(function () {
        saving = null;
        try { localStorage.setItem('sijna.dbStamp', Db.tabId + ':' + Date.now()); } catch (e) { }
      }, function (e) { saving = null; dirty = true; Db.lastSaveError = e; if (Db.onSaveError) Db.onSaveError(e); throw e; });
      return saving;
    },
    tabId: Math.random().toString(36).slice(2),

    /** Opens the stored database (or creates it) and runs the 1.0.3 migrations. */
    init: function (bytes) {
      return loadEngine().then(function () {
        return bytes ? bytes : Store.get('db');
      }).then(function (stored) {
        if (db) { try { db.close(); } catch (e) { } }
        db = stored ? new SQL.Database(stored instanceof Uint8Array ? stored : new Uint8Array(stored)) : new SQL.Database();
        try { db.run('PRAGMA foreign_keys=ON'); } catch (e) { }
        schema().forEach(function (q) { db.run(q); });
        Db.ensureColumn('users', 'print_imp', "TEXT NOT NULL DEFAULT 'N'");
        Db.ensureColumn('users', 'hidden', 'INTEGER NOT NULL DEFAULT 0');
        Db.ensureColumn('users', 'db_bak', "TEXT NOT NULL DEFAULT 'N'");
        Hijri.setAdjust(Db.getSetting('HijriAdjust', '0'));
        var p = Promise.resolve();
        if (Txt.toInt(Db.scalar('SELECT COUNT(*) FROM users'), 0) === 0) p = p.then(Db.seed);
        return p.then(Db.migrateUsers2013).then(Db.migrateUsers2014).then(function () {
          Db.migrateBackupRight2014();
          if (Txt.toInt(Db.scalar('SELECT COUNT(*) FROM years'), 0) === 0) {
            var y = Hijri.todayYear();
            Db.exec("INSERT INTO years(year_code,year_stat,year_start,year_end,remask,year_def) VALUES(?,'Y',?,?,'','Y')", y, Hijri.firstDayOfYear(y), Hijri.lastDayOfYear(y));
          }
          Db.exec("INSERT OR REPLACE INTO settings(key,value) VALUES('SchemaVersion',?)", String(Db.SCHEMA_VERSION));
          dirty = true;
          return Db.flush();
        });
      });
    },

    ensureColumn: function (table, column, def) {
      var cols = Db.query('PRAGMA table_info(' + table + ')');
      for (var i = 0; i < cols.length; i++) if (cols[i].name.toLowerCase() === column.toLowerCase()) return;
      Db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' ' + def);
    },

    seed: function () {
      var now = Db.now();
      return Db.addDefaultAccountsPrepared(now).then(function (pre) {
        Db.tx(function () {
          Db.addDefaultAccounts(pre, now, '1');
          var y = Hijri.todayYear();
          Db.exec("INSERT OR IGNORE INTO years(year_code,year_stat,year_start,year_end,remask,year_def) VALUES(?,'Y',?,?,'','Y')", y, Hijri.firstDayOfYear(y), Hijri.lastDayOfYear(y));
          Db.exec("INSERT OR IGNORE INTO area(area_code,area_name,person,adrss,tel) VALUES('001','الأمن العام - الأدلة الجنائية','','','')");
          Db.exec("INSERT OR IGNORE INTO parts(part_code,part_name,crtby,crtda) VALUES(1,'شعبة التصوير','DBA',?)", now);
          Db.exec("INSERT OR IGNORE INTO mainger(man_code,man_name,area_code,part_code) VALUES('1','ادارة الحاسب الالي','001',1)");
          Db.exec("UPDATE users SET man_conde='1'");
          seedList('nation', 'nat_code', 'nat_name', now, ['سعودي','مصري','سوري','هندي','باكستاني','فلبيني','يمني','سوداني','صومالي',
            'لبناني','اردني','مغربي','تونسي','جزائري','بنغلاديشي','اثيوبي','اندونيسي','نيبالي','سريلانكي','افغاني','اريتري','تشادي','نيجيري','فلسطيني','عراقي','غير ذلك']);
          seedList('col_eye', 'eye_code', 'eye_name', now, ['اسود','بني','عسلي','اخضر','ازرق','رمادي','غير ذلك']);
          seedList('col_hire', 'hire_code', 'hire_name', now, ['اسود','بني','اشقر','اصفر','احمر','ابيض','اشيب','اصلع','غير ذلك']);
          seedList('city', 'city_code', 'city_name', now, ['الرياض','جدة','مكة المكرمة','المدينة المنورة','الدمام','الخبر','الطائف',
            'تبوك','بريدة','ابها','جازان','نجران','حائل','الجوف','عرعر','الباحة']);
        });
      });
    },

    /** inserts a user with a precomputed hash h = [hash, salt, iter] */
    addUserHashed: function (code, name, shortName, h, type, now) {
      var yn = type !== 'G' ? 'Y' : 'N';
      Db.exec("INSERT OR IGNORE INTO users(user_code,user_name_1,user_short_name,pass_hash,pass_salt,pass_iter,must_change,is_stat,all_data,"
        + "is_modf,is_del,chan_pass,add_driver,db_rec,db_bak,open_year,type_user,crtby,crtda) VALUES(?,?,?,?,?,?,1,'Y',?,?,?,'Y',?,?,?,?,?,'DBA',?)",
        code, name, shortName, h[0], h[1], parseInt(h[2], 10), yn, yn, yn, yn, yn, yn, yn, type, now);
    },
    addUser: function (code, name, shortName, password, type, now) {
      return Sec.hash(password).then(function (h) { Db.addUserHashed(code, name, shortName, h, type, now); });
    },
    /** hashes needed by addDefaultAccounts (async part) */
    addDefaultAccountsPrepared: function () {
      var need = {};
      var ps = [];
      if (!Db.exists('SELECT 1 FROM users WHERE user_code=?', Session.ADMIN_NAME)) ps.push(Sec.hash(Session.ADMIN_DEFAULT_PASSWORD).then(function (h) { need.admin = h; }));
      if (!Db.exists('SELECT 1 FROM users WHERE user_code=?', Session.DEFAULT_USER_NAME)) ps.push(Sec.hash('').then(function (h) { need.user = h; }));
      return Promise.all(ps).then(function () { return need; });
    },
    /** "Administrator" (type S, every right) and the built-in restricted "User" (no password: see all records, modify prisoner data,
     *  database backup only, print design import). Existing accounts are kept. */
    addDefaultAccounts: function (pre, now, dept) {
      if (pre.admin && !Db.exists('SELECT 1 FROM users WHERE user_code=?', Session.ADMIN_NAME)) {
        Db.addUserHashed(Session.ADMIN_NAME, 'Administrator', 'Administrator', pre.admin, 'S', now);
        Db.exec("UPDATE users SET must_change=0, print_imp='Y', db_bak='Y', db_rec='Y', man_conde=? WHERE user_code=?", dept, Session.ADMIN_NAME);
      }
      if (pre.user && !Db.exists('SELECT 1 FROM users WHERE user_code=?', Session.DEFAULT_USER_NAME)) {
        Db.addUserHashed(Session.DEFAULT_USER_NAME, 'User', 'User', pre.user, 'G', now);
        Db.exec("UPDATE users SET must_change=0, is_stat='Y', all_data='Y', is_modf='Y', is_del='N', chan_pass='N', add_driver='N', db_rec='N', db_bak='Y', "
          + "open_year='N', print_imp='Y', man_conde=? WHERE user_code=?", dept, Session.DEFAULT_USER_NAME);
      }
    },
    ensureDefaultAccounts: function () {
      return Db.addDefaultAccountsPrepared().then(function (pre) { Db.addDefaultAccounts(pre, Db.now(), Session.department()); });
    },
    department0: function () { try { return Session.department(); } catch (e) { return '1'; } },

    migrateUsers2013: function () {
      if (Db.getSetting('UsersV2013', '') === '1') return Promise.resolve();
      return Db.addDefaultAccountsPrepared().then(function (pre) {
        Db.tx(function () {
          var dept = Txt.nz(Db.scalar("SELECT man_conde FROM users WHERE user_code IN ('1','99') AND IFNULL(man_conde,'')<>'' ORDER BY user_code LIMIT 1"));
          if (dept.length === 0) dept = Db.department0();
          Db.addDefaultAccounts(pre, Db.now(), dept);
          Db.exec("UPDATE users SET is_stat='N' WHERE user_code IN ('99','1')");
          Db.setSetting('UsersV2013', '1');
          Db.exec("INSERT INTO audit_log(time,user_code,pc,action,details) VALUES(?,'SYSTEM',?,'USERS_MIGRATION','1.0.3: Administrator + User added, 99 / 1 deactivated')", Db.now(), Db.machine());
        });
      });
    },
    /** One-time (1.0.3): Administrator active, type S, every right, unlocked, default password when never used; "User" ensured;
     *  every other (old) account removed, or kept hidden + inactive when the history refers to it. */
    migrateUsers2014: function () {
      if (Db.getSetting('UsersV2014', '') === '1') return Promise.resolve();
      var pre, fixPass = null;
      return Db.addDefaultAccountsPrepared().then(function (p) {
        pre = p;
        Db.addDefaultAccounts(pre, Db.now(), Db.department0());
        var t = Db.query('SELECT pass_hash,pass_salt,pass_iter,last_login FROM users WHERE user_code=?', Session.ADMIN_NAME);
        if (t.length && t[0].last_login.length === 0)
          return Sec.verify(Session.ADMIN_DEFAULT_PASSWORD, t[0].pass_hash, t[0].pass_salt, Txt.toInt(t[0].pass_iter, 0)).then(function (ok) {
            if (!ok) return Sec.hash(Session.ADMIN_DEFAULT_PASSWORD).then(function (h) { fixPass = h; });
          });
      }).then(function () {
        Db.tx(function () {
          Db.exec("UPDATE users SET is_stat='Y', type_user='S', all_data='Y', is_modf='Y', is_del='Y', chan_pass='Y', add_driver='Y', db_rec='Y', db_bak='Y', "
            + "open_year='Y', print_imp='Y', failed_logins=0 WHERE user_code=?", Session.ADMIN_NAME);
          if (fixPass) Db.exec('UPDATE users SET pass_hash=?, pass_salt=?, pass_iter=?, must_change=0 WHERE user_code=?', fixPass[0], fixPass[1], parseInt(fixPass[2], 10), Session.ADMIN_NAME);
          Db.exec('UPDATE users SET must_change=0 WHERE user_code IN (?,?)', Session.ADMIN_NAME, Session.DEFAULT_USER_NAME);
          Db.exec("UPDATE users SET is_stat='N' WHERE user_code IN ('99','1')");
          var rh = Db.removeOldUsers();
          Db.setSetting('UsersV2014', '1');
          Db.exec("INSERT INTO audit_log(time,user_code,pc,action,details) VALUES(?,'SYSTEM',?,'USERS_MIGRATION',?)", Db.now(), Db.machine(),
            '1.0.3: Administrator checked, User ensured; old users removed: ' + rh[0] + ', hidden (kept for history): ' + rh[1]);
        });
      });
    },
    removeOldUsers: function () {
      var removed = 0, hidden = 0;
      var refs = ['SELECT 1 FROM prison WHERE crtby=?1 OR chaby=?1 OR del_by=?1 LIMIT 1', "SELECT 1 FROM audit_log WHERE user_code=?1 AND action<>'USERS_MIGRATION' LIMIT 1"];
      LOOKUPS.forEach(function (lk) { if (!lk.special) refs.push('SELECT 1 FROM ' + lk.table + ' WHERE crtby=?1 OR chaby=?1 LIMIT 1'); });
      Db.query('SELECT user_code FROM users WHERE user_code NOT IN (?,?)', Session.ADMIN_NAME, Session.DEFAULT_USER_NAME).forEach(function (r) {
        var code = r.user_code, used = false;
        for (var i = 0; i < refs.length; i++) {
          try { if (Db.scalar(refs[i], code) != null) { used = true; break; } } catch (e) { used = true; break; }
        }
        if (used) { Db.exec("UPDATE users SET hidden=1, is_stat='N' WHERE user_code=?", code); hidden++; }
        else { Db.exec('DELETE FROM users WHERE user_code=?', code); removed++; }
      });
      return [removed, hidden];
    },
    migrateBackupRight2014: function () {
      if (Db.getSetting('UsersBackupRightV2014', '') === '1') return;
      Db.tx(function () {
        Db.exec("UPDATE users SET db_bak='Y' WHERE db_rec='Y' OR type_user IN ('A','S')");
        Db.exec("UPDATE users SET db_bak='Y', db_rec='N', print_imp='Y' WHERE user_code=?", Session.DEFAULT_USER_NAME);
        Db.exec("UPDATE users SET db_bak='Y', db_rec='Y', print_imp='Y' WHERE user_code=?", Session.ADMIN_NAME);
        Db.setSetting('UsersBackupRightV2014', '1');
        Db.exec("INSERT INTO audit_log(time,user_code,pc,action,details) VALUES(?,'SYSTEM',?,'USERS_MIGRATION','1.0.3: backup right separated from restore (User: backup only)')", Db.now(), Db.machine());
      });
    },

    getSetting: function (key, def) {
      try { var v = Db.scalar('SELECT value FROM settings WHERE key=?', key); return v == null ? def : v; } catch (e) { return def; }
    },
    setSetting: function (key, value) {
      if (value == null) Db.exec('DELETE FROM settings WHERE key=?', key);
      else Db.exec('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', key, value);
    },
    audit: function (action, details) {
      try { Db.exec('INSERT INTO audit_log(time,user_code,pc,action,details) VALUES(?,?,?,?,?)', Db.now(), Session.userCode(), Db.machine(), action, details == null ? null : details); }
      catch (e) { }
    },
    names: function (d) {
      return Db.query('SELECT ' + d.nameCol + ' AS n FROM ' + d.table + ' ORDER BY ' + d.codeCol).map(function (r) { return r.n; }).filter(function (n) { return n.length > 0; });
    },
    ensureName: function (d, name) {
      if (name == null || String(name).trim().length === 0 || d.special) return;
      name = String(name).trim();
      if (Db.exists('SELECT 1 FROM ' + d.table + ' WHERE ' + d.nameCol + '=?', name)) return;
      var next = Txt.toInt(Db.scalar('SELECT IFNULL(MAX(' + d.codeCol + '),0)+1 FROM ' + d.table), 1);
      Db.exec('INSERT INTO ' + d.table + '(' + d.codeCol + ',' + d.nameCol + ",modf,crtby,crtda) VALUES(?,?,'N',?,?)", next, name, Session.userCode(), Db.now());
    },
    inUse: function (d, name) { return d.prisonCol ? Db.exists('SELECT 1 FROM prison WHERE ' + d.prisonCol + '=? LIMIT 1', name) : false; }
  };
  function seedList(table, code, name, now, values) {
    for (var i = 0; i < values.length; i++) Db.exec('INSERT OR IGNORE INTO ' + table + '(' + code + ',' + name + ",modf,crtby,crtda) VALUES(?,?,'N','DBA',?)", i + 1, values[i], now);
  }
  return Db;
})();

// ====================================================================== session, users, rights (Session.java)
var Session = (function () {
  function User(r) {
    function yn(c) { return r[c] === 'Y'; }
    this.code = r.user_code; this.name = r.user_name_1; this.shortName = r.user_short_name; this.department = r.man_conde; this.type = r.type_user;
    this.active = yn('is_stat'); this.allData = yn('all_data'); this.canModify = yn('is_modf'); this.canDelete = yn('is_del');
    this.canChangePass = yn('chan_pass'); this.canAddDefs = yn('add_driver'); this.canRestoreDb = yn('db_rec'); this.canOpenYear = yn('open_year');
    this.mustChange = Txt.toInt(r.must_change, 0) === 1;
    this.canImportPrintDesign = ('print_imp' in r) && yn('print_imp');
    this.canBackupDb = ('db_bak' in r) ? yn('db_bak') : yn('db_rec');
  }
  User.prototype.isTech = function () { return this.type === 'S'; };
  User.prototype.isAdmin = function () { return this.type === 'A'; };
  var S = {
    user: null, year: 0, User: User, MAX_FAILED: 5,
    ADMIN_NAME: 'Administrator', ADMIN_DEFAULT_PASSWORD: 'Tech$upport@123', DEFAULT_USER_NAME: 'User',
    levelName: function (t) {
      if (t === 'S') return L.T('مدير النظام (كل الصلاحيات)', 'Administrator (all rights)');
      if (t === 'A') return L.T('مدير النظام', 'System administrator');
      return L.T('مستخدم محدد', 'Restricted user');
    },
    userCode: function () { return S.user == null ? 'SYSTEM' : S.user.code; },
    userName: function () { var u = S.user; return u == null ? '' : (Txt.empty(u.shortName) ? (Txt.empty(u.name) ? u.code : u.name) : u.shortName); },
    notG: function () { return S.user != null && S.user.type !== 'G'; },
    seesAll: function () { return S.user != null && (S.notG() || S.user.allData); },
    canModify: function () { return S.user != null && (S.notG() || S.user.canModify); },
    canDelete: function () { return S.user != null && (S.notG() || S.user.canDelete); },
    canAddDefs: function () { return S.user != null && (S.notG() || S.user.canAddDefs); },
    canRestoreDb: function () { return S.user != null && (S.notG() || S.user.canRestoreDb); },
    canBackupDb: function () { return S.user != null && (S.notG() || S.user.canBackupDb || S.user.canRestoreDb); },
    canImportPrintDesign: function () { return S.user != null && (S.notG() || S.user.canImportPrintDesign); },
    canOpenYear: function () { return S.user != null && (S.notG() || S.user.canOpenYear); },
    canChangePass: function () { return S.user != null && (S.notG() || S.user.canChangePass); },
    isAdmin: function () { return S.user != null && (S.user.isAdmin() || S.user.isTech()); },
    department: function () { return Db.getSetting('Department', '1'); },

    findUser: function (name) {
      name = Txt.digits(Txt.nz(name)).trim();
      if (name.length === 0) return null;
      var t = Db.query('SELECT * FROM users WHERE user_code=? COLLATE NOCASE AND IFNULL(hidden,0)=0', name);
      if (t.length) return t[0];
      t = Db.query("SELECT * FROM users WHERE is_stat='Y' AND IFNULL(hidden,0)=0 AND (user_name_1=? COLLATE NOCASE OR user_short_name=? COLLATE NOCASE)", name, name);
      return t.length === 1 ? t[0] : null;
    },
    verifyPassword: function (password, hash, salt, iter) {
      password = Txt.nz(password);
      return Sec.verify(password, hash, salt, iter).then(function (ok) {
        if (ok) return true;
        var d = Txt.digits(password);
        return d !== password ? Sec.verify(d, hash, salt, iter) : false;
      });
    },
    /** resolves {err} or {user} */
    authenticate: function (name, password) {
      if (Txt.nz(name).trim().length === 0) return Promise.resolve({ err: L.T('يرجى إدخال اسم المستخدم', 'Please enter the user name') });
      var r = S.findUser(name);
      if (r == null) return Promise.resolve({ err: L.T('اسم المستخدم غير موجود', 'User name not found') });
      var code = r.user_code;
      if (r.is_stat !== 'Y') return Promise.resolve({ err: L.T('هذا المستخدم غير نشط ... يرجى الاتصال بمدير النظام', 'This user is not active. Contact the system administrator.') });
      if (Txt.toInt(r.failed_logins, 0) >= S.MAX_FAILED)
        return Promise.resolve({ err: L.T('تم إيقاف الحساب بعد محاولات دخول خاطئة متكررة ... يرجى الاتصال بمدير النظام لإعادة تعيين كلمة المرور',
          'The account is locked after repeated wrong passwords. Ask the administrator to reset the password.') });
      return S.verifyPassword(password, r.pass_hash, r.pass_salt, Txt.toInt(r.pass_iter, 0)).then(function (ok) {
        if (!ok) { Db.exec('UPDATE users SET failed_logins=failed_logins+1 WHERE user_code=?', code); return { err: L.T('كلمة المرور غير صحيحة', 'Wrong password') }; }
        Db.exec('UPDATE users SET failed_logins=0, last_login=? WHERE user_code=?', Db.now(), code);
        return { user: new User(r) };
      });
    },
    login: function (name, password) {
      return S.authenticate(name, password).then(function (res) {
        if (res.err) return res.err;
        S.user = res.user; S.year = S.defaultYear();
        Db.audit('LOGIN', 'web');
        return null;
      });
    },
    adminLogin: function (name, password) {
      return S.authenticate(name, password).then(function (res) {
        var err = res.err;
        if (!err && !(res.user.isAdmin() || res.user.isTech())) err = L.T('غير مصرح: يلزم حساب مدير النظام', 'Not allowed: an administrator account is needed');
        if (err) return err;
        var before = S.userCode();
        S.user = res.user;
        if (S.year === 0) S.year = S.defaultYear();
        Db.audit('ADMIN_LOGIN', 'web, from ' + before);
        return null;
      });
    },
    otherActiveUsers: function () {
      return Txt.toInt(Db.scalar("SELECT COUNT(*) FROM users WHERE user_code NOT IN (?,?) AND is_stat='Y' AND IFNULL(hidden,0)=0", S.ADMIN_NAME, S.DEFAULT_USER_NAME), 0);
    },
    /** while no active account exists besides "Administrator" and "User", the app opens directly as the built-in "User" */
    autoLogin: function () {
      if (S.otherActiveUsers() > 0) return Promise.resolve(false);
      var p = Promise.resolve();
      if (!Db.exists('SELECT 1 FROM users WHERE user_code=?', S.DEFAULT_USER_NAME)) p = Db.ensureDefaultAccounts();
      return p.then(function () {
        var t = Db.query('SELECT * FROM users WHERE user_code=?', S.DEFAULT_USER_NAME);
        if (!t.length) return false;
        var r = t[0];
        if (r.is_stat !== 'Y' || Txt.toInt(r.hidden, 0) !== 0 || r.type_user !== 'G') return false;
        Db.exec('UPDATE users SET failed_logins=0, last_login=? WHERE user_code=?', Db.now(), r.user_code);
        S.user = new User(r); S.year = S.defaultYear();
        Db.audit('LOGIN', 'web, automatic (default user)');
        return true;
      }).catch(function () { return false; });
    },
    checkPassword: function (code, password) {
      var t = Db.query('SELECT pass_hash,pass_salt,pass_iter FROM users WHERE user_code=?', code);
      if (!t.length) return Promise.resolve(false);
      return S.verifyPassword(password, t[0].pass_hash, t[0].pass_salt, Txt.toInt(t[0].pass_iter, 0));
    },
    setPassword: function (code, newPassword, mustChange) {
      return Sec.hash(Txt.nz(newPassword)).then(function (h) {
        Db.exec('UPDATE users SET pass_hash=?, pass_salt=?, pass_iter=?, must_change=?, failed_logins=0 WHERE user_code=?', h[0], h[1], parseInt(h[2], 10), mustChange ? 1 : 0, code);
      });
    },
    yearExists: function (y) { return Db.exists('SELECT 1 FROM years WHERE year_code=?', y); },
    yearOpen: function (y) { return Db.scalar('SELECT year_stat FROM years WHERE year_code=?', y) === 'Y'; },
    defaultYear: function () {
      var o = Db.scalar("SELECT year_code FROM years WHERE year_def='Y' ORDER BY year_code DESC LIMIT 1");
      if (o == null) o = Db.scalar("SELECT year_code FROM years WHERE year_stat='Y' ORDER BY year_code DESC LIMIT 1");
      if (o == null) o = Db.scalar('SELECT MAX(year_code) FROM years');
      return Txt.toInt(o, Hijri.todayYear());
    },
    allYears: function () { return Db.query('SELECT year_code FROM years ORDER BY year_code DESC').map(function (r) { return Txt.toInt(r.year_code, 0); }); }
  };
  return S;
})();

// ====================================================================== prisoner record + repository (Prisoner.java)
function Prisoner() { this.id = 0; this.uid = ''; this.v = {}; }
Prisoner.prototype.get = function (c) { var s = this.v[c]; return s == null ? '' : s; };
Prisoner.prototype.set = function (c, val) { this.v[c] = val == null ? '' : String(val); };
Prisoner.prototype.year = function () { return Txt.toInt(this.get('year_code'), 0); };
Prisoner.prototype.setYear = function (y) { this.set('year_code', String(y)); };
Prisoner.prototype.priId = function () { return Txt.toInt(this.get('pri_id'), 0); };
Prisoner.prototype.setPriId = function (i) { this.set('pri_id', String(i)); };
Prisoner.prototype.number = function () { return this.get('pri_id_print'); };
Prisoner.prototype.fullName = function () { return this.get('pri_name'); };
Prisoner.prototype.deleted = function () { return this.get('is_delete') === 'Y'; };
Prisoner.prototype.buildName = function () {
  this.set('pri_name', Txt.join(this.get('pri_name_1'), this.get('pri_name_2'), this.get('pri_name_3'), this.get('pri_name_4')));
  this.set('name_norm', Txt.norm(this.get('pri_name')));
};
Prisoner.from = function (r) {
  var p = new Prisoner();
  p.id = Txt.toInt(r.id, 0); p.uid = r.uid || '';
  Db.PRISON_COLUMNS.forEach(function (c) { if (c in r) p.set(c, r[c]); });
  return p;
};
Prisoner.load = function (id) { var t = Db.query('SELECT * FROM prison WHERE id=?', id); return t.length ? Prisoner.from(t[0]) : null; };
Prisoner.byNumber = function (year, number) {
  var t = Db.query("SELECT * FROM prison WHERE year_code=? AND pri_id_print=? AND is_delete='N'", year, number);
  return t.length ? Prisoner.from(t[0]) : null;
};
Prisoner.nextPriId = function (year, d) { return Txt.toInt(Db.qScalar(d || Db.raw(), 'SELECT IFNULL(MAX(pri_id),0)+1 FROM prison WHERE year_code=?', [year]), 1); };
Prisoner.numberExists = function (year, number, excludeId) {
  return Db.exists("SELECT 1 FROM prison WHERE year_code=? AND pri_id_print=? AND id<>? AND is_delete='N' LIMIT 1", year, number, excludeId);
};
Prisoner.newUid = function () { var b = Bytes.random(16), s = ''; b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; for (var i = 0; i < 16; i++) s += Txt.pad(b[i].toString(16), 2); return s; };
Prisoner.prototype.save = function () {
  var p = this;
  p.buildName();
  var now = Db.now();
  Db.tx(function () {
    if (p.id === 0) {
      if (Txt.empty(p.uid)) p.uid = Prisoner.newUid();
      if (p.priId() <= 0 || Db.scalar('SELECT 1 FROM prison WHERE year_code=? AND pri_id=?', p.year(), p.priId()) != null) p.setPriId(Prisoner.nextPriId(p.year()));
      if (Txt.empty(p.number())) p.set('pri_id_print', String(p.priId()));
      if (Txt.empty(p.get('is_delete'))) p.set('is_delete', 'N');
      if (Txt.empty(p.get('crtby'))) { p.set('crtby', Session.userCode()); p.set('crtda', now); }
      if (Txt.empty(p.get('add_date_g'))) { p.set('add_date_g', now.substring(0, 10)); p.set('add_date_h', Hijri.todayText()); p.set('time_write', now); }
      if (Txt.empty(p.get('main_code'))) p.set('main_code', Session.department());
      p.id = Prisoner.insertRaw(Db.raw(), p);
    } else {
      p.set('chaby', Session.userCode()); p.set('chada', now);
      if (Txt.empty(p.number())) p.set('pri_id_print', String(p.priId()));
      Prisoner.updateRaw(Db.raw(), p, false);
    }
  });
  return p.id;
};
Prisoner.bindVal = function (col, val) {
  if (col === 'pri_id' || col === 'year_code') return Txt.toInt(val, 0);
  return (val == null || val === '') ? null : String(val);
};
Prisoner.insertRaw = function (d, p) {
  if (Txt.empty(p.uid)) p.uid = Prisoner.newUid();
  if (p.priId() <= 0 || Db.qScalar(d, 'SELECT 1 FROM prison WHERE year_code=? AND pri_id=?', [p.year(), p.priId()]) != null) p.setPriId(Prisoner.nextPriId(p.year(), d));
  if (Txt.empty(p.number())) p.set('pri_id_print', String(p.priId()));
  if (Txt.empty(p.get('is_delete'))) p.set('is_delete', 'N');
  if (Txt.empty(p.get('name_norm')) || Txt.empty(p.get('pri_name'))) p.buildName();
  var cols = ['uid'].concat(Db.PRISON_COLUMNS), q = cols.map(function () { return '?'; }).join(',');
  var vals = [p.uid].concat(Db.PRISON_COLUMNS.map(function (c) { return Prisoner.bindVal(c, p.get(c)); }));
  Db.qExec(d, 'INSERT INTO prison(' + cols.join(',') + ') VALUES(' + q + ')', vals);
  p.id = Txt.toInt(Db.qScalar(d, 'SELECT last_insert_rowid()', []), 0);
  return p.id;
};
Prisoner.updateRaw = function (d, p, merge) {
  p.buildName();
  var cols = Db.PRISON_COLUMNS.filter(function (c) { return c !== 'pri_id' && (merge || (c !== 'crtby' && c !== 'crtda')); });
  var vals = cols.map(function (c) { return Prisoner.bindVal(c, p.get(c)); });
  vals.push(p.id);
  Db.qExec(d, 'UPDATE prison SET ' + cols.map(function (c) { return c + '=?'; }).join(',') + ' WHERE id=?', vals);
};
Prisoner.softDelete = function (id) {
  Db.exec("UPDATE prison SET is_delete='Y', del_by=?, del_da=?, chaby=?, chada=? WHERE id=?", Session.userCode(), Db.now(), Session.userCode(), Db.now(), id);
};
Prisoner.restore = function (id) {
  var p = Prisoner.load(id);
  if (p == null || Prisoner.numberExists(p.year(), p.number(), p.id)) return false;
  Db.exec("UPDATE prison SET is_delete='N', del_by=NULL, del_da=NULL, chaby=?, chada=? WHERE id=?", Session.userCode(), Db.now(), id);
  return true;
};
Prisoner.purge = function (id) {
  var p = Prisoner.load(id);
  if (p == null) return Promise.resolve();
  Db.exec('DELETE FROM prison WHERE id=?', id);
  return Photos.deleteAll(p);
};
Prisoner.search = function (f) {
  var sb = 'SELECT id, uid, year_code, pri_id, pri_id_print, pri_name, nat_code, sudi_desc, doc_id, crtby, add_date_h, add_date_g, date_h, pic_front, pic_aside, del_by, del_da FROM prison WHERE is_delete=?';
  var a = [f.deleted ? 'Y' : 'N'];
  if (f.year != null) { sb += ' AND year_code=?'; a.push(f.year); }
  if (!Session.seesAll() && !f.deleted) { sb += ' AND crtby=?'; a.push(Session.userCode()); }
  if (!Txt.empty(f.number)) { sb += ' AND pri_id_print LIKE ?'; a.push(Txt.digits(f.number.trim()) + '%'); }
  if (!Txt.empty(f.name)) Txt.norm(f.name).split(' ').forEach(function (w) { sb += ' AND name_norm LIKE ?'; a.push('%' + w + '%'); });
  if (!Txt.empty(f.nationality)) { sb += ' AND nat_code=?'; a.push(f.nationality.trim()); }
  if (!Txt.empty(f.charge)) { sb += ' AND sudi_desc LIKE ?'; a.push('%' + f.charge.trim() + '%'); }
  if (!Txt.empty(f.docId)) { sb += ' AND (doc_id LIKE ? OR pri_psaaport LIKE ?)'; var x = Txt.digits(f.docId.trim()) + '%'; a.push(x); a.push(x); }
  if (!Txt.empty(f.fromHijri)) { sb += " AND REPLACE(add_date_h,'/','')>=?"; a.push(Hijri.key(f.fromHijri)); }
  if (!Txt.empty(f.toHijri)) { sb += " AND REPLACE(add_date_h,'/','')<=?"; a.push(Hijri.key(f.toHijri)); }
  sb += ' ORDER BY year_code DESC, pri_id DESC LIMIT ' + (f.limit || 2000);
  return Db.qQuery(Db.raw(), sb, a);
};
Prisoner.filter = function () { return { year: null, number: '', name: '', nationality: '', charge: '', docId: '', fromHijri: '', toHijri: '', deleted: false, limit: 2000 }; };

// ====================================================================== photos: JPEG files kept in IndexedDB under the desktop paths (Photos.java)
var Photos = (function () {
  var FINAL_W = 700, FINAL_H = 900, THUMB_H = 120, ORIGINAL_MAX = 2400, RATIO = 7 / 9;
  function rel(year, uid, name) { return year + '\\' + uid + '\\' + name; }
  function clean(r) { return String(r).replace(/\\/g, '/'); }
  function rooted(r) { return r.charAt(0) === '/' || (r.length > 2 && r.charAt(1) === ':'); }
  function finalKey(r) { return Txt.empty(r) || rooted(r) ? null : 'Photos/' + clean(r); }
  function originalKey(r) { return Txt.empty(r) || rooted(r) ? null : 'Originals/' + clean(r); }
  function thumbKey(k) { var i = k.lastIndexOf('.'), s = k.lastIndexOf('/'); return (i > s ? k.substring(0, i) : k) + '_t.jpg'; }
  var urls = {};   // key -> object URL cache (records list thumbnails, prints)
  var urlOrder = [];

  function canvasBlob(cv, q) {
    return new Promise(function (res, rej) {
      if (cv.toBlob) cv.toBlob(function (b) { if (b) res(b); else rej(new Error('toBlob failed')); }, 'image/jpeg', q);
      else { var d = cv.toDataURL('image/jpeg', q); var bin = Bytes.unb64(d.split(',')[1]); res(new Blob([bin], { type: 'image/jpeg' })); }
    });
  }
  function blobWithCrc(blob) { return Bytes.readBlob(blob).then(function (b) { return { blob: blob, crc: Zip.crc32(b) }; }); }
  function putBlob(key, blob) { return blobWithCrc(blob).then(function (x) { forget(key); return Store.putFile(key, x.blob, x.crc); }); }
  function forget(key) { if (urls[key]) { try { URL.revokeObjectURL(urls[key]); } catch (e) { } delete urls[key]; } }
  function resizeCanvas(src, w, h) {
    var sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
    if (w <= 0) w = Math.max(1, Math.round(sw * h / sh));
    if (h <= 0) h = Math.max(1, Math.round(sh * w / sw));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
    // step down for big reductions (better quality on old engines)
    var cur = src, cw = sw, ch = sh;
    while (cw / 2 > w && ch / 2 > h) {
      var t = document.createElement('canvas'); t.width = Math.round(cw / 2); t.height = Math.round(ch / 2);
      t.getContext('2d').drawImage(cur, 0, 0, t.width, t.height); cur = t; cw = t.width; ch = t.height;
    }
    g.drawImage(cur, 0, 0, w, h);
    return c;
  }
  function limitCanvas(src, max) {
    var w = src.width, h = src.height;
    if (w <= max && h <= max) return src;
    return w >= h ? resizeCanvas(src, max, 0) : resizeCanvas(src, 0, max);
  }
  function loadImage(blob) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { res({ img: img, url: u }); };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error(L.T('تعذر قراءة الصورة', 'The picture could not be read'))); };
      img.src = u;
    });
  }
  // EXIF orientation: modern browsers (Safari 13.1+, Chrome 81+) rotate by themselves; older ones need it done here
  var autoRotate = null;
  function detectAutoRotate() {
    if (autoRotate !== null) return Promise.resolve(autoRotate);
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () { autoRotate = img.width === 1 && img.height === 2; res(autoRotate); };
      img.onerror = function () { autoRotate = true; res(true); };
      img.src = 'data:image/jpeg;base64,/9j/4QAiRXhpZgAATU0AKgAAAAgAAQESAAMAAAABAAYAAAAAAAD/2wCEAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAf/AABEIAAEAAgMBEQACEQEDEQH/xABKAAEAAAAAAAAAAAAAAAAAAAALEAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwA/8H//2Q==';
    });
  }
  function exifOrientation(b) {
    try {
      if (b[0] !== 0xFF || b[1] !== 0xD8) return 1;
      var o = 2;
      while (o + 4 < b.length) {
        if (b[o] !== 0xFF) return 1;
        var m = b[o + 1], len = (b[o + 2] << 8) | b[o + 3];
        if (m === 0xE1 && b[o + 4] === 0x45 && b[o + 5] === 0x78) {
          var t = o + 10, le = b[t] === 0x49, dv = new DataView(b.buffer, b.byteOffset + t);
          var ifd = dv.getUint32(4, le), n = dv.getUint16(ifd, le);
          for (var i = 0; i < n; i++) { var e = ifd + 2 + i * 12; if (dv.getUint16(e, le) === 0x0112) return dv.getUint16(e + 8, le); }
          return 1;
        }
        if (m === 0xDA) return 1;
        o += 2 + len;
      }
    } catch (e) { }
    return 1;
  }
  function rotateCanvas(src, deg) {
    var c = document.createElement('canvas'), w = src.width, h = src.height;
    if (deg === 90 || deg === 270) { c.width = h; c.height = w; } else { c.width = w; c.height = h; }
    var g = c.getContext('2d');
    g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(src, -w / 2, -h / 2);
    return c;
  }
  // ---- 1.2.0 brightness / contrast. b and c are -100..100 (0 = unchanged). Done with a lookup table on the pixels
  // (canvas 'filter' is missing in older Safari). out = (v - 128) * f + 128 + b * 1.28, f = 2^(c / 50).
  function clampAdj(n) { n = Math.round(Number(n) || 0); return Math.max(-100, Math.min(100, n)); }
  function adjustLut(b, c) {
    b = clampAdj(b); c = clampAdj(c);
    var f = Math.pow(2, c / 50), lut = new Uint8ClampedArray(256);
    for (var v = 0; v < 256; v++) lut[v] = Math.round((v - 128) * f + 128 + b * 1.28);
    return lut;
  }
  /** a new canvas with brightness b / contrast c applied (the source canvas is not changed) */
  function adjustCanvas(src, b, c) {
    var out = document.createElement('canvas'); out.width = src.width; out.height = src.height;
    var g = out.getContext('2d'); g.drawImage(src, 0, 0);
    if (clampAdj(b) === 0 && clampAdj(c) === 0) return out;
    var lut = adjustLut(b, c), STRIP = 256;
    for (var y = 0; y < out.height; y += STRIP) { // strips keep the memory use low for big pictures
      var h = Math.min(STRIP, out.height - y), id = g.getImageData(0, y, out.width, h), d = id.data;
      for (var i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; }
      g.putImageData(id, 0, y);
    }
    return out;
  }
  /** automatic levels: looks at the brightness inside rect r (source pixels, e.g. the crop frame) and returns
   *  {b, c} that stretch the 1 % .. 99 % range to the full range (contrast is limited so faces do not burn out) */
  function autoAdjust(src, r) {
    r = r || { x: 0, y: 0, w: src.width, h: src.height };
    var x = Math.max(0, Math.floor(r.x)), y = Math.max(0, Math.floor(r.y));
    var w = Math.max(1, Math.min(src.width - x, Math.round(r.w))), h = Math.max(1, Math.min(src.height - y, Math.round(r.h)));
    var k = Math.min(1, 400 / Math.max(w, h)), sw = Math.max(1, Math.round(w * k)), sh = Math.max(1, Math.round(h * k));
    var c = document.createElement('canvas'); c.width = sw; c.height = sh;
    var g = c.getContext('2d'); g.drawImage(src, x, y, w, h, 0, 0, sw, sh);
    var d = g.getImageData(0, 0, sw, sh).data, hist = new Array(256), n = 0, i;
    for (i = 0; i < 256; i++) hist[i] = 0;
    for (i = 0; i < d.length; i += 4) { hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++; n++; }
    var lo = 0, hi = 255, acc = 0, cut = n * 0.01;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc > cut) { lo = i; break; } }
    acc = 0; for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc > cut) { hi = i; break; } }
    if (hi - lo < 8) return { b: 0, c: 0 }; // flat picture: nothing sensible to stretch
    var f = Math.min(2.5, Math.max(0.8, 255 / (hi - lo))), mid = (lo + hi) / 2;
    return { b: clampAdj((128 - mid) * f / 1.28), c: clampAdj(50 * Math.log(f) / Math.LN2) };
  }
  return {
    adjustLut: adjustLut, adjustCanvas: adjustCanvas, autoAdjust: autoAdjust,
    FINAL_W: FINAL_W, FINAL_H: FINAL_H, RATIO: RATIO, ORIGINAL_MAX: ORIGINAL_MAX,
    rel: rel, clean: clean, rooted: rooted, finalKey: finalKey, originalKey: originalKey, thumbKey: thumbKey, putBlob: putBlob,
    canvasBlob: canvasBlob, resizeCanvas: resizeCanvas, limitCanvas: limitCanvas, rotateCanvas: rotateCanvas, loadImage: loadImage,
    /** decodes a picture file to a canvas limited to 2400 px, EXIF orientation applied */
    loadForEditing: function (blob) {
      return Promise.all([loadImage(blob), detectAutoRotate(), Bytes.readBlob(blob.slice(0, 131072))]).then(function (r) {
        var img = r[0].img, c = document.createElement('canvas');
        var k = Math.min(1, ORIGINAL_MAX / Math.max(img.naturalWidth, img.naturalHeight));
        c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(r[0].url);
        if (!r[1]) { var o = exifOrientation(r[2]); if (o === 6) c = rotateCanvas(c, 90); else if (o === 3) c = rotateCanvas(c, 180); else if (o === 8) c = rotateCanvas(c, 270); }
        return c;
      });
    },
    /** crops rectangle r {x,y,w,h} (source pixels) to 700x900 on white */
    crop: function (src, r, outW, outH) {
      var c = document.createElement('canvas'); c.width = outW || FINAL_W; c.height = outH || FINAL_H;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
      var s = src;
      if (r.w > c.width * 2.2) { // pre-reduce big crops for quality
        var k = (c.width * 2) / r.w, t = resizeCanvas(src, Math.round(src.width * k), Math.round(src.height * k));
        s = t; r = { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k };
      }
      g.drawImage(s, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
      return c;
    },
    centerRect: function (w, h, ratio) { var cw = w, ch = w / ratio; if (ch > h) { ch = h; cw = ch * ratio; } return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch }; },
    /** saves one photo: edited 700x900 + thumbnail (+ original); updates the record's columns */
    save: function (p, front, editedCanvas, originalCanvas) {
      if (Txt.empty(p.uid)) p.uid = Prisoner.newUid();
      var r = rel(p.year(), p.uid, front ? 'front.jpg' : 'side.jpg'), fk = finalKey(r);
      return canvasBlob(editedCanvas, 0.92).then(function (b) { return putBlob(fk, b); })
        .then(function () { return canvasBlob(resizeCanvas(editedCanvas, 0, THUMB_H), 0.85); })
        .then(function (b) { return putBlob(thumbKey(fk), b); })
        .then(function () {
          p.set(front ? 'pic_front' : 'pic_aside', r);
          p.set(front ? 'pic_1_mod' : 'pic_2_mod', 'Y');
          if (!originalCanvas) return;
          return canvasBlob(limitCanvas(originalCanvas, ORIGINAL_MAX), 0.92).then(function (b) { return putBlob(originalKey(r), b); })
            .then(function () { p.set(front ? 'pic_pri_1' : 'pic_pri_2', r); });
        });
    },
    /** object URL of a stored file (cached); null when missing */
    url: function (key) {
      if (!key) return Promise.resolve(null);
      if (urls[key]) return Promise.resolve(urls[key]);
      return Store.getFile(key).then(function (f) {
        if (!f) return null;
        if (urls[key]) return urls[key];
        urls[key] = URL.createObjectURL(f.blob); urlOrder.push(key);
        if (urlOrder.length > 400) { var old = urlOrder.shift(); forget(old); }
        return urls[key];
      }).catch(function () { return null; });
    },
    finalUrl: function (p, front) { return Photos.url(finalKey(p.get(front ? 'pic_front' : 'pic_aside'))); },
    thumbUrl: function (relPath) {
      var fk = finalKey(relPath);
      if (!fk) return Promise.resolve(null);
      return Store.hasFile(thumbKey(fk)).then(function (has) {
        if (has) return Photos.url(thumbKey(fk));
        return Store.getFile(fk).then(function (f) {   // make the missing thumbnail (desktop packages always have one)
          if (!f) return null;
          return loadImage(f.blob).then(function (x) {
            var c = resizeCanvas(x.img, 0, THUMB_H); URL.revokeObjectURL(x.url);
            return canvasBlob(c, 0.85).then(function (b) { return putBlob(thumbKey(fk), b); }).then(function () { return Photos.url(thumbKey(fk)); });
          });
        });
      }).catch(function () { return null; });
    },
    /** canvas for editing: the original, else the final photo */
    loadOriginal: function (p, front) {
      var ok = originalKey(p.get(front ? 'pic_pri_1' : 'pic_pri_2')), fk = finalKey(p.get(front ? 'pic_front' : 'pic_aside'));
      return (ok ? Store.getFile(ok) : Promise.resolve(null)).then(function (f) {
        if (f) return f;
        return fk ? Store.getFile(fk) : null;
      }).then(function (f) { return f ? Photos.loadForEditing(f.blob) : null; });
    },
    deleteAll: function (p) {
      if (Txt.empty(p.uid)) return Promise.resolve();
      return Promise.all([Store.delPrefix('Photos/' + p.year() + '/' + p.uid + '/'), Store.delPrefix('Originals/' + p.year() + '/' + p.uid + '/')]);
    },
    forgetAll: function () { Object.keys(urls).forEach(forget); urlOrder = []; }
  };
})();
