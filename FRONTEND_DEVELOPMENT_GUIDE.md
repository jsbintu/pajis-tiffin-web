# 🎨 Frontend Development Guide - Enterprise UI/UX

## Overview

This guide provides a comprehensive roadmap for building a polished, enterprise-grade UI/UX for the Pajis Kitchen platform using Next.js 14, React 18, TypeScript, and modern design patterns.

---

## 📦 Installed Dependencies

### Core Framework
- ✅ **Next.js 14.2.5** - React framework with App Router
- ✅ **React 18.3.1** - UI library
- ✅ **TypeScript 5.4.0** - Type safety

### UI Components & Styling
- ✅ **Tailwind CSS 3.4.3** - Utility-first CSS
- ✅ **tailwindcss-animate** - Animation utilities
- ✅ **Radix UI** - Accessible component primitives (20+ components)
- ✅ **Lucide React** - Icon library
- ✅ **class-variance-authority** - Component variants
- ✅ **clsx & tailwind-merge** - Class name utilities

### Forms & Validation
- ✅ **React Hook Form 7.52.2** - Form state management
- ✅ **@hookform/resolvers** - Form validation
- ✅ **Zod 3.23.8** - Schema validation

### Payment Integration
- ✅ **braintree-web 3.107.0** - Braintree SDK
- ✅ **braintree-web-drop-in 1.43.0** - Drop-in UI

### State Management & Data Fetching
- ✅ **@tanstack/react-query 5.51.23** - Server state management
- ✅ **@tanstack/react-query-devtools** - Query debugging
- ✅ **Zustand 4.5.4** - Client state management

### UI Enhancements
- ✅ **Framer Motion 11.3.28** - Animations
- ✅ **Sonner 1.5.0** - Toast notifications
- ✅ **vaul 0.9.1** - Drawer component
- ✅ **cmdk 1.0.0** - Command menu
- ✅ **next-themes 0.3.0** - Theme switching
- ✅ **react-day-picker 8.10.1** - Date picker
- ✅ **Recharts 2.12.7** - Charts & analytics

### Utilities
- ✅ **date-fns 3.6.0** - Date utilities

---

## 🏗️ Project Structure

```
apps/web/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/              # Auth routes
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── layout.tsx
│   │   ├── (dashboard)/         # Protected routes
│   │   │   ├── dashboard/
│   │   │   ├── subscriptions/
│   │   │   ├── payments/
│   │   │   ├── settings/
│   │   │   └── layout.tsx
│   │   ├── (admin)/             # Admin routes
│   │   │   ├── admin/
│   │   │   └── layout.tsx
│   │   ├── (public)/            # Public pages
│   │   │   ├── page.tsx         # Home
│   │   │   ├── plans/
│   │   │   ├── about/
│   │   │   └── contact/
│   │   ├── api/                 # API routes
│   │   ├── globals.css
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── ui/                  # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── form.tsx
│   │   │   ├── input.tsx
│   │   │   └── ...
│   │   ├── layout/              # Layout components
│   │   │   ├── header.tsx
│   │   │   ├── footer.tsx
│   │   │   ├── sidebar.tsx
│   │   │   └── navigation.tsx
│   │   ├── features/            # Feature-specific
│   │   │   ├── auth/
│   │   │   ├── subscriptions/
│   │   │   ├── payments/
│   │   │   └── admin/
│   │   └── shared/              # Shared components
│   │       ├── loading.tsx
│   │       ├── error-boundary.tsx
│   │       └── empty-state.tsx
│   │
│   ├── lib/
│   │   ├── api.ts               # API client
│   │   ├── utils.ts             # Utilities
│   │   ├── validators.ts        # Zod schemas
│   │   ├── constants.ts         # Constants
│   │   └── hooks/               # Custom hooks
│   │       ├── use-api.ts
│   │       ├── use-auth.ts
│   │       ├── use-debounce.ts
│   │       └── use-media-query.ts
│   │
│   ├── store/                   # Zustand stores
│   │   ├── auth-store.ts
│   │   ├── cart-store.ts
│   │   └── ui-store.ts
│   │
│   └── types/                   # TypeScript types
│       ├── api.ts
│       ├── components.ts
│       └── index.ts
│
├── public/                      # Static assets
│   ├── images/
│   ├── fonts/
│   └── icons/
│
└── ...config files
```

