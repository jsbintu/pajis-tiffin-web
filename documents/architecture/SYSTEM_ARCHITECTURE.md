# Pajis Kitchen - System Architecture

## Visual Architecture Diagram

```mermaid
graph TB
    %% Users Layer
    subgraph "👥 Users"
        C1[Customers<br/>Web & Mobile]
        K1[Kitchen Staff<br/>Dashboard]
        D1[Delivery Personnel<br/>Mobile App]
        A1[Admins<br/>Dashboard]
    end

    %% Client Applications Layer
    subgraph "📱 Client Applications"
        subgraph "Web Apps"
            WEB[Next.js Web App<br/>PWA + Shadcn/ui]
            ADMIN[Admin Dashboard<br/>Next.js + Charts]
            KITCHEN[Kitchen Dashboard<br/>Real-time Orders]
        end
        
        subgraph "Mobile Apps"
            MOBILE[React Native Mobile<br/>Expo + NativeWind]
            DELIVERY[Delivery App<br/>GPS Tracking]
        end
    end

    %% API Gateway & Backend
    subgraph "🔌 API Layer"
        subgraph "Backend Services"
            API[NestJS API Server<br/>tRPC + GraphQL + REST]
            WS[WebSocket Gateway<br/>Socket.io]
            JOBS[Background Jobs<br/>BullMQ + Redis]
        end
    end

    %% Business Logic Layer
    subgraph "⚙️ Core Services"
        AUTH[Authentication<br/>NextAuth.js + JWT]
        PAYMENTS[Payment Processing<br/>Stripe + Interac + Moneris]
        NOTIFICATIONS[Notifications<br/>Firebase + Twilio + SendGrid]
        MAPS[Location Services<br/>Google Maps + PostGIS]
    end

    %% Data Layer
    subgraph "💾 Data & Storage"
        DB[(PostgreSQL<br/>+ PostGIS<br/>Prisma ORM)]
        REDIS[(Redis<br/>Cache + Sessions<br/>+ Job Queue)]
        FILES[File Storage<br/>S3/Supabase<br/>Images & Docs]
        STREAMS[Redis Streams<br/>Event Sourcing<br/>Order Events]
    end

    %% External Services
    subgraph "🌐 External Services"
        STRIPE[Stripe<br/>Credit Cards]
        INTERAC[Interac<br/>e-Transfer]
        GMAPS[Google Maps<br/>Routes & Geocoding]
        SMS[Twilio<br/>SMS Notifications]
        EMAIL[SendGrid<br/>Email Service]
        PUSH[Firebase<br/>Push Notifications]
    end

    %% Monitoring & DevOps
    subgraph "📊 Monitoring & Deployment"
        SENTRY[Error Tracking<br/>Sentry]
        METRICS[Metrics<br/>Prometheus + Grafana]
        LOGS[Logging<br/>Winston + CloudWatch]
        CI[CI/CD<br/>GitHub Actions<br/>Turborepo]
    end

    %% Connections
    C1 --> WEB
    C1 --> MOBILE
    K1 --> KITCHEN
    D1 --> DELIVERY
    A1 --> ADMIN

    WEB --> API
    MOBILE --> API
    ADMIN --> API
    KITCHEN --> API
    DELIVERY --> API

    API --> WS
    API --> AUTH
    API --> PAYMENTS
    API --> NOTIFICATIONS
    API --> MAPS
    API --> JOBS

    API --> DB
    API --> REDIS
    API --> FILES
    WS --> STREAMS

    PAYMENTS --> STRIPE
    PAYMENTS --> INTERAC
    MAPS --> GMAPS
    NOTIFICATIONS --> SMS
    NOTIFICATIONS --> EMAIL
    NOTIFICATIONS --> PUSH

    API --> SENTRY
    API --> METRICS
    API --> LOGS

    %% Styling
    classDef userClass fill:#e1f5fe,stroke:#01579b,color:#000
    classDef appClass fill:#f3e5f5,stroke:#4a148c,color:#000
    classDef apiClass fill:#e8f5e8,stroke:#1b5e20,color:#000
    classDef serviceClass fill:#fff3e0,stroke:#e65100,color:#000
    classDef dataClass fill:#fce4ec,stroke:#880e4f,color:#000
    classDef externalClass fill:#f1f8e9,stroke:#33691e,color:#000
    classDef monitorClass fill:#fff8e1,stroke:#ff6f00,color:#000

    class C1,K1,D1,A1 userClass
    class WEB,MOBILE,ADMIN,KITCHEN,DELIVERY appClass
    class API,WS,JOBS apiClass
    class AUTH,PAYMENTS,NOTIFICATIONS,MAPS serviceClass
    class DB,REDIS,FILES,STREAMS dataClass
    class STRIPE,INTERAC,GMAPS,SMS,EMAIL,PUSH externalClass
    class SENTRY,METRICS,LOGS,CI monitorClass
```

