import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DeliveryStatus, UpdateDeliveryStatusDto, AssignDeliveryDto, DeliveryMetricsQueryDto } from './dto/delivery.dto';

@Injectable()
export class DeliveryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get deliveries assigned to a driver
   */
  async getDriverDeliveries(driverId: string, status?: string) {
    const where: any = {
      // We'll add a driverId field to Order model later
      // For now, filter by status
    };

    if (status && status !== 'all') {
      where.status = status;
    } else {
      // Show active deliveries
      where.status = {
        in: ['READY', 'PICKED_UP', 'IN_TRANSIT'],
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
            deliveryAddress: true,
            planVariant: {
              include: {
                plan: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return orders.map((order: any) => ({
      ...order,
      customerName: order.subscription?.user?.name || 'Unknown',
      customerPhone: order.subscription?.user?.email || '', // TODO: Add phone field
      deliveryAddress: order.subscription?.deliveryAddress,
      estimatedDeliveryTime: this.calculateEstimatedTime(order),
      priority: this.calculatePriority(order),
    }));
  }

  /**
   * Get all deliveries (admin view)
   */
  async getAllDeliveries(status?: string, date?: string) {
    const where: any = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      where.createdAt = {
        gte: startOfDay,
        lte: endOfDay,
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
            deliveryAddress: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });

    return orders.map((order: any) => ({
      ...order,
      customerName: order.subscription?.user?.name || 'Unknown',
      deliveryAddress: order.subscription?.deliveryAddress,
      estimatedDeliveryTime: this.calculateEstimatedTime(order),
    }));
  }

  /**
   * Get delivery details
   */
  async getDeliveryDetails(deliveryId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: deliveryId },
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
            deliveryAddress: true,
            planVariant: {
              include: {
                plan: true,
              },
            },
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
      throw new NotFoundException(`Delivery ${deliveryId} not found`);
    }

    return {
      ...order,
      customerName: order.subscription?.user?.name || 'Unknown',
      customerEmail: order.subscription?.user?.email,
      deliveryAddress: order.subscription?.deliveryAddress,
      orderDetails: {
        dietType: order.subscription?.planVariant?.diet,
        familySize: order.subscription?.planVariant?.family,
        servingSize: order.subscription?.planVariant?.serving,
        addons: order.subscription?.addons || [],
      },
      estimatedDeliveryTime: this.calculateEstimatedTime(order),
      priority: this.calculatePriority(order),
    };
  }

  /**
   * Update delivery status
   */
  async updateDeliveryStatus(deliveryId: string, dto: UpdateDeliveryStatusDto, driverId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: deliveryId },
    });

    if (!order) {
      throw new NotFoundException(`Delivery ${deliveryId} not found`);
    }

    // Validate status transitions
    this.validateStatusTransition(order.status, dto.status);

    const updated = await this.prisma.order.update({
      where: { id: deliveryId },
      data: {
        status: dto.status,
        // Store proof of delivery in metadata or separate table
      },
      include: {
        subscription: {
          include: {
            user: true,
            deliveryAddress: true,
          },
        },
      },
    });

    // TODO: Trigger customer notification
    // await this.notificationService.notifyDeliveryStatusChange(updated);

    return updated;
  }

  /**
   * Assign deliveries to driver (admin)
   */
  async assignDeliveries(dto: AssignDeliveryDto) {
    // Verify driver exists and has DELIVERY role
    const driver = await this.prisma.user.findUnique({
      where: { id: dto.driverId },
    });

    if (!driver || driver.role !== 'DELIVERY') {
      throw new BadRequestException('Invalid driver');
    }

    // Update orders with driver assignment
    // Note: We'll need to add driverId field to Order model
    const updated = await this.prisma.order.updateMany({
      where: {
        id: {
          in: dto.deliveryIds,
        },
      },
      data: {
        // driverId: dto.driverId, // Add this field to schema
        status: 'READY',
      },
    });

    return {
      assigned: updated.count,
      driverId: dto.driverId,
      deliveryIds: dto.deliveryIds,
    };
  }

  /**
   * Get delivery metrics
   */
  async getDeliveryMetrics(query: DeliveryMetricsQueryDto) {
    const { startDate, endDate, timeRange, driverId } = query;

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

    const where: any = {
      createdAt: {
        gte: start,
        lte: end,
      },
    };

    // if (driverId) {
    //   where.driverId = driverId; // Add this field to schema
    // }

    const [totalDeliveries, deliveriesByStatus] = await Promise.all([
      this.prisma.order.count({ where }),
      this.prisma.order.groupBy({
        by: ['status'],
        where,
        _count: true,
      }),
    ]);

    const statusMap: any = {};
    deliveriesByStatus.forEach((item: any) => {
      statusMap[item.status] = item._count;
    });

    return {
      period: {
        start,
        end,
      },
      totalDeliveries,
      deliveriesByStatus: statusMap,
      scheduled: statusMap.READY || 0,
      pickedUp: statusMap.PICKED_UP || 0,
      inTransit: statusMap.IN_TRANSIT || 0,
      delivered: statusMap.DELIVERED || statusMap.PICKED_UP || 0,
      failed: statusMap.FAILED || 0,
      successRate: totalDeliveries > 0 
        ? Math.round((statusMap.DELIVERED || statusMap.PICKED_UP || 0) / totalDeliveries * 100) 
        : 0,
    };
  }

  /**
   * Get today's delivery summary
   */
  async getTodaySummary(driverId?: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const where: any = {
      createdAt: {
        gte: start,
        lte: end,
      },
    };

    // if (driverId) {
    //   where.driverId = driverId; // Add field to schema
    // }

    const [scheduled, pickedUp, inTransit, delivered] = await Promise.all([
      this.prisma.order.count({ where: { ...where, status: 'READY' } }),
      this.prisma.order.count({ where: { ...where, status: 'PICKED_UP' } }),
      this.prisma.order.count({ where: { ...where, status: 'IN_TRANSIT' } }),
      this.prisma.order.count({ where: { ...where, status: { in: ['DELIVERED', 'PICKED_UP'] } } }),
    ]);

    return {
      date: new Date().toISOString().split('T')[0],
      scheduled,
      pickedUp,
      inTransit,
      delivered,
      total: scheduled + pickedUp + inTransit + delivered,
      remaining: scheduled + pickedUp + inTransit,
    };
  }

  // Helper methods

  private calculateEstimatedTime(order: any): string {
    // Calculate based on current time and delivery schedule
    const now = new Date();
    const estimatedMinutes = 30; // Default estimate
    const eta = new Date(now.getTime() + estimatedMinutes * 60000);
    return eta.toISOString();
  }

  private calculatePriority(order: any): 'high' | 'medium' | 'low' {
    const now = new Date();
    const created = new Date(order.createdAt);
    const ageHours = (now.getTime() - created.getTime()) / (1000 * 60 * 60);

    if (ageHours > 3) return 'high';
    if (ageHours > 1.5) return 'medium';
    return 'low';
  }

  private validateStatusTransition(currentStatus: string, newStatus: string) {
    const validTransitions: Record<string, string[]> = {
      SCHEDULED: ['PICKED_UP', 'CANCELLED'],
      READY: ['PICKED_UP', 'CANCELLED'],
      PICKED_UP: ['IN_TRANSIT', 'DELIVERED', 'FAILED'],
      IN_TRANSIT: ['DELIVERED', 'FAILED'],
      DELIVERED: [], // Terminal state
      FAILED: ['PICKED_UP'], // Can retry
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
