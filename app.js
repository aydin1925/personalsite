// ============================================================
// app.js — Uygulamanin giris noktasi
// ============================================================
// PHP karsiligi: index.php (front controller)
// Bu dosya sunucuyu baslatir ve tum route'lari birbirine baglar.

// 1) .env dosyasindan ortam degiskenlerini yukle
//    Bu satirdan sonra process.env.PORT, process.env.DB_HOST vb. kullanilabilir
require('dotenv').config();

// 2) Express'i ice aktar
//    PHP: use Illuminate\Foundation\Application;
//    Node: const express = require('express');
const express = require('express');
const path = require('path');

// 3) Express uygulamasini olustur
//    "app" artik bizim web sunucumuz — her istegi bu isliyor
const app = express();

// Production'da Hostinger/nginx reverse proxy arkasinda calisiyoruz.
// 'trust proxy' olmadan Express req.ip/req.secure'u yanlis algilar,
// dolayisi ile secure cookie'ler ve rate-limit IP'ler bozulur.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// X-Powered-By: Express header'ini kaldir (framework parmak izi azaltma)
app.disable('x-powered-by');

// HTTP guvenlik header'lari — Helmet
// CSP: inline <style> ve <script> bloklari kullandigimiz icin 'unsafe-inline' acik.
// Prod sertlestirme icin ileride nonce-based CSP'ye gecebiliriz.
const helmet = require('helmet');
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": [
        "'self'",
        "'unsafe-inline'",
        "https://cdn.jsdelivr.net",
        "https://cdn.tailwindcss.com",
        "https://cdnjs.cloudflare.com"
      ],
      "script-src-attr": ["'unsafe-inline'"], // inline onerror= vs attribute handler'lari
      "style-src": [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com",
        "https://cdn.jsdelivr.net",
        "https://cdnjs.cloudflare.com"
      ],
      "font-src": [
        "'self'",
        "https://fonts.gstatic.com",
        "https://cdnjs.cloudflare.com",
        "data:"
      ],
      "img-src": ["'self'", "data:", "https:"], // cover_image URL'leri dis kaynak olabilir
      "connect-src": ["'self'"],
      "object-src": ["'none'"],
      "frame-ancestors": ["'none'"],
      "base-uri": ["'self'"],
      "form-action": ["'self'"],
      // upgrade-insecure-requests sadece prod'da
      ...(process.env.NODE_ENV === 'production' ? { "upgrade-insecure-requests": [] } : {})
    }
  },
  // HSTS sadece prod'da — localhost HTTP'de kirar
  strictTransportSecurity: process.env.NODE_ENV === 'production'
    ? { maxAge: 31536000, includeSubDomains: true, preload: false }
    : false,
  // COEP dis kaynak JS'leri bozar (SweetAlert vs), kapali kalsin
  crossOriginEmbedderPolicy: false,
  // Dis kaynaklardan asset yuklenmesi icin
  crossOriginResourcePolicy: { policy: "cross-origin" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" }
}));

// 4) View engine'i (template engine) EJS olarak ayarla
//    Boylece res.render('pages/index') dedigimizde
//    Express otomatik olarak views/pages/index.ejs dosyasini render eder
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 5) Static dosyalar icin klasoru tanit
//    /public/css/style.css tarayicidan /css/style.css olarak erisilir
//    PHP'de public/ klasorunu web root yapmakla ayni
app.use(express.static(path.join(__dirname, 'public')));

// 6) Form verilerini (POST body) parse eden middleware
//    PHP'de $_POST otomatik dolar — Node'da bunu manuel acmamiz gerek
app.use(express.urlencoded({ extended: true }));  // form-data icin
app.use(express.json());                          // JSON body icin (API)

// Layout Desteği
const expressLayouts = require('express-ejs-layouts');
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Session middleware
const session = require('express-session');
const isProd = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('❌ SESSION_SECRET eksik ya da cok kisa. .env dosyasini kontrol et.');
  process.exit(1);
}

app.use(session({
  name: 'aydinsid',                    // default 'connect.sid' yerine — framework parmak izi azalt
  secret: process.env.SESSION_SECRET,
  resave: false,
  // CSRF korumasi sessionID'yi kullaniyor. saveUninitialized: false durumunda
  // GET sayfasinda session save edilmez, cookie gitmez, POST'ta yeni SID uretilir
  // → CSRF hash mismatch → 403. Bu yuzden true olmali: her istege session cookie gitsin.
  saveUninitialized: true,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7,   // 7 gun
    httpOnly: true,                     // JS'ten okunamaz (XSS korumasi)
    sameSite: 'lax',                    // CSRF icin bir kat koruma (lax default)
    secure: isProd                      // Sadece HTTPS'de gonder — prod'da true
  }
}));


