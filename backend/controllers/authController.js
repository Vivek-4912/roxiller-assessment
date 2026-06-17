const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// ==================== SIGNUP ====================
// Only for Normal Users (admin and store_owner added by admin)
const signup = async (req, res) => {
  const { name, email, password, address } = req.body;

  // Validation
  if (!name || !email || !password || !address) {
    return res.status(400).json({ message: 'All fields are required.' });
  }
  if (name.length < 20 || name.length > 60) {
    return res.status(400).json({ message: 'Name must be between 20 and 60 characters.' });
  }
  if (address.length > 400) {
    return res.status(400).json({ message: 'Address must not exceed 400 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Invalid email format.' });
  }
  if (!/^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/.test(password)) {
    return res.status(400).json({ 
      message: 'Password must be 8-16 characters with at least one uppercase letter and one special character.' 
    });
  }

  try {
    // Check if email already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1', 
      [email]
    );
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user
    const result = await pool.query(
      `INSERT INTO users (name, email, password, address, role) 
       VALUES ($1, $2, $3, $4, 'user') 
       RETURNING id, name, email, role`,
      [name, email, hashedPassword, address]
    );

    res.status(201).json({ 
      message: 'Account created successfully.', 
      user: result.rows[0] 
    });

  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// ==================== LOGIN ====================
// Single login for all roles
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    // Find user by email
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1', 
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No account found with this email.' });
    }

    const user = result.rows[0];

    // Compare password with hashed password in DB
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect password.' });
    }

    // Create JWT token with user info inside
    const token = jwt.sign(
      { 
        id: user.id, 
        role: user.role, 
        email: user.email,
        name: user.name
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({ 
      message: 'Login successful.',
      token, 
      role: user.role, 
      name: user.name,
      id: user.id
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

// ==================== UPDATE PASSWORD ====================
// All logged in users can update their password
const updatePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Both current and new password are required.' });
  }
  if (!/^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/.test(newPassword)) {
    return res.status(400).json({ 
      message: 'New password must be 8-16 characters with at least one uppercase letter and one special character.' 
    });
  }

  try {
    // Get current user from DB
    const result = await pool.query(
      'SELECT password FROM users WHERE id = $1', 
      [userId]
    );

    const user = result.rows[0];

    // Verify current password is correct
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    // Hash new password and update
    const hashedNew = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password = $1 WHERE id = $2', 
      [hashedNew, userId]
    );

    res.json({ message: 'Password updated successfully.' });

  } catch (err) {
    console.error('Update password error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

module.exports = { signup, login, updatePassword };