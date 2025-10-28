# 🧪 API Testing Guide - Postman/Manual Testing

## Overview

This guide provides example API requests for testing the Pajis Kitchen Braintree integration manually using Postman, curl, or any HTTP client.

---

## Prerequisites

1. **API Server Running**: Ensure the API is running on `http://localhost:3001`
2. **Database**: PostgreSQL database with seeded data
3. **Braintree Sandbox**: Valid Braintree sandbox credentials configured
4. **JWT Token**: Obtain a valid JWT token for authentication

---

## Getting a JWT Token

### 1. Register a User (if needed)

```http
POST http://localhost:3001/auth/register
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "Test1234!",
  "name": "Test User",
  "phone": "4161234567",
  "address": {
    "street": "123 Main St",
    "city": "Toronto",
    "province": "ON",
    "postalCode": "M5V 3A8"
  }
}
```

### 2. Login to Get Token

```http
POST http://localhost:3001/auth/login
Content-Type: application/json

{
  "email": "test@example.com",
  "password": "Test1234!"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_123",
    "email": "test@example.com",
    "name": "Test User"
  }
}
```

**Save this token** and use it in all subsequent requests.

---

## Environment Variables for Postman

Create these variables in your Postman environment:

| Variable | Value | Description |
|----------|-------|-------------|
| `base_url` | `http://localhost:3001` | API base URL |
| `jwt_token` | `<your-jwt-token>` | JWT token from login |
| `subscription_id` | `<subscription-id>` | Current subscription ID |
| `plan_variant_id` | `<variant-id>` | Plan variant ID |

---

## Test Scenarios

### Scenario 1: Create Subscription & Complete Payment

#### Step 1: Get Available Plans

```http
GET {{base_url}}/plans
Authorization: Bearer {{jwt_token}}
```

**Response:**
```json
{
  "items": [
    {
      "id": "plan_1",
      "name": "Weekly Plan",
      "duration": "WEEKLY",
      "variants": [
        {
          "id": "variant_1",
          "family": "INDIVIDUAL",
          "serving": "LUNCH",
          "diet": "REGULAR",
          "basePriceCad": "45.00"
        }
      ]
    }
  ]
}
```

#### Step 2: Create Subscription

```http
POST {{base_url}}/subscriptions
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "planVariantId": "variant_1",
  "deliveryAddress": {
    "street": "123 Main St",
    "city": "Toronto",
    "province": "ON",
    "postalCode": "M5V 3A8"
  },
  "startDate": "2025-10-03",
  "deliveryInstructions": "Leave at door"
}
```

**Response:**
```json
{
  "id": "sub_abc123",
  "userId": "user_123",
  "planVariantId": "variant_1",
  "status": "PENDING_PAYMENT",
  "startDate": "2025-10-03T00:00:00.000Z"
}
```

**Save the subscription ID!**

#### Step 3: Get Client Token

```http
POST {{base_url}}/payments/client-token
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "subscriptionId": "{{subscription_id}}"
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uIjoyLCJhdXRob3JpemF0aW9uRmluZ2VycHJpbnQi...",
  "subscriptionId": "sub_abc123",
  "subtotalCad": 45.00,
  "taxCad": 5.85,
  "totalCad": 50.85
}
```

#### Step 4: Get Payment Nonce (Use Braintree Sandbox)

In a real frontend, you'd use Braintree Drop-in. For testing, use a **test nonce**:

- Test nonce for success: `fake-valid-nonce`
- Test nonce for failure: `fake-processor-declined-visa-nonce`

#### Step 5: Confirm Payment

```http
POST {{base_url}}/payments/confirm
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "nonce": "fake-valid-nonce",
  "subscriptionId": "{{subscription_id}}"
}
```

**Response:**
```json
{
  "transactionId": "abc123xyz",
  "status": "settled",
  "success": true
}
```

#### Step 6: Verify Subscription Status

```http
GET {{base_url}}/subscriptions/{{subscription_id}}
Authorization: Bearer {{jwt_token}}
```

