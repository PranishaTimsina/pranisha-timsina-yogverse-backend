const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const pool = require('../config/db');
const userController = require('../controllers/userController');

router.get('/', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, email, role, status FROM users WHERE id != $1 ORDER BY name',
            [req.user.id]
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Users route error:', err);
        res.status(500).json({ msg: 'Server error while loading users' });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ msg: 'Admin only' });
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM users WHERE id = $1', [id]);
        res.json({ msg: 'User deleted' });
    } catch (err) {
        res.status(500).json({ msg: 'Error deleting user' });
    }
});

router.post('/', authMiddleware, userController.createUser);
router.put('/:id', authMiddleware, userController.updateUser);

module.exports = router;