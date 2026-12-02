const path = require('path');
const fs = require('fs');
const prisma = require('../config/prisma');
const transcriptionService = require('../services/transcription.service');
const analysisService = require('../services/analysis.service');

// ─── POST /api/meetings ───────────────────────────────────────────────────────
// Dosyayı alır, DB'ye kaydeder, arka planda işlemeye başlar
const uploadMeeting = async (req, res) => {
  const { title, description } = req.body;
  const file = req.file;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Toplantı başlığı zorunludur.' });
  }
  if (!file) {
    return res.status(400).json({ error: 'Ses veya video dosyası yüklenmedi.' });
  }

  const meeting = await prisma.meeting.create({
    data: {
      title: title.trim(),
      description: description?.trim() || null,
      audioUrl: `/uploads/${file.filename}`,
      status: 'PROCESSING',
      userId: req.user.id,
    },
  });

  // Kullanıcıya hemen yanıt dön, işlem arka planda devam eder
  res.status(201).json(meeting);

  // Fire-and-forget — hata olursa status FAILED yapılır
  processMeeting(meeting.id, file.path).catch(async (err) => {
    console.error(`[Meeting ${meeting.id}] İşleme hatası:`, err.message);
    console.error(err.stack);
    await prisma.meeting.update({
      where: { id: meeting.id },
      data: { status: 'FAILED' },
    });
  });
};

// ─── Arka plan işleme pipeline'ı ─────────────────────────────────────────────
const processMeeting = async (meetingId, filePath) => {
  console.log(`[Meeting ${meetingId}] Transkripsiyon başlıyor...`);

  // 1. Whisper → Transkripsiyon
  const { fullText, segments, duration } = await transcriptionService.transcribe(filePath);

  await prisma.transcript.create({
    data: {
      meetingId,
      fullText,
      language: 'tr',
      speakers: {
        create: segments.map((s) => ({
          speakerLabel: s.speakerLabel,
          text: s.text,
          startTime: s.startTime,
          endTime: s.endTime,
        })),
      },
    },
  });

  await prisma.meeting.update({
    where: { id: meetingId },
    data: { duration },
  });

  console.log(`[Meeting ${meetingId}] Transkripsiyon tamamlandı. Analiz başlıyor...`);

  // 2. GPT-4o → Analiz
  const analysis = await analysisService.analyze(fullText);

  // Summary
  await prisma.summary.create({
    data: {
      meetingId,
      shortSummary: analysis.summary,
      keyPoints: analysis.keyPoints || [],
      problems: analysis.problems || [],
    },
  });

  // Decisions
  if (analysis.decisions?.length) {
    await prisma.decision.createMany({
      data: analysis.decisions.map((d) => ({
        meetingId,
        content: d.content,
        madeBy: d.madeBy || null,
      })),
    });
  }

  // Tasks
  if (analysis.tasks?.length) {
    await prisma.task.createMany({
      data: analysis.tasks.map((t) => ({
        meetingId,
        title: t.title,
        description: t.description || null,
        assigneeName: t.assignee || null,
        dueDate: t.dueDate ? new Date(t.dueDate) : null,
      })),
    });
  }

  await prisma.meeting.update({
    where: { id: meetingId },
    data: { status: 'COMPLETED' },
  });

  console.log(`[Meeting ${meetingId}] ✅ İşleme tamamlandı.`);
};

// ─── GET /api/meetings ────────────────────────────────────────────────────────
const getMeetings = async (req, res) => {
  const { search } = req.query;

  const meetings = await prisma.meeting.findMany({
    where: {
      userId: req.user.id,
      ...(search && {
        title: { contains: search, mode: 'insensitive' },
      }),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      summary: { select: { shortSummary: true } },
      _count: { select: { tasks: true, decisions: true } },
    },
  });

  res.json(meetings);
};

// ─── GET /api/meetings/:id ────────────────────────────────────────────────────
const getMeeting = async (req, res) => {
  const meeting = await prisma.meeting.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: {
      transcript: {
        include: {
          speakers: { orderBy: { startTime: 'asc' } },
        },
      },
      summary: true,
      decisions: { orderBy: { createdAt: 'asc' } },
      tasks: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });
  res.json(meeting);
};

// ─── DELETE /api/meetings/:id ─────────────────────────────────────────────────
const deleteMeeting = async (req, res) => {
  const meeting = await prisma.meeting.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true, audioUrl: true },
  });

  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });

  // Fiziksel dosyayı da sil
  if (meeting.audioUrl) {
    const filePath = path.join(__dirname, '../../', meeting.audioUrl);
    fs.unlink(filePath, (err) => {
      if (err) console.warn('Dosya silinemedi:', filePath);
    });
  }

  await prisma.meeting.delete({ where: { id: meeting.id } });
  res.json({ message: 'Toplantı silindi.' });
};

// ─── GET /api/meetings/:id/status ─────────────────────────────────────────────
// Frontend polling için hafif endpoint
const getMeetingStatus = async (req, res) => {
  const meeting = await prisma.meeting.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    select: { id: true, status: true, updatedAt: true },
  });

  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });
  res.json(meeting);
};

module.exports = { uploadMeeting, getMeetings, getMeeting, deleteMeeting, getMeetingStatus };
