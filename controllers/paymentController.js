const pool = require('../config/db');
const crypto = require('crypto-js');

exports.simulatePayment = async (req, res) => {
    const { booking_id } = req.body;
    try {
        const result = await pool.query(
            'UPDATE bookings SET payment_status = $1, status = $2 WHERE id = $3 RETURNING *',
            ['completed', 'paid', booking_id]
        );
        if (!result.rows.length) return res.status(404).json({ msg: 'Booking not found' });
        res.json({ msg: 'Payment simulated' });
    } catch (err) {
        res.status(500).json({ msg: 'Error simulating payment' });
    }
};

exports.getPayments = async (req, res) => {
    if (req.user.role !== 'instructor') return res.status(403).json({ msg: 'Not authorized' });
    try {
        const result = await pool.query(
            `SELECT b.*, c.type AS class_type, c.date AS class_date, c.time AS class_time, c.fee
       FROM bookings b
       JOIN classes c ON b.class_id = c.id
       WHERE c.instructor_id = $1 AND b.payment_status = $2
       ORDER BY b.created_at DESC`,
            [req.user.id, 'completed']
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting payments' });
    }
};

exports.initiateEsewaPayment = async (req, res) => {
    const { booking_id } = req.body;

    if (!booking_id) return res.status(400).json({ msg: 'Booking ID required' });

    try {
        const bookingData = await pool.query(
            'SELECT b.*, c.fee FROM bookings b JOIN classes c ON b.class_id = c.id WHERE b.id = $1 AND b.student_id = $2',
            [booking_id, req.user.id]
        );

        if (bookingData.rows.length === 0) {
            return res.status(404).json({ msg: 'Booking not found' });
        }

        const booking = bookingData.rows[0];
        if (booking.payment_status === 'completed') {
            return res.status(400).json({ msg: 'Payment already completed' });
        }

        const amount = booking.fee || 0;
        const transaction_uuid = `yogverse_${booking_id}_${Date.now()}`;
        const product_code = 'EPAYTEST';
        const secret_key = '8gBm/:&EnhH.1/q';

        const message = `total_amount=${amount},transaction_uuid=${transaction_uuid},product_code=${product_code}`;
        const hash = crypto.HmacSHA256(message, secret_key);
        const signature = crypto.enc.Base64.stringify(hash);

        const formData = {
            amount: amount,
            failure_url: 'http://localhost:3000/api/payments/esewa/failure',
            product_delivery_charge: '0',
            product_service_charge: '0',
            product_code: product_code,
            signature: signature,
            signed_field_names: 'total_amount,transaction_uuid,product_code',
            success_url: 'http://localhost:3000/api/payments/esewa/success',
            tax_amount: '0',
            total_amount: amount,
            transaction_uuid: transaction_uuid
        };

        res.json(formData);
    } catch (err) {
        console.error('eSewa initiation error:', err);
        res.status(500).json({ msg: 'Error initiating payment' });
    }
};

exports.esewaSuccess = async (req, res) => {
    const { data } = req.query;

    try {
        if (!data) {
            return res.status(400).send('Invalid callback data');
        }

        const decodedData = JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));
        const transaction_uuid = decodedData.transaction_uuid;
        const booking_id = transaction_uuid.split('_')[1];

        if (decodedData.status === 'COMPLETE') {
            await pool.query(
                'UPDATE bookings SET payment_status = $1, status = $2 WHERE id = $3',
                ['completed', 'paid', booking_id]
            );

            res.send(`
        <html>
        <head><title>Payment Successful</title></head>
        <body style="font-family: sans-serif; text-align: center; padding: 50px;">
          <h2 style="color: green;">Payment Successful!</h2>
          <p>Your eSewa payment was successful.</p>
          <a href="http://localhost:3000/student-dashboard.html" style="text-decoration: none; padding: 10px 20px; background: #2e7d32; color: white; border-radius: 5px;">Go to Dashboard</a>
        </body>
        </html>
      `);
        } else {
            res.send('Payment failed or pending.');
        }
    } catch (err) {
        console.error('eSewa success callback error:', err);
        res.status(500).send('Error processing eSewa callback');
    }
};

exports.esewaFailure = async (req, res) => {
    res.send(`
    <html>
    <head><title>Payment Failed</title></head>
    <body style="font-family: sans-serif; text-align: center; padding: 50px;">
      <h2 style="color: red;">Payment Failed!</h2>
      <p>Your eSewa payment was cancelled or failed.</p>
      <a href="http://localhost:3000/student-dashboard.html" style="text-decoration: none; padding: 10px 20px; background: #c62828; color: white; border-radius: 5px;">Return to Dashboard</a>
    </body>
    </html>
  `);
};