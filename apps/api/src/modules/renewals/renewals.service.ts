import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { NotificationsService } from '../notifications/notifications.service';
import { InvoicesService } from '../invoices/invoices.service';
import { PaymentsService } from '../payments/payments.service';

@Injectable()
export class RenewalsService implements OnModuleInit, OnModuleDestroy {
  private connection: IORedis;
  private queue: Queue;
  private worker?: Worker;
  private events?: QueueEvents;
  private readonly logger = new Logger(RenewalsService.name);

  constructor(
    private prisma: PrismaService,
    private pricing: PricingService,
    private notifications: NotificationsService,
    private invoices: InvoicesService,
    private payments: PaymentsService,
  ) {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.connection = new IORedis(url, { maxRetriesPerRequest: null });
    this.queue = new Queue('renewals', { connection: this.connection });
  }

  private getDunningDelaysMs(): number[] {
    const env = process.env.RENEWAL_DUNNING_HOURS;
    const hours = env ? env.split(',').map(s => parseInt(s.trim(), 10)).filter(n => Number.isFinite(n) && n > 0) : [6, 24, 72, 168];
    return hours.map(h => h * 60 * 60 * 1000);
  }

  async onModuleInit() {
    // dev worker inside API process; for prod run separate worker process
    try {
      this.worker = new Worker(
        'renewals',
        async (job) => {
          const { subscriptionId } = job.data as { subscriptionId: string };
          if (job.name === 'renew-subscription') {
            await this.processRenewal(subscriptionId);
          } else if (job.name === 'renewal-reminder') {
            await this.sendRenewalReminder(subscriptionId).catch((e)=> this.logger.error('reminder failed', e as any));
          }
        },
        { connection: this.connection }
      );
      this.events = new QueueEvents('renewals', { connection: this.connection });
    } catch (error) {
      this.logger.error('Failed to connect to Redis, renewals queue disabled:', error);
    }

    // Optional safety scan for overdue renewals
    const intervalMs = parseInt(process.env.RENEWAL_SCAN_INTERVAL_MS || '', 10);
    if (intervalMs && intervalMs > 0) {
      setInterval(() => {
        this.scanOverdue().catch((e) => this.logger.error('scanOverdue failed', e));
      }, intervalMs);
      this.logger.log(`Renewal safety scan started: every ${intervalMs} ms`);
    }
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue.close();
    await this.connection.quit();
    await this.events?.close();
  }

  async scheduleMonthlyRenewal(subscriptionId: string, runAt: Date) {
    const delay = Math.max(0, runAt.getTime() - Date.now());
    try {
      await this.queue.add('renew-subscription', { subscriptionId }, { delay, removeOnComplete: true, attempts: 3 });
    } catch (error) {
      this.logger.error('Failed to schedule renewal:', error);
    }
  }

  async scheduleReminder(subscriptionId: string, at: Date) {
    const delay = Math.max(0, at.getTime() - Date.now());
    if (delay === 0) return;
    try {
      await this.queue.add('renewal-reminder', { subscriptionId }, { delay, removeOnComplete: true, attempts: 1 });
    } catch (error) {
      this.logger.error('Failed to schedule reminder:', error);
    }
  }

  // Backwards-compatible alias; prefer scheduleRenewal
  async scheduleRenewal(subscriptionId: string, runAt: Date) {
    return this.scheduleMonthlyRenewal(subscriptionId, runAt);
  }

  private addDays(date: Date, days: number) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  private computeNextCycleDate(current: Date | null | undefined, days: number): Date {
    const now = new Date()
    let base = current ? new Date(current) : now
    // Ensure next date is in the future while preserving cadence
    let next = this.addDays(base, days)
    while (next <= now) {
      base = next
      next = this.addDays(base, days)
    }
    return next
  }

  async scanOverdue(limit = 100) {
    const now = new Date();
    const subs = await this.prisma.subscription.findMany({
      where: { isActive: true, isPaused: false, nextBillingAt: { lte: now } },
      orderBy: { nextBillingAt: 'asc' },
      take: limit,
      select: { id: true },
    });
    for (const s of subs) {
      await this.scheduleRenewal(s.id, new Date());
    }
    return { scheduled: subs.length };
  }

