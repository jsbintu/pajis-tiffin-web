/**
 * Backend Auth Utilities
 * Server-side only - DO NOT import in client components
 */

import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import type { User } from './types'
import { PrismaClient } from '@pajis/database'

// JWT Secret (should be in environment variables in production)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'
const JWT_EXPIRES_IN = '7d' // 7 days
const REFRESH_TOKEN_EXPIRES_DAYS = 30 // 30 days
const SALT_ROUNDS = 10 // bcrypt salt rounds

const prisma = new PrismaClient()

/**
 * Map database Role enum to our frontend UserRole type
 */
export function mapDatabaseRole(dbRole: string): 'customer' | 'admin' | 'kitchen' | 'delivery' {
  const roleMap: Record<string, 'customer' | 'admin' | 'kitchen' | 'delivery'> = {
    CUSTOMER: 'customer',
    ADMIN: 'admin',
    KITCHEN_STAFF: 'kitchen',
    DELIVERY: 'delivery',
  }
  return roleMap[dbRole] || 'customer'
}

/**
 * Map frontend UserRole to database Role enum
 */
export function mapFrontendRole(
  frontendRole: 'customer' | 'admin' | 'kitchen' | 'delivery'
): string {
  const roleMap = {
    customer: 'CUSTOMER',
    admin: 'ADMIN',
    kitchen: 'KITCHEN_STAFF',
    delivery: 'DELIVERY',
  }
  return roleMap[frontendRole]
}

/**
 * Generate JWT token
 */
export function generateToken(user: User): string {
  const payload = {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  }

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  })
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): User | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { user: User }
    return decoded.user
  } catch {
    return null
  }
}

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

/**
 * Verify password using bcrypt
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

/**
 * Generate a secure refresh token
 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

/**
 * Store refresh token in database
 */
export async function storeRefreshToken(userId: string, token: string): Promise<void> {
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRES_DAYS)

  await prisma.refreshToken.create({
    data: {
      token,
      userId,
      expiresAt,
    },
  })
}

/**
 * Verify refresh token and return userId
 */
export async function verifyRefreshToken(token: string): Promise<string | null> {
  try {
    const refreshToken = await prisma.refreshToken.findUnique({
      where: { token },
    })

    if (!refreshToken) {
      return null
    }

    // Check if token is revoked
    if (refreshToken.revoked) {
      return null
    }

    // Check if token is expired
    if (refreshToken.expiresAt < new Date()) {
      return null
    }

    return refreshToken.userId
  } catch {
    return null
  }
}

/**
 * Revoke a refresh token
 */
export async function revokeRefreshToken(token: string): Promise<void> {
  try {
    await prisma.refreshToken.update({
      where: { token },
      data: { revoked: true },
    })
  } catch {
    // Token doesn't exist, ignore
  }
}

/**
 * Revoke all refresh tokens for a user
 */
export async function revokeAllUserRefreshTokens(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId },
    data: { revoked: true },
  })
}
