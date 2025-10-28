# Test Strategy for Pajis Kitchen

## Pyramid
- Unit tests: 60–70% (pure functions, reducers/stores, utilities)
- Integration tests: 20–30% (API modules with DB/Redis via test containers)
- E2E tests: 10–15% (Playwright for web; Detox or Maestro for mobile smoke tests)

## Scopes
- Web: components with React Testing Library; Playwright flows (signup → order → pay → track)
- API: Jest + supertest; contract tests for tRPC procedures; webhook handlers with signature validation
- Mobile: Jest + react-native-testing-library; minimal e2e with device farms as budget allows

## Data & Isolation
- Use test containers for Postgres (PostGIS) and Redis; reset DB per test file with transactions
- Seed minimal fixtures (meals, taxes, users)

## Non-functional
- Performance: k6 or Artillery for peak order windows
- Security: ZAP baseline scan in CI for staging
- Accessibility: @axe-core/react (web)

## CI Gates
- Type checks, lint, unit tests on every PR
- E2E and load tests on main and nightly
- Coverage target: 80% lines/branches for core packages
