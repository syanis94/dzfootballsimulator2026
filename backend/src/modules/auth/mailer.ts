import nodemailer from 'nodemailer';

import { env } from '../../config/env.js';
import type { AuthMailer } from './auth.types.js';

export const authMailer: AuthMailer = {
  async sendOtp(input) {
    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
      console.info(`[dev-mailer] OTP ${input.purpose} for ${input.to}: ${input.code}`);
      return;
    }

    const transporter = nodemailer.createTransport({
      auth: {
        pass: env.SMTP_PASS,
        user: env.SMTP_USER,
      },
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
    });

    await transporter.sendMail({
      from: env.SMTP_FROM,
      subject: 'Votre code Football Simulator DZ',
      text: `Votre code de confirmation est ${input.code}. Il expire dans 10 minutes.`,
      to: input.to,
    });
  },
};
