import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import logger from '../config/logger';

export const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const correlationId = req.correlationId;
  
  if (err instanceof AppError) {
    logger.warn(`AppError handled: ${err.message}`, {
      correlationId,
      statusCode: err.statusCode,
      code: err.code,
      details: err.details,
    });
    
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  // Handle other unexpected errors (e.g. standard Error, syntax errors, db issues)
  logger.error(`Unhandled Exception: ${err.message}`, {
    correlationId,
    stack: err.stack,
  });

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong on our server. Please try again later.',
      details: process.env.NODE_ENV === 'development' ? [err.stack || err.message] : [],
    },
  });
};
