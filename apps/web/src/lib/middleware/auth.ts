/**
 * Auth Middleware for API Routes
 * Server-side only - verifies JWT tokens on protected API endpoints
 */

import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth/backend'
import type { User } from '@/lib/auth/types'

/**
 * Protected API routes that require authentication
 */
const protectedAPIRoutes = [
  '/api/subscriptions',
  '/api/orders',
  '/api/addresses',
  '/api/menu',
  '/api/kitchen',
  '/api/delivery',
]

/**
 * API routes that require specific roles
 */
const roleBasedAPIRoutes: Record<string, string[]> = {
  '/api/admin': ['admin'],
  '/api/kitchen': ['kitchen', 'admin'],
  '/api/delivery': ['delivery', 'admin'],
}

/**
 * Extract JWT token from request
 */
function extractToken(request: NextRequest): string | null {
  // Try Authorization header first
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Try cookie as fallback
  const cookieToken = request.cookies.get('accessToken')?.value
  if (cookieToken) {
    return cookieToken
  }

  return null
}

/**
 * Check if route requires authentication
 */
export function requiresAuth(pathname: string): boolean {
  return protectedAPIRoutes.some((route) => pathname.startsWith(route))
}

/**
 * Check if user has required role for route
 */
function hasRequiredRole(pathname: string, userRole: string): boolean {
  for (const [route, requiredRoles] of Object.entries(roleBasedAPIRoutes)) {
    if (pathname.startsWith(route)) {
      return requiredRoles.includes(userRole)
    }
  }
  return true // No specific role required
}

/**
 * Verify JWT middleware
 * Returns user if authenticated, null otherwise
 */
export function verifyAuthMiddleware(request: NextRequest): User | null {
  const token = extractToken(request)
  if (!token) {
    return null
  }

  const user = verifyToken(token)
  return user
}

/**
 * Auth middleware for API routes
 * Returns error response if authentication fails
 */
export function authAPIMiddleware(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl

  // Check if route requires authentication
  if (!requiresAuth(pathname)) {
    return null // Continue without auth check
  }

  // Verify token
  const user = verifyAuthMiddleware(request)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized - Invalid or missing token' }, { status: 401 })
  }

  // Check role-based access
  if (!hasRequiredRole(pathname, user.role)) {
    return NextResponse.json({ error: 'Forbidden - Insufficient permissions' }, { status: 403 })
  }

  // Auth successful, continue
  return null
}

/**
 * HOC for API routes that require authentication
 * Usage: export const GET = withAuth(handler)
 */
export function withAuth(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const user = verifyAuthMiddleware(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Attach user to request for handler to use
    ;(request as any).user = user

    return handler(request, context)
  }
}

/**
 * HOC for API routes that require specific role
 * Usage: export const GET = withRole(['admin'])(handler)
 */
export function withRole(requiredRoles: string[]) {
  return function (
    handler: (request: NextRequest, context?: any) => Promise<NextResponse>
  ) {
    return async (request: NextRequest, context?: any): Promise<NextResponse> => {
      const user = verifyAuthMiddleware(request)
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }

      if (!requiredRoles.includes(user.role)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }

      // Attach user to request
      ;(request as any).user = user

      return handler(request, context)
    }
  }
}
