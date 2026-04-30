import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Entre un email valide.'),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
