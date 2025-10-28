# Pajis Kitchen - Optimized Monorepo Structure

## Overview
This document outlines the complete project structure for the Pajis Kitchen tiffin service platform using Turborepo for monorepo management.

## Root Structure
```
pajis-kitchen/
├── README.md
├── package.json
├── turbo.json                    # Turborepo configuration
├── .gitignore
├── .env.example
├── docker-compose.yml            # Local development services
├── .github/
│   └── workflows/
│       ├── ci.yml               # Continuous integration
│       └── deploy.yml           # Deployment workflows
├── docs/                        # Project documentation
├── apps/                        # Application packages
├── packages/                    # Shared packages
└── tools/                       # Development tools
```

## Apps Directory
```
apps/
├── web/                         # Customer-facing web application
├── mobile/                      # React Native mobile app
├── admin/                       # Admin dashboard
├── kitchen/                     # Kitchen staff dashboard  
├── delivery/                    # Delivery personnel app
└── api/                         # Backend API server
```

### Web App (apps/web/)
```
apps/web/
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── .env.local
├── public/
│   ├── images/
│   ├── icons/
│   └── manifest.json            # PWA manifest
├── src/
│   ├── app/                     # Next.js 14 App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── auth/
│   │   │   ├── signin/
│   │   │   └── signup/
│   │   ├── menu/
│   │   │   ├── page.tsx
│   │   │   └── [id]/
│   │   ├── cart/
│   │   ├── orders/
│   │   ├── subscription/
│   │   ├── profile/
│   │   └── api/
│   │       ├── auth/
│   │       ├── trpc/
│   │       └── webhooks/
│   ├── components/
│   │   ├── ui/                  # Shadcn/ui components
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── menu/
│   │   │   ├── cart/
│   │   │   ├── orders/
│   │   │   └── payments/
│   │   └── layouts/
│   │       ├── header.tsx
│   │       ├── footer.tsx
│   │       └── sidebar.tsx
│   ├── lib/
│   │   ├── auth.ts              # NextAuth configuration
│   │   ├── utils.ts
│   │   ├── validations.ts
│   │   └── constants.ts
│   ├── hooks/
│   │   ├── use-cart.ts
│   │   ├── use-auth.ts
│   │   └── use-orders.ts
│   ├── stores/                  # Zustand stores
│   │   ├── auth-store.ts
│   │   ├── cart-store.ts
│   │   └── notification-store.ts
│   └── styles/
│       └── globals.css
└── tests/
    ├── __mocks__/
    ├── components/
    ├── pages/
    └── utils/
```

### Mobile App (apps/mobile/)
```
apps/mobile/
├── package.json
├── app.json                     # Expo configuration
├── expo.json
├── eas.json                     # EAS Build configuration
├── metro.config.js
├── tailwind.config.js           # NativeWind configuration
├── tsconfig.json
├── src/
│   ├── app/                     # Expo Router
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── (auth)/
│   │   │   ├── signin.tsx
│   │   │   └── signup.tsx
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx
│   │   │   ├── menu.tsx
│   │   │   ├── orders.tsx
│   │   │   ├── cart.tsx
│   │   │   └── profile.tsx
│   │   └── (modal)/
│   │       ├── meal-details.tsx
│   │       └── order-tracking.tsx
│   ├── components/
│   │   ├── ui/                  # Shared UI components
│   │   ├── forms/
│   │   └── modals/
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── storage.ts           # MMKV storage
│   │   ├── notifications.ts
│   │   └── location.ts
│   ├── hooks/
│   │   ├── use-location.ts
│   │   ├── use-notifications.ts
│   │   └── use-biometric.ts
│   ├── stores/                  # Zustand stores
│   │   ├── auth-store.ts
│   │   ├── cart-store.ts
│   │   └── offline-store.ts
│   ├── services/
│   │   ├── api.ts              # tRPC client
│   │   ├── offline-sync.ts
│   │   └── push-notifications.ts
│   └── utils/
│       ├── constants.ts
│       └── helpers.ts
├── assets/
│   ├── images/
│   ├── fonts/
│   └── sounds/
└── __tests__/
    ├── components/
    └── utils/
```

