# Observability Plan (OpenTelemetry-first)

## Goals
- Fast incident detection, low MTTR
- Business and technical visibility across web, mobile, and API

## Tools
- Tracing: OpenTelemetry SDKs → OTLP exporter
- Metrics: Prometheus, Grafana dashboards
- Errors: Sentry (web/mobile/API)
- Logs: JSON logs via Winston → Log shipping (e.g., Grafana Loki or CloudWatch)

## Traces
- Instrument HTTP servers/clients, database, Redis, and Socket.io
- Propagate trace context (W3C traceparent) across web → API → DB
- Key spans: checkout, create-order, process-payment, update-status, deliver-order

## Metrics (Golden Signals)
- API latency (p95/p99), throughput (RPS), error rate
- DB query duration and slow query count
- Queue length and job processing time
- Web Vitals (LCP, FID, CLS)
- Mobile crash-free sessions and cold start time

## Dashboards
- Orders funnel (created → paid → prepared → delivered)
- Payment success rate per provider (Stripe vs Interac vs Moneris)
- Delivery performance & on-time rate
- Subscription churn and renewals

## Alerts
- API error rate > 2% for 5 minutes (P1)
- Payment success rate drops by 10% (P1)
- DB latency p95 > 300ms (P2)
- Web LCP > 2.5s for 10 minutes (P2)

## Sampling & Retention
- Traces: 10–20% head-based sampling in prod; 100% for errors
- Metrics: 15–30s scrape interval
- Logs: 30 days hot, 180 days cold

## Instrumentation Checklist
- [ ] API: NestJS OpenTelemetry module (http, prisma, redis)
- [ ] Web: Next.js with @opentelemetry/api and custom fetch wrapper
- [ ] Mobile: React Native Sentry + custom app timing events
- [ ] Socket.io: custom span around message handlers
- [ ] Jobs: wrap BullMQ processors with spans
