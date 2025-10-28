import nodemailer from 'nodemailer'
import { Injectable, Logger } from '@nestjs/common'

interface EmailParams {
  to: string
  subject: string
  html: string
  attachments?: { filename: string; content: Buffer }[]
}

@Injectable()
export class NotificationsService {
  private transporter: nodemailer.Transporter | null = null
  private readonly logger = new Logger(NotificationsService.name)

  constructor() {
    const host = process.env.EMAIL_HOST
    const port = process.env.EMAIL_PORT ? parseInt(process.env.EMAIL_PORT, 10) : undefined
    const user = process.env.EMAIL_USER
    const pass = process.env.EMAIL_PASS
    if (host && port && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      })
    } else {
      this.logger.warn('Email credentials not configured; falling back to console logs')
    }
  }

  async send({ to, subject, html, attachments }: EmailParams) {
    const from = process.env.FROM_EMAIL || 'no-reply@pajis-kitchen.local'
    if (!this.transporter) {
      this.logger.log(`[EMAIL:dev] to=${to} subject=${subject}\n${html}${attachments?.length ? `\n[with ${attachments.length} attachment(s)]` : ''}`)
      return { mocked: true }
    }
    return this.transporter.sendMail({ from, to, subject, html, attachments })
  }

  async subscriptionCreated(to: string, subId: string, nextBillingAt?: Date | null) {
    const subject = `Welcome to ${process.env.BUSINESS_NAME || "Paji's Kitchen"}! Your subscription is active`
    const html = this.createEmailTemplate({
      title: 'Welcome to Paji\'s Kitchen!',
      body: `
        <p>Thank you for subscribing to our delicious tiffin service!</p>
        <p>Your subscription <strong>${subId}</strong> is now active and ready.</p>
        ${nextBillingAt ? `<p>Your next billing date is <strong>${nextBillingAt.toISOString().slice(0,10)}</strong>.</p>` : ''}
        <p>We look forward to serving you fresh, homemade meals.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  async renewalSuccess(to: string, subId: string, amount: number) {
    const subject = 'Your subscription has been renewed successfully'
    const html = this.createEmailTemplate({
      title: 'Subscription Renewed!',
      body: `
        <p>Great news! Your subscription <strong>${subId}</strong> has been renewed successfully.</p>
        <p>Amount charged: <strong>$${amount.toFixed(2)} CAD</strong></p>
        <p>Your delicious meals will continue without interruption.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  async renewalFailed(to: string, subId: string, amount: number) {
    const subject = 'Action required: Please update your payment method'
    const base = process.env.FRONTEND_URL || 'http://localhost:3000'
    const manageUrl = `${base}/account/billing`
    const html = this.createEmailTemplate({
      title: 'Payment Update Required',
      body: `
        <p>We were unable to process the renewal payment for your subscription <strong>${subId}</strong>.</p>
        <p>Amount: <strong>$${amount.toFixed(2)} CAD</strong></p>
        <p>To avoid any interruption to your meal service, please update your payment method as soon as possible.</p>
        <p><a href="${manageUrl}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Update Payment Method</a></p>
        <p>If you have any questions, please don't hesitate to contact us.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  async renewalReminder(to: string, subId: string, nextBillingAt: Date) {
    const subject = 'Your subscription will renew soon'
    const html = this.createEmailTemplate({
      title: 'Upcoming Renewal',
      body: `
        <p>This is a friendly reminder that your subscription <strong>${subId}</strong> will automatically renew on <strong>${nextBillingAt.toISOString().slice(0,10)}</strong>.</p>
        <p>Your payment method will be charged, and your delicious meals will continue seamlessly.</p>
        <p>If you need to make any changes, please visit your account dashboard.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  async planChangeScheduled(to: string, subId: string, when?: Date | null) {
    const subject = 'Your plan change has been scheduled'
    const html = this.createEmailTemplate({
      title: 'Plan Change Scheduled',
      body: `
        <p>We've successfully scheduled your plan change for subscription <strong>${subId}</strong>.</p>
        <p>The change will take effect${when ? ` on <strong>${when.toISOString().slice(0,10)}</strong>` : ' at your next billing cycle'}.</p>
        <p>You'll receive another confirmation once the change has been applied.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  async addonsChangeScheduled(to: string, subId: string, when?: Date | null) {
    const subject = 'Your add-ons change has been scheduled'
    const html = this.createEmailTemplate({
      title: 'Add-ons Change Scheduled',
      body: `
        <p>We've successfully scheduled your add-ons change for subscription <strong>${subId}</strong>.</p>
        <p>The change will take effect${when ? ` on <strong>${when.toISOString().slice(0,10)}</strong>` : ' at your next billing cycle'}.</p>
        <p>You'll receive another confirmation once the change has been applied.</p>
      `
    })
    return this.send({ to, subject, html })
  }

  private createEmailTemplate({ title, body }: { title: string; body: string }) {
    const businessName = process.env.BUSINESS_NAME || "Paji's Kitchen"
    const businessAddress = process.env.BUSINESS_ADDRESS || 'Mississauga, ON'
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${title}</title>
        </head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #f97316; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">${businessName}</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">${businessAddress}</p>
          </div>
          <div style="background-color: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
            <h2 style="color: #f97316; margin-top: 0;">${title}</h2>
            ${body}
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
            <p style="color: #6b7280; font-size: 14px; margin: 0;">
              Best regards,<br>
              The ${businessName} Team
            </p>
          </div>
        </body>
      </html>
    `
  }
}
