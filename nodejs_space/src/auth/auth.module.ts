import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PrismaService } from '../database/prisma.service';
import { SmsService } from '../sms/sms.service';
import { MikrotikService } from '../mikrotik/mikrotik.service';
import { AppConfigService } from '../config/config.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, PrismaService, SmsService, MikrotikService, AppConfigService],
})
export class AuthModule {}
