'use client'

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
  type User,
  type AuthTokens,
  type LoginCredentials,
  type RegisterData,
  type AuthResponse,
  roleRedirects,
} from '@/lib/auth/types'
import { tokenStorage, decodeToken, isTokenExpired } from '@/lib/auth/utils'
import { authAPI } from '@/lib/api/auth'
import { APIError } from '@/lib/api/client'

interface AuthContextType {
  user: User | null
  tokens: AuthTokens | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  refreshAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [tokens, setTokens] = useState<AuthTokens | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isAuthenticated = !!user && !!tokens

  // Initialize auth from stored tokens on mount
  useEffect(() => {
    const initAuth = async () => {
      const accessToken = tokenStorage.getAccessToken()
      if (accessToken && !isTokenExpired(accessToken)) {
        try {
          // Decode token to get user info
          const decoded = decodeToken(accessToken)
          if (decoded && decoded.user) {
            setUser(decoded.user)
            setTokens({
              accessToken,
              refreshToken: tokenStorage.getRefreshToken() || '',
              expiresIn: decoded.exp,
            })
          }
        } catch (error) {
          console.error('Failed to initialize auth:', error)
          tokenStorage.clearTokens()
        }
      }
      setIsLoading(false)
    }

    initAuth()
  }, [])

  // Login function
  const login = async (credentials: LoginCredentials) => {
    setIsLoading(true)
    try {
      // Call real API
      const response = await authAPI.login(credentials)

      const { user, tokens } = response

      // Store tokens
      tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)

      // Update state
      setUser(user)
      setTokens(tokens)

      // Redirect based on role
      const redirectPath = roleRedirects[user.role]
      router.push(redirectPath)
    } catch (error) {
      if (error instanceof APIError) {
        throw new Error(error.message)
      }
      throw new Error('Login failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Register function
  const register = async (data: RegisterData) => {
    setIsLoading(true)
    try {
      // Call real API
      const response = await authAPI.register(data)

      const { user, tokens } = response

      // Store tokens
      tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)

      // Update state
      setUser(user)
      setTokens(tokens)

      // Redirect based on role
      const redirectPath = roleRedirects[user.role]
      router.push(redirectPath)
    } catch (error) {
      if (error instanceof APIError) {
        throw new Error(error.message)
      }
      throw new Error('Registration failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Logout function
  const logout = async () => {
    try {
      // Call API to logout (invalidate tokens)
      await authAPI.logout()
    } catch (error) {
      // Continue with client-side logout even if API call fails
      console.error('Logout API error:', error)
    } finally {
      // Clear tokens
      tokenStorage.clearTokens()

      // Clear state
      setUser(null)
      setTokens(null)

      // Redirect to login
      router.push('/login')
    }
  }

  // Refresh auth (check token validity and fetch fresh user data)
  const refreshAuth = async () => {
    const accessToken = tokenStorage.getAccessToken()
    const refreshToken = tokenStorage.getRefreshToken()

    if (!accessToken || !refreshToken) {
      logout()
      return
    }

    if (isTokenExpired(accessToken)) {
      // Try to refresh the token
      try {
        const response = await authAPI.refreshToken(refreshToken)
        const { user, tokens } = response

        // Update tokens
        tokenStorage.setTokens(tokens.accessToken, tokens.refreshToken)
        setUser(user)
        setTokens(tokens)
        return
      } catch (error) {
        console.error('Failed to refresh token:', error)
        logout()
        return
      }
    }

    try {
      // Fetch fresh user data from API
      const user = await authAPI.getCurrentUser()
      setUser(user)
    } catch (error) {
      console.error('Failed to refresh auth:', error)
      logout()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// Hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

