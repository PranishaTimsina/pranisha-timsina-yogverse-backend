const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/create', authMiddleware, classController.createClass);
router.get('/me', authMiddleware, classController.getInstructorClasses);
router.get('/', classController.getClasses);
router.get('/:id', classController.getClassById);
router.put('/:id', authMiddleware, classController.updateClass);
router.delete('/:id', authMiddleware, classController.deleteClass);

module.exports = router;