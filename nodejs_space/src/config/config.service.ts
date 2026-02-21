import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private configService: NestConfigService) {}

  get fast2smsApiKey(): string {
    return this.configService.get<string>('FAST2SMS_API_KEY') || '';
  }

  get leoprimeApiUrl(): string {
    return this.configService.get<string>('LEOPRIME_API_URL') || 'https://192.168.88.1/rest';
  }

  get leoprimeUsername(): string {
    return this.configService.get<string>('LEOPRIME_USERNAME') || 'admin';
  }

  get leoprimePassword(): string {
    return this.configService.get<string>('LEOPRIME_PASSWORD') || '';
  }

  get sessionDurationHours(): number {
    return parseInt(this.configService.get<string>('SESSION_DURATION_HOURS') || '24', 10);
  }

  get otpExpiryMinutes(): number {
    return parseInt(this.configService.get<string>('OTP_EXPIRY_MINUTES') || '5', 10);
  }

  get otpMaxAttemptsPerHour(): number {
    return parseInt(this.configService.get<string>('OTP_MAX_ATTEMPTS_PER_HOUR') || '3', 10);
  }

  get radiusProfileName(): string {
    return this.configService.get<string>('RADIUS_PROFILE_NAME') || 'hotspot-24h';
  }

  get port(): number {
    return parseInt(this.configService.get<string>('PORT') || '3000', 10);
  }
}
