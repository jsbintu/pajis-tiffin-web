# ADR 0001: Tech Stack and Architecture

Date: 2025-09-27

## Status
Accepted

## Context
Pajis Kitchen requires a multi-platform experience (web, mobile, admin, kitchen, delivery) with real-time updates, subscription billing, Canadian tax and payments, and offline capabilities.

## Decision
- Monorepo: Turborepo (workspaces: apps + packages)
- Web: Next.js 14 (App Router) + Tailwind + Shadcn/ui
- Mobile: React Native + Expo + NativeWind + MMKV
- Backend: NestJS + tRPC for internal RPC, REST for webhooks; GraphQL optional for admin
- Database: PostgreSQL + Prisma + PostGIS
- Realtime: Socket.io with Redis adapter
- Queue/Cache: Redis + BullMQ
- Payments: Stripe (primary), Interac e-Transfer (bank/third-party), Moneris (optional)
- Observability: OTel + Prometheus + Grafana, Sentry for errors

## Alternatives Considered
- Remix or SvelteKit: great DX but team familiarity and ecosystem favored Next.js
- Firebase/Supabase-only backend: fast start but limited workflow control and on-prem flexibility
- Kafka/NATS for events: powerful but overkill for initial scale; Redis Streams sufficient now
- Temporal for workflows: considered for subscriptions/fulfillment; reserved for future if job complexity increases

## Consequences
- Excellent DX and type safety with tRPC/Prisma
- Simple yet scalable realtime using Socket.io + Redis
- Geospatial features unlocked by PostGIS for delivery zones and tracking
- Dual-payment strategy covers Canadian market realities
