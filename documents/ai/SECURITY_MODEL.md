# Security Model for Pajis Kitchen

This document defines how we protect user data, payments, and operations for a Canadian tiffin service.

## Data Classification
- Public: Menu images, marketing content
- Internal: Operational metrics, kitchen schedules
- Confidential (PII): Names, emails, phone numbers, addresses
- Restricted (Payment): Payment tokens/IDs (never store raw card data)

## Authentication & Authorization
- Web: NextAuth.js with OAuth (Google/Apple), email pass, and JWT sessions
- Mobile: OAuth via Expo AuthSession; biometric unlock (FaceID/TouchID)
- Token Security: Short-lived access tokens + refresh rotation; revoke on logout
- RBAC: Roles Customer, Kitchen Staff, Delivery, Admin; enforce at API, DB row, and UI levels

## Secrets Management
- Never commit secrets. Use a secret manager (1Password Secrets, Doppler, or AWS SSM)
- Rotate secrets quarterly or on incident
- Sensitive env variables are required for CI/CD workflows; never echoed to logs

## Transport & Storage Security
- TLS 1.2+ across all endpoints; HSTS for web
- Certificate pinning on mobile
- Database at-rest encryption; column-level encryption for sensitive fields (phone)
- S3 object encryption (AES-256 or KMS)

## API Security
- Input validation with Zod for all endpoints
- Global rate limiting (sliding window) and per-IP throttling on auth endpoints
- CORS restricted to first-party domains
- CSRF protection for web forms
- Webhook signature verification (Stripe/Moneris)

## Payment Security
- PCI DSS SAQ-A: All card data handled by provider (Stripe/Moneris)
- Interac e-Transfer: Implement webhook/notification-based reconciliation only through supported banking APIs or third-party providers; never process raw banking credentials
- Store only provider IDs and statuses; never PANs

## Logging & Auditing
- Structured logs (JSON) with Winston; redact PII automatically
- Audit trail for sensitive actions (refunds, role changes)
- Retention: 30–90 days in hot storage, 1 year in cold storage

## Threat Modeling Highlights
- Credential stuffing → Defend with rate limiting + optional CAPTCHA after N failures
- JWT theft → Short TTL, refresh rotation, device-bound tokens, logout all sessions
- CSRF/XSS → SameSite cookies, CSP headers, input escaping, trusted HTML-only
- SSRF on webhooks → Strict allowlist of provider IPs/domains
- Replay attacks on webhooks → Verify timestamps + nonces

## Incident Response
- Pager duty for P1 incidents; triage within 15 minutes
- Playbooks for DB outage, payment provider outage, auth failures
- Forensic logs preserved; rotate keys if compromise suspected

## Compliance (Canada)
- PIPEDA: Data access and deletion requests supported
- Provincial tax compliance; records retained for CRA audits
- CASL: SMS/email consent management and unsubscribe flows

## Security Testing
- Automated SAST (ESLint, TypeScript), dependency scanning (npm audit + Snyk)
- DAST in staging (OWASP ZAP) for critical routes
- Regular pentest before major releases
