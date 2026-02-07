const pool = require('../config/db');

exports.bookClass = async (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ msg: 'Only students can book' });
  const { class_id, payment_method } = req.body;

  if (!class_id || !payment_method) {
    return res.status(400).json({ msg: 'Missing class_id or payment_method' });
  }

  try {
    const existing = await pool.query(
      'SELECT * FROM bookings WHERE student_id = $1 AND class_id = $2',
      [req.user.id, class_id]
    );
    if (existing.rows.length > 0) return res.status(400).json({ msg: 'Already booked' });

    const classData = await pool.query('SELECT max_seats FROM classes WHERE id = $1', [class_id]);
    if (classData.rows.length === 0) return res.status(404).json({ msg: 'Class not found' });

    const countRes = await pool.query(
      'SELECT COUNT(*) FROM bookings WHERE class_id = $1 AND status != $2',
      [class_id, 'cancelled']
    );
    const booked = parseInt(countRes.rows[0].count);
    if (booked >= classData.rows[0].max_seats) return res.status(400).json({ msg: 'Class full' });

    const status = payment_method === 'cod' ? 'pending' : 'completed';
    await pool.query(
      'INSERT INTO bookings (student_id, class_id, payment_method, payment_status) VALUES ($1, $2, $3, $4)',
      [req.user.id, class_id, payment_method, status]
    );

    res.json({ msg: 'Booked successfully' });
  } catch (err) {
    console.error('Book error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.updatePayment = async (req, res) => {
  const { id } = req.params;
  const { payment_method } = req.body;

  try {
    const result = await pool.query(
      'UPDATE bookings SET payment_method = $1, payment_status = $2 WHERE id = $3 AND student_id = $4 RETURNING *',
      [payment_method, 'completed', id, req.user.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ msg: 'Booking not found or not yours' });

    res.json({ msg: 'Payment updated' });
  } catch (err) {
    console.error('Update payment error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
};

exports.getBookings = async (req, res) => {
  try {
    let query = '';
    if (req.user.role === 'student') {
      query = 'SELECT * FROM bookings WHERE student_id = $1';
    } else if (req.user.role === 'instructor') {
      query = 'SELECT b.* FROM bookings b JOIN classes c ON b.class_id = c.id WHERE c.instructor_id = $1';
    } else {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const result = await pool.query(query, [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ msg: 'Error getting bookings' });
  }
};

exports.cancelBooking = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('UPDATE bookings SET status = $1 WHERE id = $2 AND student_id = $3 RETURNING *', ['cancelled', id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ msg: 'Booking not found or not yours' });
    console.log(`Notification: Booking ${id} cancelled`);
    res.json({ msg: 'Cancelled' });
  } catch (err) {
    res.status(500).json({ msg: 'Error cancelling' });
  }
};

exports.rescheduleBooking = async (req, res) => {
  const { id } = req.params;
  const { new_class_id } = req.body;
  try {
    const newClassResult = await pool.query('SELECT max_seats FROM classes WHERE id = $1', [new_class_id]);
    if (!newClassResult.rows.length) return res.status(404).json({ msg: 'New class not found' });
    const bookingsCount = await pool.query('SELECT COUNT(*) FROM bookings WHERE class_id = $1 AND status != $2', [new_class_id, 'cancelled']);
    if (parseInt(bookingsCount.rows[0].count) >= newClassResult.rows[0].max_seats) return res.status(400).json({ msg: 'New class full' });
    const result = await pool.query('UPDATE bookings SET class_id = $1, status = $2 WHERE id = $3 AND student_id = $4 RETURNING *', [new_class_id, 'rescheduled', id, req.user.id]);
    if (!result.rows.length) return res.status(404).json({ msg: 'Booking not found or not yours' });
    console.log(`Notification: Booking ${id} rescheduled to class ${new_class_id}`);
    res.json({ msg: 'Rescheduled' });
  } catch (err) {
    res.status(500).json({ msg: 'Error rescheduling' });
  }
};

exports.getClassBookingsCount = async (req, res) => {
  const { class_id } = req.params;
  try {
    const result = await pool.query('SELECT COUNT(*) FROM bookings WHERE class_id = $1 AND status != $2', [class_id, 'cancelled']);
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    res.status(500).json({ msg: 'Error getting count' });
  }
};

exports.getAllBookings = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bookings ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ msg: 'Error getting bookings' });
  }
};