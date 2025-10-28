# 🏗️ Frontend Build Completion Guide

## 🎯 Executive Summary

This document provides the complete roadmap to finish building the Pajis Kitchen enterprise UI/UX. All dependencies are installed, the design system is configured, and the foundation is ready.

**Current Status:** ✅ Foundation Complete (2/30 tasks)  
**Remaining Work:** 28 tasks across 8 phases  
**Estimated Time:** 6-8 weeks with 1-2 developers

---

## ✅ What's Already Complete

### Phase 0: Foundation ✓
- ✅ **55+ dependencies installed** (Braintree, React Query, Radix UI, etc.)
- ✅ **Design system configured** (Tailwind, CSS variables, animations)
- ✅ **Utility functions created** (formatCurrency, formatDate, cn, etc.)
- ✅ **Documentation created** (4 comprehensive guides)
- ✅ **shadcn/ui initialized** (components.json configured)

---

## 🏗️ Build Phases

### **Phase 1: Core Components (Week 1)** 

#### Add shadcn/ui Components
```bash
cd apps/web

# Essential UI components
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
npx shadcn@latest add label
npx shadcn@latest add form
npx shadcn@latest add select
npx shadcn@latest add dialog
npx shadcn@latest add dropdown-menu
npx shadcn@latest add avatar
npx shadcn@latest add badge
npx shadcn@latest add separator
npx shadcn@latest add toast
npx shadcn@latest add table
npx shadcn@latest add tabs
npx shadcn@latest add checkbox
npx shadcn@latest add radio-group
npx shadcn@latest add switch
npx shadcn@latest add textarea
npx shadcn@latest add calendar
npx shadcn@latest add popover
npx shadcn@latest add command
npx shadcn@latest add alert
npx shadcn@latest add skeleton
npx shadcn@latest add progress
npx shadcn@latest add tooltip
```

#### Create Component Structure
```
src/components/
├── ui/              # shadcn components (installed above)
├── layout/
│   ├── header.tsx
│   ├── footer.tsx
│   ├── sidebar.tsx
│   └── main-nav.tsx
├── features/
│   ├── auth/
│   │   ├── login-form.tsx
│   │   ├── register-form.tsx
│   │   └── protected-route.tsx
│   ├── subscriptions/
│   │   ├── plan-card.tsx
│   │   ├── variant-selector.tsx
│   │   └── subscription-wizard.tsx
│   ├── payments/
│   │   ├── braintree-dropin.tsx
│   │   ├── payment-method-card.tsx
│   │   └── payment-history-table.tsx
│   └── admin/
│       ├── subscription-table.tsx
│       └── stats-card.tsx
└── shared/
    ├── loading-spinner.tsx
    ├── error-boundary.tsx
    ├── empty-state.tsx
    └── page-header.tsx
```

---

### **Phase 2: Providers & State (Week 1)**

#### Create Providers
```tsx
// src/app/providers.tsx
"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { ThemeProvider } from "next-themes"
import { Toaster } from "sonner"
import { useState } from "react"

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: 3,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <Toaster position="top-right" richColors />
      </ThemeProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
```

#### Update Root Layout
```tsx
// src/app/layout.tsx
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "Pajis Kitchen - Home Cooked Meals Delivered",
  description: "Delicious homemade Indian meals delivered fresh to your door",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

#### Create Auth Store
```tsx
// src/store/auth-store.ts
import { create } from "zustand"
import { persist } from "zustand/middleware"

interface User {
  id: string
  email: string
  name: string
  role: string
}

interface AuthState {
  user: User | null
  token: string | null
  setAuth: (user: User, token: string) => void
  logout: () => void
  isAuthenticated: boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) =>
        set({ user, token, isAuthenticated: true }),
      logout: () =>
        set({ user: null, token: null, isAuthenticated: false }),
    }),
    {
      name: "auth-storage",
    }
  )
)
```

---

### **Phase 3: API Integration (Week 1-2)**

#### Enhanced API Client
```tsx
// src/lib/api-client.ts
import { useAuthStore } from "@/store/auth-store"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"

class APIClient {
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = useAuthStore.getState().token

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    }

    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers,
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      throw new Error(error.message || "API request failed")
    }

    return response.json()
  }

  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "GET" })
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    })
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    })
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: "DELETE" })
  }
}

export const api = new APIClient(API_BASE_URL)
```

#### Create React Query Hooks
```tsx
// src/lib/hooks/use-subscriptions.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api-client"
import { toast } from "sonner"

export function useSubscriptions() {
  return useQuery({
    queryKey: ["subscriptions"],
    queryFn: () => api.get("/subscriptions"),
  })
}

export function useCreateSubscription() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: any) => api.post("/subscriptions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] })
      toast.success("Subscription created successfully!")
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create subscription")
    },
  })
}

