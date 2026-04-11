const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.register = async (req, res) => {
  const { email, password, role, name } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ msg: 'Missing required fields' });
  }

  const validRoles = ['student', 'instructor', 'admin'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ msg: 'Invalid role' });
  }

  let cvPath = null;
  let photoPath = null;
  let status = 'approved';

  if (req.files) {
      if (req.files.cv && req.files.cv.length > 0) cvPath = req.files.cv[0].filename;
      if (req.files.photo && req.files.photo.length > 0) photoPath = req.files.photo[0].filename;
  }

  if (role === 'instructor') {
      if (!cvPath) {
          return res.status(400).json({ msg: 'CV is required for instructors' });
      }
      status = 'pending';
  }

  try {
    const hashedPw = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO users (email, password, role, name, cv, photo, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      [email, hashedPw, role, name || null, cvPath, photoPath, status]
    );

    const userId = result.rows[0].id;
    
    // Don't issue token if pending. Or issue token but frontend handles it? Let's not log them in if pending.
    if (status === 'pending') {
        return res.status(201).json({ msg: 'Registration successful. Pending admin approval.', status, role, id: userId });
    }

    const token = jwt.sign({ id: userId, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.status(201).json({ token, role, id: userId, status });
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

    if (user.status === 'pending') {
      return res.status(403).json({ msg: 'Your account is pending admin approval' });
    }
    if (user.status === 'rejected') {
      return res.status(403).json({ msg: 'Your account application was rejected' });
    }
    if (user.status === 'inactive') {
      return res.status(403).json({ msg: 'Your account is inactive' });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, role: user.role, id: user.id, status: user.status });
  } catch (err) {
    console.error('LOGIN ERROR:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error', error: err.message });
  }
};