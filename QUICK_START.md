# ⚡ Quick Start Guide - Pajis Kitchen

## 🚀 Get Up and Running in 5 Minutes

### 1. Prerequisites Check

```bash
node --version    # Should be v18+
git --version
```

You'll need:
- ✅ PostgreSQL or Supabase account
- ✅ Redis installed
- ✅ Braintree Sandbox account

---

### 2. Clone & Install

```bash
git clone <repo-url>
cd pajis-tiffin
npm install
```

---

### 3. Configure Environment

**Database** (`packages/database/.env`):
```env
DATABASE_URL="postgresql://postgres:password@localhost:54322/postgres?schema=pajis_app"
```

**API** (`apps/api/.env`):
```env
# Database (same as above)
DATABASE_URL="postgresql://postgres:password@localhost:54322/postgres?schema=pajis_app"

# Braintree (Get from https://sandbox.braintreegateway.com)
BRAINTREE_ENVIRONMENT=sandbox
BRAINTREE_MERCHANT_ID=your_merchant_id_here
BRAINTREE_PUBLIC_KEY=your_public_key_here
BRAINTREE_PRIVATE_KEY=your_private_key_here

# JWT
JWT_SECRET=your_super_secret_key_min_32_chars

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# SMTP (Use Mailtrap for dev)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your_mailtrap_user
SMTP_PASSWORD=your_mailtrap_password
SMTP_FROM_EMAIL=noreply@pajis-kitchen.com

# URLs
FRONTEND_URL=http://localhost:3000
API_BASE_URL=http://localhost:3001
```

---

### 4. Setup Database

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

---

### 5. Start Services

**Terminal 1 - API:**
```bash
npm run api:dev
```

**Terminal 2 - Web (when ready):**
```bash
npm run web:dev
```

**Terminal 3 - Redis:**
```bash
redis-server
```

---

## 🎯 Key URLs

- **Frontend:** http://localhost:3000
- **API:** http://localhost:3001
- **API Health:** http://localhost:3001/health
- **Prisma Studio:** Run `cd packages/database && npx prisma studio`

---

## 📖 Essential Documentation

| Doc | Purpose |
|-----|---------|
| **[BRAINTREE_API_DOCUMENTATION.md](./BRAINTREE_API_DOCUMENTATION.md)** | Complete API reference |
| **[FRONTEND_INTEGRATION_GUIDE.md](./FRONTEND_INTEGRATION_GUIDE.md)** | Frontend dev guide |
| **[API_TESTING_GUIDE.md](./API_TESTING_GUIDE.md)** | Test with Postman |

---

## 🧪 Quick Test

### 1. Test API Health

```bash
curl http://localhost:3001/health
```

### 2. Register a User

```bash
curl -X POST http://localhost:3001/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234!",
    "name": "Test User"
  }'
```

### 3. Get Plans

```bash
# Save token from login response
TOKEN="your_jwt_token_here"

curl http://localhost:3001/plans \
  -H "Authorization: Bearer $TOKEN"
```

---

## 💳 Test Cards (Braintree Sandbox)

| Card Number | Type | Result |
|-------------|------|--------|
| 4111111111111111 | Visa | ✅ Success |
| 5555555555554444 | Mastercard | ✅ Success |

**Test Nonce:** `fake-valid-nonce` (for quick testing without Drop-in)

---

## 🔧 Common Commands

```bash
# Database
npm run db:generate    # Generate Prisma client
npm run db:migrate     # Run migrations
npm run db:seed        # Seed data
npx prisma studio      # View database (in packages/database/)

# API
npm run api:dev        # Start dev server
npm run api:build      # Build for production
npm run api:start      # Start production build

# Troubleshooting
npm run build          # Build API (check for errors)
```

---

## 🐛 Troubleshooting

### Database Connection Failed
```bash
# Check Supabase is running (if local)
# Or verify DATABASE_URL is correct
```

### Port Already in Use
```bash
# Kill process on port 3001
# Windows: netstat -ano | findstr :3001
# Mac/Linux: lsof -ti:3001 | xargs kill
```

### Braintree Errors
- Verify credentials in `apps/api/.env`
- Check you're using **sandbox** environment
- Get credentials from: https://sandbox.braintreegateway.com → Account → My User → API Keys

---

## 🎓 Next Steps

1. **Read:** [FRONTEND_INTEGRATION_GUIDE.md](./FRONTEND_INTEGRATION_GUIDE.md)
2. **Test:** Use Postman with [API_TESTING_GUIDE.md](./API_TESTING_GUIDE.md)
3. **Build:** Implement Braintree Drop-in in your frontend
4. **Deploy:** Follow production checklist in main README

---

## 📞 Need Help?

1. Check [PROJECT_COMPLETION_SUMMARY.md](./PROJECT_COMPLETION_SUMMARY.md)
2. Review API docs in [BRAINTREE_API_DOCUMENTATION.md](./BRAINTREE_API_DOCUMENTATION.md)
3. Test endpoints with Postman

---

**Status:** ✅ Backend Complete  
**Version:** 0.1.0  
**Last Updated:** October 2, 2025
