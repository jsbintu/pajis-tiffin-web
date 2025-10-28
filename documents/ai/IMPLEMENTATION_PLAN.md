# Pajis Kitchen - Comprehensive Implementation Plan

## Executive Summary

This implementation plan outlines the step-by-step development of Pajis Kitchen's tiffin service platform across 4 phases over 16-20 weeks. Each phase delivers working features while building toward the complete vision of a modern, scalable meal delivery platform optimized for the Canadian market.

## Phase Structure Overview

```mermaid
gantt
    title Pajis Kitchen Implementation Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation
    Setup & Core Features    :p1, 2024-01-01, 4w
    section Phase 2: Core Business
    Orders & Payments        :p2, after p1, 6w
    section Phase 3: Advanced Features  
    Real-time & Mobile       :p3, after p2, 4w
    section Phase 4: Scale & Launch
    Performance & Deployment :p4, after p3, 4w
```

---

## 🏗️ Phase 1: Foundation & Infrastructure (Weeks 1-4)

### Week 1: Project Setup & Monorepo Configuration

#### Day 1-2: Environment Setup
```bash
# Initialize Turborepo monorepo
npx create-turbo@latest pajis-kitchen --package-manager pnpm
cd pajis-kitchen

# Setup development environment
docker-compose up -d  # PostgreSQL + Redis + MailHog
pnpm install
```

#### Day 3-4: Core Package Development
```typescript
// packages/database/prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [postgis]
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  name         String?
  phone        String?
  role         Role     @default(CUSTOMER)
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  // Relations
  orders       Order[]
  subscriptions Subscription[]
  addresses    Address[]
  
  @@map("users")
}

model Meal {
  id           String   @id @default(cuid())
  name         String
  description  String?
  price        Decimal  @db.Decimal(10,2)
  category     MealCategory
  isAvailable  Boolean  @default(true)
  prepTimeMin  Int      @default(30)
  nutritionInfo Json?   // Calories, protein, etc.
  allergens    String[] // Array of allergens
  imageUrl     String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  // Relations
  orderItems   OrderItem[]
  
  @@map("meals")
}

enum Role {
  CUSTOMER
  KITCHEN_STAFF
  DELIVERY
  ADMIN
}

enum MealCategory {
  VEGETARIAN
  VEGAN
  NON_VEGETARIAN
  GLUTEN_FREE
  DIABETIC_FRIENDLY
}
```

#### Day 5-7: Basic Web App Setup
```typescript
// apps/web/src/app/layout.tsx - Next.js 14 App Router
import { Inter } from 'next/font/google'
import { Providers } from './providers'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
```

**Week 1 Deliverables:**
- ✅ Monorepo structure with Turborepo
- ✅ Database schema with core entities
- ✅ Shared packages (UI, types, database)
- ✅ Basic Next.js web app with authentication
- ✅ Docker development environment

### Week 2: Authentication & User Management

#### API Backend Setup (NestJS)
```typescript
// apps/api/src/modules/auth/auth.service.ts
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        password: hashedPassword,
      },
    });

    const tokens = await this.generateTokens(user.id);
    return { user, ...tokens };
  }

  private async generateTokens(userId: string) {
    const payload = { sub: userId };
    return {
      accessToken: await this.jwtService.signAsync(payload, { expiresIn: '15m' }),
      refreshToken: await this.jwtService.signAsync(payload, { expiresIn: '7d' }),
    };
  }
}
```

