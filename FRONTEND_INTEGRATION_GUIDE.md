# 🎨 Frontend Integration Guide - Braintree/PayPal Payments

## Overview

This guide provides step-by-step instructions for integrating the Pajis Kitchen API with Braintree Drop-in UI or custom Braintree components for payment processing.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Installation](#installation)
3. [Authentication](#authentication)
4. [Payment Flows](#payment-flows)
5. [API Endpoints Reference](#api-endpoints-reference)
6. [Code Examples](#code-examples)
7. [Testing](#testing)
8. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Payment Flow Summary

1. **Get Client Token** → Call API to get Braintree client token
2. **Collect Payment** → Use Braintree Drop-in UI to collect payment nonce
3. **Confirm Payment** → Send nonce to API to complete transaction
4. **Handle Result** → Display success/error to user

---

## Installation

### Install Braintree Web SDK

```bash
npm install braintree-web braintree-web-drop-in
# or
yarn add braintree-web braintree-web-drop-in
```

### TypeScript Types (optional)

```bash
npm install --save-dev @types/braintree-web @types/braintree-web-drop-in
```

---

## Authentication

All API calls require JWT authentication. Include the token in the `Authorization` header:

```typescript
const headers = {
  'Authorization': `Bearer ${userJwtToken}`,
  'Content-Type': 'application/json'
};
```

---

## Payment Flows

### Flow 1: Initial Subscription Setup

```
┌─────────────┐
│   Customer  │
└──────┬──────┘
       │
       │ 1. Choose Plan
       ▼
┌─────────────────────────────────────┐
│  POST /subscriptions                │
│  → Create subscription              │
└──────┬──────────────────────────────┘
       │
       │ 2. Get client token
       ▼
┌─────────────────────────────────────┐
│  POST /payments/client-token        │
│  → Returns: { clientToken, ... }    │
└──────┬──────────────────────────────┘
       │
       │ 3. Load Braintree Drop-in
       ▼
┌─────────────────────────────────────┐
│  Braintree Drop-in UI               │
│  → Customer enters payment details  │
│  → Returns: payment nonce           │
└──────┬──────────────────────────────┘
       │
       │ 4. Submit payment
       ▼
┌─────────────────────────────────────┐
│  POST /payments/confirm             │
│  → Process payment with nonce       │
│  → Vault payment method             │
└──────┬──────────────────────────────┘
       │
       │ 5. Success!
       ▼
┌─────────────────────────────────────┐
│  Subscription Active                │
│  Payment method saved for renewals  │
└─────────────────────────────────────┘
```

### Flow 2: Manual Renewal Payment (Past Due)

```
User visits "Pay Now" for overdue subscription
       ↓
GET /subscriptions/:id/renewal-client-token
       ↓
Braintree Drop-in collects payment
       ↓
POST /subscriptions/:id/renew-now
       ↓
Payment processed, subscription reactivated
```

### Flow 3: Proration Payment (Upgrade/Downgrade)

```
User changes plan variant
       ↓
If proration > 0:
  → GET /subscriptions/:id/change-variant-self
  → Returns { payment: { clientToken, amountCad } }
       ↓
  → Show Braintree Drop-in
       ↓
  → User confirms with nonce
       ↓
  → POST /payments/adhoc/confirm (with nonce)
       ↓
Variant changed, payment completed
```

---

## API Endpoints Reference

### 1. Get Client Token for New Subscription

**Endpoint:** `POST /payments/client-token`

**Request:**
```json
{
  "subscriptionId": "sub_abc123"
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uI...",
  "subscriptionId": "sub_abc123",
  "subtotalCad": 45.00,
  "taxCad": 5.85,
  "totalCad": 50.85
}
```

---

### 2. Confirm Payment with Nonce

**Endpoint:** `POST /payments/confirm`

**Request:**
```json
{
  "nonce": "fake-valid-nonce",
  "subscriptionId": "sub_abc123"
}
```

**Response:**
```json
{
  "transactionId": "txn_xyz789",
  "status": "settled",
  "success": true
}
```

---

### 3. Get Client Token for Adhoc Payment (Proration)

**Endpoint:** `POST /payments/adhoc/client-token`

**Request:**
```json
{
  "amountCad": 15.50,
  "metadata": {
    "reason": "upgrade_proration",
    "subscriptionId": "sub_abc123"
  }
}
```

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uI...",
  "amountCad": 15.50,
  "customerId": "cust_123"
}
```

---

### 4. Confirm Adhoc Payment

**Endpoint:** `POST /payments/adhoc/confirm`

**Request:**
```json
{
  "nonce": "fake-valid-nonce",
  "amountCad": 15.50,
  "metadata": {
    "reason": "upgrade_proration"
  },
  "subscriptionId": "sub_abc123"
}
```

**Response:**
```json
{
  "transactionId": "txn_abc456",
  "status": "settling",
  "success": true
}
```

---

### 5. Manual Renewal (Pay Now for Past Due)

**Get Token:**
`GET /subscriptions/:subscriptionId/renewal-client-token`

**Response:**
```json
{
  "clientToken": "eyJ2ZXJzaW9uI...",
  "subtotalCad": 45.00,
  "taxCad": 5.85,
  "totalCad": 50.85,
  "subscriptionId": "sub_abc123"
}
```

**Submit Payment:**
`POST /subscriptions/:subscriptionId/renew-now`

**Request:**
```json
{
  "nonce": "fake-valid-nonce"
}
```

**Response:**
```json
{
  "transactionId": "txn_renewal_123",
  "status": "settled",
  "success": true
}
```

---

## Code Examples

### React: Initial Subscription Payment

```typescript
import { useEffect, useState } from 'react';
import dropin from 'braintree-web-drop-in';

function SubscriptionPayment({ subscriptionId, totalCad }) {
  const [dropinInstance, setDropinInstance] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function setupDropin() {
      try {
        // Step 1: Get client token from your API
        const tokenRes = await fetch('http://localhost:3001/payments/client-token', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ subscriptionId })
        });
        
        const { clientToken } = await tokenRes.json();

        // Step 2: Create Braintree Drop-in
        const instance = await dropin.create({
          authorization: clientToken,
          container: '#dropin-container',
          paypal: {
            flow: 'vault',  // For saving payment method
            buttonStyle: {
              color: 'blue',
              shape: 'rect',
              size: 'responsive'
            }
          },
          card: {
            cardholderName: {
              required: true
            }
          }
        });

        setDropinInstance(instance);
      } catch (error) {
        console.error('Dropin setup failed:', error);
      }
    }

    setupDropin();

    // Cleanup
    return () => {
      if (dropinInstance) {
        dropinInstance.teardown();
      }
    };
  }, [subscriptionId]);

  async function handlePayment() {
    if (!dropinInstance) return;

    setLoading(true);
    try {
      // Step 3: Request payment nonce from Braintree
      const { nonce } = await dropinInstance.requestPaymentMethod();

      // Step 4: Send nonce to your API to complete payment
      const confirmRes = await fetch('http://localhost:3001/payments/confirm', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nonce,
          subscriptionId
        })
      });

      const result = await confirmRes.json();

      if (result.success) {
        alert('Payment successful! Your subscription is now active.');
        window.location.href = '/dashboard';
      } else {
        alert('Payment failed: ' + result.error);
      }
    } catch (error) {
      console.error('Payment failed:', error);
      alert('Payment processing error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="payment-container">
      <h2>Complete Your Payment</h2>
      <p>Total: ${totalCad.toFixed(2)} CAD</p>
      
      <div id="dropin-container"></div>
      
      <button 
        onClick={handlePayment} 
        disabled={loading || !dropinInstance}
        className="pay-button"
      >
        {loading ? 'Processing...' : `Pay $${totalCad.toFixed(2)}`}
      </button>
    </div>
  );
}

