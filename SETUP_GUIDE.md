# 🚀 Pajis Kitchen - Complete Setup Guide

## 📋 Prerequisites

- **Node.js**: v18 or higher
- **pnpm**: v8 or higher (`npm install -g pnpm`)
- **PostgreSQL**: v14 or higher
- **Redis**: v6 or higher (for background jobs)
- **Braintree Account**: Sandbox or Production

---

## 🔧 Step 1: Clone & Install

```bash
# Clone the repository
git clone <your-repo-url>
cd pajis-tiffin

# Install dependencies
pnpm install
```

---

## 🗄️ Step 2: Database Setup

### 2.1 Create PostgreSQL Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE pajis_kitchen;

# Exit psql
\q
```

### 2.2 Configure Database Connection

```bash
# Copy environment files
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

Edit `.env` and `apps/api/.env`:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/pajis_kitchen?schema=public"
```

### 2.3 Run Migrations

```bash
# Generate Prisma Client
pnpm db:generate

# Run migrations
pnpm db:migrate

# Seed database (optional)
pnpm db:seed
```

---

## 🔑 Step 3: Braintree Setup

### 3.1 Get Braintree Credentials

1. Sign up at [Braintree Sandbox](https://www.braintreepayments.com/sandbox)
2. Get your credentials from the dashboard:
   - Merchant ID
   - Public Key
   - Private Key
   - Client-side tokenization key

### 3.2 Configure Braintree

Edit `apps/api/.env`:
```env
BRAINTREE_MERCHANT_ID=your_merchant_id
BRAINTREE_PUBLIC_KEY=your_public_key
BRAINTREE_PRIVATE_KEY=your_private_key
BRAINTREE_ENVIRONMENT=sandbox
```

Edit `apps/web/.env`:
```env
NEXT_PUBLIC_BRAINTREE_TOKENIZATION_KEY=sandbox_your_tokenization_key
```

---

## 📧 Step 4: Email Setup (Optional)

For Gmail:

1. Enable 2-Factor Authentication
2. Generate App Password: Google Account → Security → App passwords
3. Configure in `apps/api/.env`:

```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM="Pajis Kitchen <noreply@pajiskitchen.com>"
```

---

## 🔴 Step 5: Redis Setup

### Install Redis

**Windows (using WSL):**
```bash
wsl
sudo apt update
sudo apt install redis-server
redis-server
```

**macOS:**
```bash
brew install redis
brew services start redis
```

**Linux:**
```bash
sudo apt install redis-server
sudo systemctl start redis
```

Configure in `apps/api/.env`:
```env
REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 🔐 Step 6: JWT Configuration

Generate a secure JWT secret:

```bash
# Generate random string
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Add to `apps/api/.env`:
```env
JWT_SECRET=<generated_secret>
JWT_EXPIRATION=7d
```

---

## 🎨 Step 7: Frontend Configuration

Edit `apps/web/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_BRAINTREE_TOKENIZATION_KEY=sandbox_your_key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 🚀 Step 8: Start Development Servers

### Option 1: Start All Services

```bash
# Terminal 1: Start API
pnpm api:dev

# Terminal 2: Start Frontend
pnpm web:dev
```

### Option 2: Using Separate Commands

```bash
# API (Terminal 1)
cd apps/api
pnpm dev

# Frontend (Terminal 2)
cd apps/web
pnpm dev
```

---

## 🌐 Access the Application

- **Frontend**: http://localhost:3000
- **API**: http://localhost:3001
- **API Docs**: http://localhost:3001/api (if implemented)

---

## ✅ Step 9: Verify Setup

### 9.1 Test API Health

```bash
curl http://localhost:3001/health
```

Expected: `{"status": "ok"}`

### 9.2 Test Frontend

1. Open http://localhost:3000
2. Click "Get Started"
3. Register a new account
4. Should redirect to dashboard

### 9.3 Test Payment Integration

1. Login to dashboard
2. Go to "Start Subscription"
3. Complete wizard
4. Use Braintree test cards:
   - **Success**: 4111 1111 1111 1111
   - **Failure**: 4000 0000 0000 0002

---

## 📦 Step 10: Build for Production

### 10.1 Build API

```bash
pnpm api:build
```

### 10.2 Build Frontend

```bash
pnpm web:build
```

### 10.3 Start Production

```bash
# API
pnpm api:start

# Frontend
pnpm web:start
```

---

## 🐛 Common Issues & Solutions

### Issue: Database connection failed
**Solution**: 
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure database exists

### Issue: Prisma Client errors
**Solution**:
```bash
pnpm db:generate
```

### Issue: CORS errors on frontend
**Solution**:
- Verify API is running on port 3001
- Check CORS_ORIGINS in API .env
- Ensure NEXT_PUBLIC_API_URL matches

### Issue: Braintree payment fails
**Solution**:
- Verify tokenization key in frontend
- Check API credentials
- Use test card numbers from Braintree docs

### Issue: Redis connection failed
**Solution**:
- Start Redis server
- Check REDIS_HOST and REDIS_PORT
- Verify Redis is accessible

---

## 📚 Additional Resources

### Documentation
- [Prisma Docs](https://www.prisma.io/docs/)
- [Next.js Docs](https://nextjs.org/docs)
- [Braintree Docs](https://developer.paypal.com/braintree/docs)
- [NestJS Docs](https://docs.nestjs.com/)

### Test Cards
- **Visa**: 4111 1111 1111 1111
- **Mastercard**: 5555 5555 5555 4444
- **American Express**: 3782 822463 10005

### Default Test User
After seeding:
- Email: test@example.com
- Password: Test123!

---

## 🔒 Security Checklist for Production

- [ ] Change all default passwords
- [ ] Use strong JWT_SECRET
- [ ] Enable HTTPS
- [ ] Configure production DATABASE_URL
- [ ] Use Braintree production credentials
- [ ] Set up proper CORS origins
- [ ] Enable rate limiting
- [ ] Set up error monitoring (Sentry)
- [ ] Configure SSL for database
- [ ] Use environment-specific .env files
- [ ] Never commit .env files

---

## 📞 Support

For issues or questions:
1. Check this guide
2. Review API documentation
3. Check application logs
4. Create an issue in the repository

---

**🎉 Setup Complete! Your Pajis Kitchen application is ready!**