#### Frontend Authentication (NextAuth.js)
```typescript
// apps/web/src/lib/auth.ts
import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'

export const { auth, signIn, signOut } = NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      async authorize(credentials) {
        // Verify credentials with backend API
        const response = await fetch(`${process.env.API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        });

        if (response.ok) {
          return await response.json();
        }
        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
      }
      return token;
    },
  },
})
```

**Week 2 Deliverables:**
- ✅ Complete authentication system (JWT + OAuth)
- ✅ User registration and login flows
- ✅ Protected routes and middleware
- ✅ Session management
- ✅ Basic user profile management

### Week 3: Menu Management & Core UI

#### Menu Management System
```typescript
// apps/api/src/modules/meals/meals.service.ts
@Injectable()
export class MealsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters?: MealFiltersDto): Promise<Meal[]> {
    return this.prisma.meal.findMany({
      where: {
        isAvailable: true,
        ...(filters?.category && { category: filters.category }),
        ...(filters?.maxPrice && { price: { lte: filters.maxPrice } }),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateMealDto): Promise<Meal> {
    return this.prisma.meal.create({
      data: {
        name: dto.name,
        description: dto.description,
        price: new Decimal(dto.price),
        category: dto.category,
        prepTimeMin: dto.prepTimeMin,
        allergens: dto.allergens,
        nutritionInfo: dto.nutritionInfo,
      },
    });
  }
}
```

#### Frontend Menu Components
```typescript
// apps/web/src/components/features/menu/meal-card.tsx
interface MealCardProps {
  meal: Meal;
  onAddToCart: (mealId: string) => void;
}

export function MealCard({ meal, onAddToCart }: MealCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-48">
        <Image
          src={meal.imageUrl || '/placeholder-meal.jpg'}
          alt={meal.name}
          fill
          className="object-cover"
        />
        {!meal.isAvailable && (
          <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center">
            <span className="text-white font-medium">Out of Stock</span>
          </div>
        )}
      </div>
      
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-lg">{meal.name}</h3>
          <Badge variant={getCategoryVariant(meal.category)}>
            {meal.category}
          </Badge>
        </div>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {meal.description}
        </p>
        
        <div className="flex items-center justify-between">
          <div>
            <span className="text-2xl font-bold text-green-600">
              ${meal.price.toFixed(2)} CAD
            </span>
            <p className="text-xs text-gray-500">~{meal.prepTimeMin} mins</p>
          </div>
          
          <Button 
            onClick={() => onAddToCart(meal.id)}
            disabled={!meal.isAvailable}
            className="bg-orange-500 hover:bg-orange-600"
          >
            Add to Cart
          </Button>
        </div>
        
        {meal.allergens && meal.allergens.length > 0 && (
          <div className="mt-3 pt-3 border-t">
            <p className="text-xs text-gray-500">
              Contains: {meal.allergens.join(', ')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

**Week 3 Deliverables:**
- ✅ Complete menu management system
- ✅ Meal catalog with categories and filters
- ✅ Responsive UI components with Shadcn/ui
- ✅ Image upload and optimization
- ✅ Nutritional information display

### Week 4: Shopping Cart & Basic Order Flow

#### Shopping Cart Implementation
```typescript
// apps/web/src/stores/cart-store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface CartItem {
  mealId: string;
  meal: Meal;
  quantity: number;
  specialInstructions?: string;
}

interface CartStore {
  items: CartItem[];
  total: number;
  addItem: (meal: Meal, quantity?: number) => void;
  removeItem: (mealId: string) => void;
  updateQuantity: (mealId: string, quantity: number) => void;
  clearCart: () => void;
  calculateTotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      total: 0,
      
      addItem: (meal, quantity = 1) => {
        const items = get().items;
        const existingItem = items.find(item => item.mealId === meal.id);
        
        if (existingItem) {
          set({
            items: items.map(item =>
              item.mealId === meal.id
                ? { ...item, quantity: item.quantity + quantity }
                : item
            ),
          });
        } else {
          set({
            items: [...items, { mealId: meal.id, meal, quantity }],
          });
        }
        
        set({ total: get().calculateTotal() });
      },
      
      removeItem: (mealId) => {
        set({
          items: get().items.filter(item => item.mealId !== mealId),
        });
        set({ total: get().calculateTotal() });
      },
      
      updateQuantity: (mealId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(mealId);
          return;
        }
        
        set({
          items: get().items.map(item =>
            item.mealId === mealId ? { ...item, quantity } : item
          ),
        });
        set({ total: get().calculateTotal() });
      },
      
      clearCart: () => set({ items: [], total: 0 }),
      
      calculateTotal: () => {
        return get().items.reduce(
          (total, item) => total + (item.meal.price * item.quantity),
          0
        );
      },
    }),
    { name: 'cart-storage' }
  )
);
```

**Week 4 Deliverables:**
- ✅ Shopping cart functionality with persistence
- ✅ Cart management (add, remove, update quantities)
- ✅ Order summary and checkout flow
- ✅ Basic order creation
- ✅ Email confirmations

**Phase 1 Complete! 🎉**
- Functional web application with authentication
- Menu browsing and shopping cart
- Basic order placement
- Development environment fully configured

**Recent Enhancements Added:**
- ✅ Scheduled plan variant changes (API + UI)
- ✅ Cutoff window enforcement for immediate changes
- ✅ Enhanced email templates with professional branding
- ✅ Health check endpoints for monitoring
- ✅ Complete renewal flow with dunning management
- ✅ Admin interfaces for subscription management
- ✅ Invoice generation and email delivery
- ✅ Audit logging for all subscription changes

---

## 💳 Phase 2: Core Business Logic (Weeks 5-10)

### Week 5-6: Payment Integration

#### Stripe Integration
```typescript
// packages/payments/src/stripe/client.ts
import Stripe from 'stripe';

export class StripePaymentService {
  private stripe: Stripe;

  constructor(secretKey: string) {
    this.stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16',
    });
  }

  async createPaymentIntent(amount: number, currency = 'cad'): Promise<Stripe.PaymentIntent> {
    return await this.stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      automatic_payment_methods: {
        enabled: true,
      },
    });
  }

  async createCustomer(email: string, name: string): Promise<Stripe.Customer> {
    return await this.stripe.customers.create({
      email,
      name,
    });
  }

  async handleWebhook(body: string, signature: string): Promise<Stripe.Event> {
    return this.stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  }
}
```

#### Interac e-Transfer Integration
```typescript
// packages/payments/src/interac/client.ts
export class InteracETransferService {
  async initiateTransfer(
    amount: number,
    customerEmail: string,
    orderRef: string
  ): Promise<InteracTransferResponse> {
    // Integration with Interac e-Transfer API
    // This is a simplified example - actual implementation depends on provider
    const transferData = {
      amount,
      recipient: customerEmail,
      message: `Payment for Order #${orderRef} - Pajis Kitchen`,
      securityQuestion: 'What is your favorite tiffin service?',
      securityAnswer: 'pajis',
    };

    // Send transfer request to Interac API
    const response = await fetch(process.env.INTERAC_API_URL!, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.INTERAC_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(transferData),
    });

    return await response.json();
  }
}
```

#### Payment Processing Service
```typescript
// apps/api/src/modules/payments/payments.service.ts
@Injectable()
export class PaymentsService {
  constructor(
    private stripeService: StripePaymentService,
    private interacService: InteracETransferService,
    private prisma: PrismaService,
  ) {}

  async processPayment(
    orderId: string,
    paymentMethod: PaymentMethodType,
    amount: number
  ): Promise<PaymentResult> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { user: true },
    });

