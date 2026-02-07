const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedbackController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/add', authMiddleware, feedbackController.addFeedback);
router.get('/:class_id', authMiddleware, feedbackController.getFeedback);

router.get('/top', feedbackController.getTopFeedback);

module.exports = router;