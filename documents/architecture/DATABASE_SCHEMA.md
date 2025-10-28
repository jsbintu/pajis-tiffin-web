# Pajis Kitchen Database Schema (High Level)

This document outlines a production-ready relational model optimized for a tiffin service with geospatial delivery and subscriptions.

Note: Prisma will generate the schema, but these SQL examples highlight structure, indexes, and constraints. Use PostGIS for geospatial features.

## Extensions
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- for gen_random_uuid
```

## Core Entities

### users
```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           CITEXT UNIQUE NOT NULL,
  password_hash   TEXT,
  name            TEXT,
  phone           TEXT,
  role            TEXT NOT NULL CHECK (role IN ('CUSTOMER','KITCHEN_STAFF','DELIVERY','ADMIN')),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_role ON users(role);
```

### addresses
```sql
CREATE TABLE addresses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  label        TEXT,                         -- e.g., Home, Work
  street       TEXT NOT NULL,
  city         TEXT NOT NULL,
  province     TEXT NOT NULL,                -- for HST/GST calc
  postal_code  TEXT NOT NULL,
  coordinates  GEOGRAPHY(POINT, 4326),       -- lon/lat
  is_default   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_addresses_user ON addresses(user_id);
CREATE INDEX idx_addresses_geo ON addresses USING GIST (coordinates);
```

### meals
```sql
CREATE TABLE meals (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  description    TEXT,
  price_cad      NUMERIC(10,2) NOT NULL,
  category       TEXT NOT NULL CHECK (category IN ('VEGETARIAN','VEGAN','NON_VEGETARIAN','GLUTEN_FREE','DIABETIC_FRIENDLY')),
  is_available   BOOLEAN NOT NULL DEFAULT TRUE,
  prep_time_min  INT NOT NULL DEFAULT 30,
  nutrition_json JSONB,
  allergens      TEXT[],
  image_url      TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_meals_availability ON meals(is_available, category);
```

### ingredients (optional for inventory)
```sql
CREATE TABLE ingredients (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  unit        TEXT NOT NULL,              -- grams, ml, pcs
  stock_qty   NUMERIC(12,3) NOT NULL DEFAULT 0,
  reorder_at  NUMERIC(12,3) NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE meal_ingredients (
  meal_id        UUID REFERENCES meals(id) ON DELETE CASCADE,
  ingredient_id  UUID REFERENCES ingredients(id) ON DELETE CASCADE,
  qty_per_meal   NUMERIC(12,3) NOT NULL,
  PRIMARY KEY (meal_id, ingredient_id)
);
```

### subscription_plans (templates) and plan_variants (priced options)
```sql
CREATE TYPE plan_duration AS ENUM ('WEEKLY','MONTHLY');
CREATE TYPE family_size AS ENUM ('SINGLE','COUPLE','FAMILY');
CREATE TYPE serving_size AS ENUM ('REGULAR','LARGE');
CREATE TYPE diet_type AS ENUM ('VEG','NON_VEG');

CREATE TABLE subscription_plans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT UNIQUE NOT NULL,       -- e.g., W-MONTHLY-BASE
  duration        plan_duration NOT NULL,
  base_inclusions JSONB NOT NULL,            -- { rotis, rice_grams, mains_total_oz, raita_oz }
  raita_included  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE plan_variants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id         UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
  family          family_size NOT NULL,       -- SINGLE / COUPLE / FAMILY
  serving         serving_size NOT NULL,      -- REGULAR / LARGE
  diet            diet_type NOT NULL,         -- VEG / NON_VEG
  days_per_week   SMALLINT NOT NULL DEFAULT 5,
  saturday_available BOOLEAN NOT NULL DEFAULT TRUE,
  base_price_cad  NUMERIC(10,2) NOT NULL,
  UNIQUE (plan_id, family, serving, diet, days_per_week)
);
```

### addon_types, plan_addons, subscription_addons
```sql
CREATE TYPE addon_unit AS ENUM ('PER_MEAL','PER_DELIVERY_DAY','PER_WEEK');

CREATE TABLE addon_types (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key          TEXT UNIQUE NOT NULL,        -- saturday_delivery, sweet_dish, extra_rice, extra_rotis
  description  TEXT,
  unit         addon_unit NOT NULL,
  default_price_cad NUMERIC(10,2) NOT NULL
);

CREATE TABLE plan_addons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id      UUID NOT NULL REFERENCES plan_variants(id) ON DELETE CASCADE,
  addon_type_id   UUID NOT NULL REFERENCES addon_types(id) ON DELETE CASCADE,
  price_cad       NUMERIC(10,2) NOT NULL,
  UNIQUE (variant_id, addon_type_id)
);

