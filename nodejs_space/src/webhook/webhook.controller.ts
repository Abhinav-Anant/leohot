import { Controller, Post, Body, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import { RadiusAccountingDto } from './dto/radius-accounting.dto';

@ApiTags('Webhook')
@Controller('api/webhook')
export class WebhookController {
  private readonly logger = new Logger(WebhookController.name);

  constructor(private webhookService: WebhookService) {}

  @Post('mikrotik')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Receive RADIUS accounting data from MikroTik',
    description: 'Webhook endpoint to receive and store NAT logs and session data from MikroTik',
  })
  @ApiResponse({
    status: 200,
    description: 'Accounting data received and stored',
  })
  async handleMikrotikWebhook(@Body() dto: RadiusAccountingDto) {
    this.logger.log(`Received accounting data for user: ${dto.username}`);
    return this.webhookService.processAccountingData(dto);
  }
}
