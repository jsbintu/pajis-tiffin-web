/**
 * Password Reset and Email Verification Token Utilities
 * Server-side only
 */

import crypto from 'crypto'
import { PrismaClient } from '@pajis/database'

const prisma = new PrismaClient()

const PASSWORD_RESET_TOKEN_EXPIRES_HOURS = 1 // 1 hour
const EMAIL_VERIFICATION_TOKEN_EXPIRES_HOURS = 24 // 24 hours

/**
 * Generate a secure random token
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Create a password reset token
 */
export async function createPasswordResetToken(
  userId: string,
  email: string
): Promise<string> {
  const token = generateSecureToken()
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + PASSWORD_RESET_TOKEN_EXPIRES_HOURS)

  await prisma.passwordResetToken.create({
    data: {
      token,
      userId,
      email,
      expiresAt,
    },
  })

  return token
}

/**
 * Verify password reset token
 */
export async function verifyPasswordResetToken(token: string): Promise<{
  valid: boolean
  userId?: string
  email?: string
}> {
  try {
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    })

    if (!resetToken) {
      return { valid: false }
    }

    // Check if already used
    if (resetToken.used) {
      return { valid: false }
    }

    // Check if expired
    if (resetToken.expiresAt < new Date()) {
      return { valid: false }
    }

    return {
      valid: true,
      userId: resetToken.userId,
      email: resetToken.email,
    }
  } catch {
    return { valid: false }
  }
}

/**
 * Mark password reset token as used
 */
export async function markPasswordResetTokenAsUsed(token: string): Promise<void> {
  try {
    await prisma.passwordResetToken.update({
      where: { token },
      data: { used: true },
    })
  } catch {
    // Token doesn't exist, ignore
  }
}

/**
 * Invalidate all password reset tokens for a user
 */
export async function invalidateAllPasswordResetTokens(userId: string): Promise<void> {
  await prisma.passwordResetToken.updateMany({
    where: { userId, used: false },
    data: { used: true },
  })
}

/**
 * Create an email verification token
 */
export async function createEmailVerificationToken(
  userId: string,
  email: string
): Promise<string> {
  const token = generateSecureToken()
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + EMAIL_VERIFICATION_TOKEN_EXPIRES_HOURS)

  await prisma.emailVerificationToken.create({
    data: {
      token,
      userId,
      email,
      expiresAt,
    },
  })

  return token
}

/**
 * Verify email verification token
 */
export async function verifyEmailVerificationToken(token: string): Promise<{
  valid: boolean
  userId?: string
  email?: string
}> {
  try {
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
    })

    if (!verificationToken) {
      return { valid: false }
    }

    // Check if already verified
    if (verificationToken.verified) {
      return { valid: false }
    }

    // Check if expired
    if (verificationToken.expiresAt < new Date()) {
      return { valid: false }
    }

    return {
      valid: true,
      userId: verificationToken.userId,
      email: verificationToken.email,
    }
  } catch {
    return { valid: false }
  }
}

/**
 * Mark email as verified
 */
export async function markEmailAsVerified(token: string): Promise<void> {
  try {
    await prisma.emailVerificationToken.update({
      where: { token },
      data: { verified: true },
    })
  } catch {
    // Token doesn't exist, ignore
  }
}

/**
 * Update user email verified status
 */
export async function updateUserEmailVerified(userId: string, verified: boolean = true): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { emailVerified: verified },
  })
}

/**
 * Send password reset email (stub - implement with your email service)
 */
export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  // TODO: Implement with your email service (SendGrid, AWS SES, etc.)
  const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5001'}/reset-password?token=${token}`
  
  console.log('='.repeat(60))
  console.log('PASSWORD RESET EMAIL')
  console.log('='.repeat(60))
  console.log(`To: ${email}`)
  console.log(`Reset Link: ${resetLink}`)
  console.log(`Token expires in ${PASSWORD_RESET_TOKEN_EXPIRES_HOURS} hour(s)`)
  console.log('='.repeat(60))
  
  // In production, send actual email:
  // await emailService.send({
  //   to: email,
  //   subject: 'Reset Your Password',
  //   html: `<p>Click <a href="${resetLink}">here</a> to reset your password.</p>`
  // })
}

/**
 * Send email verification email (stub - implement with your email service)
 */
export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  // TODO: Implement with your email service
  const verifyLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5001'}/verify-email?token=${token}`
  
  console.log('='.repeat(60))
  console.log('EMAIL VERIFICATION')
  console.log('='.repeat(60))
  console.log(`To: ${email}`)
  console.log(`Verification Link: ${verifyLink}`)
  console.log(`Token expires in ${EMAIL_VERIFICATION_TOKEN_EXPIRES_HOURS} hour(s)`)
  console.log('='.repeat(60))
  
  // In production, send actual email:
  // await emailService.send({
  //   to: email,
  //   subject: 'Verify Your Email',
  //   html: `<p>Click <a href="${verifyLink}">here</a> to verify your email.</p>`
  // })
}
