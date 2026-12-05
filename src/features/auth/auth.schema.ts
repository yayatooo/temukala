import { z } from 'zod'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './password-key'

// Client-side rules: the server never sees the raw password (see the hashing ADR).
export const signInSchema = z.object({
  email: z.string().trim().email('Masukkan email yang valid.'),
  password: z.string().min(1, 'Isi kata sandi terlebih dahulu.'),
})

export const setPasswordSchema = z
  .object({
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`)
      .max(PASSWORD_MAX_LENGTH, `Kata sandi maksimal ${PASSWORD_MAX_LENGTH} karakter.`),
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak sama.',
  })

export const passwordLinkSchema = z.object({ token: z.string().min(1).max(200) })

export const adminSetupSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(1).max(120),
})
