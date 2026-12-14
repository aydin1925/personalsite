// Express'i import et
const express = require('express');
const router = express.Router();

// Controller'ı import et
const blogController = require('../controllers/blogController');

// Rotalar

router.get('/', blogController.list);
router.get('/:slug', blogController.detail);

module.exports = router;