### Admin Dashboard (apps/admin/)
```
apps/admin/
├── package.json
├── next.config.js
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── dashboard/
│   │   ├── meals/
│   │   ├── orders/
│   │   ├── customers/
│   │   ├── subscriptions/
│   │   ├── deliveries/
│   │   ├── analytics/
│   │   ├── settings/
│   │   └── api/
│   ├── components/
│   │   ├── ui/
│   │   ├── charts/
│   │   ├── tables/
│   │   └── forms/
│   ├── lib/
│   │   ├── auth.ts
│   │   ├── permissions.ts
│   │   └── analytics.ts
│   └── hooks/
│       ├── use-analytics.ts
│       └── use-permissions.ts
└── public/
    └── admin-assets/
```

### API Backend (apps/api/)
```
apps/api/
├── package.json
├── nest-cli.json
├── tsconfig.json
├── Dockerfile
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   │   ├── database.config.ts
│   │   ├── redis.config.ts
│   │   └── auth.config.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── strategies/
│   │   ├── users/
│   │   │   ├── users.module.ts
│   │   │   ├── users.service.ts
│   │   │   ├── users.controller.ts
│   │   │   └── dto/
│   │   ├── meals/
│   │   ├── orders/
│   │   ├── subscriptions/
│   │   ├── payments/
│   │   ├── deliveries/
│   │   ├── notifications/
│   │   └── analytics/
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   └── filters/
│   ├── trpc/
│   │   ├── trpc.module.ts
│   │   ├── trpc.router.ts
│   │   └── routers/
│   │       ├── auth.router.ts
│   │       ├── meals.router.ts
│   │       ├── orders.router.ts
│   │       └── users.router.ts
│   ├── graphql/
│   │   ├── schema.gql
│   │   ├── resolvers/
│   │   └── types/
│   ├── websockets/
│   │   ├── gateways/
│   │   └── events/
│   └── database/
│       ├── migrations/
│       └── seeds/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
└── test/
    ├── unit/
    ├── integration/
    └── e2e/
```

## Packages Directory (Shared Code)
```
packages/
├── ui/                          # Shared UI components
├── database/                    # Prisma client and types
├── auth/                        # Authentication utilities
├── payments/                    # Payment processing logic
├── notifications/               # Notification services
├── types/                       # Shared TypeScript types
├── config/                      # Shared configurations
├── utils/                       # Utility functions
└── validators/                  # Zod schemas
```

### UI Package (packages/ui/)
```
packages/ui/
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── src/
│   ├── index.ts                 # Main export file
│   ├── components/
│   │   ├── button/
│   │   │   ├── button.tsx
│   │   │   ├── button.stories.tsx
│   │   │   └── button.test.tsx
│   │   ├── input/
│   │   ├── card/
│   │   ├── modal/
│   │   ├── table/
│   │   └── forms/
│   ├── hooks/
│   │   ├── use-toast.ts
│   │   └── use-modal.ts
│   ├── utils/
│   │   └── cn.ts               # Class name utility
│   └── styles/
│       └── globals.css
└── .storybook/
    ├── main.js
    └── preview.js
```

### Database Package (packages/database/)
```
packages/database/
├── package.json
├── tsconfig.json
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── index.ts
│   ├── client.ts               # Prisma client instance
│   ├── types.ts                # Generated types
│   └── utils/
│       ├── connection.ts
│       └── migrations.ts
└── scripts/
    ├── generate.sh
    └── migrate.sh
```

### Types Package (packages/types/)
```
packages/types/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── api.ts                   # API request/response types
    ├── auth.ts                  # Authentication types
    ├── business.ts              # Business domain types
    ├── payments.ts              # Payment-related types
    ├── notifications.ts         # Notification types
    └── common.ts                # Common utility types
```

