import { Module } from '@nestjs/common';
import { RenewalsService } from './renewals.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PricingModule } from '../pricing/pricing.module';
import { RenewalsController } from './renewals.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { InvoicesModule } from '../invoices/invoices.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [PrismaModule, PricingModule, NotificationsModule, InvoicesModule, PaymentsModule],
  providers: [RenewalsService],
  controllers: [RenewalsController],
  exports: [RenewalsService],
})
export class RenewalsModule {}
