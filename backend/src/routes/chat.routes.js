const router = require('express').Router();
const { sendMessage, getHistory, clearHistory } = require('../controllers/chat.controller');

router.get('/:meetingId/history', getHistory);
router.post('/:meetingId/message', sendMessage);
router.delete('/:meetingId/history', clearHistory);

module.exports = router;
