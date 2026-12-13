import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

/**
 * Centralized Express error-handling middleware.
 * Maps domain AppError instances to their HTTP status codes.
 */
export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
    });
    return;
  }

  res.status(500).json({
    error: 'Internal server error',
  });
}
