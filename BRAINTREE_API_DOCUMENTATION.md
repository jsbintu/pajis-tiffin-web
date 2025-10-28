# Braintree/PayPal Payment API Documentation

## Overview

The Pajis Kitchen API now uses **Braintree** (PayPal's payment platform) instead of Stripe. This enables support for PayPal, credit/debit cards, and other payment methods supported by Braintree.

### Key Changes from Stripe

- **Client Token** replaces Payment Intent for frontend initialization
- **Payment Nonce** flow: Frontend collects payment info via Braintree Drop-in UI and sends nonce to backend
- **Vaulted Payment Methods**: Payment methods are automatically stored in Braintree Vault for recurring renewals
- **Off-session Charging**: Renewals use vaulted payment methods without user interaction

---

## Environment Variables

Add these to your `.env` files:

```env
# Braintree Configuration
BRAINTREE_MERCHANT_ID=your_merchant_id
BRAINTREE_PUBLIC_KEY=your_public_key
BRAINTREE_PRIVATE_KEY=your_private_key
BRAINTREE_ENVIRONMENT=sandbox  # or "production"
```

---

## API Endpoints

### 1. Create Payment (New Subscription)

#### Step 1: Get Client Token
**POST** `/api/payments/client-token`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "planVariantId": "plan_variant_123",
  "province": "ON",
  "addons": [
    { "addonTypeId": "addon_123", "quantity": 2 }
  ]
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uIjoyLCJ...",
  "subtotalCad": 105.00,
  "taxRate": 0.13,
  "taxCad": 13.65,
  "totalCad": 118.65,
  "customerId": "bt_customer_123"
}
```

**Frontend Flow:**
1. Call this endpoint to get `clientToken`
2. Initialize Braintree Drop-in UI with the token:
```javascript
braintree.dropin.create({
  authorization: clientToken,
  container: '#dropin-container'
}, (err, dropinInstance) => {
  // User selects payment method
});
```

#### Step 2: Confirm Payment
**POST** `/api/payments/confirm`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "nonce": "fake-valid-nonce",  // From Braintree Drop-in UI
  "planVariantId": "plan_variant_123",
  "province": "ON",
  "addons": [
    { "addonTypeId": "addon_123", "quantity": 2 }
  ],
  "vaultPaymentMethod": true  // optional, defaults to true
}
```

**Response:**
```json
{
  "transactionId": "bt_transaction_xyz",
  "status": "settled",
  "success": true
}
```

---

### 2. Adhoc Payment (Proration, Admin Charges)

#### Step 1: Get Adhoc Client Token
**POST** `/api/payments/adhoc-client-token`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "amountCad": 25.50,
  "metadata": { "reason": "proration", "subscriptionId": "sub_123" }
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uIjoyLCJ...",
  "amountCad": 25.50,
  "customerId": "bt_customer_123"
}
```

#### Step 2: Confirm Adhoc Payment
**POST** `/api/payments/adhoc-confirm`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "nonce": "fake-valid-nonce",
  "amountCad": 25.50,
  "subscriptionId": "sub_123",  // optional
  "metadata": { "reason": "proration" }
}
```

**Response:**
```json
{
  "transactionId": "bt_transaction_abc",
  "status": "settling",
  "success": true
}
```

---

### 3. Manual Renewal Payment (Pay Now for Overdue Subscription)

#### Step 1: Get Renewal Client Token
**POST** `/api/payments/renewal-client-token`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "subscriptionId": "sub_123"
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uIjoyLCJ...",
  "subtotalCad": 105.00,
  "taxCad": 13.65,
  "totalCad": 118.65,
  "subscriptionId": "sub_123"
}
```

#### Step 2: Confirm Renewal Payment
**POST** `/api/payments/renewal-confirm`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "subscriptionId": "sub_123",
  "nonce": "fake-valid-nonce"
}
```

**Response:**
```json
{
  "transactionId": "bt_transaction_renewal",
  "status": "settled",
  "success": true
}
```

**Note:** This endpoint also clears the `isPastDue` flag if payment succeeds.

---

### 4. Webhook Handler

**POST** `/api/payments/webhook?bt_signature=<signature>`

**Headers:**
```
Content-Type: application/json
```

**Request Body:** Raw Braintree webhook payload

**Handled Events:**
- `transaction_settled`
- `transaction_settlement_confirmed` → Updates payment status to `SUCCEEDED`
- `transaction_settlement_declined`
- `transaction_failed` → Updates payment status to `FAILED`

**Response:**
```json
{
  "received": true
}
```

---

### 5. List User Payments

**GET** `/api/payments/mine`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "items": [
    {
      "id": "payment_123",
      "createdAt": "2025-10-01T12:00:00Z",
      "status": "SUCCEEDED",
      "amountCad": "118.65",
      "externalId": "bt_transaction_xyz",
      "subscriptionId": "sub_123"
    }
  ]
}
```

---

### 6. Download Invoice PDF

**GET** `/api/payments/:id/invoice.pdf`

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:** PDF file stream

---

## Backend Internal: Off-Session Charging (Renewals)

The `RenewalsService` now uses `PaymentsService.chargeOffSession()` for automatic renewals:

```typescript
// In RenewalsService.processRenewal()
const result = await this.payments.chargeOffSession(
  customerId,      // Braintree customer ID
  totalCad,        // Amount to charge
  subscriptionId   // For payment record
);

