const express = require('express');
const router = express.Router();
const {
  getDashboard,
  addUser,
  addStore,
  getUsers,
  getUserDetail,
  getStores
} = require('../controllers/adminController');
const verifyToken = require('../middleware/authMiddleware');
const allowRoles = require('../middleware/roleMiddleware');

// All admin routes → must be logged in + must be admin role
router.use(verifyToken, allowRoles('admin'));

router.get('/dashboard', getDashboard);
router.post('/users', addUser);
router.get('/users', getUsers);
router.get('/users/:id', getUserDetail);
router.post('/stores', addStore);
router.get('/stores', getStores);

module.exports = router;