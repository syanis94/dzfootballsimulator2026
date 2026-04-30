import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

import { AppError } from './app-error.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Invalid request payload.',
      issues: error.issues,
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.statusCode).json({
      code: error.code,
      message: error.message,
    });
    return;
  }

  response.status(500).json({
    code: 'INTERNAL_ERROR',
    message: 'Unexpected server error.',
  });
};
