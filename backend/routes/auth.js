const express = require('express');
const router = express.Router();
const { signup, login, updatePassword } = require('../controllers/authController');
const verifyToken = require('../middleware/authMiddleware');

// Public routes (no token needed)
router.post('/signup', signup);
router.post('/login', login);

// Protected route (token required — all logged in users)
router.put('/update-password', verifyToken, updatePassword);

module.exports = router;