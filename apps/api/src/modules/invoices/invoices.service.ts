import PDFDocument from 'pdfkit'
import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

function round2(n: number) { return Math.round(n * 100) / 100 }

@Injectable()
export class InvoicesService {
  constructor(private prisma: PrismaService) {}

  private reverseOntarioTax(total: number) {
    const taxRate = 0.13
    const subtotal = round2(total / (1 + taxRate))
    const taxCad = round2(total - subtotal)
    return { subtotal, taxCad, total }
  }

  private streamToBuffer(doc: typeof PDFDocument): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = []
      doc.on('data', (chunk: any) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)
    })
  }

  async generatePaymentInvoice(paymentId: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        subscription: {
          include: {
            user: { select: { email: true, name: true } },
            planVariant: { select: { family: true, serving: true, diet: true, plan: { select: { duration: true } } } },
            deliveryAddress: true,
          },
        },
      },
    })
    if (!p) throw new Error('Payment not found')

    const { subtotal, taxCad, total } = this.reverseOntarioTax(Number(p.amountCad))

    const businessName = process.env.BUSINESS_NAME || "Paji's Kitchen"
    const businessAddr = process.env.BUSINESS_ADDRESS || 'Mississauga, ON'
    const hstNo = process.env.HST_NUMBER

    const doc = new PDFDocument({ size: 'A4', margin: 50 })

    // Header
    doc.fontSize(20).text(businessName)
    doc.fontSize(10).text(businessAddr)
    if (hstNo) doc.text(`HST No: ${hstNo}`)
    doc.moveDown()

    const created = new Date(p.createdAt)
    const shortId = p.id.slice(0, 8).toUpperCase()
    const invoiceNumber = `INV-${created.toISOString().slice(0,10).replace(/-/g,'')}-${shortId}`

    doc.fontSize(14).text(`Invoice ${invoiceNumber}`, { align: 'right' })
    doc.fontSize(10).text(`Date: ${created.toISOString().slice(0,10)}`, { align: 'right' })
    doc.moveDown()

    // Bill to
    const custName = p.subscription?.user?.name || p.subscription?.user?.email || 'Customer'
    doc.fontSize(12).text('Bill To:')
    doc.fontSize(10).text(custName)
    if (p.subscription?.deliveryAddress) {
      const a = p.subscription.deliveryAddress
      doc.text(`${a.street}, ${a.city}, ${a.province} ${a.postalCode}`)
    }
    doc.moveDown()

    // Line Items
    doc.fontSize(12).text('Description')
    doc.moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).stroke()
    doc.moveDown(0.5)

    const metadata = p.metadata as any || {}
    const desc = metadata.renewal ? 'Subscription renewal' : (metadata.proration ? 'Proration charge' : 'Subscription purchase')
    const plan = p.subscription?.planVariant
    const planLabel = plan ? `${plan.plan.duration} / ${plan.family} / ${plan.serving} / ${plan.diet}` : ''
    doc.fontSize(10).text(`${desc}${planLabel ? ` — ${planLabel}` : ''}`)
    doc.moveDown()

    // Totals
    doc.fontSize(10).text(`Subtotal: $${subtotal.toFixed(2)}`, { align: 'right' })
    doc.text(`HST (13%): $${taxCad.toFixed(2)}`, { align: 'right' })
    doc.fontSize(12).text(`Total: $${total.toFixed(2)}`, { align: 'right' })

    doc.end()
    const buf = await this.streamToBuffer(doc)
    return { buffer: buf, invoiceNumber }
  }
}