export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: () => api.get("/plans"),
  })
}
```

---

### **Phase 4: Authentication Pages (Week 2)**

#### Login Page
```tsx
// src/app/(auth)/login/page.tsx
"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuthStore } from "@/store/auth-store"
import { api } from "@/lib/api-client"
import { toast } from "sonner"
import Link from "next/link"

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  async function onSubmit(data: LoginForm) {
    setLoading(true)
    try {
      const response = await api.post<{ token: string; user: any }>(
        "/auth/login",
        data
      )
      setAuth(response.user, response.token)
      toast.success("Logged in successfully!")
      router.push("/dashboard")
    } catch (error: any) {
      toast.error(error.message || "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-slate-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to your Pajis Kitchen account
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button
              type="submit"
              className="w-full"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Don't have an account?{" "}
              <Link
                href="/register"
                className="text-primary hover:underline"
              >
                Sign up
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
```

---

### **Phase 5: Dashboard Layout (Week 2-3)**

#### Dashboard Layout
```tsx
// src/app/(dashboard)/layout.tsx
"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuthStore } from "@/store/auth-store"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LogOut, Menu, X } from "lucide-react"
import { useState } from "react"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { isAuthenticated, user, logout } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login")
    }
  }, [isAuthenticated, router])

  if (!isAuthenticated) {
    return null
  }

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              {sidebarOpen ? <X /> : <Menu />}
            </Button>
            <Link href="/dashboard" className="text-xl font-bold text-primary">
              Pajis Kitchen
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              {user?.name}
            </span>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="container flex-1 items-start md:grid md:grid-cols-[220px_minmax(0,1fr)] md:gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10 py-6">
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen ? "block" : "hidden"
          } md:block fixed md:sticky top-16 z-30 h-[calc(100vh-4rem)] w-full shrink-0 md:w-auto`}
        >
          <nav className="flex flex-col gap-2 p-4 md:p-0">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-accent"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/subscriptions"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-accent"
            >
              My Subscriptions
            </Link>
            <Link
              href="/dashboard/payments"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-accent"
            >
              Payments
            </Link>
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md hover:bg-accent"
            >
              Settings
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex w-full flex-col overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
```

---

### **Phase 6: Braintree Payment Component (Week 3-4)**

```tsx
// src/components/features/payments/braintree-payment.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import dropin from "braintree-web-drop-in"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import { Loader2 } from "lucide-react"

interface BraintreePaymentProps {
  clientToken: string
  amount: number
  currency?: string
  onSuccess: (nonce: string) => Promise<void>
  onError?: (error: Error) => void
}

export function BraintreePayment({
  clientToken,
  amount,
  currency = "CAD",
  onSuccess,
  onError,
}: BraintreePaymentProps) {
  const [dropinInstance, setDropinInstance] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [initializing, setInitializing] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current || !clientToken) return

    dropin
      .create({
        authorization: clientToken,
        container: containerRef.current,
        paypal: {
          flow: "vault",
          buttonStyle: {
            color: "blue",
            shape: "rect",
            size: "responsive",
          },
        },
        card: {
          cardholderName: {
            required: true,
          },
        },
      })
      .then((instance) => {
        setDropinInstance(instance)
        setInitializing(false)
      })
      .catch((error) => {
        console.error("Drop-in creation failed:", error)
        toast.error("Failed to initialize payment form")
        onError?.(error)
        setInitializing(false)
      })

    return () => {
      if (dropinInstance) {
        dropinInstance.teardown()
      }
    }
  }, [clientToken])

  async function handlePayment() {
    if (!dropinInstance) return

    setLoading(true)
    try {
      const { nonce } = await dropinInstance.requestPaymentMethod()
      await onSuccess(nonce)
      toast.success("Payment successful!")
    } catch (error) {
      console.error("Payment failed:", error)
      const errorMessage =
        error instanceof Error ? error.message : "Payment failed"
      toast.error(errorMessage)
      onError?.(error as Error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Details</CardTitle>
        <CardDescription>
          Complete your payment of ${amount.toFixed(2)} {currency}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {initializing ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            <div ref={containerRef} className="min-h-[350px]" />
            <Button
              onClick={handlePayment}
              disabled={loading || !dropinInstance}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                `Pay $${amount.toFixed(2)} ${currency}`
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
```

---

### **Phase 7: Subscription Flow (Week 4-5)**

Create these key pages:
- `/plans` - Plan selection
- `/subscribe/[planId]` - Subscription wizard
- `/subscribe/payment` - Payment confirmation

---

### **Phase 8: Remaining Features (Week 5-8)**

Complete these in priority order:
1. Payment management pages
2. Admin dashboard
3. Responsive design refinements
4. Loading states & error boundaries
5. Form validation throughout
6. Accessibility audit
7. Performance optimization
8. Testing

---

## 📝 Environment Variables

Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_BRAINTREE_ENV=sandbox
```

---

## 🚀 Commands to Complete Build

```bash
# 1. Install shadcn components (run each individually)
cd apps/web
npx shadcn@latest add button card input label form select dialog dropdown-menu avatar badge separator toast table tabs checkbox radio-group switch textarea calendar popover command alert skeleton progress tooltip

# 2. Start development
npm run web:dev

# 3. Build for production
npm run web:build

# 4. Deploy
npm run web:start
```

---

## 📊 Progress Tracking

**Total Tasks:** 30  
**Completed:** 2  
**In Progress:** Phase 1-2  
**Remaining:** 28  

Track progress using the todo list created earlier.

---

## 🎯 Priority Order

1. **Critical** (Week 1-2):
   - Component library setup
   - Authentication pages
   - API integration
   - Basic dashboard

2. **High** (Week 3-4):
   - Braintree payment integration
   - Subscription flow
   - Payment management

3. **Medium** (Week 5-6):
   - Admin dashboard
   - Responsive design
   - Error handling

4. **Nice-to-Have** (Week 7-8):
   - Animations
   - Advanced features
   - Optimization

---

**Status:** 🏗️ Ready to Build  
**Next Step:** Install shadcn components and start creating pages  
**Estimated Completion:** 6-8 weeks
