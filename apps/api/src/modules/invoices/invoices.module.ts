import { Module } from '@nestjs/common'
import { InvoicesService } from './invoices.service'
import { PrismaModule } from '../prisma/prisma.module'
import { PricingModule } from '../pricing/pricing.module'

@Module({
  imports: [PrismaModule, PricingModule],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