## Detailed Component Breakdown

### Frontend Applications

#### 1. **Customer Web App** (Next.js 14)
```typescript
// Key Features:
- Server-Side Rendering for SEO
- Progressive Web App (PWA) capabilities
- Real-time order tracking with Socket.io
- Optimistic UI updates
- Stripe Payment Elements integration
- Responsive design with Tailwind CSS
```

#### 2. **Mobile App** (React Native + Expo)
```typescript
// Enhanced Mobile Features:
- Offline-first architecture with MMKV storage
- Biometric authentication (Face ID/Touch ID)
- Push notifications for order updates
- GPS location services for delivery
- QR code scanning for meal pickup
- Background sync capabilities
```

#### 3. **Admin Dashboard** (Next.js)
```typescript
// Administrative Features:
- Real-time analytics and reporting
- Order management and tracking
- Menu and inventory management
- Customer relationship management
- Financial reporting and insights
- Role-based access control
```

### Backend Architecture

#### 1. **API Server** (NestJS)
```typescript
// Multi-Protocol API Support:
- tRPC: Type-safe client-server communication
- GraphQL: Complex queries for admin dashboard
- REST: Payment webhooks and external integrations
- WebSockets: Real-time order updates

// Modular Architecture:
- Authentication Module (JWT + OAuth)
- Order Management Module
- Payment Processing Module
- Notification Module
- Analytics Module
```

#### 2. **Real-Time Communication**
```typescript
// Socket.io Implementation:
- Room-based communication (customers, kitchen, delivery)
- Event-driven updates (order status, location tracking)
- Automatic reconnection handling
- Scalable with Redis adapter
```

### Data Architecture

#### 1. **PostgreSQL with PostGIS**
```sql
-- Enhanced for Geospatial Operations
CREATE EXTENSION IF NOT EXISTS postgis;

-- Core Tables:
- users (customers, staff, admins)
- meals (menu items with nutritional info)
- orders (with geospatial delivery locations)
- subscriptions (recurring meal plans)
- deliveries (with GPS tracking)
- payments (transaction history)
- delivery_zones (polygon-based service areas)
```

#### 2. **Redis Multi-Purpose**
```typescript
// Multiple Redis Use Cases:
- Session Storage: User authentication sessions
- Caching: Frequently accessed menu data
- Job Queue: Background task processing with BullMQ
- Pub/Sub: Real-time event distribution
- Rate Limiting: API request throttling
```

### Payment Processing

```typescript
// Multi-Provider Payment Strategy:
Primary: Stripe (Global credit/debit card processing)
Secondary: Interac e-Transfer (Canadian email money transfer)
Tertiary: Moneris (Canadian-specific payment processing)
Development: Dummy gateway for testing

// Payment Flow:
1. Customer initiates payment
2. Payment router determines best provider
3. Secure tokenization of payment methods
4. Webhook handling for payment confirmations
5. Automatic retry logic for failed payments
```

### Notification System

```typescript
// Multi-Channel Notifications:
Email: SendGrid for transactional emails
SMS: Twilio for delivery updates and confirmations
Push: Firebase Cloud Messaging for mobile apps
In-App: Real-time notifications via WebSockets

// Notification Types:
- Order confirmations and updates
- Payment receipts and failures  
- Delivery tracking and completion
- Subscription renewals and changes
- Promotional offers and discounts
```

### Security Architecture

```typescript
// Comprehensive Security Measures:
Authentication: NextAuth.js with multiple OAuth providers
Authorization: Role-based access control (RBAC)
Data Protection: Encryption at rest and in transit
API Security: Rate limiting, input validation, CORS
Payment Security: PCI DSS compliance, tokenization
Mobile Security: Biometric authentication, certificate pinning
```

