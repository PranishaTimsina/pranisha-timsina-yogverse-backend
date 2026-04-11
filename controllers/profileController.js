const pool = require('../config/db');
const bcrypt = require('bcryptjs');

exports.getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, email, role, photo, address, phone_number, cv, status, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ msg: 'User not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error('getProfile error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

exports.updateProfile = async (req, res) => {
    const { name, address, phone_number } = req.body;
    let photoPath = null;
    let query = 'UPDATE users SET name = $1, address = $2, phone_number = $3';
    let values = [name, address, phone_number];
    let idx = 4;

    if (req.files && req.files.photo && req.files.photo.length > 0) {
        photoPath = req.files.photo[0].filename;
        query += `, photo = $${idx++}`;
        values.push(photoPath);
    }

    query += ` WHERE id = $${idx} RETURNING id, name, email, role, photo, address, phone_number, cv, status`;
    values.push(req.user.id);

    try {
        const result = await pool.query(query, values);
        res.json(result.rows[0]);
    } catch (err) {
        console.error('updateProfile error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};

exports.changePassword = async (req, res) => {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
        return res.status(400).json({ msg: 'Please provide both old and new passwords' });
    }

    try {
        const result = await pool.query('SELECT password FROM users WHERE id = $1', [req.user.id]);
        if (result.rows.length === 0) return res.status(404).json({ msg: 'User not found' });

        const isMatch = await bcrypt.compare(oldPassword, result.rows[0].password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Incorrect old password' });
        }

        const hashed = await bcrypt.hash(newPassword, 10);
        await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashed, req.user.id]);

        res.json({ msg: 'Password updated successfully' });
    } catch (err) {
        console.error('changePassword error:', err);
        res.status(500).json({ msg: 'Server error' });
    }
};
