const pool = require('../config/db');

exports.addFeedback = async (req, res) => {
    const { class_id, rating, comment } = req.body;
    try {
        await pool.query(
            'INSERT INTO feedback (student_id, class_id, rating, comment) VALUES ($1, $2, $3, $4)',
            [req.user.id, class_id, rating, comment]
        );
        res.json({ msg: 'Feedback added' });
    } catch (err) {
        res.status(500).json({ msg: 'Error adding feedback' });
    }
};

exports.getFeedback = async (req, res) => {
    const { class_id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM feedback WHERE class_id = $1', [class_id]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting feedback' });
    }
};

exports.getMyFeedback = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM feedback WHERE student_id = $1', [req.user.id]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting my feedback' });
    }
};

exports.getTopFeedback = async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT 
        f.rating,
        f.comment,
        f.created_at,
        u.name AS student_name,
        c.type AS class_type
      FROM feedback f
      JOIN users u ON f.student_id = u.id
      JOIN classes c ON f.class_id = c.id
      ORDER BY f.created_at DESC
      LIMIT 3
    `);
        res.json(result.rows);
    } catch (err) {
        console.error('Top feedback error:', err);
        res.status(500).json({ msg: 'Error getting top feedback' });
    }
};