import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PlanDuration, DietType, FamilySize, ServingSize } from '@prisma/client';

@Injectable()
export class CatalogService {
  constructor(private prisma: PrismaService) {}

  async listVariants(params: {
    duration: PlanDuration;
    diet?: DietType;
  }) {
    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: { duration: params.duration },
    });
    if (!plan) throw new BadRequestException('Plan not found for duration');

    const variants = await this.prisma.planVariant.findMany({
      where: {
        planId: plan.id,
        ...(params.diet ? { diet: params.diet } : {}),
      },
      include: {
        addons: { include: { addonType: true } },
      },
      orderBy: [{ family: 'asc' }, { serving: 'asc' }, { diet: 'asc' }],
    });

    return { plan, variants };
  }
}