    if (!order) throw new NotFoundException('Order not found');

    try {
      let paymentResult: PaymentResult;

      switch (paymentMethod) {
        case 'STRIPE':
          paymentResult = await this.processStripePayment(order, amount);
          break;
        case 'INTERAC':
          paymentResult = await this.processInteracPayment(order, amount);
          break;
        default:
          throw new BadRequestException('Unsupported payment method');
      }

      // Store payment record
      await this.prisma.payment.create({
        data: {
          orderId: order.id,
          amount: new Decimal(amount),
          paymentMethod,
          status: paymentResult.status,
          externalId: paymentResult.externalId,
          metadata: paymentResult.metadata,
        },
      });

      return paymentResult;
    } catch (error) {
      // Log error and handle payment failure
      console.error('Payment processing error:', error);
      throw new BadRequestException('Payment processing failed');
    }
  }
}
```

### Week 7-8: Subscription System (Plans, Serving Sizes, Add-ons)

#### Data Model (Prisma sketch)
```prisma
// packages/database/prisma/schema.prisma (partial)

enum PlanDuration { WEEKLY MONTHLY }
enum FamilySize { SINGLE COUPLE FAMILY }
enum ServingSize { REGULAR LARGE }

enum AddonUnit { PER_MEAL PER_DELIVERY_DAY PER_WEEK }

