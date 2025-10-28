import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KitchenOrderStatus, UpdateOrderStatusDto, BatchUpdateOrdersDto, UpdateMealAvailabilityDto, KitchenMetricsQueryDto } from './dto/kitchen.dto';

@Injectable()
export class KitchenService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get all orders in kitchen queue
   * Orders are sorted by delivery date and creation time
   */
  async getOrderQueue(status?: string, limit = 100) {
    const where: any = {};
    
    if (status && status !== 'all') {
      where.status = status;
    } else {
      // Default: show active orders only
      where.status = {
        in: ['PENDING', 'IN_PREPARATION', 'READY'],
      };
    }

    const orders = await this.prisma.order.findMany({
      where,
      include: {
        subscription: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            planVariant: {
              include: {
                plan: true,
              },
            },
            deliveryAddress: true,
            addons: {
              include: {
                addonType: true,
              },
            },
          },
        },
      },
      orderBy: [
        { createdAt: 'asc' },
      ],
      take: limit,
    });

    // Enhance with metadata
    return orders.map((order: any) => ({
      ...order,
      customerName: order.subscription?.user?.name || 'Unknown',
      dietType: order.subscription?.planVariant?.diet,
      familySize: order.subscription?.planVariant?.family,
      servingSize: order.subscription?.planVariant?.serving,
      addons: order.subscription?.addons || [],
      urgency: this.calculateUrgency(order),
      estimatedPrepTime: this.estimatePrepTime(order),
    }));
  }

  /**
   * Get single order details
   */
  async getOrderDetails(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        subscription: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            planVariant: {
              include: {
                plan: true,
              },
            },
            deliveryAddress: true,
            addons: {
              include: {
                addonType: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    return {
      ...order,
      customerName: order.subscription?.user?.name || 'Unknown',
      dietType: order.subscription?.planVariant?.diet,
      familySize: order.subscription?.planVariant?.family,
      servingSize: order.subscription?.planVariant?.serving,
      addons: order.subscription?.addons || [],
      urgency: this.calculateUrgency(order),
      estimatedPrepTime: this.estimatePrepTime(order),
    };
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: string, dto: UpdateOrderStatusDto, staffId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    // Validate status transitions
    this.validateStatusTransition(order.status, dto.status);

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: dto.status,
        // Store metadata in a structured way (you might want to add these fields to your schema)
      },
      include: {
        subscription: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    // TODO: Trigger notifications to customer and delivery staff
    // await this.notificationService.notifyOrderStatusChange(updated);

    return updated;
  }

  /**
   * Batch update multiple orders
   */
  async batchUpdateOrders(dto: BatchUpdateOrdersDto, staffId?: string) {
    const orders = await this.prisma.order.findMany({
      where: {
        id: {
          in: dto.orderIds,
        },
      },
    });

    if (orders.length !== dto.orderIds.length) {
      throw new BadRequestException('Some orders not found');
    }

    // Validate all transitions
    orders.forEach((order: any) => {
      this.validateStatusTransition(order.status, dto.status);
    });

    const updated = await this.prisma.order.updateMany({
      where: {
        id: {
          in: dto.orderIds,
        },
      },
      data: {
        status: dto.status,
      },
    });

    return {
      updated: updated.count,
      orderIds: dto.orderIds,
      newStatus: dto.status,
    };
  }

  /**
   * Get kitchen performance metrics
   */
  async getKitchenMetrics(query: KitchenMetricsQueryDto) {
    const { startDate, endDate, timeRange } = query;
    
    let start: Date;
    let end: Date = new Date();

    if (timeRange) {
      switch (timeRange) {
        case 'today':
          start = new Date();
          start.setHours(0, 0, 0, 0);
          break;
        case 'week':
          start = new Date();
          start.setDate(start.getDate() - 7);
          break;
        case 'month':
          start = new Date();
          start.setMonth(start.getMonth() - 1);
          break;
        default:
          start = new Date();
          start.setHours(0, 0, 0, 0);
      }
    } else {
      start = startDate ? new Date(startDate) : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      end = endDate ? new Date(endDate) : new Date();
    }

    const [totalOrders, ordersByStatus, recentOrders] = await Promise.all([
      // Total orders in period
      this.prisma.order.count({
        where: {
          createdAt: {
            gte: start,
            lte: end,
          },
        },
      }),
      // Orders by status
      this.prisma.order.groupBy({
        by: ['status'],
        where: {
          createdAt: {
            gte: start,
            lte: end,
          },
        },
        _count: true,
      }),
      // Recent completed orders for avg prep time
      this.prisma.order.findMany({
        where: {
          status: 'READY',
          createdAt: {
            gte: start,
            lte: end,
          },
        },
        select: {
          createdAt: true,
        },
        take: 100,
      }),
    ]);

    // Calculate average prep time (using default estimate since we don't track completion time)
    const avgPrepTime = 30; // Default 30 minutes estimate

    const statusMap: any = {};
    ordersByStatus.forEach((item: any) => {
      statusMap[item.status] = item._count;
    });

    return {
      period: {
        start,
        end,
      },
      totalOrders,
      ordersByStatus: statusMap,
      averagePrepTime: Math.round(avgPrepTime),
      pendingOrders: statusMap.PENDING || 0,
      inPreparation: statusMap.IN_PREPARATION || 0,
      readyOrders: statusMap.READY || 0,
      completedOrders: statusMap.PICKED_UP || 0,
    };
  }

  /**
   * Get today's summary
   */
  async getTodaySummary() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const [pending, inPrep, ready, completed] = await Promise.all([
      this.prisma.order.count({ where: { status: 'PENDING', createdAt: { gte: start, lte: end } } }),
      this.prisma.order.count({ where: { status: 'IN_PREPARATION', createdAt: { gte: start, lte: end } } }),
      this.prisma.order.count({ where: { status: 'READY', createdAt: { gte: start, lte: end } } }),
      this.prisma.order.count({ where: { status: 'PICKED_UP', createdAt: { gte: start, lte: end } } }),
    ]);

    return {
      date: new Date().toISOString().split('T')[0],
      pending,
      inPreparation: inPrep,
      ready,
      completed,
      total: pending + inPrep + ready + completed,
    };
  }

  // Helper methods

  private calculateUrgency(order: any): 'high' | 'medium' | 'low' {
    // Calculate based on creation time and delivery schedule
    const now = new Date();
    const created = new Date(order.createdAt);
    const ageHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);

    if (ageHours > 2) return 'high';
    if (ageHours > 1) return 'medium';
    return 'low';
  }

  private estimatePrepTime(order: any): number {
    // Estimate prep time based on family size and diet type
    const base = 20; // minutes
    const familySize = order.subscription?.planVariant?.family;
    
    let multiplier = 1;
    if (familySize === 'FAMILY') multiplier = 1.5;
    else if (familySize === 'COUPLE') multiplier = 1.2;

    return Math.round(base * multiplier);
  }

  private validateStatusTransition(currentStatus: string, newStatus: string) {
    const validTransitions: Record<string, string[]> = {
      PENDING: ['IN_PREPARATION', 'CANCELLED'],
      IN_PREPARATION: ['READY', 'PENDING', 'CANCELLED'],
      READY: ['PICKED_UP', 'IN_PREPARATION'],
      PICKED_UP: [], // Terminal state
      CANCELLED: [], // Terminal state
    };

    const allowed = validTransitions[currentStatus] || [];
    if (!allowed.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${currentStatus} to ${newStatus}`
      );
    }
  }
}
