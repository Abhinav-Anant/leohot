import { IsString, IsNotEmpty, Matches, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyOtpDto {
  @ApiProperty({
    description: 'Mobile number',
    example: '9876543210',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^(\+?91)?[6-9]\d{9}$/, {
    message: 'Please enter a valid mobile number',
  })
  mobile: string;

  @ApiProperty({
    description: '6-digit OTP code',
    example: '123456',
    minLength: 6,
    maxLength: 6,
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
  @Matches(/^\d{6}$/, { message: 'OTP must contain only digits' })
  otp: string;

  @ApiProperty({
    description: 'MAC address of the device (optional)',
    example: 'AA:BB:CC:DD:EE:FF',
    required: false,
  })
  @IsString()
  macAddress?: string;

  @ApiProperty({
    description: 'IP address of the device (optional)',
    example: '192.168.88.100',
    required: false,
  })
  @IsString()
  ipAddress?: string;
}
