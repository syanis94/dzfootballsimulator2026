import { z } from 'zod';

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Le nom doit contenir au moins 2 caracteres.')
    .max(40, 'Le nom doit contenir 40 caracteres maximum.'),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
