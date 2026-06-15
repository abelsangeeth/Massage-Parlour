import nodemailer from 'nodemailer';
import logger from '../config/logger';

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private isInitialized = false;

  private initialize() {
    if (this.isInitialized) return;

    const SMTP_USER = process.env.SMTP_USER;
    const SMTP_PASS = process.env.SMTP_PASS;

    if (SMTP_USER && SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      });
      logger.info('Nodemailer Gmail SMTP Transporter initialized successfully.');
    } else {
      logger.warn(
        'SMTP_USER and SMTP_PASS are not configured in environment variables. Email sending is deactivated. Fallback to console logging.'
      );
    }
    this.isInitialized = true;
  }

  async sendOtpEmail(to: string, otp: string): Promise<boolean> {
    this.initialize();

    const SMTP_USER = process.env.SMTP_USER;

    if (!this.transporter || !SMTP_USER) {
      logger.info(`[SIMULATED EMAIL] To: ${to} | Subject: Your Verification OTP | OTP Code: ${otp}`);
      return false;
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Adith Massage Parlour" <${SMTP_USER}>`,
        to,
        subject: '🔐 Your Security Verification OTP - Adith Massage Parlour',
        html: `
          <div style="font-family: 'Inter', Arial, sans-serif; background-color: #0b090f; color: #f5f4f6; padding: 40px; border-radius: 12px; max-width: 500px; margin: 20px auto; border: 1px solid rgba(217, 190, 143, 0.25); text-align: center;">
            <div style="margin-bottom: 24px;">
              <span style="font-size: 24px; font-weight: 800; color: #d4af37; letter-spacing: 2px;">ADITH MASSAGE</span>
            </div>
            <h2 style="font-size: 20px; font-weight: 700; margin-bottom: 12px; color: #f3e5c8;">Verify Your Identity</h2>
            <p style="color: #a9a6b3; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
              Use the single-use verification code below to complete your authentication. This code is valid for 5 minutes.
            </p>
            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(212, 175, 55, 0.3); border-radius: 8px; padding: 16px 8px; text-align: center; margin-bottom: 24px; width: 80%; margin-left: auto; margin-right: auto;">
              <span style="font-size: 32px; font-weight: 800; color: #d4af37; letter-spacing: 8px;">${otp}</span>
            </div>
            <p style="color: #a9a6b3; font-size: 11px;">
              If you did not request this code, please ignore this email or contact support.
            </p>
          </div>
        `,
      });

      logger.info(`OTP Email successfully sent to ${to}. Message ID: ${info.messageId}`);
      return true;
    } catch (error) {
      logger.error(`Failed to send OTP Email to ${to}:`, error);
      // Fallback: print to console so the app doesn't break
      logger.info(`[FALLBACK SIMULATION] To: ${to} | OTP Code: ${otp}`);
      return false;
    }
  }
}

export const emailService = new EmailService();
