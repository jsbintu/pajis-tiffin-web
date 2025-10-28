# 🚀 Pajis Kitchen - Production Deployment Guide

## 📋 Pre-Deployment Checklist

### Security
- [ ] All environment variables configured
- [ ] Strong JWT_SECRET generated
- [ ] Database credentials secured
- [ ] Braintree production credentials obtained
- [ ] CORS origins properly configured
- [ ] Rate limiting enabled
- [ ] HTTPS/SSL certificates ready

### Performance
- [ ] API built and tested (`pnpm api:build`)
- [ ] Frontend built and optimized (`pnpm web:build`)
- [ ] Database indices created
- [ ] Redis configured for production
- [ ] CDN configured for static assets

### Monitoring
- [ ] Error tracking configured (Sentry)
- [ ] Logging configured
- [ ] Uptime monitoring setup
- [ ] Performance monitoring enabled
- [ ] Database backup strategy in place

---

## 🌐 Deployment Options

### Option 1: Vercel (Frontend) + Railway/Render (API)

#### Deploy Frontend to Vercel

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Configure Project**
   ```bash
   cd apps/web
   vercel
   ```

3. **Set Environment Variables** in Vercel Dashboard:
   ```env
   NEXT_PUBLIC_API_URL=https://your-api-url.com/api
   NEXT_PUBLIC_BRAINTREE_TOKENIZATION_KEY=production_key
   NEXT_PUBLIC_APP_URL=https://your-domain.com
   ```

4. **Deploy**
   ```bash
   vercel --prod
   ```

#### Deploy API to Railway

1. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   ```

2. **Initialize Project**
   ```bash
   cd apps/api
   railway init
   ```

3. **Set Environment Variables** in Railway Dashboard:
   ```env
   DATABASE_URL=your_production_database_url
   JWT_SECRET=your_production_jwt_secret
   BRAINTREE_MERCHANT_ID=prod_merchant_id
   BRAINTREE_PUBLIC_KEY=prod_public_key
   BRAINTREE_PRIVATE_KEY=prod_private_key
   BRAINTREE_ENVIRONMENT=production
   REDIS_HOST=your_redis_host
   FRONTEND_URL=https://your-domain.com
   ```

4. **Deploy**
   ```bash
   railway up
   ```

---

### Option 2: DigitalOcean App Platform

#### Setup Project

1. **Connect Repository**
   - Go to DigitalOcean App Platform
   - Connect your GitHub/GitLab repository

2. **Configure API Service**
   - **Source Directory**: `apps/api`
   - **Build Command**: `pnpm install && pnpm build`
   - **Run Command**: `pnpm start`
   - **Environment Variables**: Set all API variables

3. **Configure Web Service**
   - **Source Directory**: `apps/web`
   - **Build Command**: `pnpm install && pnpm build`
   - **Run Command**: `pnpm start`
   - **Environment Variables**: Set all frontend variables

4. **Add Database**
   - Create PostgreSQL database
   - Note DATABASE_URL

5. **Add Redis**
   - Create Redis database
   - Note connection details

6. **Deploy**
   - Click "Create Resources"

---

### Option 3: AWS (EC2 + RDS + ElastiCache)

#### Prerequisites
- AWS Account
- AWS CLI configured
- Docker installed

#### Deploy Database (RDS)

1. **Create RDS PostgreSQL Instance**
   ```bash
   aws rds create-db-instance \
     --db-instance-identifier pajis-kitchen-db \
     --db-instance-class db.t3.micro \
     --engine postgres \
     --master-username admin \
     --master-user-password YourSecurePassword \
     --allocated-storage 20
   ```

2. **Note Connection String**

#### Deploy Redis (ElastiCache)

1. **Create ElastiCache Instance**
   ```bash
   aws elasticache create-cache-cluster \
     --cache-cluster-id pajis-kitchen-cache \
     --cache-node-type cache.t3.micro \
     --engine redis \
     --num-cache-nodes 1
   ```

#### Deploy API (EC2)

1. **Create EC2 Instance**
   - Launch Ubuntu 22.04 LTS
   - Configure security groups (allow 80, 443, 3001)

2. **SSH into Instance**
   ```bash
   ssh -i your-key.pem ubuntu@your-instance-ip
   ```

3. **Install Dependencies**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   npm install -g pnpm pm2
   ```

4. **Clone & Setup**
   ```bash
   git clone your-repo
   cd pajis-kitchen
   pnpm install
   cd apps/api
   ```

5. **Configure Environment**
   ```bash
   nano .env
   # Add production variables
   ```

