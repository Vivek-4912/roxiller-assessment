const pool = require('../config/db');
const bcrypt = require('bcryptjs');

// ==================== DASHBOARD ====================
// Total users, stores, ratings count
const getDashboard = async (req, res) => {
  try {
    const usersCount = await pool.query('SELECT COUNT(*) FROM users');
    const storesCount = await pool.query('SELECT COUNT(*) FROM stores');
    const ratingsCount = await pool.query('SELECT COUNT(*) FROM ratings');

    res.json({
      totalUsers: parseInt(usersCount.rows[0].count),
      totalStores: parseInt(storesCount.rows[0].count),
      totalRatings: parseInt(ratingsCount.rows[0].count),
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== ADD USER ====================
// Admin can add normal users, admin users and store owners
const addUser = async (req, res) => {
  const { name, email, password, address, role } = req.body;

  // Validations
  if (!name || !email || !password || !address || !role) {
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
      message: 'Password must be 8-16 characters with at least one uppercase and one special character.'
    });
  }
  if (!['admin', 'user', 'store_owner'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role.' });
  }

  try {
    // Check if email already exists
    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (name, email, password, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, address, role`,
      [name, email, hashedPassword, address, role]
    );

    res.status(201).json({
      message: 'User added successfully.',
      user: result.rows[0]
    });
  } catch (err) {
    console.error('Add user error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== ADD STORE ====================
// Admin can add stores and assign to a store owner
const addStore = async (req, res) => {
  const { name, email, address, owner_id } = req.body;

  // Validations
  if (!name || !email || !address) {
    return res.status(400).json({ message: 'Name, email and address are required.' });
  }
  if (name.length < 20 || name.length > 60) {
    return res.status(400).json({ message: 'Store name must be between 20 and 60 characters.' });
  }
  if (address.length > 400) {
    return res.status(400).json({ message: 'Address must not exceed 400 characters.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Invalid email format.' });
  }

  try {
    // Check if store email already exists
    const existing = await pool.query(
      'SELECT id FROM stores WHERE email = $1',
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Store email already registered.' });
    }

    const result = await pool.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id`,
      [name, email, address, owner_id || null]
    );

    res.status(201).json({
      message: 'Store added successfully.',
      store: result.rows[0]
    });
  } catch (err) {
    console.error('Add store error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== GET ALL USERS ====================
// With filter by name, email, address, role + sorting
const getUsers = async (req, res) => {
  const { name, email, address, role, sort = 'name', order = 'ASC' } = req.query;

  // Whitelist sort columns to prevent SQL injection
  const allowedSort = ['name', 'email', 'address', 'role'];
  const allowedOrder = ['ASC', 'DESC'];
  const sortColumn = allowedSort.includes(sort) ? sort : 'name';
  const sortOrder = allowedOrder.includes(order.toUpperCase()) ? order.toUpperCase() : 'ASC';

  let query = `
    SELECT 
      u.id, u.name, u.email, u.address, u.role,
      ROUND(AVG(r.rating), 1) AS avg_rating
    FROM users u
    LEFT JOIN stores s ON s.owner_id = u.id
    LEFT JOIN ratings r ON r.store_id = s.id
    WHERE 1=1
  `;

  const params = [];
  let i = 1;

  if (name) { query += ` AND u.name ILIKE $${i++}`; params.push(`%${name}%`); }
  if (email) { query += ` AND u.email ILIKE $${i++}`; params.push(`%${email}%`); }
  if (address) { query += ` AND u.address ILIKE $${i++}`; params.push(`%${address}%`); }
  if (role) { query += ` AND u.role = $${i++}`; params.push(role); }

  query += ` GROUP BY u.id ORDER BY u.${sortColumn} ${sortOrder}`;

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== GET SINGLE USER DETAIL ====================
// If store owner → also show their avg rating
const getUserDetail = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT 
        u.id, u.name, u.email, u.address, u.role,
        ROUND(AVG(r.rating), 1) AS avg_rating
       FROM users u
       LEFT JOIN stores s ON s.owner_id = u.id
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get user detail error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== GET ALL STORES ====================
// With filter by name, address + sorting + avg rating
const getStores = async (req, res) => {
  const { name, address, sort = 'name', order = 'ASC' } = req.query;

  const allowedSort = ['name', 'email', 'address'];
  const allowedOrder = ['ASC', 'DESC'];
  const sortColumn = allowedSort.includes(sort) ? sort : 'name';
  const sortOrder = allowedOrder.includes(order.toUpperCase()) ? order.toUpperCase() : 'ASC';

  let query = `
    SELECT 
      s.id, s.name, s.email, s.address,
      ROUND(AVG(r.rating), 1) AS avg_rating,
      u.name AS owner_name
    FROM stores s
    LEFT JOIN ratings r ON r.store_id = s.id
    LEFT JOIN users u ON u.id = s.owner_id
    WHERE 1=1
  `;

  const params = [];
  let i = 1;

  if (name) { query += ` AND s.name ILIKE $${i++}`; params.push(`%${name}%`); }
  if (address) { query += ` AND s.address ILIKE $${i++}`; params.push(`%${address}%`); }

  query += ` GROUP BY s.id, u.name ORDER BY s.${sortColumn} ${sortOrder}`;

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get stores error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = {
  getDashboard,
  addUser,
  addStore,
  getUsers,
  getUserDetail,
  getStores
};