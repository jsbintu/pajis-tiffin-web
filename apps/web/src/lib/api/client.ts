/**
 * API Client - Centralized HTTP client with auth token handling
 */

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: any
  headers?: Record<string, string>
  token?: string
}

class APIClient {
  private baseURL: string

  constructor() {
    // Use relative URL for same-origin requests
    this.baseURL = '/api'
  }

  /**
   * Make an API request with automatic token injection
   */
  async request<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, token } = options

    // Build headers
    const requestHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      ...headers,
    }

    // Add auth token if provided
    if (token) {
      requestHeaders['Authorization'] = `Bearer ${token}`
    } else {
      // Try to get token from localStorage
      if (typeof window !== 'undefined') {
        const storedToken = localStorage.getItem('accessToken')
        if (storedToken) {
          requestHeaders['Authorization'] = `Bearer ${storedToken}`
        }
      }
    }

    // Build request config
    const config: RequestInit = {
      method,
      headers: requestHeaders,
    }

    // Add body for non-GET requests
    if (body && method !== 'GET') {
      config.body = JSON.stringify(body)
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config)

      // Handle non-2xx responses
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new APIError(
          error.message || error.error || `Request failed with status ${response.status}`,
          response.status,
          error
        )
      }

      // Parse JSON response
      const data = await response.json()
      return data
    } catch (error) {
      // Re-throw APIError instances
      if (error instanceof APIError) {
        throw error
      }

      // Wrap other errors
      throw new APIError(
        error instanceof Error ? error.message : 'Network request failed',
        0,
        error
      )
    }
  }

  /**
   * Convenience methods
   */
  get<T = any>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'GET' })
  }

  post<T = any>(endpoint: string, body?: any, options?: Omit<RequestOptions, 'method'>) {
    return this.request<T>(endpoint, { ...options, body, method: 'POST' })
  }

  put<T = any>(endpoint: string, body?: any, options?: Omit<RequestOptions, 'method'>) {
    return this.request<T>(endpoint, { ...options, body, method: 'PUT' })
  }

  patch<T = any>(endpoint: string, body?: any, options?: Omit<RequestOptions, 'method'>) {
    return this.request<T>(endpoint, { ...options, body, method: 'PATCH' })
  }

  delete<T = any>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' })
  }
}

/**
 * Custom API Error class
 */
export class APIError extends Error {
  statusCode: number
  data?: any

  constructor(message: string, statusCode: number, data?: any) {
    super(message)
    this.name = 'APIError'
    this.statusCode = statusCode
    this.data = data
  }
}

// Export singleton instance
export const apiClient = new APIClient()

// Export type for use in other files
export type { RequestOptions }
