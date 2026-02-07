const pool = require('../config/db');

exports.simulatePayment = async (req, res) => {
  const { booking_id } = req.body;
  try {
    const result = await pool.query('UPDATE bookings SET payment_status = $1, status = $2 WHERE id = $3 RETURNING *', ['completed', 'paid', booking_id]);
    if (!result.rows.length) return res.status(404).json({ msg: 'Booking not found' });
    console.log(`Receipt: Payment completed for booking ${booking_id}`);
    res.json({ msg: 'Payment simulated' });
  } catch (err) {
    res.status(500).json({ msg: 'Error simulating payment' });
  }
};

exports.getPayments = async (req, res) => {
  if (req.user.role !== 'instructor') return res.status(403).json({ msg: 'Not authorized' });
  try {
    const result = await pool.query(
      'SELECT b.* FROM bookings b JOIN classes c ON b.class_id = c.id WHERE c.instructor_id = $1 AND b.payment_status = $2',
      [req.user.id, 'completed']
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ msg: 'Error getting payments' });
  }
};