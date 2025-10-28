# Paji's Kitchen - Tiffin Subscription Service

A complete meal subscription platform built with modern web technologies, optimized for the Canadian market.

## 🚀 Features

- **Subscription Management**: Weekly and monthly meal plans with VEG/NON_VEG options
- **Smart Pricing**: Family sizes, serving portions, and add-ons with automatic tax calculation
- **Scheduled Changes**: Plan and addon changes with cutoff window enforcement
- **Payment Processing**: Braintree/PayPal integration with automatic renewals and dunning management
- **Payment Method Vaulting**: Secure storage of payment methods for recurring billing
- **Proration Handling**: Automatic proration calculations for mid-cycle upgrades/downgrades
- **Admin Dashboard**: Complete subscription management with renewal triggers and payment handling
- **Professional Emails**: Branded email templates for all customer communications
- **Health Monitoring**: API health checks and system status endpoints
- **Audit Logging**: Complete tracking of all subscription changes

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend**: NestJS, Prisma ORM, PostgreSQL (Supabase)
- **Payments**: Braintree (PayPal/Credit Cards) with webhooks and off-session charging
- **Queue**: BullMQ with Redis for renewal processing
- **Email**: Nodemailer with customizable SMTP
- **Authentication**: JWT tokens
- **Monitoring**: Health checks and structured logging

## 🏃‍♂️ Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ (or Supabase account)
- Redis 6+
- Braintree Sandbox account

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd pajis-tiffin

# Install dependencies
npm install

# Setup environment
cp apps/api/.env.example apps/api/.env
cp packages/database/.env.example packages/database/.env
# Edit .env files with your database URL, Braintree keys, etc.

# Database setup
npm run db:generate
npm run db:migrate
npm run db:seed
```

### Development

Start all services in separate terminals:

```bash
# Terminal 1: API Server
npm run api:dev

# Terminal 2: Web App
npm run web:dev

# Terminal 3: Redis (if not running as service)
redis-server

# Terminal 4: Test Braintree Webhooks (optional)
# Use ngrok to expose local server for webhook testing
ngrok http 3001
```

Visit:
- Web App: http://localhost:3000
- API: http://localhost:3001
- Health Check: http://localhost:3001/health

## 📁 Project Structure

```
pajis-tiffin/
├── apps/
│   ├── api/                 # NestJS backend API
│   └── web/                 # Next.js frontend
├── packages/
│   └── database/            # Prisma schema and migrations
├── documents/               # Project documentation
│   ├── ai/                  # Implementation plans and strategies
│   └── architecture/        # Technical architecture docs
├── .env.example             # Environment variables template
└── pnpm-workspace.yaml     # Monorepo configuration
```

## 🔧 Environment Variables

### Required (apps/api/.env)
```bash
DATABASE_URL=postgresql://postgres:password@localhost:54322/postgres?schema=pajis_app
BRAINTREE_ENVIRONMENT=sandbox
BRAINTREE_MERCHANT_ID=your_merchant_id
BRAINTREE_PUBLIC_KEY=your_public_key
BRAINTREE_PRIVATE_KEY=your_private_key
JWT_SECRET=your_jwt_secret
REDIS_HOST=localhost
REDIS_PORT=6379
FRONTEND_URL=http://localhost:3000
API_BASE_URL=http://localhost:3001
```

### Optional (with defaults)
```bash
SUBSCRIPTION_CHANGE_CUTOFF_HOURS=24
RENEWAL_DUNNING_HOURS=6,24,72,168
EMAIL_HOST=localhost
EMAIL_PORT=1025
BUSINESS_NAME=Paji's Kitchen
ADMIN_EMAILS=admin@example.com
```

See `.env.example` for complete list with descriptions.

## 🧪 Testing Key Features

1. **Subscription Flow**: Visit `/subscribe`, select a plan, complete payment
2. **Admin Panel**: Visit `/admin/subscriptions` (requires admin email in ADMIN_EMAILS)
3. **Plan Changes**: Use `/account/subscriptions/[id]` to test immediate vs scheduled changes
4. **Renewal Management**: Use admin triggers to test payment processing and dunning
5. **Health Monitoring**: Check `/api/health` and `/api/health/ready` endpoints

## 📊 Database Schema

The system uses a comprehensive schema supporting:
- Subscription plans with variants (family size, serving size, diet type)
- Add-on system with flexible pricing per plan
- Payment tracking with Stripe integration
- Audit logging for all changes
- Scheduled changes with pendingChanges JSON field

## 🚀 Production Deployment

### Checklist
- [ ] Set production environment variables
- [ ] Configure production database with connection pooling
- [ ] Set up Redis cluster or managed service
- [ ] Configure email provider (SendGrid, AWS SES)
- [ ] Set secure NEXTAUTH_SECRET
- [ ] Enable monitoring and alerting
- [ ] Set up database backups
- [ ] Configure log aggregation

### Deployment Options
- **Vercel** (recommended for Next.js frontend)
- **Railway/Render** (for NestJS backend)
- **Neon/PlanetScale** (managed PostgreSQL)
- **Upstash** (managed Redis)

## 📚 Documentation

### Migration & API Docs
- **[BRAINTREE_API_DOCUMENTATION.md](./BRAINTREE_API_DOCUMENTATION.md)** - Complete API reference
- **[FRONTEND_INTEGRATION_GUIDE.md](./FRONTEND_INTEGRATION_GUIDE.md)** - Frontend development guide
- **[API_TESTING_GUIDE.md](./API_TESTING_GUIDE.md)** - Postman/testing guide
- **[MIGRATION_COMPLETE.md](./MIGRATION_COMPLETE.md)** - Stripe → Braintree migration summary

### Original Docs
- [Implementation Plan](./documents/ai/IMPLEMENTATION_PLAN.md) - Complete development roadmap
- [Database Schema](./documents/architecture/DATABASE_SCHEMA.md) - Detailed schema documentation
- [Security Model](./documents/ai/SECURITY_MODEL.md) - Authentication and authorization
- [Pricing Strategy](./documents/ai/PRICING_STRATEGY.md) - Competitive pricing analysis

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary. All rights reserved.

## 🙋‍♂️ Support

For questions or issues:
- Check the documentation in `./documents/`
- Review the implementation plan for architectural decisions
- Test with the seeded data and admin interfaces

---

## 🎯 Project Status

**Version:** 0.1.0  
**Status:** ✅ Backend Complete - Ready for Frontend Development  
**Last Updated:** October 2, 2025

### ✅ Completed
- Full PostgreSQL database with enums and JSON support
- Complete Braintree/PayPal payment integration
- Payment method vaulting for recurring billing
- Automated renewals with dunning management
- Proration handling for plan changes
- Comprehensive API documentation
- Testing guides and examples
- Environment configuration templates

### 🚧 Next Steps
1. Build frontend Braintree Drop-in integration
2. Create customer dashboard UI
3. Implement admin panel
4. End-to-end integration testing
5. Production deployment

---

Built with ❤️ for the Canadian tiffin market
