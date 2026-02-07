const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/simulate', authMiddleware, paymentController.simulatePayment);
router.get('/', authMiddleware, paymentController.getPayments);

module.exports = router;