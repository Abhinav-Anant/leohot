import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { SmsService } from '../sms/sms.service';
import { LeoprimeService } from '../leoprime/leoprime.service';
import { AppConfigService } from '../config/config.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private smsService: SmsService,
    private leoprimeService: LeoprimeService,
    private configService: AppConfigService,
  ) {}

  /**
   * Generate a random 6-digit OTP
   */
  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Clean mobile number (remove +91 prefix)
   */
  private cleanMobileNumber(mobile: string): string {
    return mobile.replace(/^\+?91/, '').trim();
  }

  /**
   * Check rate limiting for OTP requests
   */
  private async checkRateLimit(mobile: string): Promise<void> {
    const cleanMobile = this.cleanMobileNumber(mobile);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    // Get or create rate limit record
    let rateLimit = await this.prisma.rate_limits.findUnique({
      where: { mobile: cleanMobile },
    });

    if (!rateLimit) {
      // Create new rate limit record
      await this.prisma.rate_limits.create({
        data: {
          mobile: cleanMobile,
          attempts: 1,
          window_start: new Date(),
        },
      });
      return;
    }

    // Check if window has expired
    if (rateLimit.window_start < oneHourAgo) {
      // Reset the window
      await this.prisma.rate_limits.update({
        where: { mobile: cleanMobile },
        data: {
          attempts: 1,
          window_start: new Date(),
        },
      });
      return;
    }

    // Check if limit exceeded
    if (rateLimit.attempts >= this.configService.otpMaxAttemptsPerHour) {
      const minutesRemaining = Math.ceil(
        (rateLimit.window_start.getTime() + 60 * 60 * 1000 - Date.now()) / (60 * 1000)
      );
      throw new HttpException(
        `Too many OTP requests. Please try again in ${minutesRemaining} minutes.`,
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // Increment attempts
    await this.prisma.rate_limits.update({
      where: { mobile: cleanMobile },
      data: {
        attempts: rateLimit.attempts + 1,
      },
    });
  }

  /**
   * Request OTP for mobile number
   */
  async requestOtp(dto: RequestOtpDto): Promise<{ message: string; expiresIn: number }> {
    const cleanMobile = this.cleanMobileNumber(dto.mobile);

    // Validate mobile number format
    if (!this.smsService.validateMobileNumber(cleanMobile)) {
      throw new HttpException(
        'Invalid mobile number format',
        HttpStatus.BAD_REQUEST
      );
    }

    // Check rate limiting
    await this.checkRateLimit(cleanMobile);

    // Generate OTP
    const otp = this.generateOtp();
    const expiresAt = new Date(
      Date.now() + this.configService.otpExpiryMinutes * 60 * 1000
    );

    this.logger.log(`Generated OTP for ${cleanMobile}: ${otp}`);

    // Store OTP in database
    await this.prisma.otp_verifications.create({
      data: {
        mobile: cleanMobile,
        otp,
        expires_at: expiresAt,
        verified: false,
      },
    });

    // Send OTP via SMS
    try {
      await this.smsService.sendOtp(cleanMobile, otp);
    } catch (error) {
      this.logger.error(`Failed to send OTP: ${error.message}`);
      throw new HttpException(
        'Failed to send OTP. Please try again.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }

    // Create or update user record
    await this.prisma.users.upsert({
      where: { mobile: cleanMobile },
      update: { name: dto.name },
      create: {
        name: dto.name,
        mobile: cleanMobile,
      },
    });

    // Clean up old expired OTPs
    await this.cleanupExpiredOtps();

    return {
      message: 'OTP sent successfully',
      expiresIn: this.configService.otpExpiryMinutes * 60, // in seconds
    };
  }

  /**
   * Verify OTP and authorize user
   */
  async verifyOtp(dto: VerifyOtpDto): Promise<{
    success: boolean;
    message: string;
    sessionDuration?: number;
    user?: any;
  }> {
    const cleanMobile = this.cleanMobileNumber(dto.mobile);

    // Find the most recent unexpired OTP for this mobile
    const otpRecord = await this.prisma.otp_verifications.findFirst({
      where: {
        mobile: cleanMobile,
        verified: false,
        expires_at: {
          gt: new Date(),
        },
      },
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!otpRecord) {
      throw new HttpException(
        'Invalid or expired OTP',
        HttpStatus.BAD_REQUEST
      );
    }

    // Verify OTP
    if (otpRecord.otp !== dto.otp) {
      throw new HttpException(
        'Incorrect OTP',
        HttpStatus.BAD_REQUEST
      );
    }

    // Mark OTP as verified
    await this.prisma.otp_verifications.update({
      where: { id: otpRecord.id },
      data: { verified: true },
    });

    // Get user
    const user = await this.prisma.users.findUnique({
      where: { mobile: cleanMobile },
    });

    if (!user) {
      throw new HttpException(
        'User not found',
        HttpStatus.NOT_FOUND
      );
    }

    // Update last login
    await this.prisma.users.update({
      where: { id: user.id },
      data: { last_login_at: new Date() },
    });

    // Create user in LeoPrime UserManager
    try {
      // Use mobile number as username and generate a simple password
      const username = cleanMobile;
      const password = this.generateOtp(); // Random password

      await this.leoprimeService.createUser(username, password);
      this.logger.log(`User ${username} created in LeoPrime UserManager`);
    } catch (error) {
      this.logger.error(`Failed to create user in LeoPrime: ${error.message}`);
      // Don't fail the request if LeoPrime is not configured
      // This allows testing without LeoPrime setup
    }

    // Create session record
    const session = await this.prisma.sessions.create({
      data: {
        user_id: user.id,
        mac_address: dto.macAddress || null,
        ip_address: dto.ipAddress || null,
        start_time: new Date(),
      },
    });

    this.logger.log(`Session created for user ${user.name} (${cleanMobile})`);

    return {
      success: true,
      message: 'Authentication successful',
      sessionDuration: this.configService.sessionDurationHours * 3600, // in seconds
      user: {
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        sessionId: session.id,
      },
    };
  }

  /**
   * Get user session status
   */
  async getSessionStatus(mobile: string): Promise<any> {
    const cleanMobile = this.cleanMobileNumber(mobile);

    const user = await this.prisma.users.findUnique({
      where: { mobile: cleanMobile },
      include: {
        sessions: {
          where: {
            end_time: null,
          },
          orderBy: {
            start_time: 'desc',
          },
          take: 1,
        },
      },
    });

    if (!user) {
      return {
        authenticated: false,
        message: 'User not found',
      };
    }

    const activeSession = user.sessions[0];

    if (!activeSession) {
      return {
        authenticated: false,
        message: 'No active session',
        user: {
          name: user.name,
          mobile: user.mobile,
        },
      };
    }

    // Check if session is still valid (within duration)
    const sessionDurationMs = this.configService.sessionDurationHours * 60 * 60 * 1000;
    const sessionEndTime = new Date(activeSession.start_time.getTime() + sessionDurationMs);
    const isValid = new Date() < sessionEndTime;

    if (!isValid) {
      // Mark session as ended
      await this.prisma.sessions.update({
        where: { id: activeSession.id },
        data: { end_time: new Date() },
      });

      return {
        authenticated: false,
        message: 'Session expired',
        user: {
          name: user.name,
          mobile: user.mobile,
        },
      };
    }

    const remainingSeconds = Math.floor(
      (sessionEndTime.getTime() - Date.now()) / 1000
    );

    return {
      authenticated: true,
      message: 'Active session',
      user: {
        name: user.name,
        mobile: user.mobile,
      },
      session: {
        id: activeSession.id,
        startTime: activeSession.start_time,
        expiresAt: sessionEndTime,
        remainingSeconds,
        bytesIn: activeSession.bytes_in.toString(),
        bytesOut: activeSession.bytes_out.toString(),
      },
    };
  }

  /**
   * Clean up expired OTP records (older than 1 hour)
   */
  private async cleanupExpiredOtps(): Promise<void> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      await this.prisma.otp_verifications.deleteMany({
        where: {
          created_at: {
            lt: oneHourAgo,
          },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to cleanup expired OTPs: ${error.message}`);
    }
  }
}
