import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import * as braintree from 'braintree';
import { PrismaService } from '../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { InvoicesService } from '../invoices/invoices.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  private gateway: braintree.BraintreeGateway;
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private pricing: PricingService,
    private invoices: InvoicesService,
    private notifications: NotificationsService,
  ) {
    const merchantId = process.env.BRAINTREE_MERCHANT_ID;
    const publicKey = process.env.BRAINTREE_PUBLIC_KEY;
    const privateKey = process.env.BRAINTREE_PRIVATE_KEY;
    const environment = process.env.BRAINTREE_ENVIRONMENT || 'sandbox';

    if (!merchantId || !publicKey || !privateKey) {
      this.logger.warn('Braintree credentials not configured - payments will fail');
      this.gateway = {} as any;
    } else {
      this.gateway = new braintree.BraintreeGateway({
        environment: environment === 'production' ? braintree.Environment.Production : braintree.Environment.Sandbox,
        merchantId,
        publicKey,
        privateKey,
      });
    }
  }

  private async ensureCustomer(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new BadRequestException('User not found');
    
    let customerId = user.braintreeCustomerId || null;
    if (!customerId) {
      const result = await this.gateway.customer.create({
        email: user.email || undefined,
        firstName: user.name?.split(' ')[0] || undefined,
        lastName: user.name?.split(' ').slice(1).join(' ') || undefined,
      });
      if (!result.success) {
        throw new BadRequestException('Failed to create Braintree customer');
      }
      customerId = result.customer.id;
      await this.prisma.user.update({ 
        where: { id: user.id }, 
        data: { braintreeCustomerId: customerId } 
      });
    }
    return customerId;
  }

  /**
   * Generate client token for frontend to initialize Braintree Drop-in UI
   */
  async createClientToken(input: {
    userId: string;
    planVariantId: string;
    addons?: { addonTypeId: string; quantity?: number }[];
    province: 'ON';
  }) {
    const variant = await this.prisma.planVariant.findUnique({
      where: { id: input.planVariantId },
      include: { addons: true },
    });
    if (!variant) throw new BadRequestException('Invalid planVariantId');

    // Compute pricing
    let subtotal = Number(variant.basePriceCad);
    const addonById = new Map(variant.addons.map(a => [a.addonTypeId, Number(a.priceCad)]));
    for (const a of input.addons ?? []) {
      const price = addonById.get(a.addonTypeId);
      if (price == null) throw new BadRequestException('Invalid addonTypeId for this plan variant');
      const qty = a.quantity ?? 1;
      subtotal += price * qty;
    }

    const { taxRate, taxCad, totalCad } = this.pricing.estimate(subtotal, input.province);

    // Ensure Braintree customer exists
    const customerId = await this.ensureCustomer(input.userId);

    // Generate client token for frontend
    const response = await this.gateway.clientToken.generate({ customerId });

    return { 
      clientToken: response.clientToken, 
      subtotalCad: subtotal, 
      taxRate, 
      taxCad, 
      totalCad,
      customerId 
    };
  }

  /**
   * Confirm payment with nonce from frontend (after user completes Drop-in UI)
   * Vaults payment method for future renewals
   */
  async confirmPayment(input: {
    userId: string;
    nonce: string;
    planVariantId: string;
    addons?: { addonTypeId: string; quantity?: number }[];
    province: 'ON';
    vaultPaymentMethod?: boolean;
  }) {
    const variant = await this.prisma.planVariant.findUnique({
      where: { id: input.planVariantId },
      include: { addons: true },
    });
    if (!variant) throw new BadRequestException('Invalid planVariantId');

    // Compute pricing
    let subtotal = Number(variant.basePriceCad);
    const addonById = new Map(variant.addons.map(a => [a.addonTypeId, Number(a.priceCad)]));
    for (const a of input.addons ?? []) {
      const price = addonById.get(a.addonTypeId);
      if (price == null) throw new BadRequestException('Invalid addonTypeId');
      const qty = a.quantity ?? 1;
      subtotal += price * qty;
    }

    const { taxCad, totalCad } = this.pricing.estimate(subtotal, input.province);

    const customerId = await this.ensureCustomer(input.userId);

    // Create transaction with nonce
    const saleRequest: braintree.TransactionRequest = {
      amount: totalCad.toString(),
      paymentMethodNonce: input.nonce,
      customerId,
      options: {
        submitForSettlement: true,
        storeInVaultOnSuccess: input.vaultPaymentMethod !== false, // default true
      },
      customFields: {
        plan_variant_id: input.planVariantId,
      },
    };

    const result = await this.gateway.transaction.sale(saleRequest);

    if (!result.success) {
      this.logger.error('Braintree transaction failed', result.message);
      throw new BadRequestException(result.message || 'Payment failed');
    }

    const transaction = result.transaction;

    // Create Payment record
    await this.prisma.payment.create({
      data: {
        provider: 'BRAINTREE',
        status: transaction.status === 'settled' || transaction.status === 'settling' ? 'SUCCEEDED' : 'PENDING',
        amountCad: totalCad,
        externalId: transaction.id,
        metadata: { planVariantId: input.planVariantId, addons: input.addons ?? [] },
      },
    });

    // Send invoice email if succeeded
    if (transaction.status === 'settled' || transaction.status === 'settling') {
      try {
        const payment = await this.prisma.payment.findFirst({ where: { externalId: transaction.id } });
        if (payment) {
          const { buffer, invoiceNumber } = await this.invoices.generatePaymentInvoice(payment.id);
          const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
          if (user?.email) {
            await this.notifications.send({
              to: user.email,
              subject: 'Receipt for your payment',
              html: `<p>Thanks for your payment.</p><p>Invoice ${invoiceNumber} is attached.</p>`,
              attachments: [{ filename: `${invoiceNumber}.pdf`, content: buffer }],
            });
          }
        }
      } catch (err) {
        this.logger.error('Failed to send invoice email', err);
      }
    }

    return { 
      transactionId: transaction.id, 
      status: transaction.status,
      success: true 
    };
  }

  /**
   * For adhoc/proration payments
   */
  async createAdhocClientToken(input: { userId: string; amountCad: number; metadata?: any }) {
    const customerId = await this.ensureCustomer(input.userId);
    const response = await this.gateway.clientToken.generate({ customerId });
    return { 
      clientToken: response.clientToken, 
      amountCad: input.amountCad,
      customerId 
    };
  }

  async confirmAdhocPayment(input: { 
    userId: string; 
    nonce: string; 
    amountCad: number; 
    metadata?: any;
    subscriptionId?: string;
  }) {
    const customerId = await this.ensureCustomer(input.userId);

    const saleRequest: braintree.TransactionRequest = {
      amount: input.amountCad.toString(),
      paymentMethodNonce: input.nonce,
      customerId,
      options: {
        submitForSettlement: true,
        storeInVaultOnSuccess: true,
      },
    };

    const result = await this.gateway.transaction.sale(saleRequest);

    if (!result.success) {
      this.logger.error('Adhoc transaction failed', result.message);
      throw new BadRequestException(result.message || 'Payment failed');
    }

    const transaction = result.transaction;

    await this.prisma.payment.create({
      data: {
        provider: 'BRAINTREE',
        status: transaction.status === 'settled' || transaction.status === 'settling' ? 'SUCCEEDED' : 'PENDING',
        amountCad: input.amountCad,
        externalId: transaction.id,
        subscriptionId: input.subscriptionId,
        metadata: input.metadata,
      },
    });

    return { 
      transactionId: transaction.id, 
      status: transaction.status,
      success: true 
    };
  }

  /**
   * Braintree webhook handler
   */
  async handleWebhook(rawBody: Buffer, signature: string) {
    const webhookNotification = await this.gateway.webhookNotification.parse(
      signature,
      rawBody.toString()
    );

    this.logger.log(`Received webhook: ${webhookNotification.kind}`);

    switch (webhookNotification.kind) {
      case 'transaction_settled':
      case 'transaction_disbursed': {
        const transaction = (webhookNotification as any).transaction;
        await this.prisma.payment.updateMany({
          where: { externalId: transaction.id },
          data: { status: 'SUCCEEDED' },
        });
        break;
      }
      case 'transaction_settlement_declined': {
        const transaction = (webhookNotification as any).transaction;
        await this.prisma.payment.updateMany({
          where: { externalId: transaction.id },
          data: { status: 'FAILED' },
        });
        break;
      }
      default:
        this.logger.log(`Unhandled webhook type: ${webhookNotification.kind}`);
    }

    return { received: true };
  }

  async listUserPayments(userId: string) {
    const items = await this.prisma.payment.findMany({
      where: { subscription: { userId } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, status: true, amountCad: true, externalId: true, subscriptionId: true },
    });
    return { items };
  }

  /**
   * For renewal pay-now flow (user manually pays overdue subscription)
   */
  async createRenewalClientToken(userId: string, subscriptionId: string) {
    const sub = await this.prisma.subscription.findFirst({
      where: { id: subscriptionId, userId },
      include: {
        planVariant: { include: { addons: true, plan: true } },
        addons: true,
      },
    });
    if (!sub) throw new BadRequestException('Subscription not found');

    // Compute subtotal
    let subtotal = Number(sub.planVariant.basePriceCad);
    const priceByAddonId = new Map(sub.planVariant.addons.map(a => [a.addonTypeId, Number(a.priceCad)]));
    for (const a of sub.addons) {
      const price = priceByAddonId.get(a.addonTypeId) || 0;
      subtotal += price * (a.quantity || 1);
    }
    const { taxCad, totalCad } = this.pricing.estimate(subtotal, 'ON');

    const customerId = await this.ensureCustomer(userId);
    const response = await this.gateway.clientToken.generate({ customerId });

    return { 
      clientToken: response.clientToken, 
      subtotalCad: subtotal, 
      taxCad, 
      totalCad,
      subscriptionId 
    };
  }

  async confirmRenewalPayment(input: {
    userId: string;
    subscriptionId: string;
    nonce: string;
  }) {
    const sub = await this.prisma.subscription.findFirst({
      where: { id: input.subscriptionId, userId: input.userId },
      include: {
        planVariant: { include: { addons: true } },
        addons: true,
      },
    });
    if (!sub) throw new BadRequestException('Subscription not found');

    let subtotal = Number(sub.planVariant.basePriceCad);
    const priceByAddonId = new Map(sub.planVariant.addons.map(a => [a.addonTypeId, Number(a.priceCad)]));
    for (const a of sub.addons) {
      const price = priceByAddonId.get(a.addonTypeId) || 0;
      subtotal += price * (a.quantity || 1);
    }
    const { totalCad } = this.pricing.estimate(subtotal, 'ON');

    const customerId = await this.ensureCustomer(input.userId);

    const saleRequest: braintree.TransactionRequest = {
      amount: totalCad.toString(),
      paymentMethodNonce: input.nonce,
      customerId,
      options: {
        submitForSettlement: true,
        storeInVaultOnSuccess: true,
      },
    };

    const result = await this.gateway.transaction.sale(saleRequest);

    if (!result.success) {
      this.logger.error('Renewal payment failed', result.message);
      throw new BadRequestException(result.message || 'Payment failed');
    }

    const transaction = result.transaction;

    await this.prisma.payment.create({
      data: {
        subscriptionId: input.subscriptionId,
        provider: 'BRAINTREE',
        status: transaction.status === 'settled' || transaction.status === 'settling' ? 'SUCCEEDED' : 'PENDING',
        amountCad: totalCad,
        externalId: transaction.id,
        metadata: { renewalPayNow: true },
      },
    });

    // Clear past due if payment succeeded
    if (transaction.status === 'settled' || transaction.status === 'settling') {
      await this.prisma.subscription.update({
        where: { id: input.subscriptionId },
        data: { isPastDue: false, dunningAttempts: 0, pastDueSince: null },
      });
    }

    return { 
      transactionId: transaction.id, 
      status: transaction.status,
      success: true 
    };
  }

  /**
   * Charge off-session using vaulted payment method (for renewals service)
   */
  async chargeOffSession(customerId: string, amountCad: number, subscriptionId: string): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    try {
      // Find customer's default payment method
      const customer = await this.gateway.customer.find(customerId);
      const paymentMethods = customer.paymentMethods || [];
      const defaultMethod = paymentMethods.find((pm: any) => pm.default) || paymentMethods[0];

      if (!defaultMethod) {
        return { success: false, error: 'No payment method on file' };
      }

      const saleRequest: braintree.TransactionRequest = {
        amount: amountCad.toString(),
        paymentMethodToken: defaultMethod.token,
        options: {
          submitForSettlement: true,
        },
      };

      const result = await this.gateway.transaction.sale(saleRequest);

      if (!result.success) {
        return { success: false, error: result.message };
      }

      const transaction = result.transaction;

      await this.prisma.payment.create({
        data: {
          subscriptionId,
          provider: 'BRAINTREE',
          status: transaction.status === 'settled' || transaction.status === 'settling' ? 'SUCCEEDED' : 'PENDING',
          amountCad,
          externalId: transaction.id,
          metadata: { renewal: true, offSession: true },
        },
      });

      return { 
        success: transaction.status === 'settled' || transaction.status === 'settling', 
        transactionId: transaction.id 
      };
    } catch (err: any) {
      this.logger.error('Off-session charge failed', err);
      return { success: false, error: err.message || 'Unknown error' };
    }
  }
}