6. **Build & Start**
   ```bash
   pnpm build
   pm2 start dist/src/main.js --name pajis-api
   pm2 save
   pm2 startup
   ```

#### Deploy Frontend (EC2 or Amplify)

**Option A: Same EC2**
```bash
cd apps/web
pnpm build
pm2 start npm --name pajis-web -- start
```

**Option B: AWS Amplify**
- Connect repository
- Configure build settings
- Deploy automatically

---

### Option 4: Docker + Docker Compose

#### Create Dockerfiles

**API Dockerfile** (`apps/api/Dockerfile`):
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy workspace root files
COPY package.json pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/database/package.json ./packages/database/

# Install pnpm
RUN npm install -g pnpm

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source files
COPY apps/api ./apps/api
COPY packages/database ./packages/database

# Generate Prisma Client
WORKDIR /app/packages/database
RUN pnpm prisma generate

# Build API
WORKDIR /app/apps/api
RUN pnpm build

EXPOSE 3001

CMD ["pnpm", "start"]
```

**Frontend Dockerfile** (`apps/web/Dockerfile`):
```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
COPY apps/web/package.json ./apps/web/

RUN npm install -g pnpm
RUN pnpm install --frozen-lockfile

COPY apps/web ./apps/web

WORKDIR /app/apps/web
RUN pnpm build

FROM node:18-alpine

WORKDIR /app

COPY --from=builder /app/apps/web/.next ./.next
COPY --from=builder /app/apps/web/public ./public
COPY --from=builder /app/apps/web/package.json ./
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["npm", "start"]
```

**Docker Compose** (`docker-compose.prod.yml`):
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: pajis_kitchen
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    ports:
      - "3001:3001"
    environment:
      - DATABASE_URL=postgresql://admin:${DB_PASSWORD}@postgres:5432/pajis_kitchen
      - REDIS_HOST=redis
      - REDIS_PORT=6379
      - JWT_SECRET=${JWT_SECRET}
      - BRAINTREE_MERCHANT_ID=${BRAINTREE_MERCHANT_ID}
      - BRAINTREE_PUBLIC_KEY=${BRAINTREE_PUBLIC_KEY}
      - BRAINTREE_PRIVATE_KEY=${BRAINTREE_PRIVATE_KEY}
      - BRAINTREE_ENVIRONMENT=production
    depends_on:
      - postgres
      - redis

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_URL=http://api:3001/api
      - NEXT_PUBLIC_BRAINTREE_TOKENIZATION_KEY=${BRAINTREE_TOKEN_KEY}
    depends_on:
      - api

volumes:
  postgres_data:
  redis_data:
```

**Deploy**:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

---

## 🔒 Production Security

### 1. Enable HTTPS

#### With Nginx
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;

    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### 2. Environment Variables

Never commit production secrets. Use:
- AWS Secrets Manager
- HashiCorp Vault
- Environment variable injection in CI/CD

### 3. Rate Limiting

Add to API (using express-rate-limit):
```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

---

## 📊 Monitoring Setup

### Sentry (Error Tracking)

**Frontend** (`apps/web/src/app/layout.tsx`):
```typescript
import * as Sentry from "@sentry/nextjs";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment: process.env.NODE_ENV,
  });
}
```

**Backend** (`apps/api/src/main.ts`):
```typescript
import * as Sentry from "@sentry/node";

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
  });
}
```

### Logging

Use Winston or Pino for structured logging:
```typescript
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions Example

`.github/workflows/deploy.yml`:
```yaml
name: Deploy Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'pnpm'
      - run: pnpm install
      - run: pnpm test

  deploy-api:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Railway
        run: railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}

  deploy-web:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        run: vercel --prod
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

---

## ✅ Post-Deployment

1. **Test All Flows**
   - Registration
   - Login
   - Subscription creation
   - Payment processing
   - Subscription management

2. **Monitor Logs**
   - Check API logs
   - Check frontend logs
   - Monitor error rates

3. **Performance Testing**
   - Run Lighthouse audit
   - Check API response times
   - Monitor database queries

4. **Set Up Alerts**
   - Error rate threshold
   - Response time threshold
   - Uptime monitoring

---

## 📞 Rollback Plan

If issues occur:

1. **Immediate Rollback**
   ```bash
   # Vercel
   vercel rollback
   
   # Railway
   railway rollback
   ```

2. **Database Rollback**
   ```bash
   pnpm db:migrate:rollback
   ```

3. **Communication**
   - Notify users
   - Update status page
   - Post-mortem analysis

---

**🎉 Your Pajis Kitchen application is now deployed to production!**
