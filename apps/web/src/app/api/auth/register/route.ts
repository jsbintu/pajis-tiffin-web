import { NextRequest, NextResponse } from 'next/server'
import {
  generateToken,
  generateRefreshToken,
  storeRefreshToken,
  hashPassword,
  mapDatabaseRole,
  mapFrontendRole,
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
  // Apply rate limiting (3 registrations per 15 minutes)
  const rateLimitResponse = rateLimitMiddleware(request, {
    maxRequests: 3,
    windowMs: 15 * 60 * 1000,
  })
  if (rateLimitResponse) {
    return rateLimitResponse
  }

  try {
    const body = await request.json()
    const { name, email, phone, password, role } = body

    // Validation
    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      )
    }

    // Validate password strength (basic)
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters' },
        { status: 400 }
      )
    }

    // Get database
    const db = await getDb()

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase() },
    })

    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    // Hash password with bcrypt
    const hashedPassword = await hashPassword(password)

    // Map role
    const dbRole = role ? mapFrontendRole(role) : 'CUSTOMER'

    // Create user with hashed password
    const dbUser = await db.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        password: hashedPassword,
        role: dbRole,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    // Map database role to frontend role
    const userRole = mapDatabaseRole(dbUser.role)

    // Create user object
    const user = {
      id: dbUser.id,
      email: dbUser.email!,
      name: dbUser.name!,
      phone,
      role: userRole,
      createdAt: dbUser.createdAt.toISOString(),
      updatedAt: dbUser.updatedAt.toISOString(),
    }

    // Generate tokens
    const accessToken = generateToken(user)
    const refreshToken = generateRefreshToken()

    // Store refresh token in database
    await storeRefreshToken(dbUser.id, refreshToken)

    // Return response
    return NextResponse.json(
      {
        user,
        tokens: {
          accessToken,
          refreshToken,
          expiresIn: 604800, // 7 days in seconds
        },
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Registration error:', error)

    // Handle Prisma unique constraint violation
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