export default SubscriptionPayment;
```

---

### React: Proration Payment for Upgrade

```typescript
function UpgradeWithProration({ subscriptionId, newVariantId }) {
  const [prorationData, setProrationData] = useState(null);
  const [showPayment, setShowPayment] = useState(false);

  async function handleUpgrade() {
    // Step 1: Preview the upgrade
    const previewRes = await fetch(
      `http://localhost:3001/subscriptions/${subscriptionId}/preview-change-variant`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newPlanVariantId: newVariantId })
      }
    );

    const preview = await previewRes.json();
    
    if (preview.prorationDeltaCad > 0) {
      // Proration payment required
      const changeRes = await fetch(
        `http://localhost:3001/subscriptions/${subscriptionId}/change-variant-self`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('jwt')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ 
            newPlanVariantId: newVariantId 
          })
        }
      );

      const data = await changeRes.json();
      
      if (data.payment) {
        setProrationData(data.payment);
        setShowPayment(true);
      }
    } else {
      // No payment needed
      alert('Upgrade successful!');
    }
  }

  if (showPayment && prorationData) {
    return (
      <SubscriptionPayment 
        clientToken={prorationData.clientToken}
        amountCad={prorationData.amountCad}
        subscriptionId={subscriptionId}
      />
    );
  }

  return (
    <button onClick={handleUpgrade}>
      Upgrade Plan
    </button>
  );
}
```

---

### Vue.js: Braintree Drop-in

```vue
<template>
  <div class="payment-form">
    <h2>Complete Your Payment</h2>
    <p>Total: ${{ totalCad.toFixed(2) }} CAD</p>
    
    <div ref="dropinContainer" id="dropin-container"></div>
    
    <button 
      @click="processPayment" 
      :disabled="loading || !dropinInstance"
    >
      {{ loading ? 'Processing...' : `Pay $${totalCad.toFixed(2)}` }}
    </button>
  </div>
