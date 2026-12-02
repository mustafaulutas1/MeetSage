const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../../uploads');

// uploads klasörü yoksa oluştur
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${unique}${ext}`);
  },
});

// Desteklenen ses/video MIME tipleri
const ALLOWED_MIMES = new Set([
  'audio/mpeg',           // .mp3
  'audio/mp3',
  'audio/wav',            // .wav
  'audio/wave',
  'audio/x-wav',
  'audio/mp4',            // .m4a
  'audio/m4a',
  'audio/x-m4a',          // Windows Ses Kaydedici
  'audio/aac',            // .aac
  'audio/ogg',            // .ogg
  'audio/webm',
  'audio/flac',           // .flac
  'audio/x-flac',
  'video/mp4',            // .mp4
  'video/webm',           // .webm
  'video/quicktime',      // .mov
  'video/x-msvideo',      // .avi
  'application/octet-stream', // bazı tarayıcılar bilinmeyen dosyaları bununla gönderir
]);

const ALLOWED_EXTENSIONS = new Set([
  '.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.webm',
  '.mp4', '.mov', '.avi', '.mkv',
]);

const fileFilter = (req, file, cb) => {
  // Mock modda her dosya kabul edilir
  if (process.env.MOCK_MODE === 'true') return cb(null, true);

  const ext = path.extname(file.originalname).toLowerCase();

  // MIME tipi VEYA uzantı kontrolü — ikisinden biri geçerliyse kabul et
  if (ALLOWED_MIMES.has(file.mimetype) || ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Desteklenmeyen dosya formatı: ${file.mimetype} (${ext}). Ses veya video dosyası yükleyin.`), false);
  }
};

const maxSizeMB = parseInt(process.env.MAX_FILE_SIZE_MB || '500');

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxSizeMB * 1024 * 1024 },
});

module.exports = upload;
