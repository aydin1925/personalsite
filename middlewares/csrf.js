// middlewares/csrf.js
// CSRF korumasi — csrf-csrf (double submit cookie pattern)
//
// Nasil calisir:
//   1) Sunucu her istekte imzali bir cookie (secret) + bir token uretir
//   2) Token EJS template'inde <%= csrfToken %> ile form'a hidden input olarak gider
//   3) Form submit edildiginde middleware cookie + token'i kiyaslar, uyusmazsa 403
//
// Multer destegi: multer `multipart/form-data`'yi parse ederken body'yi henuz
// doldurmaz — bu yuzden multer kullanan form'larda token'i URL querystring'e
// koyuyoruz (`action="...?_csrf=<token>"`). getTokenFromRequest her yerden okur.

const { doubleCsrf } = require('csrf-csrf');

if (!process.env.CSRF_SECRET || process.env.CSRF_SECRET.length < 32) {
  console.error('❌ CSRF_SECRET eksik ya da cok kisa. .env dosyasini kontrol et.');
  process.exit(1);
}

const isProd = process.env.NODE_ENV === 'production';

const {
  doubleCsrfProtection,
  generateCsrfToken
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  getSessionIdentifier: (req) => req.sessionID || req.ip || 'anon',
  // __Host- prefix prod'da cok katidir (HTTPS + no Domain + Path=/ + Secure).
  // Hostinger reverse proxy arkasinda bazen tarayici cookie'yi reddeder.
  // Prefix kaldirildi — HttpOnly + Secure + SameSite=Lax zaten yeterli savunma.
  cookieName: 'aydin.csrf',
  cookieOptions: {
    sameSite: 'lax',
    secure: isProd,
    httpOnly: true,
    path: '/'
  },
  size: 64,
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  // Token kaynagi: once form body, sonra URL query (multer icin), sonra header (AJAX icin)
  getCsrfTokenFromRequest: (req) =>
    (req.body && req.body._csrf) ||
    (req.query && req.query._csrf) ||
    req.get('x-csrf-token') ||
    req.get('csrf-token')
});

// Template'lerde her yerde kullanilabilir olmasi icin csrfToken'i locals'a ekle
const injectCsrfToken = (req, res, next) => {
  res.locals.csrfToken = generateCsrfToken(req, res);
  next();
};

module.exports = {
  doubleCsrfProtection,
  injectCsrfToken
};
