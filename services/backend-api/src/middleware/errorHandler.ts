import { Request, Response, NextFunction } from 'express';
import { FacebookApiError } from '../facebook/client';
import { CircuitBreakerOpenError } from '../circuitBreaker';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('[Error Handler]', err);

  let statusCode = 500;
  let message = 'Internal Server Error';

  if (err instanceof FacebookApiError) {
    // Return 502 for Facebook API errors as specified in the prompt or keep original
    // The prompt says: "502 khi Facebook lỗi"
    statusCode = 502;
    message = `Facebook API Error: ${err.message}`;
  } else if (err instanceof CircuitBreakerOpenError) {
    statusCode = 503; // Service Unavailable
    message = err.message;
  } else if (err.status) {
    statusCode = err.status;
    message = err.message;
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: statusCode,
      message,
    },
    timestamp: new Date().toISOString()
  });
};
