import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Format email tidak valid").trim().toLowerCase(),
  password: z.string().min(1, "Kata sandi wajib diisi").max(200),
});

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Nama maksimal 60 karakter"),
  email: z.email("Format email tidak valid").trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .max(200, "Kata sandi terlalu panjang")
    .regex(/[A-Za-z]/, "Kata sandi harus mengandung huruf")
    .regex(/[0-9]/, "Kata sandi harus mengandung angka"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
