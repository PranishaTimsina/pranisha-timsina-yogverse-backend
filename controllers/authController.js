const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
  const { email, password, role, name } = req.body;
  console.log('Register request received:', { email, role, name });

  if (!email || !password || !role) {
    return res.status(400).json({ msg: 'Missing required fields' });
  }

  const validRoles = ['student', 'instructor', 'admin'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ msg: 'Invalid role' });
  }

  try {
    const hashedPw = await bcrypt.hash(password, 10);
    console.log('Password hashed successfully');

    const result = await pool.query(
      'INSERT INTO users (email, password, role, name) VALUES ($1, $2, $3, $4) RETURNING id',
      [email, hashedPw, role, name || null]
    );

    const userId = result.rows[0].id;
    console.log('User inserted, ID:', userId);

    const token = jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log('Token generated');

    res.status(201).json({ token, role, id: userId });
  } catch (err) {
    console.error('REGISTER ERROR DETAILS:', {
      message: err.message,
      code: err.code,
      detail: err.detail,
      stack: err.stack
    });

    if (err.code === '23505') {
      return res.status(400).json({ msg: 'Email already exists' });
    }

    res.status(500).json({ msg: 'Server error during registration', error: err.message });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  console.log('Login attempt:', email);

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(400).json({ msg: 'User not found' });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, role: user.role, id: user.id });
  } catch (err) {
    console.error('LOGIN ERROR:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};