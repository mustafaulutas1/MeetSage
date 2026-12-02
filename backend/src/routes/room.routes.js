const router = require('express').Router();
const { createRoom } = require('../controllers/room.controller');
const { authenticate } = require('../middleware/auth.middleware');

router.post('/', authenticate, createRoom);

module.exports = router;