**Response:**
```json
{
  "id": "sub_abc123",
  "status": "ACTIVE",
  "isPastDue": false,
  "nextBillingAt": "2025-10-10T00:00:00.000Z"
}
```

---

### Scenario 2: Manual Renewal (Past Due Subscription)

#### Step 1: Get Renewal Client Token

```http
GET {{base_url}}/subscriptions/{{subscription_id}}/renewal-client-token
Authorization: Bearer {{jwt_token}}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uIjoyLC...",
  "subtotalCad": 45.00,
  "taxCad": 5.85,
  "totalCad": 50.85,
  "subscriptionId": "sub_abc123"
}
```

#### Step 2: Confirm Renewal Payment

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/renew-now
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "nonce": "fake-valid-nonce"
}
```

**Response:**
```json
{
  "transactionId": "renewal_xyz789",
  "status": "settled",
  "success": true
}
```

---

### Scenario 3: Change Plan Variant (Proration)

#### Step 1: Preview Change

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/preview-change-variant
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "newPlanVariantId": "variant_2"
}
```

**Response:**
```json
{
  "prorationDeltaCad": 15.50,
  "taxCad": 2.02,
  "totalCad": 17.52,
  "daysLeft": 5
}
```

#### Step 2: Execute Change (if proration > 0)

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/change-variant-self
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "newPlanVariantId": "variant_2"
}
```

**Response (with payment required):**
```json
{
  "prorationDeltaCad": 15.50,
  "payment": {
    "clientToken": "eyJ2ZXJzaW9uIjoyLC...",
    "amountCad": 17.52
  }
}
```

#### Step 3: Confirm Adhoc Payment

```http
POST {{base_url}}/payments/adhoc/confirm
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "nonce": "fake-valid-nonce",
  "amountCad": 17.52,
  "subscriptionId": "{{subscription_id}}",
  "metadata": {
    "reason": "variant_upgrade"
  }
}
```

**Response:**
```json
{
  "transactionId": "proration_abc",
  "status": "settling",
  "success": true
}
```

---

### Scenario 4: Change Add-ons

#### Step 1: Preview Add-ons Change

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/preview-change-addons
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "addons": [
    {
      "addonTypeId": "addon_1",
      "quantity": 2
    },
    {
      "addonTypeId": "addon_2",
      "quantity": 1
    }
  ]
}
```

**Response:**
```json
{
  "prorationDeltaCad": 8.00,
  "taxCad": 1.04,
  "totalCad": 9.04,
  "daysLeft": 5
}
```

#### Step 2: Apply Add-ons Change Now

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/change-addons-self-now
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "addons": [
    {
      "addonTypeId": "addon_1",
      "quantity": 2
    }
  ]
}
```

**Response (if payment required):**
```json
{
  "prorationDeltaCad": 8.00,
  "taxCad": 1.04,
  "totalCad": 9.04,
  "daysLeft": 5,
  "payment": {
    "clientToken": "eyJ2ZXJzaW9uIjoyLC...",
    "amountCad": 9.04
  }
}
```

---

### Scenario 5: Pause/Resume Subscription

#### Pause Subscription

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/pause
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "reason": "Going on vacation"
}
```

**Response:**
```json
{
  "success": true,
  "status": "PAUSED"
}
```

#### Resume Subscription

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/resume
Authorization: Bearer {{jwt_token}}
```

**Response:**
```json
{
  "success": true,
  "status": "ACTIVE",
  "nextBillingAt": "2025-10-15T00:00:00.000Z"
}
```

---

### Scenario 6: Cancel Subscription

```http
POST {{base_url}}/subscriptions/{{subscription_id}}/cancel
Authorization: Bearer {{jwt_token}}
Content-Type: application/json

