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
import { KitchenService } from './kitchen.service';
import { JwtGuard } from '../auth/jwt.guard';
import { RoleGuard } from '../auth/role.guard';
import {
  updateOrderStatusSchema,
  batchUpdateOrdersSchema,
  kitchenMetricsQuerySchema,
} from './dto/kitchen.dto';

@Controller('kitchen')
@UseGuards(JwtGuard)
export class KitchenController {
  constructor(private readonly kitchenService: KitchenService) {}

  /**
   * Get kitchen dashboard summary for today
   */
  @Get('summary')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async getTodaySummary() {
    return this.kitchenService.getTodaySummary();
  }

  /**
   * Get order queue
   */
  @Get('orders')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async getOrderQueue(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 100;
    return this.kitchenService.getOrderQueue(status, limitNum);
  }

  /**
   * Get specific order details
   */
  @Get('orders/:id')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async getOrderDetails(@Param('id') id: string) {
    return this.kitchenService.getOrderDetails(id);
  }

  /**
   * Update order status
   */
  @Patch('orders/:id/status')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async updateOrderStatus(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: any,
  ) {
    const parsed = updateOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const staffId = req.user?.id || req.user?.sub;
    return this.kitchenService.updateOrderStatus(id, parsed.data, staffId);
  }

  /**
   * Batch update orders
   */
  @Post('orders/batch-update')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async batchUpdateOrders(@Body() body: unknown, @Req() req: any) {
    const parsed = batchUpdateOrdersSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const staffId = req.user?.id || req.user?.sub;
    return this.kitchenService.batchUpdateOrders(parsed.data, staffId);
  }

  /**
   * Get kitchen metrics
   */
  @Get('metrics')
  @UseGuards(RoleGuard(['KITCHEN_STAFF', 'ADMIN']))
  async getMetrics(@Query() query: any) {
    const parsed = kitchenMetricsQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.kitchenService.getKitchenMetrics(parsed.data);
  }
}
