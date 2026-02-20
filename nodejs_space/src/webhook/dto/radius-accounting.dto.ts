import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RadiusAccountingDto {
  @ApiProperty({
    description: 'Username (mobile number)',
    example: '9876543210',
  })
  @IsString()
  username: string;

  @ApiProperty({
    description: 'Session ID',
    example: 'sess-12345',
    required: false,
  })
  @IsOptional()
  @IsString()
  sessionId?: string;

  @ApiProperty({
    description: 'Source IP address',
    example: '192.168.88.100',
    required: false,
  })
  @IsOptional()
  @IsString()
  sourceIp?: string;

  @ApiProperty({
    description: 'Destination IP address',
    example: '8.8.8.8',
    required: false,
  })
  @IsOptional()
  @IsString()
  destIp?: string;

  @ApiProperty({
    description: 'Source port',
    example: 54321,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  sourcePort?: number;

  @ApiProperty({
    description: 'Destination port',
    example: 443,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  destPort?: number;

  @ApiProperty({
    description: 'Protocol (tcp/udp/icmp)',
    example: 'tcp',
    required: false,
  })
  @IsOptional()
  @IsString()
  protocol?: string;

  @ApiProperty({
    description: 'Action (accept/drop/reject)',
    example: 'accept',
    required: false,
  })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiProperty({
    description: 'Bytes transferred',
    example: 1024,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  bytes?: number;

  @ApiProperty({
    description: 'Bytes in (input)',
    example: 512,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  bytesIn?: number;

  @ApiProperty({
    description: 'Bytes out (output)',
    example: 512,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  bytesOut?: number;

  @ApiProperty({
    description: 'MAC address',
    example: 'AA:BB:CC:DD:EE:FF',
    required: false,
  })
  @IsOptional()
  @IsString()
  macAddress?: string;
}
