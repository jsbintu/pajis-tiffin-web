# ADR 0002: Payments Strategy (Stripe, Interac e‑Transfer, Moneris)

Date: 2025-09-27

## Status
Accepted (validate bank integrations during implementation)

## Context
Canadian customers frequently use debit and Interac e‑Transfer. Card rails via Stripe are reliable for credit/debit (Visa/MC). Interac e‑Transfer requires bank APIs or third-party facilitators to automate reconciliation. Moneris offers strong Canadian coverage and may support Interac Online or alternative flows depending on bank partnerships.

## Decision
1. Primary processor: Stripe for card payments and wallets (Apple Pay/Google Pay)
2. Secondary: Interac e‑Transfer for customers who prefer sending money via email; automate reconciliation via bank APIs/alerts where available
3. Tertiary: Moneris optional for better debit/Interac coverage and redundancy
4. Implement webhook-based accounting; payments table stores only provider IDs/statuses; no PANs or bank credentials stored

## Implementation Notes
- Build a payment router to select provider based on method and availability
- Add robust webhook signature verification and idempotency keys
- For Interac: Use Autodeposit + Request Money flows where supported; otherwise manual reconciliation queue with staff approval
- Refunds handled through provider API; maintain audit trail

## Risks
- Interac integrations vary by bank; confirm API access, fees, and SLAs
- Provider downtime → failover to alternate method when possible
- Chargeback/Dispute handling policies differ

## Measures of Success
- >99% payment completion rate
- <1% refund/chargeback rate on card transactions
- Reconciliation SLA < 15 minutes for Interac during business hours