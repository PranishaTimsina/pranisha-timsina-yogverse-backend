const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ msg: 'Admin privileges required' });
    }
};

router.get('/pending-instructors', authMiddleware, isAdmin, adminController.getPendingInstructors);
router.put('/approve-instructor/:id', authMiddleware, isAdmin, adminController.approveInstructor);
router.put('/reject-instructor/:id', authMiddleware, isAdmin, adminController.rejectInstructor);
router.get('/reports', authMiddleware, isAdmin, adminController.getReports);

module.exports = router;
