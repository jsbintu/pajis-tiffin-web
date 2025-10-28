import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RenewalsService } from '../renewals/renewals.service';
import { PricingService } from '../pricing/pricing.service';
import { PaymentsService } from '../payments/payments.service';
import { NotificationsService } from '../notifications/notifications.service';

interface CreateSubscriptionInput {
  userId: string;
  planVariantId: string;
  startDate: string; // ISO date
  address: {
    street: string;
    city: string;
    province: string;
    postalCode: string;
    label?: string;
    coordinates?: any;
  };
  addons?: { addonTypeId: string; quantity?: number }[];
  notes?: string;
  paymentIntentId?: string;
}

@Injectable()
export class SubscriptionsService {
  constructor(
    private prisma: PrismaService,
    private renewals: RenewalsService,
    private notifications: NotificationsService,
    private pricing: PricingService,
    private payments: PaymentsService,
  ) {}

  private getCutoffHours() {
    const h = parseInt(process.env.SUBSCRIPTION_CHANGE_CUTOFF_HOURS || '24', 10);
    return Number.isFinite(h) && h > 0 ? h : 24;
  }
  private isWithinCutoff(nextBillingAt?: Date | null) {
    if (!nextBillingAt) return false;
    const cutoffMs = this.getCutoffHours() * 60 * 60 * 1000;
    return new Date(nextBillingAt).getTime() - Date.now() <= cutoffMs;
  }

