import { z } from 'zod';

export const otpSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Entre le code à 6 chiffres.'),
});

export type OtpFormValues = z.infer<typeof otpSchema>;
