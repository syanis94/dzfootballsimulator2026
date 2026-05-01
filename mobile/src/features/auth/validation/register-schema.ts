import { z } from 'zod';

export const registerSchema = z
  .object({
    confirmPassword: z.string().min(8, 'Confirme ton mot de passe.'),
    email: z.string().trim().email('Entre un email valide.'),
    managerName: z.string().trim().min(2, "Le nom d'utilisateur doit contenir au moins 2 caractères."),
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