</template>

<script>
import dropin from 'braintree-web-drop-in';

export default {
  name: 'PaymentForm',
  props: ['subscriptionId', 'totalCad'],
  data() {
    return {
      dropinInstance: null,
      loading: false
    };
  },
  async mounted() {
    await this.setupDropin();
  },
  beforeUnmount() {
    if (this.dropinInstance) {
      this.dropinInstance.teardown();
    }
  },
  methods: {
    async setupDropin() {
      try {
        const response = await fetch('http://localhost:3001/payments/client-token', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.getToken()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ subscriptionId: this.subscriptionId })
        });
        
        const { clientToken } = await response.json();

        this.dropinInstance = await dropin.create({
          authorization: clientToken,
          container: this.$refs.dropinContainer,
          paypal: { flow: 'vault' }
        });
      } catch (error) {
        console.error('Setup failed:', error);
      }
    },
    async processPayment() {
      this.loading = true;
      try {
        const { nonce } = await this.dropinInstance.requestPaymentMethod();
        
        const response = await fetch('http://localhost:3001/payments/confirm', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.getToken()}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            nonce,
            subscriptionId: this.subscriptionId
          })
        });

        const result = await response.json();
        
        if (result.success) {
          this.$router.push('/dashboard');
        } else {
          alert('Payment failed');
        }
      } catch (error) {
        console.error('Payment error:', error);
      } finally {
        this.loading = false;
      }
    },
    getToken() {
      return localStorage.getItem('jwt');
    }
  }
};
</script>
```

---

## Testing

### Sandbox Test Cards (Braintree)

Use these test cards in the Braintree Sandbox environment:

| Card Number         | Type       | CVV | Result  |
|---------------------|------------|-----|---------|
| 4111 1111 1111 1111 | Visa       | Any | Success |
| 5555 5555 5555 4444 | Mastercard | Any | Success |
| 3782 822463 10005   | Amex       | Any | Success |

**Expiration:** Any future date  
**Postal Code:** Any valid format

### PayPal Sandbox

Use Braintree's sandbox PayPal buyer account:
- **Email:** Provided in Braintree sandbox dashboard
- **Password:** Provided in Braintree sandbox dashboard

### Testing Webhooks Locally

Use ngrok to expose your local server:

```bash
ngrok http 3001
```

Then update your Braintree webhook URL to:
```
https://your-ngrok-url.ngrok.io/payments/webhook
```

---

## Troubleshooting

### Common Issues

#### 1. **"Invalid client token" error**

**Cause:** Token expired or malformed  
**Solution:** Request a new client token. Tokens expire after ~24 hours.

#### 2. **CORS errors**

**Cause:** Frontend domain not whitelisted  
**Solution:** Ensure your API has CORS configured properly:

```typescript
// In main.ts or app configuration
app.enableCors({
  origin: 'http://localhost:3000',  // Your frontend URL
  credentials: true
});
```

#### 3. **Payment method not vaulted**

**Cause:** Missing `storeInVaultOnSuccess: true` in transaction options  
**Solution:** Already configured in the API. Ensure you're using the `/payments/confirm` endpoint.

#### 4. **Webhook signature validation failed**

**Cause:** Incorrect webhook signature parsing  
**Solution:** Ensure raw body is available. Check `main.ts` configuration for webhook route.

---

## Additional Resources

- [Braintree Drop-in UI Documentation](https://developer.paypal.com/braintree/docs/guides/drop-in/overview)
- [Braintree Web SDK Reference](https://braintree.github.io/braintree-web/current/)
- [PayPal Sandbox Testing](https://developer.paypal.com/tools/sandbox/)
- [API Documentation](./BRAINTREE_API_DOCUMENTATION.md)

---

## Support

For questions or issues:
- Check the [Troubleshooting](#troubleshooting) section
- Review the [API Documentation](./BRAINTREE_API_DOCUMENTATION.md)
- Contact the backend team

---

**Last Updated:** 2025-10-02  
**API Version:** 0.1.0