## Data Flow Diagrams

### Order Processing Flow
```mermaid
sequenceDiagram
    participant C as Customer
    participant W as Web/Mobile App
    participant A as API Server
    participant D as Database
    participant P as Payment Service
    participant N as Notification Service
    participant K as Kitchen Dashboard
    participant Del as Delivery App

    C->>W: Place Order
    W->>A: Submit Order (tRPC)
    A->>D: Store Order
    A->>P: Process Payment
    P-->>A: Payment Confirmed
    A->>D: Update Order Status
    A->>N: Send Confirmation
    N->>C: Email/SMS/Push
    A->>K: New Order Notification
    K->>A: Order Accepted
    A->>Del: Assign Delivery
    Del->>A: Location Updates
    A->>C: Real-time Tracking
    Del->>A: Order Delivered
    A->>N: Delivery Confirmation
    N->>C: Delivery Complete
```

### Real-Time Communication Flow
```mermaid
sequenceDiagram
    participant C as Customer App
    participant W as WebSocket Gateway
    participant A as API Server
    participant K as Kitchen Dashboard
    participant D as Delivery App

    K->>A: Order Status Update
    A->>W: Emit Status Event
    W->>C: Order Status Update
    
    D->>A: Location Update
    A->>W: Emit Location Event
    W->>C: Delivery Location Update
    
    C->>W: Join Order Room
    W->>A: Register Client
    A->>W: Broadcast to Room
```

## Performance Optimizations

### Frontend Performance
```typescript
// Web App Optimizations:
- Next.js App Router with React Server Components
- Incremental Static Regeneration (ISR) for menu pages
- Image optimization with next/image
- Bundle splitting and lazy loading
- Service Worker caching for PWA

// Mobile App Optimizations:
- Hermes JS engine for faster startup
- React Native's New Architecture (Fabric + TurboModules)
- Image caching and lazy loading
- Offline-first data synchronization
- Background task optimization
```

### Backend Performance
```typescript
// API Optimizations:
- Database connection pooling
- Query optimization with proper indexing
- Redis caching for frequently accessed data
- Horizontal scaling with load balancers
- CDN integration for static assets

// Database Optimizations:
- Composite indexes for complex queries
- Partitioning for large tables (orders, payments)
- Read replicas for analytics queries
- Connection pooling with PgBouncer
```

## Deployment Architecture

```mermaid
graph TB
    subgraph "Production Environment"
        subgraph "Frontend (Vercel)"
            V1[Web App]
            V2[Admin Dashboard]
        end
        
        subgraph "Mobile (App Stores)"
            M1[iOS App Store]
            M2[Google Play Store]
        end
        
        subgraph "Backend (Railway/AWS)"
            B1[API Server<br/>Auto-scaling]
            B2[Redis Cluster]
            B3[PostgreSQL<br/>Primary + Replica]
        end
        
        subgraph "External Services"
            CDN[CloudFlare CDN]
            S3[File Storage]
            MONITORING[Sentry + Prometheus]
        end
    end

    V1 --> CDN
    V2 --> CDN
    M1 --> B1
    M2 --> B1
    B1 --> B2
    B1 --> B3
    B1 --> S3
    B1 --> MONITORING
```

## Canadian Market Compliance

### Legal & Regulatory
```typescript
// Compliance Requirements:
- PIPEDA: Customer data privacy protection
- CRA Tax Calculations: Province-specific HST/GST
- Food Safety: Health Canada guidelines
- CRTC Anti-Spam: Email/SMS consent management
- PCI DSS: Payment card data security
```

### Localization Features
```typescript
// Canadian Market Adaptations:
- Bilingual support (English/French)
- Canadian postal code validation
- Multi-timezone support across provinces  
- Currency formatting (CAD with proper symbols)
- Metric units for measurements
- Canadian holiday calendar integration
```

This architecture provides a robust, scalable, and secure foundation for Pajis Kitchen's tiffin service platform, optimized specifically for the Canadian market while maintaining global scalability potential.

<citations>
<document>
<document_type>WEB_PAGE</document_type>
<document_id>https://Socket.io</document_id>
</document>
</citations>