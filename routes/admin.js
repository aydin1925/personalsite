const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const postsController = require('../controllers/admin/postsController');
const projectsController = require('../controllers/admin/projectsController');
const messagesController = require('../controllers/admin/messagesController');
const settingsController = require('../controllers/admin/settingsController');
const skillsController = require('../controllers/admin/skillsController');
const aboutController = require('../controllers/admin/aboutController');
const githubController = require('../controllers/admin/githubController');
const { requireAuth } = require('../middlewares/auth');
const { projectUpload, skillUpload, cvUpload, aboutUpload } = require('../middlewares/upload');
const { adminLoginLimiter } = require('../middlewares/rateLimit');

// ============================================================
// PUBLIC (koruma yok) — login sayfasi ayri (adminAuth) layout
// ============================================================
router.get('/login', adminController.getLogin);
// Login POST — brute force korumasi (10 basarisiz deneme / 15 dk / IP)
router.post('/login', adminLoginLimiter, adminController.postLogin);
router.get('/logout', adminController.logout);

// ============================================================
// Buradan sonra HER SEY korumali + admin layout kullanir
// ============================================================
router.use((req, res, next) => {
  res.locals.layout = 'layouts/admin';
  next();
});
router.use(requireAuth);

// Dashboard
router.get('/', adminController.dashboard);

// Posts CRUD
router.get('/posts',              postsController.list);
router.get('/posts/new',          postsController.newForm);
router.post('/posts',             postsController.create);
router.get('/posts/:id/edit',     postsController.editForm);
router.post('/posts/:id',         postsController.update);
router.post('/posts/:id/delete',  postsController.remove);

// API — GitHub'dan repo bilgisi cek (proje formu icin autofill)
// Path param: owner ve repo — /admin/api/github/repo/aydinsahin/personalsite
router.get('/api/github/repo/:owner/:repo', githubController.getRepo);

// Projects CRUD (create/update multer middleware ile — 'cover_image' adli dosyayi bekle)
router.get('/projects',              projectsController.list);
router.get('/projects/new',          projectsController.newForm);
router.post('/projects',             projectUpload.single('cover_image'), projectsController.create);
router.get('/projects/:id/edit',     projectsController.editForm);
router.post('/projects/:id',         projectUpload.single('cover_image'), projectsController.update);
router.post('/projects/:id/delete',  projectsController.remove);

// Messages (sadece liste, detay, sil — kullanici gonderiyor)
router.get('/messages',              messagesController.list);
router.get('/messages/:id',          messagesController.detail);
router.post('/messages/:id/delete',  messagesController.remove);

// Site Settings
router.get('/settings',   settingsController.form);
router.post('/settings',  settingsController.save);

// Hakkimda + CV upload (TR/EN)
// multer.fields — birden fazla file input icin
router.get('/about',   aboutController.form);
router.post('/about',
  aboutUpload.fields([
    { name: 'cv_tr',       maxCount: 1 },
    { name: 'cv_en',       maxCount: 1 },
    { name: 'profile_pic', maxCount: 1 }
  ]),
  aboutController.save
);

// Skills CRUD (icon PNG upload)
router.get('/skills',              skillsController.list);
router.get('/skills/new',          skillsController.newForm);
router.post('/skills',             skillUpload.single('icon'), skillsController.create);
router.get('/skills/:id/edit',     skillsController.editForm);
router.post('/skills/:id',         skillUpload.single('icon'), skillsController.update);
router.post('/skills/:id/delete',  skillsController.remove);

module.exports = router;
