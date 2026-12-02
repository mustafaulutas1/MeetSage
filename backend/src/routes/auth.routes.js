const router = require('express').Router();
const { register, login, refresh, logout, me, changePassword } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Korunan rotalar
router.get('/me', authenticate, me);
router.put('/change-password', authenticate, changePassword);

module.exports = router;
