'use client'

import { type ReactNode } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { type UserRole } from '@/lib/auth/types'
import { hasPermission } from '@/lib/auth/utils'

interface RoleGateProps {
  children: ReactNode
  requiredRole?: UserRole
  allowedRoles?: UserRole[]
  fallback?: ReactNode
}

/**
 * RoleGate - Conditionally renders children based on user role
 * 
 * Usage:
 * - Wrap UI elements that should only be visible to certain roles
 * - Provides optional fallback content if access is denied
 * - Does not redirect, only controls rendering
 * 
 * Example:
 * <RoleGate allowedRoles={['admin']}>
 *   <AdminButton />
 * </RoleGate>
 */
export function RoleGate({
  children,
  requiredRole,
  allowedRoles,
  fallback = null,
}: RoleGateProps) {
  const { user, isAuthenticated } = useAuth()

  // Not authenticated - show fallback
  if (!isAuthenticated || !user) {
    return <>{fallback}</>
  }

  // Check required role level
  if (requiredRole && !hasPermission(user.role, requiredRole)) {
    return <>{fallback}</>
  }

  // Check allowed roles list
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <>{fallback}</>
  }

  // User has access - render children
  return <>{children}</>
}

/**
 * Convenience components for common role checks
 */
export function AdminOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <RoleGate allowedRoles={['admin']} fallback={fallback}>
      {children}
    </RoleGate>
  )
}

export function StaffOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <RoleGate allowedRoles={['admin', 'kitchen', 'delivery']} fallback={fallback}>
      {children}
    </RoleGate>
  )
}

export function CustomerOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <RoleGate allowedRoles={['customer']} fallback={fallback}>
      {children}
    </RoleGate>
  )
}
