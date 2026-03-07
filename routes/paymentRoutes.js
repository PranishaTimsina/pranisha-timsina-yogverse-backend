const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/simulate', authMiddleware, paymentController.simulatePayment);
router.get('/', authMiddleware, paymentController.getPayments);
router.post('/esewa/initiate', authMiddleware, paymentController.initiateEsewaPayment);
router.get('/esewa/success', paymentController.esewaSuccess);
router.get('/esewa/failure', paymentController.esewaFailure);

module.exports = router;