---

## 🎨 Design System

### Color Palette

**Brand Colors:**
- Primary: Orange (#F97316) - Warm, appetizing
- Secondary: Slate - Professional, clean

**Semantic Colors:**
- Success: Green
- Warning: Amber
- Error: Red
- Info: Blue

### Typography

**Font Family:**
- Primary: Inter (sans-serif)
- Monospace: Consolas

**Scales:**
- Heading: 2xl, xl, lg, base
- Body: base, sm, xs

### Spacing

Using Tailwind's spacing scale (0.25rem increments):
- 1, 2, 3, 4, 6, 8, 10, 12, 16, 20, 24, 32

### Border Radius

- sm: 4px
- md: 6px
- lg: 8px
- full: 9999px

---

## 🧩 Component Development

### shadcn/ui Installation

Install components as needed:

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add card
npx shadcn-ui@latest add dialog
npx shadcn-ui@latest add form
npx shadcn-ui@latest add input
npx shadcn-ui@latest add select
npx shadcn-ui@latest add table
npx shadcn-ui@latest add toast
npx shadcn-ui@latest add dropdown-menu
npx shadcn-ui@latest add tabs
npx shadcn-ui@latest add avatar
npx shadcn-ui@latest add badge
npx shadcn-ui@latest add calendar
npx shadcn-ui@latest add checkbox
npx shadcn-ui@latest add label
npx shadcn-ui@latest add radio-group
npx shadcn-ui@latest add switch
npx shadcn-ui@latest add textarea
npx shadcn-ui@latest add tooltip
npx shadcn-ui@latest add separator
```

### Component Example

```tsx
// components/ui/button.tsx (will be generated by shadcn)
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "underline-offset-4 hover:underline text-primary",
      },
      size: {
        default: "h-10 py-2 px-4",
        sm: "h-9 px-3 rounded-md",
        lg: "h-11 px-8 rounded-md",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
```

---

## 🔌 API Integration

### React Query Setup

```tsx
// app/providers.tsx
"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { useState } from "react"

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        retry: 3,
        refetchOnWindowFocus: false,
      },
    },
  }))

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  )
}
```

### API Client

Already exists at `src/lib/api.ts` - enhance as needed with:
- Error interceptors
- Token refresh logic
- Request/response transformers

### Custom Hooks

```tsx
// lib/hooks/use-subscriptions.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api"

export function useSubscriptions() {
  return useQuery({
    queryKey: ["subscriptions"],
    queryFn: () => api.get("/subscriptions"),
  })
}

export function useCreateSubscription() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: CreateSubscriptionInput) => 
      api.post("/subscriptions", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] })
    },
  })
}
```

---

## 💳 Braintree Integration

### Payment Component

```tsx
// components/features/payments/braintree-payment.tsx
"use client"

import { useEffect, useRef, useState } from "react"
import dropin from "braintree-web-drop-in"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { toast } from "sonner"

interface BraintreePaymentProps {
  clientToken: string
  amount: number
  onSuccess: (nonce: string) => void
  onError: (error: Error) => void
}

