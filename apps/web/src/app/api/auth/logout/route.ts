import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, revokeAllUserRefreshTokens } from '@/lib/auth/backend'

export async function POST(request: NextRequest) {
  try {
    // Get token from Authorization header
    const authHeader = request.headers.get('authorization')
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      const user = verifyToken(token)
      
      if (user) {
        // Revoke all refresh tokens for this user
        await revokeAllUserRefreshTokens(user.id)
      }
    }

    // Return success
    // The client will clear tokens from localStorage
    return NextResponse.json({ message: 'Logged out successfully' })
  } catch (error) {
    console.error('Logout error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
