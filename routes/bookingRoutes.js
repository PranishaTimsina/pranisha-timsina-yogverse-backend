const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/book', authMiddleware, bookingController.bookClass);
router.put('/pay/:id', authMiddleware, bookingController.updatePayment);
router.get('/', authMiddleware, bookingController.getBookings);
router.put('/cancel/:id', authMiddleware, bookingController.cancelBooking);
router.put('/reschedule/:id', authMiddleware, bookingController.rescheduleBooking);
router.get('/count/:class_id', bookingController.getClassBookingsCount);

router.get('/admin', authMiddleware, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    bookingController.getAllBookings(req, res);
});

router.put('/mark-paid/:id', authMiddleware, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    bookingController.markPaid(req, res);
});

module.exports = router;