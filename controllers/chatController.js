const pool = require('../config/db');

exports.saveMessage = async (sender_id, receiver_id, message) => {
    try {
        await pool.query(
            'INSERT INTO chats (sender_id, receiver_id, message) VALUES ($1, $2, $3)',
            [sender_id, receiver_id, message]
        );
    } catch (err) {
        console.error('Error saving message:', err);
    }
};

exports.getMessages = async (req, res) => {
    const { receiver_id } = req.params;
    try {
        const result = await pool.query(
            'SELECT * FROM chats WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1) ORDER BY created_at ASC',
            [req.user.id, receiver_id]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ msg: 'Error getting messages' });
    }
};