const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', authMiddleware, profileController.getProfile);
router.put('/', authMiddleware, upload.fields([{ name: 'photo', maxCount: 1 }]), profileController.updateProfile);
router.put('/password', authMiddleware, profileController.changePassword);

module.exports = router;
