import { Request, Response, NextFunction } from 'express';
import { sessionService } from '../services/session.service';
import { sendResponse } from '../utils/response';
import { NotFoundError } from '../utils/errors';

export class SessionController {
  async getAllSessions(_req: Request, res: Response, next: NextFunction) {
    try {
      const sessions = await sessionService.getAllSessions();
      return sendResponse(res, 200, sessions);
    } catch (error) {
      next(error);
    }
  }

  async getSessionById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const session = await sessionService.getSessionById(id);
      if (!session) {
        throw new NotFoundError('Massage session not found');
      }
      return sendResponse(res, 200, session);
    } catch (error) {
      next(error);
    }
  }
}

export const sessionController = new SessionController();
