import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { JwtGuard } from '../auth/jwt.guard';
import { RoleGuard } from '../auth/role.guard';
import {
  updateDeliveryStatusSchema,
  assignDeliverySchema,
  deliveryMetricsQuerySchema,
} from './dto/delivery.dto';

@Controller('delivery')
@UseGuards(JwtGuard)
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  /**
   * Get today's delivery summary for driver
   */
  @Get('summary')
  @UseGuards(RoleGuard(['DELIVERY', 'ADMIN']))
  async getTodaySummary(@Req() req: any) {
    const driverId = req.user?.id || req.user?.sub;
    return this.deliveryService.getTodaySummary(driverId);
  }

  /**
   * Get driver's assigned deliveries
   */
  @Get('my-deliveries')
  @UseGuards(RoleGuard(['DELIVERY']))
  async getMyDeliveries(
    @Query('status') status: string,
    @Req() req: any,
  ) {
    const driverId = req.user?.id || req.user?.sub;
    return this.deliveryService.getDriverDeliveries(driverId, status);
  }

  /**
   * Get all deliveries (admin)
   */
  @Get('all')
  @UseGuards(RoleGuard(['ADMIN']))
  async getAllDeliveries(
    @Query('status') status: string,
    @Query('date') date: string,
  ) {
    return this.deliveryService.getAllDeliveries(status, date);
  }

  /**
   * Get delivery details
   */
  @Get(':id')
  @UseGuards(RoleGuard(['DELIVERY', 'ADMIN']))
  async getDeliveryDetails(@Param('id') id: string) {
    return this.deliveryService.getDeliveryDetails(id);
  }

  /**
   * Update delivery status
   */
  @Patch(':id/status')
  @UseGuards(RoleGuard(['DELIVERY', 'ADMIN']))
  async updateDeliveryStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: any,
  ) {
    const parsed = updateDeliveryStatusSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const driverId = req.user?.id || req.user?.sub;
    return this.deliveryService.updateDeliveryStatus(id, parsed.data, driverId);
  }

  /**
   * Assign deliveries to driver (admin)
   */
  @Post('assign')
  @UseGuards(RoleGuard(['ADMIN']))
  async assignDeliveries(@Body() body: unknown) {
    const parsed = assignDeliverySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.deliveryService.assignDeliveries(parsed.data);
  }

  /**
   * Get delivery metrics
   */
  @Get('metrics/stats')
  @UseGuards(RoleGuard(['DELIVERY', 'ADMIN']))
  async getMetrics(@Query() query: any, @Req() req: any) {
    const parsed = deliveryMetricsQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    // If driver, automatically filter to their deliveries
    if (req.user?.role === 'DELIVERY') {
      parsed.data.driverId = req.user?.id || req.user?.sub;
    }

    return this.deliveryService.getDeliveryMetrics(parsed.data);
  }
}