{
  "reason": "No longer need the service",
  "feedback": "Great service, just moving out of the area"
}
```

**Response:**
```json
{
  "success": true,
  "status": "CANCELLED",
  "effectiveDate": "2025-10-10T00:00:00.000Z"
}
```

---

### Scenario 7: List Payment History

```http
GET {{base_url}}/payments/history
Authorization: Bearer {{jwt_token}}
```

**Response:**
```json
{
  "items": [
    {
      "id": "payment_1",
      "createdAt": "2025-10-02T10:00:00.000Z",
      "status": "SUCCEEDED",
      "amountCad": 50.85,
      "externalId": "txn_braintree_123",
      "subscriptionId": "sub_abc123"
    }
  ]
}
```

---

## Webhook Testing

### Simulate Braintree Webhook

```http
POST {{base_url}}/payments/webhook
Content-Type: application/x-www-form-urlencoded

bt_signature=<braintree-signature>&bt_payload=<braintree-payload>
```

**Note:** Real webhook signatures must be generated by Braintree. For local testing, use Braintree's sandbox webhook testing tool or ngrok.

---

## Test Cards for Braintree Sandbox

| Card Number          | Type       | Result                    |
|----------------------|------------|---------------------------|
| 4111111111111111     | Visa       | Success                   |
| 5555555555554444     | Mastercard | Success                   |
| 378282246310005      | Amex       | Success                   |
| 4000111111111115     | Visa       | Processor Declined        |
| 4012888888881881     | Visa       | Settlement Declined       |

**CVV:** Any 3-4 digits  
**Expiration:** Any future date  
**Postal Code:** Any valid format

---

## Test Nonces (Braintree Sandbox)

For quick testing without Drop-in UI:

| Nonce | Result |
|-------|--------|
| `fake-valid-nonce` | Successful transaction |
| `fake-processor-declined-visa-nonce` | Processor declined |
| `fake-gateway-rejected-fraud-nonce` | Gateway rejected (fraud) |
| `fake-consumed-nonce` | Nonce already used (error) |

---

## Debugging Tips

### 1. Check Logs

```bash
# View API logs
tail -f apps/api/logs/app.log
```

### 2. Verify Environment Variables

```bash
# Check if Braintree credentials are set
echo $BRAINTREE_MERCHANT_ID
echo $BRAINTREE_ENVIRONMENT
```

### 3. Database Queries

```sql
-- Check subscription status
SELECT id, status, "isPastDue", "nextBillingAt" 
FROM "Subscription" 
WHERE "userId" = 'user_123';

-- Check payment records
SELECT * FROM "Payment" 
WHERE "subscriptionId" = 'sub_abc123' 
ORDER BY "createdAt" DESC;

-- Check user's Braintree customer ID
SELECT "braintreeCustomerId" FROM "User" WHERE id = 'user_123';
```

### 4. Test Braintree Connection

```bash
# Run a simple Braintree test (create this test file)
node apps/api/scripts/test-braintree.js
```

---

## Postman Collection Import

### Quick Setup

1. **Create a new Postman Collection** named "Pajis Kitchen API"
2. **Add Environment** with variables:
   - `base_url`: `http://localhost:3001`
   - `jwt_token`: (set after login)
   - `subscription_id`: (set after creating subscription)

3. **Copy requests** from this guide into your collection
4. **Set Authorization**: Use `Bearer Token` with `{{jwt_token}}`

---

## Automated Testing Script

### Bash Script (Linux/Mac)

```bash
#!/bin/bash

BASE_URL="http://localhost:3001"
EMAIL="test@example.com"
PASSWORD="Test1234!"

# 1. Register
echo "Registering user..."
curl -X POST "$BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"name\":\"Test User\"}"

# 2. Login
echo "Logging in..."
TOKEN=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" \
  | jq -r '.token')

echo "Token: $TOKEN"

# 3. Get Plans
echo "Fetching plans..."
curl -X GET "$BASE_URL/plans" \
  -H "Authorization: Bearer $TOKEN"

# Add more test steps...
```

---

## Additional Resources

- [Braintree Sandbox Dashboard](https://sandbox.braintreegateway.com)
- [Braintree Test Nonces](https://developer.paypal.com/braintree/docs/reference/general/testing/node#test-nonces)
- [API Documentation](./BRAINTREE_API_DOCUMENTATION.md)
- [Frontend Integration Guide](./FRONTEND_INTEGRATION_GUIDE.md)

---

**Last Updated:** 2025-10-02  
**API Version:** 0.1.0