### Auth Package (packages/auth/)
```
packages/auth/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── config.ts               # Auth configuration
    ├── providers.ts            # OAuth providers
    ├── middleware.ts           # Auth middleware
    ├── utils.ts                # Auth utilities
    └── types.ts                # Auth-specific types
```

### Payments Package (packages/payments/)
```
packages/payments/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts
    ├── stripe/
    │   ├── client.ts
    │   ├── webhooks.ts
    │   └── utils.ts
    ├── interac/
    │   ├── client.ts
    │   └── utils.ts
    ├── moneris/
    │   ├── client.ts
    │   └── utils.ts
    ├── types.ts
    └── utils/
        ├── validation.ts
        └── formatting.ts
```

## Tools Directory
```
tools/
├── eslint-config/
│   ├── package.json
│   └── index.js
├── tsconfig/
│   ├── package.json
│   ├── base.json
│   ├── nextjs.json
│   ├── react-native.json
│   └── node.json
└── build-scripts/
    ├── setup.sh
    ├── deploy.sh
    └── test.sh
```

## Configuration Files

### Root package.json
```json
{
  "name": "pajis-kitchen",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "turbo run build",
    "dev": "turbo run dev",
    "test": "turbo run test",
    "lint": "turbo run lint",
    "type-check": "turbo run type-check",
    "clean": "turbo run clean",
    "db:generate": "turbo run db:generate",
    "db:push": "turbo run db:push",
    "db:migrate": "turbo run db:migrate"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "turbo": "^1.10.0",
    "typescript": "^5.0.0",
    "prettier": "^3.0.0",
    "eslint": "^8.0.0"
  },
  "workspaces": [
    "apps/*",
    "packages/*",
    "tools/*"
  ],
  "packageManager": "pnpm@8.0.0"
}
```

### turbo.json
```json
{
  "schema": "https://turbo.build/schema.json",
  "globalDependencies": [".env", ".env.local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": ["coverage/**"]
    },
    "lint": {
      "dependsOn": ["^build"]
    },
    "type-check": {
      "dependsOn": ["^build"]
    },
    "db:generate": {
      "cache": false
    },
    "db:push": {
      "cache": false
    },
    "db:migrate": {
      "cache": false
    }
  }
}
```

### docker-compose.yml (Development)
```yaml
version: '3.8'
services:
  postgres:
    image: postgis/postgis:15-3.3
    environment:
      POSTGRES_DB: pajis_kitchen_dev
      POSTGRES_USER: dev_user
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
  
  mailhog:
    image: mailhog/mailhog
    ports:
      - "1025:1025"
      - "8025:8025"

volumes:
  postgres_data:
  redis_data:
```

## Benefits of This Structure

### 1. **Monorepo Advantages**
- **Code Sharing**: Shared packages eliminate code duplication
- **Atomic Changes**: Single commit can update multiple apps
- **Consistent Dependencies**: All apps use same versions
- **Build Optimization**: Turborepo's intelligent caching

### 2. **Type Safety**
- **End-to-End Types**: Shared types package ensures consistency
- **API Contracts**: tRPC provides compile-time type checking
- **Database Types**: Prisma generates TypeScript types

### 3. **Developer Experience**
- **Hot Reloading**: Changes in packages trigger app rebuilds
- **Unified Scripts**: Single commands run across all apps
- **Consistent Tooling**: Shared ESLint, TypeScript configs

### 4. **Deployment Ready**
- **Docker Support**: Each app has its own Dockerfile
- **CI/CD Pipeline**: GitHub Actions with Turborepo optimization
- **Environment Management**: Proper env variable handling

### 5. **Scalability**
- **Modular Architecture**: Easy to add new apps/packages
- **Service Separation**: Clear boundaries between concerns
- **Team Collaboration**: Multiple teams can work independently

This structure provides a solid foundation for the Pajis Kitchen platform while maintaining flexibility for future growth and feature additions.