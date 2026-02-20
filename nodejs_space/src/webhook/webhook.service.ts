import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { RadiusAccountingDto } from './dto/radius-accounting.dto';

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Process RADIUS accounting data from MikroTik
   */
  async processAccountingData(dto: RadiusAccountingDto) {
    try {
      // Clean mobile number (username)
      const mobile = dto.username.replace(/^\+?91/, '').trim();

      // Find user by mobile
      const user = await this.prisma.users.findUnique({
        where: { mobile },
      });

      if (!user) {
        this.logger.warn(`User not found for mobile: ${mobile}`);
        return { success: false, message: 'User not found' };
      }

      // Find active session for this user
      let session = await this.prisma.sessions.findFirst({
        where: {
          user_id: user.id,
          end_time: null,
        },
        orderBy: {
          start_time: 'desc',
        },
      });

      // If no active session, create one
      if (!session) {
        session = await this.prisma.sessions.create({
          data: {
            user_id: user.id,
            mac_address: dto.macAddress || null,
            ip_address: dto.sourceIp || null,
            start_time: new Date(),
          },
        });
        this.logger.log(`Created new session for user ${mobile}`);
      }

      // Update session data transfer stats if provided
      if (dto.bytesIn !== undefined || dto.bytesOut !== undefined) {
        await this.prisma.sessions.update({
          where: { id: session.id },
          data: {
            bytes_in: dto.bytesIn ? BigInt(dto.bytesIn) : session.bytes_in,
            bytes_out: dto.bytesOut ? BigInt(dto.bytesOut) : session.bytes_out,
            mac_address: dto.macAddress || session.mac_address,
            ip_address: dto.sourceIp || session.ip_address,
          },
        });
      }

      // Create NAT log entry
      await this.prisma.nat_logs.create({
        data: {
          user_id: user.id,
          session_id: session.id,
          timestamp: new Date(),
          source_ip: dto.sourceIp || null,
          dest_ip: dto.destIp || null,
          source_port: dto.sourcePort || null,
          dest_port: dto.destPort || null,
          protocol: dto.protocol || null,
          action: dto.action || null,
          bytes: dto.bytes ? BigInt(dto.bytes) : null,
        },
      });

      this.logger.log(
        `NAT log created for user ${mobile}: ${dto.sourceIp || 'N/A'} -> ${dto.destIp || 'N/A'}`
      );

      return {
        success: true,
        message: 'Accounting data processed successfully',
      };
    } catch (error) {
      this.logger.error(`Failed to process accounting data: ${error.message}`);
      return {
        success: false,
        message: 'Failed to process accounting data',
        error: error.message,
      };
    }
  }
}
