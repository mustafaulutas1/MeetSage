const prisma = require('../config/prisma');

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
const getTasks = async (req, res) => {
  const { meetingId, status } = req.query;

  const tasks = await prisma.task.findMany({
    where: {
      meeting: { userId: req.user.id }, // sadece kendi toplantılarının görevleri
      ...(meetingId && { meetingId }),
      ...(status && { status }),
    },
    include: {
      meeting: { select: { id: true, title: true } },
      assignee: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(tasks);
};

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
const createTask = async (req, res) => {
  const { meetingId, title, description, dueDate, assigneeId, assigneeName } = req.body;

  if (!meetingId || !title) {
    return res.status(400).json({ error: 'meetingId ve title zorunludur.' });
  }

  // Toplantının bu kullanıcıya ait olduğunu doğrula
  const meeting = await prisma.meeting.findFirst({
    where: { id: meetingId, userId: req.user.id },
  });
  if (!meeting) return res.status(404).json({ error: 'Toplantı bulunamadı.' });

  const task = await prisma.task.create({
    data: {
      meetingId,
      title: title.trim(),
      description: description?.trim() || null,
      dueDate: dueDate ? new Date(dueDate) : null,
      assigneeId: assigneeId || null,
      assigneeName: assigneeName || null,
    },
  });

  res.status(201).json(task);
};

// ─── PUT /api/tasks/:id ───────────────────────────────────────────────────────
const updateTask = async (req, res) => {
  const { title, description, status, dueDate, assigneeId, assigneeName } = req.body;

  // Görevin bu kullanıcıya ait olduğunu doğrula
  const existing = await prisma.task.findFirst({
    where: { id: req.params.id, meeting: { userId: req.user.id } },
  });
  if (!existing) return res.status(404).json({ error: 'Görev bulunamadı.' });

  const task = await prisma.task.update({
    where: { id: req.params.id },
    data: {
      ...(title && { title: title.trim() }),
      ...(description !== undefined && { description }),
      ...(status && { status }),
      ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      ...(assigneeId !== undefined && { assigneeId }),
      ...(assigneeName !== undefined && { assigneeName }),
    },
  });

  res.json(task);
};

// ─── DELETE /api/tasks/:id ────────────────────────────────────────────────────
const deleteTask = async (req, res) => {
  const existing = await prisma.task.findFirst({
    where: { id: req.params.id, meeting: { userId: req.user.id } },
  });
  if (!existing) return res.status(404).json({ error: 'Görev bulunamadı.' });

  await prisma.task.delete({ where: { id: req.params.id } });
  res.json({ message: 'Görev silindi.' });
};

module.exports = { getTasks, createTask, updateTask, deleteTask };
