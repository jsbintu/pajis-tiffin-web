import { Body, Controller, Post, BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { PricingService } from './pricing.service';

const estimateSchema = z.object({
  subtotalCad: z.number().min(0),
  province: z.literal('ON'),
});

@Controller('pricing')
export class PricingController {
  constructor(private readonly svc: PricingService) {}

  @Post('estimate')
  estimate(@Body() body: unknown) {
    const parsed = estimateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.svc.estimate(parsed.data.subtotalCad, parsed.data.province);
  }
}
