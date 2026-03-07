const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/add', authMiddleware, feedbackController.addFeedback);
router.get('/my-feedback', authMiddleware, feedbackController.getMyFeedback);
router.get('/top', feedbackController.getTopFeedback);
router.get('/:class_id', authMiddleware, feedbackController.getFeedback);

module.exports = router;