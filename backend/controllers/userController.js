const pool = require('../config/db');

// ==================== GET ALL STORES ====================
// Shows all stores + overall rating + user's own submitted rating
const getStores = async (req, res) => {
  const userId = req.user.id;
  const { name, address, sort = 'name', order = 'ASC' } = req.query;

  const allowedSort = ['name', 'address'];
  const allowedOrder = ['ASC', 'DESC'];
  const sortColumn = allowedSort.includes(sort) ? sort : 'name';
  const sortOrder = allowedOrder.includes(order.toUpperCase()) ? order.toUpperCase() : 'ASC';

  let query = `
    SELECT 
      s.id,
      s.name,
      s.address,
      ROUND(AVG(r.rating), 1) AS overall_rating,
      ur.rating AS my_rating
    FROM stores s
    LEFT JOIN ratings r ON r.store_id = s.id
    LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
    WHERE 1=1
  `;

  const params = [userId];
  let i = 2;

  if (name) { query += ` AND s.name ILIKE $${i++}`; params.push(`%${name}%`); }
  if (address) { query += ` AND s.address ILIKE $${i++}`; params.push(`%${address}%`); }

  query += ` GROUP BY s.id, ur.rating ORDER BY s.${sortColumn} ${sortOrder}`;

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get stores error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ==================== SUBMIT OR MODIFY RATING ====================
// One rating per user per store — insert if new, update if exists
const submitRating = async (req, res) => {
  const { store_id, rating } = req.body;
  const user_id = req.user.id;

  if (!store_id || !rating) {
    return res.status(400).json({ message: 'Store ID and rating are required.' });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
  }

  try {
    await pool.query(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, store_id)
       DO UPDATE SET rating = EXCLUDED.rating`,
      [user_id, store_id, rating]
    );
    res.json({ message: 'Rating saved successfully.' });
  } catch (err) {
    console.error('Submit rating error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getStores, submitRating };