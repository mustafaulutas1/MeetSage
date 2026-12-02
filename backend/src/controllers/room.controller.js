const { v4: uuidv4 } = require('uuid');

// 6 haneli büyük harf + rakam kombinasyonu: örn. "A3F9C2"
const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışıklık yaratan O,0,I,1 çıkarıldı
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

const createRoom = (req, res) => {
  const roomId  = generateRoomCode();
  const roomUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/meeting-room/${roomId}`;
  res.json({ roomId, roomUrl });
};

module.exports = { createRoom };
