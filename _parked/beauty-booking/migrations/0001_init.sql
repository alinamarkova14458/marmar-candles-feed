CREATE TABLE bookings (
  id TEXT PRIMARY KEY,
  tenant TEXT NOT NULL,
  service TEXT NOT NULL,
  service_name TEXT NOT NULL,
  start_ms INTEGER NOT NULL,
  end_ms INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  deposit REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL,            -- hold | confirmed | cancelled | expired
  hold_until INTEGER,
  token TEXT NOT NULL UNIQUE,
  stripe_session TEXT,
  payment_intent TEXT,
  event_id TEXT,
  refunded INTEGER NOT NULL DEFAULT 0,
  reminded INTEGER NOT NULL DEFAULT 0,
  created_ms INTEGER NOT NULL
);
CREATE INDEX bookings_slot ON bookings (tenant, status, start_ms);