CREATE TABLE subscription_addons (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  addon_type_id   UUID NOT NULL REFERENCES addon_types(id) ON DELETE CASCADE,
  quantity        INT NOT NULL DEFAULT 1     -- per unit (based on addon unit)
);
```

### subscriptions
```sql
CREATE TABLE subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_variant_id UUID NOT NULL REFERENCES plan_variants(id),
  start_date      DATE NOT NULL,
  end_date        DATE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  is_paused       BOOLEAN NOT NULL DEFAULT FALSE,
  paused_until    DATE,
  delivery_address_id UUID REFERENCES addresses(id),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_subscriptions_user_active ON subscriptions(user_id, is_active);
```

### orders
```sql
CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  status          TEXT NOT NULL CHECK (status IN ('PENDING','CONFIRMED','PREPARING','READY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED','FAILED')),
  total_cad       NUMERIC(10,2) NOT NULL,
  tax_cad         NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_cad    NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes           TEXT,
  delivery_address_id UUID REFERENCES addresses(id),
  delivery_point  GEOGRAPHY(POINT, 4326),
  status_updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
CREATE INDEX idx_orders_created ON orders(created_at DESC);
```

### order_items
```sql
CREATE TABLE order_items (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  meal_id    UUID NOT NULL REFERENCES meals(id),
  qty        INT NOT NULL CHECK (qty > 0),
  price_cad  NUMERIC(10,2) NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
```

### deliveries
```sql
CREATE TABLE deliveries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  assigned_to     UUID REFERENCES users(id), -- delivery staff
  current_location GEOGRAPHY(POINT, 4326),
  started_at      TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  status          TEXT NOT NULL CHECK (status IN ('QUEUED','PICKED_UP','IN_TRANSIT','DELIVERED','FAILED')) DEFAULT 'QUEUED'
);
CREATE INDEX idx_deliveries_location ON deliveries USING GIST (current_location);
```

### payments
```sql
CREATE TABLE payments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider       TEXT NOT NULL CHECK (provider IN ('STRIPE','INTERAC','MONERIS','TEST')),
  status         TEXT NOT NULL CHECK (status IN ('REQUIRES_ACTION','PENDING','SUCCEEDED','FAILED','REFUNDED')),
  amount_cad     NUMERIC(10,2) NOT NULL,
  external_id    TEXT,          -- provider id
  metadata       JSONB,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_payments_order ON payments(order_id);
```

## Indices & Performance
- Composite indexes on (user_id, status) and created_at for orders
- GIST indexes on geospatial columns for fast proximity queries
- Partial index example: active subscriptions
```sql
CREATE INDEX idx_sub_active ON subscriptions(user_id) WHERE is_active = TRUE;
```

## Data Integrity & Patterns
- Use transactions for order+payment writes
- Outbox table for reliable domain events (for WebSocket notifications)
```sql
CREATE TABLE outbox_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregate_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  type TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);
```

## Tax (Canada)
- Store province on addresses; compute HST/GST from a rate table
```sql
CREATE TABLE tax_rates (
  province TEXT PRIMARY KEY,
  hst NUMERIC(5,2),
  gst NUMERIC(5,2),
  pst NUMERIC(5,2)
);
```

## Prisma Notes
- Use Prisma 5+ with postgresqlExtensions for PostGIS
- For geospatial queries, prefer raw SQL or a small repository helper wrapping ST_ functions

This schema balances correctness, performance, and the tiffin business domain while keeping Prisma compatibility.