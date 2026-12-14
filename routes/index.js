// routes/index.js
// Anasayfa ve genel sayfalarin route'lari

const express = require('express');
const router = express.Router();

// Controller'i ice aktar
const homeController = require('../controllers/homeController');
const { contactLimiter } = require('../middlewares/rateLimit');

// URL'i controller fonksiyonuna bagla
router.get('/', homeController.index);
router.get('/about', homeController.about);
router.get('/skills', homeController.skills);
router.get('/contact', homeController.contact);
// Contact POST — spam/flood korumasi (5 gonderi / 15 dk / IP)
router.post('/contact', contactLimiter, homeController.contactPost);

// Ileride buraya:
// router.get('/about', homeController.about);
// router.get('/contact', homeController.contact);

module.exports = router;