  async list(limit = 50) {
    const items = await this.prisma.subscription.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { email: true } },
        planVariant: true,
      },
    })

    // fetch latest payment per subscription
    const ids = items.map(i => i.id)
    const payments = await this.prisma.payment.findMany({
      where: { subscriptionId: { in: ids } },
      orderBy: { createdAt: 'desc' },
    })
    const map = new Map<string, any>()
    for (const p of payments) {
      if (!map.has(p.subscriptionId!)) map.set(p.subscriptionId!, p)
    }
    const normalized = items.map((s: any) => ({ ...s, payment: map.get(s.id) || null }))
    return { items: normalized }
  }

  async listMine(userId: string) {
    const items = await this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        planVariant: { include: { plan: true, addons: { include: { addonType: true } } } },
        addons: { include: { addonType: true } } as any,
      } as any,
    })
    return { items }
  }

  async getById(id: string) {
    const sub = await this.prisma.subscription.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, name: true, id: true } },
        planVariant: { include: { plan: true } },
        addons: { include: { addonType: true } } as any,
        deliveryAddress: true,
      } as any,
    });
    if (!sub) throw new BadRequestException('Subscription not found');
    const payments = await this.prisma.payment.findMany({
      where: { subscriptionId: id },
      orderBy: { createdAt: 'desc' },
    });
    return { ...sub, payments };
  }

  async updatePatch(id: string, data: { isPaused?: boolean; isActive?: boolean; pausedUntil?: string }) {
    const patch: any = {}
    if (data.isPaused !== undefined) patch.isPaused = data.isPaused
    if (data.isActive !== undefined) patch.isActive = data.isActive
    if (data.pausedUntil !== undefined) patch.pausedUntil = new Date(data.pausedUntil)
    const updated = await this.prisma.subscription.update({ where: { id }, data: patch })
    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'update', data } })
    return updated
  }

  async create(input: CreateSubscriptionInput) {
    // Validate plan variant
    const variant = await this.prisma.planVariant.findUnique({ where: { id: input.planVariantId }, include: { plan: true } });
    if (!variant) throw new BadRequestException('Invalid planVariantId');

    const days = variant.plan.duration === 'MONTHLY' ? 28 : 7;
    const start = new Date(input.startDate);
    const nextBillingAt = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

    // Create address first, then subscription
    const address = await this.prisma.address.create({
      data: {
        userId: input.userId,
        street: input.address.street,
        city: input.address.city,
        province: input.address.province,
        postalCode: input.address.postalCode,
        label: input.address.label,
        coordinates: input.address.coordinates,
      },
    });

    const subscription = await this.prisma.subscription.create({
      data: {
        userId: input.userId,
        planVariantId: input.planVariantId,
        startDate: start,
        nextBillingAt,
        notes: input.notes ?? null,
        deliveryAddressId: address.id,
        addons: {
          create: (input.addons ?? []).map(a => ({ addonTypeId: a.addonTypeId, quantity: a.quantity ?? 1 })),
        },
      },
      include: { addons: true, deliveryAddress: true },
    });

    // Link payment record (if provided)
    if (input.paymentIntentId) {
      await this.prisma.payment.updateMany({
        where: { externalId: input.paymentIntentId },
        data: { subscriptionId: subscription.id },
      });
    }

    await this.prisma.subscriptionAudit.create({
      data: {
        subscriptionId: subscription.id,
        action: 'created',
        data: { startDate: start.toISOString(), nextBillingAt: nextBillingAt.toISOString(), planVariantId: input.planVariantId },
      },
    });

    // Notify user
    try {
      const user = await this.prisma.user.findUnique({ where: { id: input.userId }, select: { email: true } });
      if (user?.email) await this.notifications.subscriptionCreated(user.email, subscription.id, nextBillingAt);
    } catch {}

    // Schedule renewal based on plan duration
    try {
      await this.renewals.scheduleRenewal(subscription.id, nextBillingAt);
      const remindAt = new Date(nextBillingAt.getTime() - 3*24*60*60*1000)
      if (remindAt > new Date()) {
        await this.renewals.scheduleReminder(subscription.id, remindAt)
      }
    } catch {}

    return subscription;
  }

  private computeProration(oldVar: any, newVar: any, now: Date, nextBillingAt?: Date | null) {
    const cycleDays = newVar.plan.duration === 'MONTHLY' ? 28 : 7
    const end = nextBillingAt ? new Date(nextBillingAt) : now
    const msLeft = end.getTime() - now.getTime()
    const daysLeft = Math.max(0, Math.ceil(msLeft / (24*60*60*1000)))
    const dailyOld = Number(oldVar.basePriceCad) / (oldVar.plan.duration === 'MONTHLY' ? 28 : 7)
    const dailyNew = Number(newVar.basePriceCad) / cycleDays
    const delta = (dailyNew - dailyOld) * daysLeft
    const prorationDeltaCad = Math.round(delta * 100) / 100
    return { prorationDeltaCad, daysLeft }
  }

  async previewChangeVariant(id: string, input: { newPlanVariantId: string; effectiveDate?: string }, userId?: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { planVariant: { include: { plan: true } }, user: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (userId && sub.userId !== userId) throw new BadRequestException('Forbidden')
    const oldVar = sub.planVariant
    const newVar = await this.prisma.planVariant.findUnique({ where: { id: input.newPlanVariantId }, include: { plan: true } })
    if (!newVar) throw new BadRequestException('New variant not found')
    const now = input.effectiveDate ? new Date(input.effectiveDate) : new Date()
    const { prorationDeltaCad, daysLeft } = this.computeProration(oldVar, newVar, now, sub.nextBillingAt as any)
    const { taxCad, totalCad } = this.pricing.estimate(Math.max(0, prorationDeltaCad), 'ON')
    return { prorationDeltaCad, taxCad, totalCad, daysLeft }
  }

  async changeVariant(id: string, input: { newPlanVariantId: string; effectiveDate?: string }) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { planVariant: { include: { plan: true } }, user: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    const oldVar = sub.planVariant
    const newVar = await this.prisma.planVariant.findUnique({ where: { id: input.newPlanVariantId }, include: { plan: true } })
    if (!newVar) throw new BadRequestException('New variant not found')

    const now = input.effectiveDate ? new Date(input.effectiveDate) : new Date()
    const { prorationDeltaCad, daysLeft } = this.computeProration(oldVar, newVar, now, sub.nextBillingAt as any)

    // Update to new variant (apply immediately)
    await this.prisma.subscription.update({ where: { id }, data: { planVariantId: newVar.id } })

    let payment: any = null
    if (prorationDeltaCad > 0) {
      const est = this.pricing.estimate(prorationDeltaCad, 'ON')
      const adhoc = await this.payments.createAdhocClientToken({ userId: sub.userId, amountCad: est.totalCad, metadata: { proration: true, oldVariantId: oldVar.id, newVariantId: newVar.id, subscriptionId: id } })
      payment = { prorationDeltaCad, taxCad: est.taxCad, totalCad: est.totalCad, clientToken: adhoc.clientToken, amountCad: est.totalCad }
    }

    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'change_variant', data: { old: { id: oldVar.id, price: oldVar.basePriceCad }, new: { id: newVar.id, price: newVar.basePriceCad }, prorationDeltaCad, daysLeft } } })
    return { prorationDeltaCad, payment }
  }

  async changeVariantSelf(id: string, input: { newPlanVariantId: string; effectiveDate?: string }, userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { planVariant: { include: { plan: true } }, user: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (sub.userId !== userId) throw new BadRequestException('Forbidden')
    if (this.isWithinCutoff(sub.nextBillingAt as any)) {
      throw new BadRequestException('Changes are within the cutoff window. Please schedule the change for the next billing cycle.')
    }
    const oldVar = sub.planVariant
    const newVar = await this.prisma.planVariant.findUnique({ where: { id: input.newPlanVariantId }, include: { plan: true } })
    if (!newVar) throw new BadRequestException('New variant not found')

    const now = input.effectiveDate ? new Date(input.effectiveDate) : new Date()
    const { prorationDeltaCad, daysLeft } = this.computeProration(oldVar, newVar, now, sub.nextBillingAt as any)

    // Update to new variant now
    await this.prisma.subscription.update({ where: { id }, data: { planVariantId: newVar.id } })

    if (prorationDeltaCad > 0) {
      const est = this.pricing.estimate(prorationDeltaCad, 'ON')
      const adhoc = await this.payments.createAdhocClientToken({ userId: sub.userId, amountCad: est.totalCad, metadata: { proration: true, oldVariantId: oldVar.id, newVariantId: newVar.id, subscriptionId: id } })
      await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'change_variant_self', data: { prorationDeltaCad, daysLeft, old: oldVar.id, new: newVar.id } } })
      return { prorationDeltaCad, taxCad: est.taxCad, totalCad: est.totalCad, payment: { clientToken: adhoc.clientToken, amountCad: est.totalCad } }
    }

    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'change_variant_self', data: { prorationDeltaCad, daysLeft, old: oldVar.id, new: newVar.id } } })
    return { prorationDeltaCad, changed: true }
  }

  private sumAddonsTotal(planAddons: any[], addons: { addonTypeId: string; quantity: number }[]) {
    const map = new Map(planAddons.map((a: any) => [a.addonTypeId, Number(a.priceCad)]))
    let total = 0
    for (const a of addons) {
      const price = map.get(a.addonTypeId) || 0
      const qty = Math.max(0, a.quantity || 0)
      total += price * qty
    }
    return total
  }

  async previewChangeAddons(id: string, newAddons: { addonTypeId: string; quantity: number }[], userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { planVariant: { include: { plan: true, addons: true } }, addons: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (sub.userId !== userId) throw new BadRequestException('Forbidden')
    const cycleDays = sub.planVariant.plan.duration === 'MONTHLY' ? 28 : 7
    const now = new Date()
    const end = sub.nextBillingAt ? new Date(sub.nextBillingAt) : now
    const msLeft = end.getTime() - now.getTime()
    const daysLeft = Math.max(0, Math.ceil(msLeft / (24*60*60*1000)))

    const currentTotal = this.sumAddonsTotal(sub.planVariant.addons as any, (sub.addons as any).map((x: any) => ({ addonTypeId: x.addonTypeId, quantity: x.quantity })))
    const newTotal = this.sumAddonsTotal(sub.planVariant.addons as any, newAddons)
    const dailyOld = currentTotal / cycleDays
    const dailyNew = newTotal / cycleDays
    const prorationDeltaCad = Math.round((dailyNew - dailyOld) * daysLeft * 100) / 100

    const est = this.pricing.estimate(Math.max(0, prorationDeltaCad), 'ON')
    return { prorationDeltaCad, taxCad: est.taxCad, totalCad: est.totalCad, daysLeft }
  }

  async changeAddonsSelfNow(id: string, newAddons: { addonTypeId: string; quantity: number }[], userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { planVariant: { include: { plan: true, addons: true } }, addons: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (sub.userId !== userId) throw new BadRequestException('Forbidden')
    if (this.isWithinCutoff(sub.nextBillingAt as any)) {
      throw new BadRequestException('Changes are within the cutoff window. Please schedule the change for the next billing cycle.')
    }

    const preview = await this.previewChangeAddons(id, newAddons, userId)

    // Update addons now
    // Simplify: delete all and recreate with new quantities > 0
    await this.prisma.subscriptionAddon.deleteMany({ where: { subscriptionId: id } })
    if (newAddons.length) {
      await this.prisma.subscriptionAddon.createMany({ data: newAddons.filter(a=>a.quantity>0).map(a => ({ subscriptionId: id, addonTypeId: a.addonTypeId, quantity: a.quantity })) })
    }

    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'addons_change_self', data: { newAddons } } })

    if (preview.prorationDeltaCad > 0) {
      const adhoc = await this.payments.createAdhocClientToken({ userId, amountCad: preview.totalCad, metadata: { proration: true, subscriptionId: id, addonsChange: true } })
      return { ...preview, payment: { clientToken: adhoc.clientToken, amountCad: preview.totalCad } }
    }

    return { ...preview, changed: true }
  }

  async scheduleAddonsChangeSelf(id: string, newAddons: { addonTypeId: string; quantity: number }[], userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { user: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (sub.userId !== userId) throw new BadRequestException('Forbidden')
    const pending = (sub as any).pendingChanges || {}
    pending.addons = newAddons
    await this.prisma.subscription.update({ where: { id }, data: { pendingChanges: pending as any } })
    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'addons_change_scheduled', data: { newAddons } } })
    try { if (sub.user?.email) await this.notifications.send({ to: sub.user.email, subject: 'Your add-ons change is scheduled', html: `<p>We will apply your add-ons update at your next billing.</p>` }) } catch {}
    return { scheduled: true }
  }

  async scheduleChangeVariantSelf(id: string, input: { newPlanVariantId: string }, userId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id }, include: { user: true } })
    if (!sub) throw new BadRequestException('Subscription not found')
    if (sub.userId !== userId) throw new BadRequestException('Forbidden')
    const newVar = await this.prisma.planVariant.findUnique({ where: { id: input.newPlanVariantId }, include: { plan: true } })
    if (!newVar) throw new BadRequestException('New variant not found')
    const pending = (sub as any).pendingChanges || {}
    ;(pending as any).planVariantId = newVar.id
    await this.prisma.subscription.update({ where: { id }, data: { pendingChanges: pending as any } })
    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'variant_change_scheduled', data: { newPlanVariantId: newVar.id } } })
    try {
      const email = sub.user?.email
      if (email) {
        const when = sub.nextBillingAt ? new Date(sub.nextBillingAt).toISOString().slice(0,10) : 'next billing'
        await this.notifications.send({ to: email, subject: 'Your plan change is scheduled', html: `<p>We will switch your plan to ${newVar.plan.duration} / ${newVar.family} / ${newVar.serving} / ${newVar.diet} at ${when}.</p>` })
      }
    } catch {}
    return { scheduled: true }
  }

  async scheduleChangeVariant(id: string, input: { newPlanVariantId: string }) {
    const sub = await this.prisma.subscription.findUnique({ where: { id } })
    if (!sub) throw new BadRequestException('Subscription not found')
    const newVar = await this.prisma.planVariant.findUnique({ where: { id: input.newPlanVariantId }, include: { plan: true } })
    if (!newVar) throw new BadRequestException('New variant not found')
    const pending = (sub as any).pendingChanges || {}
    ;(pending as any).planVariantId = newVar.id
    await this.prisma.subscription.update({ where: { id }, data: { pendingChanges: pending as any } })
    await this.prisma.subscriptionAudit.create({ data: { subscriptionId: id, action: 'variant_change_scheduled_admin', data: { newPlanVariantId: newVar.id } } })
    return { scheduled: true }
  }
}
