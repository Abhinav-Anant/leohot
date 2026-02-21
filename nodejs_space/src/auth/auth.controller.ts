import { Controller, Post, Get, Body, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RequestOtpDto } from './dto/request-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@ApiTags('Authentication')
@Controller('api/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('request-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request OTP for WiFi access',
    description: 'Send OTP to user\'s mobile number for authentication',
  })
  @ApiResponse({
    status: 200,
    description: 'OTP sent successfully',
    schema: {
      properties: {
        message: { type: 'string', example: 'OTP sent successfully' },
        expiresIn: { type: 'number', example: 300 },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid mobile number' })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  async requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify OTP and authorize user',
    description: 'Verify the OTP code and create user session in LeoPrime UserManager',
  })
  @ApiResponse({
    status: 200,
    description: 'OTP verified and user authorized',
    schema: {
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Authentication successful' },
        sessionDuration: { type: 'number', example: 86400 },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            mobile: { type: 'string' },
            sessionId: { type: 'string' },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid or expired OTP' })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @Get('status')
  @ApiOperation({
    summary: 'Check user session status',
    description: 'Get current authentication status for a mobile number',
  })
  @ApiQuery({
    name: 'mobile',
    required: true,
    description: '10-digit mobile number',
    example: '9876543210',
  })
  @ApiResponse({
    status: 200,
    description: 'Session status retrieved',
  })
  async getStatus(@Query('mobile') mobile: string) {
    return this.authService.getSessionStatus(mobile);
  }
}
