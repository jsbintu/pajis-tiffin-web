import { Body, Controller, Post, BadRequestException, UseGuards, Req, Get, Res, Param } from '@nestjs/common';
import { z } from 'zod';
import { PaymentsService } from './payments.service';
import { JwtGuard } from '../auth/jwt.guard';
import { Request, Response } from 'express';

const clientTokenSchema = z.object({
  planVariantId: z.string().min(3),
  province: z.literal('ON'),
  addons: z.array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(1).default(1) })).optional(),
});

const confirmPaymentSchema = z.object({
  nonce: z.string().min(1),
  planVariantId: z.string().min(3),
  province: z.literal('ON'),
  addons: z.array(z.object({ addonTypeId: z.string().min(3), quantity: z.number().int().min(1).default(1) })).optional(),
  vaultPaymentMethod: z.boolean().optional(),
});

const adhocClientTokenSchema = z.object({ amountCad: z.number().min(0), metadata: z.any().optional() });
const adhocConfirmSchema = z.object({ 
  nonce: z.string().min(1), 
  amountCad: z.number().min(0), 
  metadata: z.any().optional(),
  subscriptionId: z.string().optional(),
});

const renewalClientTokenSchema = z.object({ subscriptionId: z.string().min(3) });
const renewalConfirmSchema = z.object({ subscriptionId: z.string().min(3), nonce: z.string().min(1) });

@Controller('payments')
export class PaymentsController {
  constructor(private readonly svc: PaymentsService) {}

  @Post('client-token')
  @UseGuards(JwtGuard)
  async clientToken(@Body() body: unknown, @Req() req: Request) {
    const parsed = clientTokenSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.createClientToken({ userId, ...parsed.data });
  }

  @Post('confirm')
  @UseGuards(JwtGuard)
  async confirm(@Body() body: unknown, @Req() req: Request) {
    const parsed = confirmPaymentSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.confirmPayment({ userId, ...parsed.data });
  }

  @Post('adhoc-client-token')
  @UseGuards(JwtGuard)
  async adhocClientToken(@Body() body: unknown, @Req() req: Request) {
    const parsed = adhocClientTokenSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.createAdhocClientToken({ userId, ...parsed.data });
  }

  @Post('adhoc-confirm')
  @UseGuards(JwtGuard)
  async adhocConfirm(@Body() body: unknown, @Req() req: Request) {
    const parsed = adhocConfirmSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.confirmAdhocPayment({ userId, ...parsed.data });
  }

  @Post('renewal-client-token')
  @UseGuards(JwtGuard)
  async renewalClientToken(@Body() body: unknown, @Req() req: Request) {
    const parsed = renewalClientTokenSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.createRenewalClientToken(userId, parsed.data.subscriptionId);
  }

  @Post('renewal-confirm')
  @UseGuards(JwtGuard)
  async renewalConfirm(@Body() body: unknown, @Req() req: Request) {
    const parsed = renewalConfirmSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.confirmRenewalPayment({ userId, ...parsed.data });
  }

  @Post('webhook')
  async webhook(@Req() req: Request) {
    // Braintree webhook verification uses bt_signature query param and bt_payload
    const signature = req.query.bt_signature as string | undefined;
    if (!signature) throw new BadRequestException('Missing webhook signature');
    const raw = req.body as unknown as Buffer; // express.raw assigned in main.ts
    return this.svc.handleWebhook(raw, signature);
  }

  @Get('mine')
  @UseGuards(JwtGuard)
  async mine(@Req() req: Request) {
    const userId = (req as any).user?.id || (req as any).user?.sub;
    if (!userId) throw new BadRequestException('Missing user identity');
    return this.svc.listUserPayments(userId);
  }

  @Get(':id/invoice.pdf')
  @UseGuards(JwtGuard)
  async invoice(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Param('id') id: string) {
    const payment = await (this.svc as any).prisma.payment.findUnique({ where: { id }, include: { subscription: { include: { user: true } } } })
    if (!payment) throw new BadRequestException('Not found')
    const email = (req as any).user?.email
    const admins = (process.env.ADMIN_EMAILS || '').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)
    const isAdmin = email && admins.includes(String(email).toLowerCase())
    const isOwner = payment.subscription?.user?.id && ((req as any).user?.id === payment.subscription.user.id || (req as any).user?.sub === payment.subscription.user.id)
    if (!isAdmin && !isOwner) {
      throw new BadRequestException('Forbidden')
    }
    const { buffer, invoiceNumber } = await (this.svc as any).invoices.generatePaymentInvoice(id)
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `inline; filename="${invoiceNumber}.pdf"`)
    return res.send(buffer)
  }
}
