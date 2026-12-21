-- Auckland Jet Ski Rentals schema (idempotent)

CREATE TABLE IF NOT EXISTS rental_tiers (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  price_nzd NUMERIC(10, 2) NOT NULL CHECK (price_nzd >= 0),
  max_riders INTEGER NOT NULL DEFAULT 3 CHECK (max_riders > 0),
  is_best_value BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS extras (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price_nzd NUMERIC(10, 2) NOT NULL CHECK (price_nzd >= 0),
  price_unit TEXT NOT NULL DEFAULT 'hire' CHECK (price_unit IN ('hire', 'hour')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fleet_skis (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT 'Yamaha',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blackout_dates (
  id SERIAL PRIMARY KEY,
  blackout_date DATE NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (blackout_date)
);

CREATE TABLE IF NOT EXISTS gift_cards (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  purchaser_name TEXT NOT NULL,
  purchaser_email TEXT NOT NULL,
  recipient_name TEXT,
  recipient_email TEXT,
  message TEXT,
  initial_amount_nzd NUMERIC(10, 2) NOT NULL CHECK (initial_amount_nzd > 0),
  remaining_balance_nzd NUMERIC(10, 2) NOT NULL CHECK (remaining_balance_nzd >= 0),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'redeemed', 'expired', 'void')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  rental_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  tier_id INTEGER NOT NULL REFERENCES rental_tiers(id),
  ski_count INTEGER NOT NULL CHECK (ski_count BETWEEN 1 AND 20),
  rider_count INTEGER NOT NULL CHECK (rider_count >= 1),
  extras JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal_nzd NUMERIC(10, 2) NOT NULL CHECK (subtotal_nzd >= 0),
  discount_nzd NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_nzd >= 0),
  gift_card_code TEXT,
  total_nzd NUMERIC(10, 2) NOT NULL CHECK (total_nzd >= 0),
  bond_nzd NUMERIC(10, 2) NOT NULL CHECK (bond_nzd >= 0),
  status TEXT NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'deposit_paid', 'paid', 'refunded')),
  notes TEXT,
  source TEXT NOT NULL DEFAULT 'online',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_rental_date ON bookings (rental_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_email ON bookings (LOWER(customer_email));
CREATE INDEX IF NOT EXISTS idx_gift_cards_code ON gift_cards (UPPER(code));
CREATE INDEX IF NOT EXISTS idx_blackout_dates_date ON blackout_dates (blackout_date);

CREATE TABLE IF NOT EXISTS enquiries (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'contact'
    CHECK (kind IN ('contact', 'custom_hire', 'group')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  message TEXT NOT NULL,
  preferred_date DATE,
  party_size INTEGER,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  id TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