  private async processRenewal(subscriptionId: string) {
    let sub = await this.prisma.subscription.findUnique({
      where: { id: subscriptionId },
      include: {
        user: { select: { id: true, email: true, name: true, braintreeCustomerId: true } },
        planVariant: { include: { plan: true, addons: true } },
        addons: true,
      },
    });
    if (!sub) {
      this.logger.warn(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // Apply any scheduled pending plan variant changes (first) and add-on changes at start of cycle
    try {
      let pending: any = (sub as any).pendingChanges || null;

      // 1) Apply plan variant change first so add-ons/pricing reflect the new variant
      if (pending?.planVariantId) {
        await this.prisma.subscription.update({
          where: { id: sub.id },
          data: {
            planVariantId: pending.planVariantId,
            // remove planVariantId but keep any other pending keys (like addons)
            pendingChanges: (() => {
              const copy: any = { ...(pending || {}) };
              delete copy.planVariantId;
              return copy;
            })() as any,
          },
        });
        await this.prisma.subscriptionAudit.create({
          data: { subscriptionId: sub.id, action: 'variant_change_applied', data: { fromPending: true, newPlanVariantId: pending.planVariantId } },
        });
        // Reload subscription after variant update
        sub = await this.prisma.subscription.findUnique({
          where: { id: subscriptionId },
          include: {
            user: { select: { id: true, email: true, name: true, braintreeCustomerId: true } },
            planVariant: { include: { plan: true, addons: true } },
            addons: true,
          },
        });
        if (!sub) return;
        pending = (sub as any).pendingChanges || null;
      }

      // 2) Apply any scheduled add-on changes
      if (pending?.addons && Array.isArray(pending.addons)) {
        await this.prisma.subscriptionAddon.deleteMany({ where: { subscriptionId: sub.id } });
        if (pending.addons.length) {
          await this.prisma.subscriptionAddon.createMany({
            data: pending.addons
              .filter((a: any) => (a.quantity || 0) > 0)
              .map((a: any) => ({ subscriptionId: sub!.id, addonTypeId: a.addonTypeId, quantity: a.quantity })),
          });
        }
        // Remove addons from pending (leave other keys alone)
        await this.prisma.subscription.update({
          where: { id: sub.id },
          data: {
            pendingChanges: (() => {
              const copy: any = { ...(pending || {}) };
              delete copy.addons;
              return copy;
            })() as any,
          },
        });
        await this.prisma.subscriptionAudit.create({
          data: { subscriptionId: sub.id, action: 'addons_change_applied', data: { fromPending: true } },
        });
        // Re-load with updated addons
        sub = await this.prisma.subscription.findUnique({
          where: { id: subscriptionId },
          include: {
            user: { select: { id: true, email: true, name: true, braintreeCustomerId: true } },
            planVariant: { include: { plan: true, addons: true } },
            addons: true,
          },
        });
        if (!sub) return;
      }
    } catch (e) {
      this.logger.error('Failed to apply scheduled variant/addons', e as any);
    }
    if (!sub) {
      this.logger.warn(`Subscription not found: ${subscriptionId}`);
      return;
    }

    // Ensure Braintree customer exists (PaymentsService will handle creation if needed)
    const customerId = sub.user.braintreeCustomerId;
    if (!customerId) {
      this.logger.error(`No Braintree customer ID for user ${sub.user.id}`);
      await this.handleFailedCharge(sub.id, 0);
      try { await this.notifications.renewalFailed(sub.user.email || '', sub.id, 0); } catch {}
      return;
    }

    // Compute subtotal from base + add-ons quantities
    let subtotal = Number(sub.planVariant.basePriceCad);
    const priceByAddonId = new Map(sub.planVariant.addons.map(a => [a.addonTypeId, Number(a.priceCad)]));
    for (const a of sub.addons) {
      const price = priceByAddonId.get(a.addonTypeId) || 0;
      subtotal += price * (a.quantity || 1);
    }

    const { taxCad, totalCad } = this.pricing.estimate(subtotal, 'ON');

    // Attempt to charge off-session via Braintree
    const result = await this.payments.chargeOffSession(customerId, totalCad, sub.id);

    if (result.success) {
      // Success: clear past due flags and schedule next cycle + reminder
      const days = sub.planVariant.plan.duration === 'MONTHLY' ? 28 : 7;
      const nextRun = this.computeNextCycleDate(sub.nextBillingAt, days);
      await this.prisma.subscription.update({ where: { id: sub.id }, data: { nextBillingAt: nextRun, isPastDue: false, dunningAttempts: 0, pastDueSince: null } });
      await this.scheduleRenewal(sub.id, nextRun);
      const remindAt = this.addDays(nextRun, -3);
      if (remindAt > new Date()) await this.scheduleReminder(sub.id, remindAt);
      // Generate & email invoice
      try {
        const payment = await this.prisma.payment.findFirst({ where: { externalId: result.transactionId } })
        if (payment) {
          const { buffer, invoiceNumber } = await this.invoices.generatePaymentInvoice(payment.id)
          await this.notifications.send({ to: sub.user.email || '', subject: 'Receipt for your renewal', html: `<p>Your renewal was successful.</p><p>Invoice ${invoiceNumber} is attached.</p>`, attachments: [{ filename: `${invoiceNumber}.pdf`, content: buffer }] })
        }
      } catch {}
      // Notify simple message as backup
      try { await this.notifications.renewalSuccess(sub.user.email || '', sub.id, totalCad); } catch {}
      return;
    } else {
      // Charge failed
      this.logger.error(`Renewal charge failed for subscription ${sub.id}: ${result.error}`);
      await this.handleFailedCharge(sub.id, totalCad);
      try { await this.notifications.renewalFailed(sub.user.email || '', sub.id, totalCad); } catch {}
      return;
    }
  }
  private async handleFailedCharge(subscriptionId: string, amount: number) {
    const now = new Date();
    const s = await this.prisma.subscription.update({
      where: { id: subscriptionId },
      data: { isPastDue: true, pastDueSince: now, dunningAttempts: { increment: 1 } },
      select: { dunningAttempts: true },
    });

    const delays = this.getDunningDelaysMs();
    const attempt = Math.min(s.dunningAttempts - 1, delays.length - 1);
    const delay = delays[attempt] || delays[delays.length - 1];
    const runAt = new Date(Date.now() + delay);
    await this.scheduleRenewal(subscriptionId, runAt);
  }

  async clearPastDue(subscriptionId: string) {
    await this.prisma.subscription.update({ where: { id: subscriptionId }, data: { isPastDue: false, dunningAttempts: 0, pastDueSince: null } });
    return { cleared: true };
  }

  private async sendRenewalReminder(subscriptionId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id: subscriptionId }, include: { user: true } });
    if (!sub || sub.isPaused || !sub.isActive) return;
    if (!sub.nextBillingAt) return;
    try { await this.notifications.renewalReminder(sub.user?.email || '', sub.id, sub.nextBillingAt); } catch {}
  }
}
