import { Body, Controller, Post, BadRequestException, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { RenewalsService } from './renewals.service';
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';

const triggerSchema = z.object({ subscriptionId: z.string().min(3) });

@Controller('renewals')
export class RenewalsController {
  constructor(private readonly renewals: RenewalsService) {}

  @Post('trigger')
  @UseGuards(JwtGuard, AdminGuard)
  async trigger(@Body() body: unknown) {
    const parsed = triggerSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    await this.renewals.scheduleRenewal(parsed.data.subscriptionId, new Date());
    return { scheduled: true };
  }

  @Post('scan')
  @UseGuards(JwtGuard, AdminGuard)
  async scan() {
    return this.renewals.scanOverdue();
  }

  @Post('clear')
  @UseGuards(JwtGuard, AdminGuard)
  async clear(@Body() body: unknown) {
    const parsed = triggerSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.renewals.clearPastDue(parsed.data.subscriptionId)
  }
}
