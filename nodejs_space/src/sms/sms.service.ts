import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly fast2smsUrl = 'https://www.fast2sms.com/dev/bulkV2';

  constructor(private configService: AppConfigService) {}

  /**
   * Send OTP via Fast2SMS
   */
  async sendOtp(mobile: string, otp: string): Promise<boolean> {
    try {
      // Remove +91 prefix if present and ensure 10 digits
      const cleanMobile = mobile.replace(/^\+?91/, '').trim();
      
      if (cleanMobile.length !== 10) {
        throw new Error('Mobile number must be 10 digits');
      }

      const message = `Your OTP for WiFi access is ${otp}. Valid for ${this.configService.otpExpiryMinutes} minutes. Do not share this OTP.`;

      this.logger.log(`Sending OTP to ${cleanMobile}`);

      const response = await axios.post(
        this.fast2smsUrl,
        new URLSearchParams({
          authorization: this.configService.fast2smsApiKey,
          route: 'q',
          message: message,
          language: 'english',
          flash: '0',
          numbers: cleanMobile,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          timeout: 10000,
        }
      );

      if (response.data.return === true) {
        this.logger.log(`OTP sent successfully to ${cleanMobile}`);
        return true;
      } else {
        this.logger.error(`Fast2SMS API returned error: ${JSON.stringify(response.data)}`);
        return false;
      }
    } catch (error) {
      this.logger.error(`Failed to send OTP to ${mobile}: ${error.message}`);
      
      if (axios.isAxiosError(error) && error.response) {
        this.logger.error(`Fast2SMS API response: ${JSON.stringify(error.response.data)}`);
      }
      
      throw new HttpException(
        'Failed to send OTP. Please try again.',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Validate Indian mobile number format
   */
  validateMobileNumber(mobile: string): boolean {
    const cleanMobile = mobile.replace(/^\+?91/, '').trim();
    return /^[6-9]\d{9}$/.test(cleanMobile);
  }
}
