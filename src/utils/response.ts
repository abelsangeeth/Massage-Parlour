import { Response } from 'express';

export const sendResponse = (res: Response, statusCode: number, data: any) => {
  return res.status(statusCode).json({
    success: true,
    meta: {
      timestamp: new Date().toISOString(),
      version: 'v1',
    },
    data,
  });
};
