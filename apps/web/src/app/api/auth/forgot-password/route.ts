import { NextRequest, NextResponse } from 'next/server'
import { createPasswordResetToken, sendPasswordResetEmail } from '@/lib/auth/tokenUtils'
import { rateLimitMiddleware } from '@/lib/middleware/rateLimiter'

// Lazy-load Prisma
let prisma: any
async function getDb() {
  if (!prisma) {
    const mod: any = await import('@prisma/client')
    prisma = new mod.PrismaClient()
  }
  return prisma
}

export async function POST(request: NextRequest) {
  // Apply rate limiting (3 attempts per 15 minutes)
  const rateLimitResponse = rateLimitMiddleware(request, {
    maxRequests: 3,
    windowMs: 15 * 60 * 1000,
  })
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  try {
    const body = await request.json()
    const { email } = body

    // Validation
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Get database
    const db = await getDb()

    // Find user by email
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        name: true,
      },
    })

    // Always return success (don't reveal if email exists)
    // This prevents enumeration attacks
    if (!user) {
      return NextResponse.json({
        message: 'If an account exists with this email, a password reset link has been sent.',
      })
    }

    // Create password reset token
    const token = await createPasswordResetToken(user.id, user.email!)

    // Send email
    await sendPasswordResetEmail(user.email!, token)

    return NextResponse.json({
      message: 'If an account exists with this email, a password reset link has been sent.',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
