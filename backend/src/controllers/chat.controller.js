const prisma = require('../config/prisma');
const chatService = require('../services/chat.service');

// ─── POST /api/chat/:meetingId/message ────────────────────────────────────────
const sendMessage = async (req, res) => {
  const { meetingId } = req.params;
  const { message } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ error: 'Mesaj boş olamaz.' });
  }

  // Toplantıyı transcript ve summary ile birlikte çek
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId: req.user.id },
    include: {
      transcript: true,
      summary: true,
    },
  });

  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });

  if (meeting.status !== 'COMPLETED') {
    return res.status(400).json({ error: 'Toplantı henüz analiz edilmedi. Lütfen bekleyin.' });
  }

  if (!meeting.transcript?.fullText) {
    return res.status(400).json({ error: 'Transkripsiyon bulunamadı.' });
  }

  // Son 20 mesajı bağlam olarak al
  const history = await prisma.chatMessage.findMany({
    where: { meetingId },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  // Kullanıcı mesajını kaydet
  await prisma.chatMessage.create({
    data: { role: 'user', content: message.trim(), meetingId },
  });

  // AI yanıtı üret
  const reply = await chatService.chat(meeting, history, message.trim());

  // AI yanıtını kaydet
  const saved = await prisma.chatMessage.create({
    data: { role: 'assistant', content: reply, meetingId },
  });

  res.json({ message: saved });
};

// ─── GET /api/chat/:meetingId/history ─────────────────────────────────────────
const getHistory = async (req, res) => {
  const { meetingId } = req.params;

  // Sahiplik kontrolü
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId: req.user.id },
    select: { id: true },
  });
  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });

  const messages = await prisma.chatMessage.findMany({
    where: { meetingId },
    orderBy: { createdAt: 'asc' },
  });

  res.json(messages);
};

// ─── DELETE /api/chat/:meetingId/history ──────────────────────────────────────
const clearHistory = async (req, res) => {
  const { meetingId } = req.params;

  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId: req.user.id },
    select: { id: true },
  });
  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });

  await prisma.chatMessage.deleteMany({ where: { meetingId } });
  res.json({ message: 'Sohbet geçmişi temizlendi.' });
};

module.exports = { sendMessage, getHistory, clearHistory };
