// middlewares/rateLimit.js
// Rate limit kurallari — IP basina istek siniri
// express-rate-limit v7 syntax

const rateLimit = require('express-rate-limit');

// ------------------------------------------------------------
// GLOBAL — tum site icin ust sinir (static hariç)
//    500 istek / 15 dakika / IP
// Kullanici amacli trafigi asla engellemez, sadece bot/DDoS'a tavan koyar
// ------------------------------------------------------------
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { ok: false, error: 'Cok fazla istek. Lutfen 15 dakika sonra tekrar deneyin.' }
});

// ------------------------------------------------------------
// CONTACT FORM — spam / flood korumasi
//    5 gonderi / 15 dakika / IP
// ------------------------------------------------------------
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Form POST'larinda hem JSON hem redirect yaniti verebiliriz
  handler: (req, res) => {
    const wantsJson = req.get('accept')?.includes('application/json');
    const msg = 'Cok fazla mesaj gonderdin. Lutfen bir sure sonra tekrar dene.';
    if (wantsJson) return res.status(429).json({ ok: false, error: msg });
    res.status(429).send(msg);
  }
});

// ------------------------------------------------------------
// ADMIN LOGIN — brute force korumasi
//    10 deneme / 15 dakika / IP
//    Basarili login limit'i sayar; kullanici login olunca sayac sifirlanir
// ------------------------------------------------------------
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,  // basarili loginler sayilmasin (302 redirect)
  handler: (req, res) => {
    // Admin login sayfasi EJS render ediyor — sade bir hata mesaji ile redirect
    res.status(429).render('admin/login', {
      title: 'Giris',
      error: 'Cok fazla giris denemesi. Lutfen 15 dakika sonra tekrar deneyin.',
      layout: 'layouts/adminAuth'
    });
  }
});

module.exports = { globalLimiter, contactLimiter, adminLoginLimiter };
