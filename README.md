# Sijna Web 1.1.0 – offline web version of Sijna Mobile 1.0.3

Static files only (no server code, no CDN, no network calls). After the first load it works fully offline.
All data (database + photos) stays in the browser of this device (IndexedDB) and is never sent anywhere
(Content-Security-Policy `connect-src 'self'`).

Supported: iPhone/iPad Safari iOS 13+, Android Chrome, desktop Chrome / Edge (incl. Chrome 109 on Windows 7).

## How to put it online / open it
1. **HTTPS web host (recommended, needed for iPhone/Android "Add to Home Screen" and offline mode)**
   Copy the whole folder to any static HTTPS host or intranet web server (IIS, nginx, Apache, GitHub Pages, Netlify …)
   and open `https://<host>/<folder>/index.html`. The service worker (`sw.js`, cache `sijna-web-1.1.0`) then caches every file.
   - IIS: add MIME types `.webmanifest → application/manifest+json`, `.sijnabak/.sijnaprint` are only uploaded/downloaded by the browser (no server MIME needed).
2. **PC without a server (Chrome / Edge, also Windows 7 + Chrome 109):** double-click `index.html` (file://).
   Works offline from the folder itself (no service worker needed in this mode). Keep the folder in the same place: the data belongs to that file path in that browser.
3. **http://localhost** also works (service worker allowed on localhost).

iPhone: open the HTTPS address in Safari → Share → *Add to Home Screen*, and always use the icon.
Safari deletes website data that is not used for 7 days, but not the data of Home-Screen apps.
The Home-Screen icon and the Safari tab keep **separate** data – use one of them.

## Device activation (1.1.0)
- On first start every browser/device shows a lock screen with its **Device ID** (e.g. `7KQ4-M2XD-9HPT`, random, created once,
  kept in localStorage and in IndexedDB `sijna-lock`). Send it to the administrator; paste the **activation code** you get back and tap *Activate*.
  The code is checked once per start, offline; after that the device is never asked again unless its site data is cleared.
- Code = ECDSA P-256 / SHA-256 signature (raw r||s, base64url, 86 characters) over `SIJNA-WEB-1|<Device ID>`.
  The app contains only the public key (`js/lockcore.js`). Spaces, new lines and dashes in a pasted code are ignored.
- **Admin:** open `keygen.html` (same folder, not linked from the app, noindex), pick the private key file
  `Sijna_Admin_Key.sijnakey`, paste the Device ID, tap *Generate*, then Copy / Share / WhatsApp. The key can be remembered in that
  page's own IndexedDB on the admin's phone (Forget button). The key file is **not** part of this folder – keep it private and backed up;
  losing it means no new codes can be made (a new key needs a new app version and new codes for every device).
- Limits: clearing site data (or Safari's 7-day clean-up of unused websites) gives a new Device ID → a new code is needed.
  A code cannot be revoked once given. Someone who edits a downloaded copy of the files can remove the lock.

## Data safety
- Menu shows a permanent reminder + date of the last backup. Take `.sijnabak` backups regularly:
  deleting browser/site data or removing the Home-Screen app deletes everything.
- `navigator.storage.persist()` is requested at start (Chrome/Edge/Android grant it; shown in *About*).
- Only one window/tab of Sijna may be open per browser; a second one stops the first to protect the data.

## Files
| Path | Purpose |
|---|---|
| `index.html` | page, meta tags (apple-mobile-web-app, theme, CSP), script order |
| `manifest.webmanifest`, `icons/` | install / Add to Home Screen, app icon from the desktop `app.ico` |
| `sw.js` | offline cache `sijna-web-1.1.0` |
| `keygen.html`, `js/keygen.js` | activation code generator for the admin (needs the private `.sijnakey` file) |
| `js/lockcore.js`, `js/lock.js` | device activation: public key, code check, lock screen |
| `css/app.css` | screens + print pages in millimetres (`@page size` A4 / 148×100 mm) |
| `js/core.js` | L (AR/EN), Txt, Hijri (Umm al-Qura table = desktop), PBKDF2 (WebCrypto + pure-JS fallback), IndexedDB store, ZIP, Db (sql.js, exact desktop schema + 1.0.3 migrations), Session, Prisoner, Photos |
| `js/core2.js` | PrintLayout (+ `.sijnaprint` import), Exchange (`.sijnabak` backup / restore / send to PC / receive from PC) |
| `js/print.js` | Doc/Pg drawing in mm + every report (photo card, details, circular letter, multiple photo A4 & postcard, single postcard, tables) |
| `js/ui.js`, `js/app.js` | dialogs, crop (7:9 → 700×900 JPEG), camera, preview/print, all screens |
| `lib/` | sql.js 1.8.0 (MIT; MVP WebAssembly embedded as base64 + asm.js fallback for browsers without WebAssembly), fflate 0.8.2 (MIT) |

Plain ES2017 JavaScript, no build step (checked with acorn `ecmaVersion: 2017`).