export function BraintreePayment({
  clientToken,
  amount,
  onSuccess,
  onError,
}: BraintreePaymentProps) {
  const [dropinInstance, setDropinInstance] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current || !clientToken) return

    dropin.create({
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
      })
      .catch((error) => {
        console.error("Drop-in creation failed:", error)
        onError(error)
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
      onSuccess(nonce)
      toast.success("Payment successful!")
    } catch (error) {
      console.error("Payment failed:", error)
      onError(error as Error)
      toast.error("Payment failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="p-6">
      <div ref={containerRef} className="min-h-[400px]" />
      <Button
        onClick={handlePayment}
        disabled={loading || !dropinInstance}
        className="w-full mt-4"
        size="lg"
      >
        {loading ? "Processing..." : `Pay $${amount.toFixed(2)} CAD`}
      </Button>
    </Card>
  )
}
```

---

## ✅ Development Checklist

### Phase 1: Foundation (Week 1)
- [x] Install dependencies
- [x] Configure Tailwind with design system
- [x] Create globals.css with CSS variables
- [x] Set up utility functions
- [ ] Install shadcn/ui components
- [ ] Create base layout components
- [ ] Set up React Query providers
- [ ] Create API client utilities

### Phase 2: Authentication (Week 1-2)
- [ ] Login page
- [ ] Register page
- [ ] Forgot password flow
- [ ] Protected route wrapper
- [ ] Auth state management
- [ ] Session handling

### Phase 3: Dashboard (Week 2-3)
- [ ] Dashboard layout
- [ ] Subscription overview cards
- [ ] Payment history table
- [ ] Upcoming deliveries
- [ ] Account settings page

### Phase 4: Subscriptions (Week 3-4)
- [ ] Plan selection UI
- [ ] Variant configurator
- [ ] Add-ons selector
- [ ] Delivery address form
- [ ] Multi-step wizard
- [ ] Subscription summary

### Phase 5: Payments (Week 4-5)
- [ ] Braintree Drop-in integration
- [ ] Payment form component
- [ ] Client token fetching
- [ ] Payment confirmation
- [ ] Payment method manager
- [ ] Manual renewal UI

### Phase 6: Admin (Week 5-6)
- [ ] Admin layout
- [ ] Subscription management table
- [ ] User management
- [ ] Payment overview
- [ ] Analytics charts

### Phase 7: Polish (Week 6-7)
- [ ] Responsive design
- [ ] Loading states & skeletons
- [ ] Error boundaries
- [ ] Toast notifications
- [ ] Animations
- [ ] Accessibility audit

### Phase 8: Testing & Optimization (Week 7-8)
- [ ] Unit tests
- [ ] Integration tests
- [ ] Performance optimization
- [ ] SEO implementation
- [ ] Final QA

---

## 🚀 Getting Started

### 1. Start Development Server

```bash
npm run web:dev
```

Visit: http://localhost:3000

### 2. Install shadcn/ui Components

```bash
# Install all commonly used components
npx shadcn-ui@latest init

# Then add individual components as needed
npx shadcn-ui@latest add button card dialog form input
```

### 3. Create Your First Page

```tsx
// app/page.tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Home() {
  return (
    <main className="container mx-auto py-10">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to Pajis Kitchen</CardTitle>
          <CardDescription>
            Delicious homemade meals delivered to your door
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button>Get Started</Button>
        </CardContent>
      </Card>
    </main>
  )
}
```

---

## 📚 Resources

### Documentation
- [Next.js Docs](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com)
- [React Query](https://tanstack.com/query/latest)
- [Braintree Drop-in](https://developer.paypal.com/braintree/docs/guides/drop-in/overview)

### Design Inspiration
- [Vercel Design System](https://vercel.com/design)
- [Stripe Dashboard](https://stripe.com)
- [Linear](https://linear.app)

---

## 🎯 Best Practices

### Component Structure
- One component per file
- Use TypeScript interfaces
- Export named exports
- Add JSDoc comments

### State Management
- Server state: React Query
- Client state: Zustand
- Form state: React Hook Form
- URL state: Next.js router

### Performance
- Use `next/image` for images
- Lazy load components
- Implement pagination
- Optimize bundle size

### Accessibility
- Use semantic HTML
- Add ARIA labels
- Support keyboard navigation
- Test with screen readers

---

**Version:** 0.1.0  
**Last Updated:** October 2, 2025  
**Status:** 🚀 Ready for Development
