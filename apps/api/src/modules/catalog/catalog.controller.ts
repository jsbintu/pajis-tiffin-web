import { Controller, Get, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('plans')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  async getPlans(
    @Query('duration') duration: 'WEEKLY' | 'MONTHLY',
    @Query('diet') diet?: 'VEG' | 'NON_VEG',
  ) {
    const result = await this.catalog.listVariants({ duration: duration as any, diet: diet as any });
    return result;
  }
}
