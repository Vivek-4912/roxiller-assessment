const express = require('express');
const router = express.Router();
const { getStores, submitRating } = require('../controllers/userController');
const verifyToken = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

// All user routes → must be logged in + must be normal user role
router.use(verifyToken, allowRoles('user'));

router.get('/stores', getStores);
router.post('/rate', submitRating);

module.exports = router;