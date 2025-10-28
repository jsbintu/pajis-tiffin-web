import { NextRequest, NextResponse } from 'next/server'
import {
  verifyEmailVerificationToken,
  markEmailAsVerified,
  updateUserEmailVerified,
} from '@/lib/auth/tokenUtils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = body

    // Validation
    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    // Verify token
    const verification = await verifyEmailVerificationToken(token)
    if (!verification.valid || !verification.userId) {
      return NextResponse.json(
        { error: 'Invalid or expired verification token' },
        { status: 400 }
      )
    }

    // Mark email as verified
    await markEmailAsVerified(token)

    // Update user's email verified status
    await updateUserEmailVerified(verification.userId, true)

    return NextResponse.json({
      message: 'Email verified successfully!',
    })
  } catch (error) {
    console.error('Email verification error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
