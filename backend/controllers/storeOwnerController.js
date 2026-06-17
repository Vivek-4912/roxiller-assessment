const pool = require('../config/db');

// ==================== STORE OWNER DASHBOARD ====================
// Shows average rating of their store + list of users who rated them
const getDashboard = async (req, res) => {
  const ownerId = req.user.id;

  try {
    // Find the store that belongs to this owner
    const storeResult = await pool.query(
      'SELECT id, name FROM stores WHERE owner_id = $1',
      [ownerId]
    );

    if (storeResult.rows.length === 0) {
      return res.status(404).json({ message: 'No store found for this owner.' });
    }

    const store = storeResult.rows[0];

    // Get average rating of their store
    const avgResult = await pool.query(
      `SELECT ROUND(AVG(rating), 1) AS avg_rating 
       FROM ratings 
       WHERE store_id = $1`,
      [store.id]
    );

    // Get list of all users who rated their store
    const ratersResult = await pool.query(
      `SELECT 
         u.name,
         u.email,
         r.rating
       FROM ratings r
       JOIN users u ON u.id = r.user_id
       WHERE r.store_id = $1
       ORDER BY u.name ASC`,
      [store.id]
    );

    res.json({
      store_name: store.name,
      avg_rating: avgResult.rows[0].avg_rating || 0,
      total_ratings: ratersResult.rows.length,
      raters: ratersResult.rows
    });

  } catch (err) {
    console.error('Store owner dashboard error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { getDashboard };