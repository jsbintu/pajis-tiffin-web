import { NextRequest, NextResponse } from 'next/server'
import {
  generateToken,
  generateRefreshToken,
  storeRefreshToken,
  verifyPassword,
  mapDatabaseRole,
} from '@/lib/auth/backend'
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
    const { email, password } = body

    // Validation
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    // Get database
    const db = await getDb()

    // Find user by email
    const dbUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!dbUser) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Check if user has a password set
    if (!dbUser.password) {
      return NextResponse.json(
        { error: 'Password authentication not set up. Please use social login or reset your password.' },
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, dbUser.password)

    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    // Map database role to frontend role
    const role = mapDatabaseRole(dbUser.role)

    // Create user object
    const user = {
      id: dbUser.id,
      email: dbUser.email!,
      name: dbUser.name!,
      role,
      createdAt: dbUser.createdAt.toISOString(),
      updatedAt: dbUser.updatedAt.toISOString(),
    }

    // Generate tokens
    const accessToken = generateToken(user)
    const refreshToken = generateRefreshToken()

    // Store refresh token in database
    await storeRefreshToken(dbUser.id, refreshToken)

    // Return response
    return NextResponse.json({
      user,
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: 604800, // 7 days in seconds
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
