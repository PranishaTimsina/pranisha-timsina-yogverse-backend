const pool = require('../config/db');

exports.createClass = async (req, res) => {
    const { type, mode, date, time, duration, fee, max_seats, is_featured, image_url } = req.body;

    if (!type || !mode || !date || !time || !duration || !fee || !max_seats) {
        return res.status(400).json({ msg: 'Please provide all required fields' });
    }

    try {
        const newClass = await pool.query(
            `INSERT INTO classes
        (instructor_id, type, mode, date, time, duration, fee, max_seats, is_featured, image_url)
       VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10) RETURNING *`,
            [req.user.id, type, mode, date, time, duration, fee, max_seats, is_featured || false, image_url]
        );
        res.json(newClass.rows[0]);
    } catch (err) {
        console.error('Error creating class:', err);
        res.status(500).json({ msg: 'Error creating class' });
    }
};

exports.getClasses = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM classes ORDER BY date DESC, time DESC NULLS LAST');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting classes' });
    }
};

exports.getInstructorClasses = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM classes WHERE instructor_id = $1 ORDER BY date DESC, time DESC NULLS LAST', [req.user.id]);
        res.json(result.rows);
    } catch (err) {
        console.error('Error getting instructor classes:', err);
        res.status(500).json({ msg: 'Error getting your classes' });
    }
};

exports.getClassById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM classes WHERE id = $1', [id]);
        if (!result.rows.length) return res.status(404).json({ msg: 'Class not found' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting class' });
    }
};

exports.updateClass = async (req, res) => {
    const { id } = req.params;
    const { type, mode, date, time, duration, fee, max_seats, image_url, is_featured } = req.body;
    const featured = is_featured === true || is_featured === 'true';

    let query = 'UPDATE classes SET type = $1, mode = $2, date = $3::date, time = $4, duration = $5, fee = $6, max_seats = $7, image_url = $8, is_featured = $9 WHERE id = $10';
    let values = [type, mode, date, time, duration, fee, max_seats, image_url, featured, id];

    if (req.user.role !== 'admin') {
        query += ' AND instructor_id = $11';
        values.push(req.user.id);
    }

    try {
        const result = await pool.query(query + ' RETURNING *', values);
        if (!result.rows.length) return res.status(404).json({ msg: 'Class not found or not yours' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('Error updating class:', err);
        res.status(500).json({ msg: 'Error updating class' });
    }
};

exports.deleteClass = async (req, res) => {
    const { id } = req.params;
    let query = 'DELETE FROM classes WHERE id = $1';
    let values = [id];

    if (req.user.role !== 'admin') {
        query += ' AND instructor_id = $2';
        values.push(req.user.id);
    }

    try {
        const result = await pool.query(query + ' RETURNING *', values);
        if (!result.rows.length) return res.status(404).json({ msg: 'Class not found or not yours' });
        res.json({ msg: 'Class deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Error deleting class' });
    }
};