model SubscriptionPlan {
  id              String   @id @default(cuid())
  code            String   @unique
  duration        PlanDuration
  baseInclusions  Json     // { rotis, riceGrams, mainsTotalOz, raitaOz }
  raitaIncluded   Boolean  @default(true)
  variants        PlanVariant[]
  createdAt       DateTime @default(now())
}

model PlanVariant {
  id              String   @id @default(cuid())
  plan            SubscriptionPlan @relation(fields: [planId], references: [id])
  planId          String
  family          FamilySize
  serving         ServingSize
  daysPerWeek     Int      @default(5)
  saturdayAvailable Boolean @default(true)
  basePriceCad    Decimal  @db.Decimal(10,2)
  addons          PlanAddon[]
  subscriptions   Subscription[]
  @@unique([planId, family, serving, daysPerWeek])
}

model AddonType {
  id              String   @id @default(cuid())
  key             String   @unique
  description     String?
  unit            AddonUnit
  defaultPriceCad Decimal  @db.Decimal(10,2)
}

model PlanAddon {
  id            String   @id @default(cuid())
  variant       PlanVariant @relation(fields: [variantId], references: [id])
  variantId     String
  addonType     AddonType   @relation(fields: [addonTypeId], references: [id])
  addonTypeId   String
  priceCad      Decimal     @db.Decimal(10,2)
  @@unique([variantId, addonTypeId])
}

model SubscriptionAddon {
  id              String   @id @default(cuid())
  subscription    Subscription @relation(fields: [subscriptionId], references: [id])
  subscriptionId  String
  addonType       AddonType @relation(fields: [addonTypeId], references: [id])
  addonTypeId     String
  quantity        Int       @default(1)
}
```

#### Service APIs
```typescript
// apps/api/src/modules/subscriptions/subscriptions.service.ts
@Injectable()
export class SubscriptionsService {
  constructor(private prisma: PrismaService, private queueService: QueueService) {}

  async createSubscription(dto: CreateSubscriptionDto): Promise<Subscription> {
    // dto: { userId, planVariantId, startDate, address, addons: [{ addonTypeId, quantity }] }
    const subscription = await this.prisma.subscription.create({
      data: {
        userId: dto.userId,
        planVariantId: dto.planVariantId,
        startDate: dto.startDate,
        deliveryAddress: { create: dto.address },
        addons: {
          create: dto.addons?.map((a) => ({ addonTypeId: a.addonTypeId, quantity: a.quantity ?? 1 })) ?? [],
        },
      },
      include: { deliveryAddress: true, addons: true, planVariant: { include: { plan: true } } },
    });

    await this.scheduleRecurringOrders(subscription);
    return subscription;
  }

  private async scheduleRecurringOrders(subscription: Subscription) {
    const jobs = this.generateRecurringJobs(subscription);
    for (const job of jobs) {
      await this.queueService.add('create-recurring-order', job, { delay: job.delay, removeOnComplete: true });
    }
  }

