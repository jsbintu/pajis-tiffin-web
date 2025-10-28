import { NextRequest, NextResponse } from 'next/server'
import {
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  storeRefreshToken,
  revokeRefreshToken,
  mapDatabaseRole,
} from '@/lib/auth/backend'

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
  try {
    const body = await request.json()
    const { refreshToken } = body

    // Validation
    if (!refreshToken) {
      return NextResponse.json({ error: 'Refresh token is required' }, { status: 400 })
    }

    // Verify refresh token
    const userId = await verifyRefreshToken(refreshToken)
    if (!userId) {
      return NextResponse.json({ error: 'Invalid or expired refresh token' }, { status: 401 })
    }

    // Get user from database
    const db = await getDb()
    const dbUser = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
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

    // Generate new tokens
    const newAccessToken = generateToken(user)
    const newRefreshToken = generateRefreshToken()

    // Revoke old refresh token
    await revokeRefreshToken(refreshToken)

    // Store new refresh token
    await storeRefreshToken(dbUser.id, newRefreshToken)

    // Return response
    return NextResponse.json({
      user,
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: 604800, // 7 days in seconds
      },
    })
  } catch (error) {
    console.error('Token refresh error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
