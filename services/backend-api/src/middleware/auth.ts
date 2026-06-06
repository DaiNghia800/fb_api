import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 401, message: 'Unauthorized: Missing or invalid token' },
      timestamp: new Date().toISOString()
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    (req as any).user = decoded;
    next();
  } catch (error: any) {
    let statusCode = 401;
    let message = 'Unauthorized: Invalid token';

    if (error.name === 'TokenExpiredError') {
      message = 'Unauthorized: Token expired';
    }

    return res.status(statusCode).json({
      success: false,
      error: { code: statusCode, message },
      timestamp: new Date().toISOString()
    });
  }
};