// Cookie parser — csrf-csrf'in signed cookie okumasi icin GEREKLI
const cookieParser = require('cookie-parser');
app.use(cookieParser(process.env.SESSION_SECRET));

// CSRF korumasi — session'dan SONRA (sessionID kullaniyor)
// GET istekler atlanir, POST/PUT/DELETE'de _csrf token sart
const { doubleCsrfProtection, injectCsrfToken } = require('./middlewares/csrf');
app.use(doubleCsrfProtection);
app.use(injectCsrfToken);

// Template'lere gecmek istedigimiz session'a duyarli degiskenler
const { setLocals } = require('./middlewares/locals');
app.use(setLocals);

// Rate limit — statik dosyalardan SONRA, router'lardan ONCE.
// Static trafigi (CSS/JS/image) sayilmaz; yalnizca dinamik endpointler.
const { globalLimiter } = require('./middlewares/rateLimit');
app.use(globalLimiter);

// Bakim modu middleware — session'dan sonra, router'lardan once
const { checkMaintenance } = require('./middlewares/maintenance');
app.use(checkMaintenance);

// 7) Router'lari baglat
//    Anasayfa ve genel sayfalar routes/index.js icinden geliyor
const indexRouter = require('./routes/index');
app.use('/', indexRouter);

const blogRouter = require('./routes/blog');
app.use('/blog', blogRouter);
//    Sonra baska router'lar ekleyecegiz, orn:
//    app.use('/blog', blogRouter);
//    app.use('/admin', adminRouter);

const projectRouter = require('./routes/projects');
app.use('/projects', projectRouter);

const adminRouter = require('./routes/admin');
app.use('/admin', adminRouter);

// ============================================================
// 404 handler — tum route'lardan sonra, hicbir route eslemedi
// ============================================================
app.use((req, res, next) => {
  res.status(404).render('errors/404', { layout: false });
});

// ============================================================
// Global error handler — tum async/sync hatalari buraya dusuyor
// 4 parametreli (err, req, res, next) olmasi sart; Express
// bunu error handler olarak taniyor.
// ============================================================
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // CSRF kirilmasi — kullaniciyi nazik mesajla 403'e yonlendir
  if (err && (err.code === 'EBADCSRFTOKEN' || err.code === 'ERR_BAD_CSRF_TOKEN'
              || err.name === 'ForbiddenError' || err.message?.toLowerCase().includes('csrf'))) {
    // AJAX istegiyse JSON don
    if (req.get('accept')?.includes('application/json')) {
      return res.status(403).json({ ok: false, error: 'Oturum suren doldu. Sayfayi yenile ve tekrar dene.' });
    }
    return res.status(403).render('errors/403', { layout: false });
  }

  // Multer dosya yukleme hatalari — kullanici dostu mesaj
  if (err && err.name === 'MulterError') {
    const msg = err.code === 'LIMIT_FILE_SIZE'
      ? 'Dosya cok buyuk. Daha kucuk bir dosya sec.'
      : 'Dosya yuklenemedi: ' + err.message;
    if (req.get('accept')?.includes('application/json')) {
      return res.status(400).json({ ok: false, error: msg });
    }
    return res.status(400).send(msg);
  }

  // Loglama — prod'da stdout'a tam detay (Hostinger panel log'larinda gorunur)
  console.error('[ERROR]', req.method, req.originalUrl, '\n', err);

  // Kullaniciya ne gostericez?
  const showStack = process.env.NODE_ENV !== 'production';
  const status = err.status || err.statusCode || 500;

  // AJAX istegiyse JSON don — HTML render etme
  if (req.get('accept')?.includes('application/json')) {
    return res.status(status).json({
      ok: false,
      error: showStack ? err.message : 'Sunucu hatasi. Lutfen tekrar dene.'
    });
  }

  res.status(status).render('errors/500', {
    layout: false,
    showStack,
    errMessage: err.message || String(err),
    errStack: err.stack || ''
  });
});

// 8) Sunucuyu baslat — site ayarlarini yukle, sonra dinlemeye basla
const Setting = require('./models/Setting');
const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await Setting.loadIntoLocals(app);
    console.log('✅ Site ayarlari yuklendi');
  } catch (err) {
    console.error('⚠  Site ayarlari yuklenemedi:', err.message);
    // Uygulama yine de calissin — settings tablosu yoksa da site ayakta kalsin
  }

  app.listen(PORT, () => {
    console.log(`✅ Sunucu calisiyor: http://localhost:${PORT}`);
  });
})();