  async pauseSubscription(id: string, pauseDays: number) {
    const subscription = await this.prisma.subscription.update({
      where: { id },
      data: { isPaused: true, pausedUntil: new Date(Date.now() + pauseDays * 86400000) },
    });
    await this.cancelPendingOrders(id, pauseDays);
    return subscription;
  }
}
```

#### UX Requirements
- Plan selection: Weekly or Monthly
- Household size: Single, Couple, Family
- Serving size: Regular or Large (show serving definition and price delta)
- Diet: Veg or Non‑Veg (Non‑Veg typically carries a small premium)
- Days per week: default 5, option to include Saturday (addon)
- Add-ons: sweet dish (per delivery day), extra rice (per meal), extra rotis (per meal)
- Price box shows base price + selected add-ons with tax estimation
- Raita is included by default on every meal

#### Pricing & Proration
- Upgrade/downgrade mid-cycle → prorate remaining value
- Saturday add-on adjusts weekly price (recurring)
- Add-ons billed with base plan; quantities editable per subscription
- All pricing is province-aware for HST/GST

### Week 9-10: Order Management & Kitchen Workflow

#### Order Status Management
```typescript
// Order state machine implementation
export class OrderStateMachine {
  private transitions: Record<OrderStatus, OrderStatus[]> = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['PREPARING', 'CANCELLED'],
    PREPARING: ['READY', 'CANCELLED'],
    READY: ['OUT_FOR_DELIVERY'],
    OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
    DELIVERED: [],
    CANCELLED: [],
    FAILED: ['PREPARING'], // Allow retry
  };

  canTransition(from: OrderStatus, to: OrderStatus): boolean {
    return this.transitions[from]?.includes(to) || false;
  }

  async updateOrderStatus(
    orderId: string,
    newStatus: OrderStatus,
    metadata?: any
  ): Promise<Order> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new NotFoundException('Order not found');

    if (!this.canTransition(order.status, newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${newStatus}`
      );
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
        statusUpdatedAt: new Date(),
        ...(metadata && { metadata }),
      },
    });

    // Emit real-time event
    this.eventEmitter.emit('order.status.updated', {
      orderId,
      status: newStatus,
      timestamp: new Date(),
    });

    return updatedOrder;
  }
}
```

**Phase 2 Complete! 🎉**
- Complete payment processing (Stripe + Interac)
- Subscription management system
- Order lifecycle management
- Kitchen workflow optimization

---

## 📱 Phase 3: Real-Time Features & Mobile (Weeks 11-14)

### Week 11-12: Real-Time Communication

#### Socket.io Implementation
```typescript
// apps/api/src/websockets/order-gateway.ts
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL,
    credentials: true,
  },
})
export class OrderGateway {
  @WebSocketServer()
  server: Server;

  constructor(private jwtService: JwtService) {}

  @SubscribeMessage('joinOrderRoom')
  async handleJoinOrderRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { orderId: string; userRole: string }
  ) {
    // Verify user has access to this order
    const isAuthorized = await this.verifyOrderAccess(
      client.handshake.auth.token,
      data.orderId,
      data.userRole
    );

    if (isAuthorized) {
      client.join(`order_${data.orderId}`);
      client.emit('joinedOrderRoom', { orderId: data.orderId });
    }
  }

  @SubscribeMessage('orderStatusUpdate')
  async handleOrderStatusUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { orderId: string; status: OrderStatus; metadata?: any }
  ) {
    // Update order status in database
    const updatedOrder = await this.orderService.updateStatus(
      data.orderId,
      data.status,
      data.metadata
    );

    // Broadcast to all clients in the order room
    this.server.to(`order_${data.orderId}`).emit('orderStatusChanged', {
      orderId: data.orderId,
      status: data.status,
      timestamp: new Date(),
      metadata: data.metadata,
    });
  }

  @SubscribeMessage('deliveryLocationUpdate')
  async handleLocationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { orderId: string; location: Location }
  ) {
    // Store location in Redis for real-time tracking
    await this.redisService.setex(
      `delivery_location_${data.orderId}`,
      300, // 5 minutes TTL
      JSON.stringify(data.location)
    );

    // Broadcast location to customer and admin
    this.server.to(`order_${data.orderId}`).emit('deliveryLocationUpdated', {
      orderId: data.orderId,
      location: data.location,
      timestamp: new Date(),
    });
  }
}
```

#### Frontend Real-Time Integration
```typescript
// apps/web/src/hooks/use-order-tracking.ts
export function useOrderTracking(orderId: string) {
  const [orderStatus, setOrderStatus] = useState<OrderStatus>();
  const [deliveryLocation, setDeliveryLocation] = useState<Location>();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      auth: {
        token: getAuthToken(),
      },
    });

    socket.emit('joinOrderRoom', { orderId, userRole: 'customer' });

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('orderStatusChanged', (data) => {
      setOrderStatus(data.status);
      // Show toast notification
      toast.success(`Order ${data.status.toLowerCase()}`);
    });

    socket.on('deliveryLocationUpdated', (data) => {
      setDeliveryLocation(data.location);
    });

    return () => {
      socket.disconnect();
    };
  }, [orderId]);

  return {
    orderStatus,
    deliveryLocation,
    isConnected,
  };
}
```

### Week 13-14: Mobile App Development

#### React Native Mobile App
```typescript
// apps/mobile/src/app/(tabs)/menu.tsx
import { useInfiniteQuery } from '@tanstack/react-query';
import { FlashList } from '@shopify/flash-list';
import { useCartStore } from '@/stores/cart-store';

export default function MenuScreen() {
  const { addItem } = useCartStore();
  
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['meals'],
    queryFn: ({ pageParam = 0 }) => fetchMeals(pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const meals = data?.pages.flatMap(page => page.meals) ?? [];

  const renderMealItem = ({ item: meal }: { item: Meal }) => (
    <MealCard
      meal={meal}
      onAddToCart={() => {
        addItem(meal);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        showSuccessToast('Added to cart');
      }}
    />
  );

  if (isLoading) {
    return <MealsSkeleton />;
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <FlashList
        data={meals}
        renderItem={renderMealItem}
        estimatedItemSize={300}
        onEndReached={fetchNextPage}
        onEndReachedThreshold={0.5}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      />
    </SafeAreaView>
  );
}
```

#### Offline Support Implementation
```typescript
// apps/mobile/src/services/offline-sync.ts
import { MMKV } from 'react-native-mmkv';
import NetInfo from '@react-native-async-storage/async-storage';

export class OfflineSyncService {
  private storage = new MMKV({ id: 'offline-data' });
  private pendingQueue = new MMKV({ id: 'pending-actions' });

  async cacheMenuData(meals: Meal[]) {
    this.storage.set('cached_meals', JSON.stringify(meals));
    this.storage.set('last_sync', Date.now().toString());
  }

  getCachedMenuData(): Meal[] | null {
    const cachedData = this.storage.getString('cached_meals');
    return cachedData ? JSON.parse(cachedData) : null;
  }

  queueOfflineAction(action: OfflineAction) {
    const existingQueue = this.getOfflineQueue();
    const updatedQueue = [...existingQueue, action];
    this.pendingQueue.set('actions', JSON.stringify(updatedQueue));
  }

  async syncPendingActions() {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    
    if (!isConnected) return;

    const pendingActions = this.getOfflineQueue();
    
    for (const action of pendingActions) {
      try {
        await this.executeAction(action);
        this.removeFromQueue(action.id);
      } catch (error) {
        console.error('Failed to sync action:', error);
      }
    }
  }

  private getOfflineQueue(): OfflineAction[] {
    const queueData = this.pendingQueue.getString('actions');
    return queueData ? JSON.parse(queueData) : [];
  }
}
```

**Phase 3 Complete! 🎉**
- Real-time order tracking with WebSockets
- Mobile app with offline capabilities
- Push notifications system
- Biometric authentication
- GPS-based delivery tracking

---

## 🚀 Phase 4: Performance & Production (Weeks 15-18)

### Week 15-16: Performance Optimization & Testing

#### Database Optimization
```sql
-- Performance indexes for frequent queries
CREATE INDEX CONCURRENTLY idx_orders_user_status ON orders(user_id, status);
CREATE INDEX CONCURRENTLY idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX CONCURRENTLY idx_meals_category_available ON meals(category, is_available);

-- Geospatial indexes for delivery optimization
CREATE INDEX CONCURRENTLY idx_deliveries_location ON deliveries USING GIST(current_location);
CREATE INDEX CONCURRENTLY idx_addresses_coordinates ON addresses USING GIST(coordinates);

-- Partial indexes for active subscriptions
CREATE INDEX CONCURRENTLY idx_subscriptions_active ON subscriptions(user_id) WHERE is_active = true;
```

#### Caching Strategy
```typescript
// apps/api/src/common/decorators/cache.decorator.ts
export function Cache(ttl: number = 300) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const cacheKey = `${target.constructor.name}:${propertyName}:${JSON.stringify(args)}`;
      
      // Try to get from cache first
      const cached = await this.redisService.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // Execute original method
      const result = await method.apply(this, args);
      
      // Cache the result
      await this.redisService.setex(cacheKey, ttl, JSON.stringify(result));
      
      return result;
    };
  };
}

// Usage in service
@Injectable()
export class MealsService {
  @Cache(600) // 10 minutes
  async findAllMeals(filters: MealFilters): Promise<Meal[]> {
    return this.prisma.meal.findMany({
      where: this.buildFilters(filters),
      orderBy: { createdAt: 'desc' },
    });
  }
}
```

#### Comprehensive Testing Suite
```typescript
// apps/web/__tests__/components/meal-card.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { MealCard } from '@/components/features/menu/meal-card';

const mockMeal: Meal = {
  id: '1',
  name: 'Butter Chicken Tiffin',
  description: 'Creamy butter chicken with basmati rice and naan',
  price: 12.99,
  category: 'NON_VEGETARIAN',
  isAvailable: true,
  prepTimeMin: 30,
  allergens: ['dairy', 'gluten'],
  imageUrl: '/images/butter-chicken.jpg',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('MealCard', () => {
  const mockOnAddToCart = jest.fn();

  beforeEach(() => {
    mockOnAddToCart.mockClear();
  });

  it('renders meal information correctly', () => {
    render(<MealCard meal={mockMeal} onAddToCart={mockOnAddToCart} />);
    
    expect(screen.getByText('Butter Chicken Tiffin')).toBeInTheDocument();
    expect(screen.getByText('$12.99 CAD')).toBeInTheDocument();
    expect(screen.getByText('~30 mins')).toBeInTheDocument();
    expect(screen.getByText('Contains: dairy, gluten')).toBeInTheDocument();
  });

  it('calls onAddToCart when Add to Cart button is clicked', () => {
    render(<MealCard meal={mockMeal} onAddToCart={mockOnAddToCart} />);
    
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    
    expect(mockOnAddToCart).toHaveBeenCalledWith('1');
  });

  it('disables Add to Cart button when meal is not available', () => {
    const unavailableMeal = { ...mockMeal, isAvailable: false };
    render(<MealCard meal={unavailableMeal} onAddToCart={mockOnAddToCart} />);
    
    const addButton = screen.getByRole('button', { name: /add to cart/i });
    expect(addButton).toBeDisabled();
  });
});
```

### Week 17-18: Production Deployment & Monitoring

#### CI/CD Pipeline
```yaml
# .github/workflows/ci.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgis/postgis:15-3.3
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432
      
      redis:
        image: redis:7-alpine
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 6379:6379

    steps:
      - uses: actions/checkout@v3
      
      - uses: pnpm/action-setup@v2
        with:
          version: 8
      
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Database setup
        run: |
          pnpm db:generate
          pnpm db:push
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
      
      - name: Run tests
        run: pnpm test:ci
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
          REDIS_URL: redis://localhost:6379
      
      - name: Build applications
        run: pnpm build
      
      - name: Deploy to staging
        if: github.ref == 'refs/heads/develop'
        run: pnpm deploy:staging
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          
      - name: Deploy to production
        if: github.ref == 'refs/heads/main'
        run: pnpm deploy:production
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
          EAS_BUILD_TOKEN: ${{ secrets.EAS_BUILD_TOKEN }}
```

#### Monitoring & Observability
```typescript
// apps/api/src/common/middleware/metrics.middleware.ts
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as prometheus from 'prom-client';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  private httpRequestDuration = new prometheus.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.1, 0.5, 1, 2, 5],
  });

  private httpRequestsTotal = new prometheus.Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'],
  });

  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();

    res.on('finish', () => {
      const duration = (Date.now() - start) / 1000;
      const route = req.route?.path || req.path;

      this.httpRequestDuration
        .labels(req.method, route, res.statusCode.toString())
        .observe(duration);

      this.httpRequestsTotal
        .labels(req.method, route, res.statusCode.toString())
        .inc();
    });

    next();
  }
}
```

**Phase 4 Complete! 🎉**
- Production-ready application with comprehensive monitoring
- Automated CI/CD pipeline
- Performance optimizations and caching
- Comprehensive test coverage
- Error tracking and monitoring

---

## 📈 Success Metrics & KPIs

### Technical Metrics
- **Performance**: Web Vitals (LCP < 2.5s, FID < 100ms, CLS < 0.1)
- **Availability**: 99.9% uptime
- **API Response Times**: < 200ms for 95th percentile
- **Mobile App Crash Rate**: < 0.1%
- **Test Coverage**: > 80%

### Business Metrics
- **Customer Acquisition**: Track new registrations and first orders
- **Order Fulfillment**: Average time from order to delivery
- **Customer Satisfaction**: Order ratings and reviews
- **Subscription Retention**: Monthly churn rate < 5%
- **Revenue Growth**: Monthly recurring revenue (MRR) tracking

### Operational Metrics
- **Kitchen Efficiency**: Average meal preparation time
- **Delivery Performance**: On-time delivery rate > 90%
- **Payment Success Rate**: > 99% payment completion
- **Support Tickets**: Response time and resolution rate

## 🚧 Post-Launch Roadmap

### Short-term Enhancements (Months 1-3)
- Advanced analytics dashboard
- Loyalty program and referral system
- Meal customization options
- Bulk order management for corporate clients

### Medium-term Features (Months 4-9)
- AI-powered meal recommendations
- Integration with fitness trackers
- Multi-language support (French)
- Franchise management system

### Long-term Vision (Year 2+)
- Expansion to other Canadian cities
- Meal kit delivery option
- Catering services for events
- White-label platform for other tiffin services

This comprehensive implementation plan provides a structured approach to building Pajis Kitchen's tiffin service platform, ensuring each phase delivers value while building toward the complete vision of a modern, scalable meal delivery service optimized for the Canadian market.

---

## 🔧 Environment Variables Reference

### Required for Development
```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/pajis_kitchen_dev

# Stripe (Test Keys)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
NEXT_PUBLIC_STRIPE_PK=pk_test_...

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000/api
REDIS_URL=redis://localhost:6379
```

### Optional Configuration
```bash
# Subscription Change Cutoff (hours before next billing)
SUBSCRIPTION_CHANGE_CUTOFF_HOURS=24
NEXT_PUBLIC_SUBSCRIPTION_CUTOFF_HOURS=24

# Dunning Management (retry schedule in hours)
RENEWAL_DUNNING_HOURS=6,24,72,168
NEXT_PUBLIC_DUNNING_HOURS=6,24,72,168

# Email Configuration (SMTP)
EMAIL_HOST=localhost
EMAIL_PORT=1025
EMAIL_USER=
EMAIL_PASS=
FROM_EMAIL=no-reply@pajis-kitchen.local

# Business Information
BUSINESS_NAME=Paji's Kitchen
BUSINESS_ADDRESS=Mississauga, ON
HST_NUMBER=123456789RT0001

# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_here

# Admin Access
ADMIN_EMAILS=admin@example.com,manager@example.com
```

## 🛠️ Developer Setup Guide

### Prerequisites
- Node.js 18+ and pnpm
- PostgreSQL 14+
- Redis 6+ (for renewal queue)
- Stripe CLI (for webhook testing)

### Quick Start
```bash
# 1. Clone and install dependencies
git clone <repo>
cd pajis-tiffin
npx pnpm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your database and Stripe keys

# 3. Database setup
npx pnpm db:generate
npx pnpm db:push
npx pnpm db:seed

# 4. Start services in separate terminals
npx pnpm api:dev    # API on :4000
npx pnpm web:dev    # Web on :3000
redis-server        # Redis on :6379
stripe listen --forward-to localhost:4000/api/payments/webhook
```

### Key Features to Test
1. **Subscription Creation**: Visit `/subscribe`, select plan, complete payment
2. **Admin Interface**: Visit `/admin/subscriptions` (requires admin email)
3. **Scheduled Changes**: Use cutoff enforcement and schedule plan/addon changes
4. **Renewal Flow**: Trigger renewals via admin, test dunning with failed payments
5. **Health Checks**: Visit `/api/health` and `/api/health/ready`

## 🚀 Production Deployment

### Checklist
- [ ] Use production Stripe keys
- [ ] Configure production database (consider connection pooling)
- [ ] Set up Redis cluster or managed Redis
- [ ] Configure email provider (SendGrid, AWS SES, etc.)
- [ ] Set NEXTAUTH_SECRET to a secure random value
- [ ] Configure proper CORS and security headers
- [ ] Set up monitoring and alerting
- [ ] Configure backup strategies for database
- [ ] Set up log aggregation (structured logging recommended)

<citations>
<document>
<document_type>WEB_PAGE</document_type>
<document_id>https://Socket.io</document_id>
</document>
</citations>
