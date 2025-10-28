import { Body, Controller, Post, BadRequestException, Get, Query, UseGuards, Param, Patch, Req } from '@nestjs/common';
import { z } from 'zod'
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';
import { SubscriptionsService } from './subscriptions.service';

const createSchema = z.object({
  userId: z.string().min(3),
  planVariantId: z.string().min(3),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  address: z.object({
    street: z.string().min(2),
    city: z.string().min(2),
    province: z.literal('ON'),
    postalCode: z.string().min(3),
    label: z.string().optional(),
    coordinates: z.any().optional(),
  }),
  addons: z
    .array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(1).default(1) }))
    .optional(),
  notes: z.string().optional(),
  paymentIntentId: z.string().optional(),
});

@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly service: SubscriptionsService) {}

  @Post()
  async create(@Body() body: unknown) {
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten())
    }
    return this.service.create(parsed.data as any);
  }

  @Get()
  @UseGuards(JwtGuard, AdminGuard)
  async list(@Query('limit') limit?: string) {
    const n = Math.min(Math.max(parseInt(limit || '50', 10) || 50, 1), 200)
    return this.service.list(n)
  }

  @Get('mine')
  @UseGuards(JwtGuard)
  async mine(@Req() req: any) {
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.listMine(userId)
  }

  @Get(':id')
  @UseGuards(JwtGuard, AdminGuard)
  async get(@Param('id') id: string) {
    return this.service.getById(id)
  }

  @Patch(':id')
  @UseGuards(JwtGuard, AdminGuard)
  async update(@Param('id') id: string, @Body() body: any) {
    const schema = z.object({ isPaused: z.boolean().optional(), isActive: z.boolean().optional(), pausedUntil: z.string().datetime().optional() })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    return this.service.updatePatch(id, parsed.data)
  }

  @Post(':id/change-variant')
  @UseGuards(JwtGuard, AdminGuard)
  async changeVariant(@Param('id') id: string, @Body() body: any) {
    const schema = z.object({ newPlanVariantId: z.string().min(3), effectiveDate: z.string().datetime().optional() })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    return this.service.changeVariant(id, parsed.data)
  }

  @Post(':id/schedule-change-variant')
  @UseGuards(JwtGuard, AdminGuard)
  async scheduleVariant(@Param('id') id: string, @Body() body: any) {
    const schema = z.object({ newPlanVariantId: z.string().min(3) })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    return this.service.scheduleChangeVariant(id, parsed.data)
  }

  @Post(':id/proration-preview')
  @UseGuards(JwtGuard)
  async preview(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ newPlanVariantId: z.string().min(3), effectiveDate: z.string().datetime().optional() })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.previewChangeVariant(id, parsed.data, userId)
  }

  @Post(':id/change-variant-self')
  @UseGuards(JwtGuard)
  async changeVariantSelf(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ newPlanVariantId: z.string().min(3), effectiveDate: z.string().datetime().optional() })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.changeVariantSelf(id, parsed.data, userId)
  }

  @Post(':id/schedule-change-variant-self')
  @UseGuards(JwtGuard)
  async scheduleVariantSelf(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ newPlanVariantId: z.string().min(3) })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.scheduleChangeVariantSelf(id, parsed.data, userId)
  }

  // Add-ons management (self)
  @Post(':id/addons/preview')
  @UseGuards(JwtGuard)
  async previewAddons(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ addons: z.array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(0) })) })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.previewChangeAddons(id, parsed.data.addons, userId)
  }

  @Post(':id/addons/change-self-now')
  @UseGuards(JwtGuard)
  async changeAddonsNow(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ addons: z.array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(0) })) })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.changeAddonsSelfNow(id, parsed.data.addons, userId)
  }

  @Post(':id/addons/schedule-change-self')
  @UseGuards(JwtGuard)
  async scheduleAddons(@Param('id') id: string, @Body() body: any, @Req() req: any) {
    const schema = z.object({ addons: z.array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(0) })) })
    const parsed = schema.safeParse(body)
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten())
    const userId = req.user?.id || req.user?.sub
    if (!userId) throw new BadRequestException('Missing user identity')
    return this.service.scheduleAddonsChangeSelf(id, parsed.data.addons, userId)
  }
}
