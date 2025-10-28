import { NextRequest, NextResponse } from 'next/server'
import {
  verifyPasswordResetToken,
  markPasswordResetTokenAsUsed,
  invalidateAllPasswordResetTokens,
} from '@/lib/auth/tokenUtils'
import { hashPassword } from '@/lib/auth/backend'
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
  // Apply rate limiting (5 attempts per 15 minutes)
  const rateLimitResponse = rateLimitMiddleware(request, {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  })
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  try {
    const body = await request.json()
    const { token, password } = body

    // Validation
    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 })
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    // Verify token
    const verification = await verifyPasswordResetToken(token)
    if (!verification.valid || !verification.userId) {
      return NextResponse.json(
        { error: 'Invalid or expired reset token' },
        { status: 400 }
      )
    }

    // Get database
    const db = await getDb()

    // Hash new password
    const hashedPassword = await hashPassword(password)

    // Update user password
    await db.user.update({
      where: { id: verification.userId },
      data: { password: hashedPassword },
    })

    // Mark token as used
    await markPasswordResetTokenAsUsed(token)

    // Invalidate all other reset tokens for this user
    await invalidateAllPasswordResetTokens(verification.userId)

    return NextResponse.json({
      message: 'Password reset successfully. You can now login with your new password.',
    })
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
