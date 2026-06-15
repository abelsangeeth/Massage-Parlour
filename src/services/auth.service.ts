import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/db';
import logger from '../config/logger';
import { BadRequestError, UnauthorizedError, ConflictError, NotFoundError } from '../utils/errors';
import { emailService } from './email.service';


const JWT_SECRET = process.env.JWT_SECRET || 'fallback-access-secret';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret';
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export class AuthService {
  /**
   * Register a new user and generate a verification OTP.
   */
  async register(email: string, passwordHashRaw: string, name?: string) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(passwordHashRaw, 10);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        isVerified: false,
      },
    });

    // Generate Verification OTP
    const otp = await this.generateOTP(email);
    logger.info(`[REGISTRATION OTP] User registered: ${email}. OTP is: ${otp}`);
    await emailService.sendOtpEmail(email, otp);

    return {
      userId: user.id,
      email: user.email,
      requiresVerification: true,
    };
  }

  /**
   * Verify registration OTP and activate user account.
   */
  async verifyRegistration(email: string, code: string) {
    const isValid = await this.validateOTP(email, code);
    if (!isValid) {
      throw new BadRequestError('Invalid or expired OTP code');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updatedUser = await prisma.user.update({
      where: { email },
      data: { isVerified: true },
    });

    // Clean up used OTP
    await prisma.oTP.delete({ where: { email } }).catch(() => {});

    // Generate tokens
    return this.createAuthSession(updatedUser.id);
  }

  /**
   * Login Step 1: Validate password and send login OTP.
   */
  async login(email: string, passwordRaw: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(passwordRaw, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate Login OTP
    const otp = await this.generateOTP(email);
    logger.info(`[LOGIN OTP] OTP sent to ${email}: ${otp}`);
    await emailService.sendOtpEmail(email, otp);

    return {
      email: user.email,
      requiresOtp: true,
    };
  }

  /**
   * Login Step 2: Verify OTP and login user.
   */
  async verifyLogin(email: string, code: string) {
    const isValid = await this.validateOTP(email, code);
    if (!isValid) {
      throw new BadRequestError('Invalid or expired OTP code');
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Mark as verified if they managed to log in (fallback case)
    if (!user.isVerified) {
      await prisma.user.update({
        where: { email },
        data: { isVerified: true },
      });
    }

    // Clean up used OTP
    await prisma.oTP.delete({ where: { email } }).catch(() => {});

    return this.createAuthSession(user.id);
  }

  /**
   * Refresh the access token using refresh token rotation.
   */
  async refreshSession(refreshTokenString: string) {
    const tokenRecord = await prisma.refreshToken.findUnique({
      where: { token: refreshTokenString },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.revoked || tokenRecord.expiresAt < new Date()) {
      // Security Alert: Potential refresh token theft/reuse. Revoke all tokens for this user!
      if (tokenRecord) {
        await prisma.refreshToken.updateMany({
          where: { userId: tokenRecord.userId },
          data: { revoked: true },
        });
        logger.warn(`Potential Refresh Token Reuse/Theft! Revoked all tokens for user ID: ${tokenRecord.userId}`);
      }
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    // Revoke current refresh token to implement rotation
    await prisma.refreshToken.update({
      where: { id: tokenRecord.id },
      data: { revoked: true },
    });

    // Generate new access and refresh token
    return this.createAuthSession(tokenRecord.userId);
  }

  /**
   * Revoke a refresh token on logout.
   */
  async logout(refreshTokenString: string) {
    await prisma.refreshToken.update({
      where: { token: refreshTokenString },
      data: { revoked: true },
    }).catch(() => {}); // ignore error if token already gone or invalid
  }

  /**
   * Helper to create access and refresh tokens and save them.
   */
  private async createAuthSession(userId: string) {
    const accessToken = jwt.sign({ userId }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
    const refreshToken = jwt.sign({ userId }, JWT_REFRESH_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });

    // Save refresh token to db
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now

    await prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        expiresAt,
      },
    });

    const user = await prisma.user.findUnique({ where: { id: userId } });

    return {
      accessToken,
      refreshToken,
      user: {
        id: userId,
        email: user?.email,
        name: user?.name,
        role: user?.role,
      },
    };
  }

  /**
   * Generates a 6-digit OTP code valid for 5 minutes.
   */
  private async generateOTP(email: string): Promise<string> {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    await prisma.oTP.upsert({
      where: { email },
      update: {
        code,
        expiresAt,
        attempts: 0,
      },
      create: {
        email,
        code,
        expiresAt,
      },
    });

    return code;
  }

  /**
   * Validates the 6-digit OTP code.
   */
  private async validateOTP(email: string, code: string): Promise<boolean> {
    const otpRecord = await prisma.oTP.findUnique({ where: { email } });
    if (!otpRecord) return false;

    if (otpRecord.expiresAt < new Date()) {
      return false;
    }

    if (otpRecord.attempts >= 5) {
      return false; // too many attempts
    }

    if (otpRecord.code !== code) {
      await prisma.oTP.update({
        where: { email },
        data: { attempts: { increment: 1 } },
      });
      return false;
    }

    return true;
  }
}
export const authService = new AuthService();
