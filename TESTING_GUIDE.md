# Pajis Tiffin - Manual Testing Guide

## Prerequisites Checklist
✅ Redis running (Docker: `docker ps | findstr redis`)
✅ Stripe CLI webhook forwarding (`stripe listen --forward-to localhost:4000/api/payments/webhook`)
✅ API server running (`npm run dev` in `apps/api/`)
✅ Web server running (`npm run dev` in `apps/web/`)

## Testing URLs
- **Web App**: http://localhost:3000
- **API Health**: http://localhost:4000/api/health
- **Admin Dashboard**: http://localhost:3000/admin

---

## 1. Scheduled Plan Changes Testing

### Setup
1. Navigate to http://localhost:3000
2. Sign in as a test user or create a new account
3. Subscribe to a plan (Basic or Premium)

### Test Cases

#### A. Schedule Plan Variant Change
1. **Navigate** to Account → Subscriptions
2. **Click** on your active subscription
3. **Choose** "Schedule Plan Change" 
4. **Select** a different plan variant (e.g., Basic → Premium)
5. **Verify** the change shows as "Scheduled" with renewal date
6. **Check** that current billing continues unchanged

#### B. Verify Audit Logging
1. **Check database** or admin panel for audit logs
2. **Confirm** entries for:
   - `PLAN_CHANGE_SCHEDULED`
   - User ID, old plan, new plan, effective date
   - Price difference calculations

#### C. Test Renewal Processing
1. **Option 1 - Manual Trigger**: Use admin panel to trigger renewal
2. **Option 2 - API Call**: POST to `/api/renewals/trigger` with subscription ID
3. **Verify** after renewal:
   - Plan variant has changed
   - Billing amount updated to new plan price
   - Audit log shows `PLAN_CHANGE_APPLIED`
   - Customer invoice reflects new pricing

---

## 2. Cutoff Window Enforcement Testing

### Setup
Configure `CUTOFF_HOURS_BEFORE_RENEWAL=24` in your API `.env` file

### Test Cases

#### A. Within Cutoff Window
1. **Create** a subscription with next billing date within 24 hours
2. **Attempt** immediate plan change via UI
3. **Expected**: Error message "Changes not allowed within 24 hours of renewal"
4. **Verify**: Only "Schedule for next renewal" option available

#### B. Outside Cutoff Window  
1. **Create** a subscription with next billing date > 24 hours away
2. **Attempt** immediate plan change
3. **Expected**: Both immediate and scheduled change options available
4. **Test**: Both options work correctly

#### C. API Level Enforcement
1. **Direct API calls** to change subscription endpoints
2. **Within cutoff**: Should return 400 error with cutoff message
3. **Outside cutoff**: Should process normally

---

## 3. Scheduled Add-ons Testing

### Test Cases

#### A. Add New Add-on at Renewal
1. **Navigate** to subscription details
2. **Click** "Manage Add-ons"
3. **Schedule** new add-on (e.g., Extra Meals) for next renewal
4. **Verify** shows as "Scheduled to add"
5. **Confirm** pricing preview includes add-on cost

#### B. Remove Add-on at Renewal
1. **For existing add-on**, select "Remove at renewal"
2. **Verify** shows as "Scheduled to remove"  
3. **Confirm** pricing preview excludes add-on cost

#### C. Modify Add-on Quantity
1. **Change** add-on quantity for next renewal
2. **Verify** quantity change is scheduled
3. **Check** pricing calculations are correct

#### D. Test Renewal Application
1. **Trigger renewal** (manual or API)
2. **Verify** all scheduled add-on changes apply:
   - New add-ons are active
   - Removed add-ons are inactive
   - Quantities are updated
   - Invoice reflects all changes

---

## 4. Dunning and Retry Flows Testing

### Setup - Force Payment Failures
1. **Use Stripe test cards** that fail:
   - `4000000000000002` (Card declined)
   - `4000000000000069` (Expired card)
   - `4000000000000119` (Processing error)

### Test Cases

#### A. Initial Payment Failure
1. **Create subscription** with failing test card
2. **Verify** payment fails gracefully
3. **Check** subscription status remains active temporarily
4. **Confirm** dunning process initiates

#### B. Retry Attempts
1. **Configure** `DUNNING_RETRY_ATTEMPTS=3` in API `.env`
2. **Monitor** retry attempts in database/logs
3. **Verify** retry schedule (e.g., day 1, 3, 7)
4. **Check** email notifications sent for each retry

#### C. Customer Recovery Flow
1. **Navigate** to account billing during dunning
2. **Verify** "Update Payment Method" option available
3. **Update** to working card (`4242424242424242`)
4. **Click** "Retry Payment Now"
5. **Confirm** subscription reactivates immediately

#### D. Final Failure and Cancellation
1. **Let all retry attempts fail**
2. **Verify** subscription cancels after final attempt
3. **Check** customer receives cancellation email
4. **Confirm** access is restricted appropriately

---

## 5. Integration Testing Scenarios

### A. Complex Workflow Test
1. **Subscribe** to Basic plan with 2 add-ons
2. **Schedule** upgrade to Premium + 1 new add-on
3. **Let payment fail** at renewal
4. **During dunning**, update payment method
5. **Verify** all changes apply when payment succeeds

### B. Edge Case Testing
1. **Multiple scheduled changes** on same subscription
2. **Cancellation** with scheduled changes pending
3. **Plan changes** during dunning period
4. **Rapid succession** of change requests

---

## Verification Points

### Database Checks
- `subscriptions` table: status, plan_variant_id, next_billing_date
- `subscription_addons` table: active status, scheduled changes
- `audit_logs` table: all change events logged
- `invoices` table: proper amounts and line items

### Email Notifications
- Payment failure notifications
- Dunning retry warnings  
- Successful payment confirmations
- Plan change confirmations
- Cancellation notices

### Admin Dashboard Verification
- Subscription overview shows correct statuses
- Failed payment reports
- Dunning queue management
- Revenue analytics accuracy

---

## Troubleshooting Common Issues

### API Server Won't Start
- Check `.env` file has all required variables
- Verify database connection
- Ensure Redis is accessible
- Check for port conflicts

### Payment Webhooks Not Working
- Verify Stripe CLI is running and forwarding
- Check webhook endpoint responds with 200
- Validate webhook signature verification
- Monitor API logs for webhook processing

### Frontend Errors
- Check browser console for API connection issues
- Verify API server is responding
- Check NextAuth configuration
- Monitor network tab for failed requests

---

## Success Criteria

✅ All scheduled changes apply correctly at renewal
✅ Cutoff window prevents inappropriate immediate changes  
✅ Dunning process recovers failed payments
✅ All changes are properly audited and logged
✅ Email notifications are sent appropriately
✅ Admin dashboard shows accurate data
✅ Payment integrations work end-to-end

Once all tests pass, your system is ready for production deployment!