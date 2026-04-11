const pool = require('../config/db');
const bcrypt = require('bcryptjs');

exports.createUser = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const { name, email, password, role } = req.body;
    if (!password) return res.status(400).json({ msg: 'Password required' });
    try {
        const hashed = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role',
            [name, email, hashed, role]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ msg: 'Error creating user' });
    }
};

exports.updateUser = async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const { id } = req.params;
    const { name, email, password, role, status } = req.body;

    let query = 'UPDATE users SET name=$1, email=$2, role=$3';
    let values = [name, email, role];
    let idx = 4;

    if (status !== undefined && status !== null) {
        // For instructors: map frontend 'active' → DB 'approved'
        let dbStatus = status;
        if (role === 'instructor' && status === 'active') dbStatus = 'approved';
        query += `, status=$${idx++}`;
        values.push(dbStatus);
    }

    if (password) {
        const hashed = await bcrypt.hash(password, 10);
        query += ', password=$' + idx++;
        values.push(hashed);
    }

    query += ' WHERE id=$' + idx + ' RETURNING id, name, email, role, status';
    values.push(id);

    try {
        const result = await pool.query(query, values);
        if (!result.rows.length) return res.status(404).json({ msg: 'User not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error('updateUser error:', err);
        res.status(500).json({ msg: 'Error updating user' });
    }
};