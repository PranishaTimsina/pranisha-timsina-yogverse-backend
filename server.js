const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const pool = require('./config/db');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

app.use(cors({
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/classes', require('./routes/classRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/profile', require('./routes/profileRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.options('*', cors());

app.use((err, req, res, next) => {
    console.error('SERVER ERROR:', err.stack);
    res.status(500).json({ msg: 'Internal server error', error: err.message });
});

app.get('/api/public/testimonials', async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT 
        f.rating,
        LEFT(f.comment, 150) AS comment,
        u.name AS student_name,
        c.type AS class_type
      FROM feedback f
      JOIN users u ON f.student_id = u.id
      JOIN classes c ON f.class_id = c.id
      ORDER BY f.created_at DESC
      LIMIT 3
    `);
        res.json(result.rows || []);
    } catch (err) {
        console.error('Public testimonials error:', err.message);
        res.status(500).json({ error: 'Failed to load testimonials' });
    }
});

io.on('connection', (socket) => {
    socket.on('join', (userId) => {
        socket.join(userId);
    });

    socket.on('sendMessage', async ({ senderId, receiverId, message }) => {
        require('./controllers/chatController').saveMessage(senderId, receiverId, message);
        io.to(receiverId).emit('receiveMessage', { senderId, message });
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));