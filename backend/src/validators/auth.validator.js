const { z } = require('zod');

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Ad soyad zorunludur.' })
    .min(2, 'Ad soyad en az 2 karakter olmalıdır.')
    .max(100),
  email: z
    .string({ required_error: 'E-posta zorunludur.' })
    .email('Geçerli bir e-posta adresi girin.'),
  password: z
    .string({ required_error: 'Şifre zorunludur.' })
    .min(8, 'Şifre en az 8 karakter olmalıdır.')
    .regex(/[A-Z]/, 'Şifre en az bir büyük harf içermelidir.')
    .regex(/[0-9]/, 'Şifre en az bir rakam içermelidir.'),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: 'E-posta zorunludur.' })
    .email('Geçerli bir e-posta adresi girin.'),
  password: z
    .string({ required_error: 'Şifre zorunludur.' })
    .min(1, 'Şifre boş olamaz.'),
});

// Zod sonuçlarını { error, value } formatına çeviren yardımcı
const parse = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const message = result.error.errors[0].message;
    return { error: { message }, value: null };
  }
  return { error: null, value: result.data };
};

const validateRegister = (data) => parse(registerSchema, data);
const validateLogin = (data) => parse(loginSchema, data);

module.exports = { validateRegister, validateLogin };
