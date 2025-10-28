/**
 * Rate Limiting Middleware
 * Prevents brute force attacks on auth endpoints
 */

import { NextRequest, NextResponse } from 'next/server'

interface RateLimitEntry {
  count: number
  resetTime: number
}

// In-memory storage for rate limiting
// In production, use Redis or similar distributed cache
const rateLimitStore = new Map<string, RateLimitEntry>()

// Configuration
const RATE_LIMIT_WINDOW = 15 * 60 * 1000 // 15 minutes
const MAX_REQUESTS_PER_WINDOW = 5 // 5 attempts per 15 minutes
const CLEANUP_INTERVAL = 60 * 1000 // Clean up expired entries every minute

/**
 * Clean up expired rate limit entries
 */
function cleanupExpiredEntries() {
  const now = Date.now()
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key)
    }
  }
}

// Run cleanup periodically
if (typeof window === 'undefined') {
  setInterval(cleanupExpiredEntries, CLEANUP_INTERVAL)
}

/**
 * Get client identifier (IP address or session)
 */
function getClientId(request: NextRequest): string {
  // Try to get real IP from headers (for proxies/load balancers)
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }

  const realIp = request.headers.get('x-real-ip')
  if (realIp) {
    return realIp
  }

  // Fallback to request IP
  return request.ip || 'unknown'
}

/**
 * Rate limit middleware
 * Returns error response if rate limit exceeded
 */
export function rateLimitMiddleware(
  request: NextRequest,
  options?: {
    maxRequests?: number
    windowMs?: number
  }
): NextResponse | null {
  const maxRequests = options?.maxRequests || MAX_REQUESTS_PER_WINDOW
  const windowMs = options?.windowMs || RATE_LIMIT_WINDOW

  const clientId = getClientId(request)
  const key = `${request.nextUrl.pathname}:${clientId}`
  const now = Date.now()

  let entry = rateLimitStore.get(key)

  // Create new entry if doesn't exist or is expired
  if (!entry || entry.resetTime < now) {
    entry = {
      count: 1,
      resetTime: now + windowMs,
    }
    rateLimitStore.set(key, entry)
    return null // Allow request
  }

  // Increment count
  entry.count++

  // Check if limit exceeded
  if (entry.count > maxRequests) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000)
    const response = NextResponse.json(
      {
        error: 'Too many requests',
        message: 'Rate limit exceeded. Please try again later.',
        retryAfter,
      },
      { status: 429 }
    )
    response.headers.set('Retry-After', retryAfter.toString())
    response.headers.set('X-RateLimit-Limit', maxRequests.toString())
    response.headers.set('X-RateLimit-Remaining', '0')
    response.headers.set('X-RateLimit-Reset', entry.resetTime.toString())
    return response
  }

  // Allow request but add rate limit headers
  const remaining = maxRequests - entry.count
  // Return null to allow request, but headers will be added in the actual route
  return null
}

/**
 * HOC for API routes with rate limiting
 * Usage: export const POST = withRateLimit(handler)
 */
export function withRateLimit(
  handler: (request: NextRequest, context?: any) => Promise<NextResponse>,
  options?: {
    maxRequests?: number
    windowMs?: number
  }
) {
  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const rateLimitResponse = rateLimitMiddleware(request, options)
    if (rateLimitResponse) {
      return rateLimitResponse
    }

    return handler(request, context)
  }
}

/**
 * Check rate limit without blocking
 * Returns remaining requests count
 */
export function checkRateLimit(request: NextRequest): {
  allowed: boolean
  remaining: number
  resetTime: number
} {
  const clientId = getClientId(request)
  const key = `${request.nextUrl.pathname}:${clientId}`
  const now = Date.now()

  const entry = rateLimitStore.get(key)

  if (!entry || entry.resetTime < now) {
    return {
      allowed: true,
      remaining: MAX_REQUESTS_PER_WINDOW - 1,
      resetTime: now + RATE_LIMIT_WINDOW,
    }
  }

  const allowed = entry.count <= MAX_REQUESTS_PER_WINDOW
  const remaining = Math.max(0, MAX_REQUESTS_PER_WINDOW - entry.count)

  return {
    allowed,
    remaining,
    resetTime: entry.resetTime,
  }
}

/**
 * Reset rate limit for a client (useful for testing or admin override)
 */
export function resetRateLimit(request: NextRequest): void {
  const clientId = getClientId(request)
  const key = `${request.nextUrl.pathname}:${clientId}`
  rateLimitStore.delete(key)
}
