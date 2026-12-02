const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { validateRegister, validateLogin } = require('../validators/auth.validator');

// ─── Token üretici yardımcılar ───────────────────────────────────────────────

const generateAccessToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }   // kısa ömürlü
  );

const generateRefreshToken = (user) =>
  jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

// ─── POST /api/auth/register ─────────────────────────────────────────────────

const register = async (req, res) => {
  const { error, value } = validateRegister(req.body);
  if (error) return res.status(400).json({ error: error.message });

  const { name, email, password } = value;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });

  const hashedPassword = await bcrypt.hash(password, 12); // 12 round — güvenli

  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Refresh token'ı HttpOnly cookie'ye yaz
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 gün
  });

  res.status(201).json({ user, accessToken });
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────

const login = async (req, res) => {
  const { error, value } = validateLogin(req.body);
  if (error) return res.status(400).json({ error: error.message });

  const { email, password } = value;

  const user = await prisma.user.findUnique({ where: { email } });

  // Kullanıcı bulunsun ya da bulunmasın aynı sürede yanıt ver (timing attack önlemi)
  const dummyHash = '$2a$12$invalidhashforcomparison000000000000000000000000000';
  const isValid = user
    ? await bcrypt.compare(password, user.password)
    : await bcrypt.compare(password, dummyHash).then(() => false);

  if (!user || !isValid) {
    return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    user: { id: user.id, name: user.name, email: user.email },
    accessToken,
  });
};

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────
// Cookie'deki refresh token ile yeni access token üretir

const refresh = async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ error: 'Refresh token bulunamadı.' });

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    return res.status(401).json({ error: 'Geçersiz veya süresi dolmuş refresh token.' });
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, name: true, email: true },
  });

  if (!user) return res.status(401).json({ error: 'Kullanıcı bulunamadı.' });

  const accessToken = generateAccessToken(user);
  res.json({ accessToken });
};

// ─── POST /api/auth/logout ────────────────────────────────────────────────────

const logout = (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  res.json({ message: 'Çıkış yapıldı.' });
};

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────

const me = async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (!user) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
  res.json(user);
};

// ─── PUT /api/auth/change-password ───────────────────────────────────────────

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Mevcut ve yeni şifre gereklidir.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Yeni şifre en az 8 karakter olmalıdır.' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });

  const isValid = await bcrypt.compare(currentPassword, user.password);
  if (!isValid) return res.status(401).json({ error: 'Mevcut şifre hatalı.' });

  const hashed = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

  res.json({ message: 'Şifre başarıyla güncellendi.' });
};

module.exports = { register, login, refresh, logout, me, changePassword };
