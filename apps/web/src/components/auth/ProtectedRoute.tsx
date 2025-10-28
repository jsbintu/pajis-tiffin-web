'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { type UserRole } from '@/lib/auth/types'
import { hasPermission } from '@/lib/auth/utils'
import { Loader2 } from 'lucide-react'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: UserRole
  allowedRoles?: UserRole[]
  redirectTo?: string
}

/**
 * ProtectedRoute - Wraps components/pages that require authentication
 * 
 * Features:
 * - Requires user to be logged in
 * - Optional role-based access control
 * - Automatic redirect to login if not authenticated
 * - Loading state while checking auth
 */
export function ProtectedRoute({
  children,
  requiredRole,
  allowedRoles,
  redirectTo = '/login',
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      // Not authenticated - redirect to login
      if (!isAuthenticated) {
        router.push(redirectTo)
        return
      }

      // Check role-based access
      if (user) {
        // Check if user has required role level
        if (requiredRole && !hasPermission(user.role, requiredRole)) {
          router.push('/unauthorized')
          return
        }

        // Check if user is in allowed roles list
        if (allowedRoles && !allowedRoles.includes(user.role)) {
          router.push('/unauthorized')
          return
        }
      }
    }
  }, [isAuthenticated, isLoading, user, requiredRole, allowedRoles, redirectTo, router])

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-orange-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated) {
    return null
  }

  // Check role access
  if (user) {
    if (requiredRole && !hasPermission(user.role, requiredRole)) {
      return null
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return null
    }
  }

  // Render protected content
  return <>{children}</>
}
