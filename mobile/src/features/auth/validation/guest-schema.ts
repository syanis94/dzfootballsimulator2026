import { z } from 'zod';

export const guestSchema = z.object({
  managerName: z
    .string()
    .trim()
    .min(2, 'Le nom du manager doit contenir au moins 2 caractères.')
    .max(60, 'Le nom du manager doit rester sous 60 caractères.'),
});

export type GuestFormValues = z.infer<typeof guestSchema>;
