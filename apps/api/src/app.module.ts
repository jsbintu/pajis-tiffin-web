import { Module } from '@nestjs/common';
import { CatalogModule } from './modules/catalog/catalog.module';
import { SubscriptionsModule } from './modules/subscriptions/subscriptions.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { RenewalsModule } from './modules/renewals/renewals.module';
import { HealthModule } from './modules/health/health.module';
import { KitchenModule } from './modules/kitchen/kitchen.module';
import { DeliveryModule } from './modules/delivery/delivery.module';

@Module({
  imports: [
    CatalogModule,
    SubscriptionsModule,
    PricingModule,
    PaymentsModule,
    RenewalsModule,
    HealthModule,
    KitchenModule,
    DeliveryModule,
  ],
})
export class AppModule {}
