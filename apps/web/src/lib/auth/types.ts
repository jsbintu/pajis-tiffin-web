// Authentication Types

export type UserRole = 'customer' | 'admin' | 'kitchen' | 'delivery'

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface AuthState {
  user: User | null
  tokens: AuthTokens | null
  isAuthenticated: boolean
  isLoading: boolean
}

export interface LoginCredentials {
  email: string
  password: string
  remember?: boolean
}

export interface RegisterData {
  name: string
  email: string
  password: string
  phone?: string
  role?: UserRole // Only for admin creating staff
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

// Role-based color schemes
export const roleColors = {
  customer: {
    primary: 'blue',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    hover: 'hover:bg-blue-100',
  },
  admin: {
    primary: 'purple',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    hover: 'hover:bg-purple-100',
  },
  kitchen: {
    primary: 'orange',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
    border: 'border-orange-200',
    hover: 'hover:bg-orange-100',
  },
  delivery: {
    primary: 'green',
    bg: 'bg-green-50',
    text: 'text-green-700',
    border: 'border-green-200',
    hover: 'hover:bg-green-100',
  },
} as const

// Role display names
export const roleNames: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Administrator',
  kitchen: 'Kitchen Staff',
  delivery: 'Delivery Staff',
}

// Role redirect paths
export const roleRedirects: Record<UserRole, string> = {
  customer: '/dashboard',
  admin: '/admin',
  kitchen: '/kitchen',
  delivery: '/delivery',
}
