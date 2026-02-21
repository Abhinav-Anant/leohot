import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { AppConfigService } from '../config/config.service';
import * as https from 'https';

@Injectable()
export class LeoprimeService {
  private readonly logger = new Logger(LeoprimeService.name);
  private axiosInstance: AxiosInstance;

  constructor(private configService: AppConfigService) {
    // Create axios instance with basic auth and SSL verification disabled
    this.axiosInstance = axios.create({
      baseURL: this.configService.leoprimeApiUrl,
      auth: {
        username: this.configService.leoprimeUsername,
        password: this.configService.leoprimePassword,
      },
      httpsAgent: new https.Agent({
        rejectUnauthorized: false, // LeoPrime often uses self-signed certificates
      }),
      timeout: 10000,
    });
  }

  /**
   * Create a new user in LeoPrime UserManager with profile
   */
  async createUser(username: string, password: string, profileName?: string): Promise<any> {
    try {
      const profile = profileName || this.configService.radiusProfileName;
      
      this.logger.log(`Creating user ${username} with profile ${profile}`);

      // Use the create-and-activate-profile command which allows profile assignment
      const response = await this.axiosInstance.post(
        '/tool/user-manager/user/create-and-activate-profile',
        {
          username,
          password,
          'subscriber': username,
          'profile': profile,
        }
      );

      this.logger.log(`User ${username} created successfully`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to create user ${username}: ${error.message}`);
      
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new HttpException(
            'LeoPrime authentication failed. Check credentials.',
            HttpStatus.UNAUTHORIZED
          );
        }
        if (error.response?.status === 404) {
          throw new HttpException(
            'LeoPrime UserManager endpoint not found. Ensure UserManager is installed.',
            HttpStatus.SERVICE_UNAVAILABLE
          );
        }
      }
      
      throw new HttpException(
        'Failed to create user in LeoPrime UserManager',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Get user sessions from UserManager
   */
  async getUserSessions(username: string): Promise<any> {
    try {
      const response = await this.axiosInstance.get(
        '/tool/user-manager/session',
        {
          params: {
            '.proplist': 'user,till-time,uptime,download,upload',
          }
        }
      );

      // Filter sessions for this user
      const sessions = response.data.filter((session: any) => session.user === username);
      return sessions;
    } catch (error) {
      this.logger.error(`Failed to get sessions for ${username}: ${error.message}`);
      return [];
    }
  }

  /**
   * Remove/logout user session
   */
  async removeUserSession(sessionId: string): Promise<void> {
    try {
      await this.axiosInstance.delete(`/tool/user-manager/session/${sessionId}`);
      this.logger.log(`Session ${sessionId} removed`);
    } catch (error) {
      this.logger.error(`Failed to remove session ${sessionId}: ${error.message}`);
      throw new HttpException(
        'Failed to remove user session',
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Test connection to LeoPrime API
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.axiosInstance.get('/system/resource');
      this.logger.log('LeoPrime API connection successful');
      return true;
    } catch (error) {
      this.logger.error(`LeoPrime API connection failed: ${error.message}`);
      return false;
    }
  }
}
