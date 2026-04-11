const pool = require('../config/db');

exports.getPendingInstructors = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, name, email, cv, created_at FROM users WHERE role = 'instructor' AND status = 'pending' ORDER BY created_at DESC"
        );
        res.json(result.rows);
    } catch (err) {
        console.error('getPendingInstructors error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

exports.approveInstructor = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            "UPDATE users SET status = 'approved' WHERE id = $1 AND role = 'instructor' RETURNING id, status",
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ msg: 'Pending instructor not found' });
        }
        res.json({ msg: 'Instructor approved successfully', user: result.rows[0] });
    } catch (err) {
        console.error('approveInstructor error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

exports.rejectInstructor = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query(
            "UPDATE users SET status = 'rejected' WHERE id = $1 AND role = 'instructor' RETURNING id, status",
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ msg: 'Pending instructor not found' });
        }
        res.json({ msg: 'Instructor application rejected', user: result.rows[0] });
    } catch (err) {
        console.error('rejectInstructor error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

exports.getReports = async (req, res) => {
    try {
        // 1. User Roles Distribution (Pie)
        const rolesRes = await pool.query(`SELECT role, COUNT(*) as count FROM users GROUP BY role`);
        
        // 2. Bookings by Class Type (Bar)
        const classTypesRes = await pool.query(`
            SELECT c.type, COUNT(b.id) as count 
            FROM bookings b 
            JOIN classes c ON b.class_id = c.id 
            WHERE b.status != 'cancelled' 
            GROUP BY c.type
        `);

        // 3. Booking Volume Trends over Time (Line)
        const trendsRes = await pool.query(`
            SELECT DATE(created_at) as date, COUNT(*) as count 
            FROM bookings 
            WHERE status != 'cancelled' 
            GROUP BY DATE(created_at) 
            ORDER BY DATE(created_at) ASC 
            LIMIT 30
        `);

        // 4. Bookings by Payment Method (Doughnut)
        const paymentRes = await pool.query(`
            SELECT payment_method, COUNT(*) as count 
            FROM bookings 
            WHERE status != 'cancelled' 
            GROUP BY payment_method
        `);

        res.json({
            usersByRole: rolesRes.rows,
            bookingsByType: classTypesRes.rows,
            bookingTrends: trendsRes.rows,
            bookingsByPayment: paymentRes.rows
        });
    } catch (err) {
        console.error('getReports error:', err);
        res.status(500).json({ msg: 'Server error generating reports' });
    }
};
