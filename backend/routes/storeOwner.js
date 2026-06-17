const express = require('express');
const router = express.Router();
const { getDashboard } = require('../controllers/storeOwnerController');
const verifyToken = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

// All store owner routes → must be logged in + must be store_owner role
router.use(verifyToken, allowRoles('store_owner'));

router.get('/dashboard', getDashboard);

module.exports = router;