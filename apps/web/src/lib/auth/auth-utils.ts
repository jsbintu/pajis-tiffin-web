import { type UserRole } from '@/types/auth'

// Role hierarchy for permissions
const roleHierarchy: Record<UserRole, number> = {
  customer: 0,
  delivery: 1,
  kitchen: 2,
  admin: 3,
}

// Check if user has required role
export function hasRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole]
}

// Get redirect path based on role
export function getRoleBasedRedirect(role: UserRole): string {
  const redirects: Record<UserRole, string> = {
    customer: '/dashboard',
    admin: '/admin',
    kitchen: '/kitchen',
    delivery: '/delivery',
  }
  return redirects[role] || '/dashboard'
}

// Get role display name
export function getRoleDisplayName(role: UserRole): string {
  const names: Record<UserRole, string> = {
    customer: 'Customer',
    admin: 'Administrator',
    kitchen: 'Kitchen Staff',
    delivery: 'Delivery Driver',
  }
  return names[role]
}

// Get role color scheme
export function getRoleColor(role: UserRole): string {
  const colors: Record<UserRole, string> = {
    customer: 'blue',
    admin: 'purple',
    kitchen: 'orange',
    delivery: 'green',
  }
  return colors[role]
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Validate password strength
export function validatePassword(password: string): {
  isValid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters')
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number')
  }
  
  return {
    isValid: errors.length === 0,
    errors,
  }
}

// Store token securely
export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('auth_token', token)
  }
}

// Get stored token
export function getAuthToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('auth_token')
  }
  return null
}

// Remove token
export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token')
  }
}
