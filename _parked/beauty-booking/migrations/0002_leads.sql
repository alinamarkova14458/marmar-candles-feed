CREATE TABLE leads (
  id TEXT PRIMARY KEY,
  created_ms INTEGER NOT NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  instagram TEXT,
  specialty TEXT,
  area TEXT,
  lang TEXT,
  noshows TEXT,
  message TEXT
);