if (result.success) {
  // Schedule next renewal
} else {
  // Handle dunning retry
}
```

**How it works:**
1. User's first payment vaults their payment method in Braintree
2. Renewals fetch the default vaulted payment method
3. Charge is created using `paymentMethodToken` (off-session)
4. If successful, next renewal is scheduled; if failed, dunning logic retries

---

## Payment Status Flow

```
PENDING → SUCCEEDED  (transaction settled)
        → FAILED     (transaction declined/failed)
```

**Braintree Transaction Statuses:**
- `settled` / `settling` → Maps to `SUCCEEDED`
- `failed` / `processor_declined` → Maps to `FAILED`

---

## Frontend Integration Guide

### Install Braintree Web Drop-in

```bash
npm install braintree-web-drop-in
```

### Example React Component

```tsx
import dropin from 'braintree-web-drop-in';
import { useState, useEffect } from 'react';

function PaymentForm({ planVariantId, addons }) {
  const [dropinInstance, setDropinInstance] = useState(null);
  const [clientToken, setClientToken] = useState('');

  useEffect(() => {
    // Step 1: Get client token
    fetch('/api/payments/client-token', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${yourJwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ planVariantId, province: 'ON', addons }),
    })
    .then(res => res.json())
    .then(data => {
      setClientToken(data.clientToken);
      
      // Step 2: Initialize Drop-in UI
      dropin.create({
        authorization: data.clientToken,
        container: '#dropin-container',
        paypal: { flow: 'vault' },  // Enable PayPal
      }, (err, instance) => {
        if (err) console.error(err);
        else setDropinInstance(instance);
      });
    });
  }, []);

  const handlePayment = async () => {
    // Step 3: Request payment nonce
    const { nonce } = await dropinInstance.requestPaymentMethod();

    // Step 4: Confirm payment
    const response = await fetch('/api/payments/confirm', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${yourJwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        nonce, 
        planVariantId, 
        province: 'ON', 
        addons 
      }),
    });

    const result = await response.json();
    if (result.success) {
      console.log('Payment successful!', result.transactionId);
    }
  };

  return (
    <div>
      <div id="dropin-container"></div>
      <button onClick={handlePayment}>Pay Now</button>
    </div>
  );
}
```

---

## Database Schema Changes

### User Model
```typescript
model User {
  id                  String   @id @default(cuid())
  email               String?  @unique
  name                String?
  braintreeCustomerId String?  @unique  // NEW: Braintree customer ID
  // ... other fields
}
```

### Payment Model
```typescript
model Payment {
  id             String    @id @default(cuid())
  subscriptionId String?
  provider       String    // "BRAINTREE" instead of "STRIPE"
  status         String    // "SUCCEEDED", "FAILED", "PENDING"
  amountCad      Decimal
  externalId     String?   // Braintree transaction ID
  metadata       Json?
  createdAt      DateTime  @default(now())
}
```

---

## Testing with Sandbox

### Test Payment Methods

**Credit Cards:**
- Visa: `4111111111111111`
- Mastercard: `5555555555554444`
- Discover: `6011111111111117`

**Test Nonces (for Drop-in):**
- Success: `fake-valid-nonce`
- Processor Declined: `fake-processor-declined-visa-nonce`
- Gateway Rejected: `fake-gateway-rejected-fraud-nonce`

### PayPal Sandbox
- Use PayPal sandbox accounts from your Braintree dashboard
- Test flow: Select PayPal → Login with sandbox account → Authorize

---

## Migration Notes for Frontend

### Old Stripe Flow → New Braintree Flow

| Stripe | Braintree |
|--------|-----------|
| `POST /api/payments/intent` | `POST /api/payments/client-token` |
| Frontend: `stripe.confirmCardPayment(clientSecret)` | Frontend: `dropinInstance.requestPaymentMethod()` |
| Backend: Webhook handles `payment_intent.succeeded` | `POST /api/payments/confirm` with nonce |
| `POST /api/payments/setup-intent` | (Vaulting handled automatically during first payment) |

---

## Troubleshooting

### "No payment method on file" error during renewals
- User needs to complete at least one payment that vaults their payment method
- Check `User.braintreeCustomerId` exists
- Verify payment method is stored in Braintree vault

### Webhook not receiving events
- Configure webhook URL in Braintree dashboard: `https://yourdomain.com/api/payments/webhook`
- Ensure webhook includes `bt_signature` query parameter

### Transaction status "settling" not updating
- Webhooks may take time to arrive
- Manually check transaction status in Braintree dashboard
- Verify webhook handler is processing events correctly

---

## Support

For Braintree-specific issues:
- [Braintree Documentation](https://developer.paypal.com/braintree/docs)
- [Drop-in UI Guide](https://developer.paypal.com/braintree/docs/guides/drop-in/overview)
- [Webhook Reference](https://developer.paypal.com/braintree/docs/guides/webhooks)
