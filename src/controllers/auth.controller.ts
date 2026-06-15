import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { sendResponse } from '../utils/response';

const COOKIE_OPTIONS_ACCESS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 15 * 60 * 1000, // 15 mins
};

const COOKIE_OPTIONS_REFRESH = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, name } = req.body;
      const result = await authService.register(email, password, name);
      return sendResponse(res, 201, result);
    } catch (error) {
      next(error);
    }
  }

  async verifyRegistration(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, code } = req.body;
      const { accessToken, refreshToken, user } = await authService.verifyRegistration(email, code);

      res.cookie('accessToken', accessToken, COOKIE_OPTIONS_ACCESS);
      res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS_REFRESH);

      return sendResponse(res, 200, { user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      return sendResponse(res, 200, result);
    } catch (error) {
      next(error);
    }
  }

  async verifyLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, code } = req.body;
      const { accessToken, refreshToken, user } = await authService.verifyLogin(email, code);

      res.cookie('accessToken', accessToken, COOKIE_OPTIONS_ACCESS);
      res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS_REFRESH);

      return sendResponse(res, 200, { user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      const { accessToken, refreshToken: newRefreshToken, user } = await authService.refreshSession(refreshToken);

      res.cookie('accessToken', accessToken, COOKIE_OPTIONS_ACCESS);
      res.cookie('refreshToken', newRefreshToken, COOKIE_OPTIONS_REFRESH);

      return sendResponse(res, 200, { user, accessToken });
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
      res.clearCookie('accessToken');
      res.clearCookie('refreshToken');
      return sendResponse(res, 200, { message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      return sendResponse(res, 200, { user: req.user });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
