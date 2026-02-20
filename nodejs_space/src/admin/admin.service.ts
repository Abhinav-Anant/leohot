import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Get all users with pagination
   */
  async getUsers(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.users.findMany({
        skip,
        take: limit,
        orderBy: {
          created_at: 'desc',
        },
        include: {
          sessions: {
            orderBy: {
              start_time: 'desc',
            },
            take: 5, // Last 5 sessions
          },
        },
      }),
      this.prisma.users.count(),
    ]);

    // Convert BigInt to string for JSON serialization
    const usersFormatted = users.map(user => ({
      ...user,
      sessions: user.sessions.map(session => ({
        ...session,
        bytes_in: session.bytes_in.toString(),
        bytes_out: session.bytes_out.toString(),
      })),
    }));

    return {
      data: usersFormatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get NAT logs with filtering
   */
  async getLogs(filters: {
    userId?: string;
    sessionId?: string;
    page: number;
    limit: number;
  }) {
    const { userId, sessionId, page = 1, limit = 100 } = filters;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (userId) where.user_id = userId;
    if (sessionId) where.session_id = sessionId;

    const [logs, total] = await Promise.all([
      this.prisma.nat_logs.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          timestamp: 'desc',
        },
        include: {
          user: {
            select: {
              name: true,
              mobile: true,
            },
          },
          session: {
            select: {
              id: true,
              start_time: true,
              ip_address: true,
              mac_address: true,
            },
          },
        },
      }),
      this.prisma.nat_logs.count({ where }),
    ]);

    // Convert BigInt to string
    const logsFormatted = logs.map(log => ({
      ...log,
      bytes: log.bytes?.toString(),
    }));

    return {
      data: logsFormatted,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get system statistics
   */
  async getStats() {
    const [totalUsers, activeSessions, totalSessions, totalLogs] = await Promise.all([
      this.prisma.users.count(),
      this.prisma.sessions.count({
        where: {
          end_time: null,
        },
      }),
      this.prisma.sessions.count(),
      this.prisma.nat_logs.count(),
    ]);

    // Get users registered in last 24 hours
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const newUsersToday = await this.prisma.users.count({
      where: {
        created_at: {
          gte: yesterday,
        },
      },
    });

    // Get total data transferred
    const dataStats = await this.prisma.sessions.aggregate({
      _sum: {
        bytes_in: true,
        bytes_out: true,
      },
    });

    return {
      totalUsers,
      activeSessions,
      totalSessions,
      totalLogs,
      newUsersToday,
      dataTransferred: {
        bytesIn: dataStats._sum.bytes_in?.toString() || '0',
        bytesOut: dataStats._sum.bytes_out?.toString() || '0',
        total: (
          (dataStats._sum.bytes_in || BigInt(0)) +
          (dataStats._sum.bytes_out || BigInt(0))
        ).toString(),
      },
    };
  }
}
