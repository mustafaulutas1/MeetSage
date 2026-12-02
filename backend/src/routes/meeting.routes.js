const router = require('express').Router();
const {
  uploadMeeting,
  getMeetings,
  getMeeting,
  deleteMeeting,
  getMeetingStatus,
} = require('../controllers/meeting.controller');
const upload = require('../middleware/upload.middleware');

router.get('/', getMeetings);                        // tüm toplantılar (arama destekli)
router.post('/', upload.single('file'), uploadMeeting); // yeni toplantı yükle
router.get('/:id', getMeeting);                     // toplantı detayı
router.get('/:id/status', getMeetingStatus);        // polling için durum kontrolü
router.delete('/:id', deleteMeeting);               // toplantıyı sil

module.exports = router;
