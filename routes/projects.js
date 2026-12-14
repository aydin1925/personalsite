// Express'i import et
const express = require('express');
const router = express.Router();

// Controller'ı import et
const projectController = require('../controllers/projectController');

// Rotalar

router.get('/', projectController.list);
router.get('/:slug', projectController.detail);

// export et
module.exports = router;