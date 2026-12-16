-- MANGABOOK PostgreSQL Schema for Supabase
-- Run this once in Supabase -> SQL Editor -> New Query -> Run

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  pro_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS genres (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS series (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  alt_title TEXT DEFAULT '',
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Manhua',
  status TEXT NOT NULL DEFAULT 'Davom etmoqda',
  author TEXT DEFAULT 'MANGABOOK Team',
  release_year INT DEFAULT 2026,
  rating DOUBLE PRECISION DEFAULT 9.0,
  views BIGINT DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS series_genres (
  series_id BIGINT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  genre_id BIGINT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
  PRIMARY KEY (series_id, genre_id)
);

CREATE TABLE IF NOT EXISTS chapters (
  id BIGSERIAL PRIMARY KEY,
  series_id BIGINT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  chapter_number DOUBLE PRECISION NOT NULL,
  title TEXT DEFAULT '',
  views BIGINT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(series_id, chapter_number)
);

CREATE TABLE IF NOT EXISTS chapter_pages (
  id BIGSERIAL PRIMARY KEY,
  chapter_id BIGINT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  page_number INT NOT NULL,
  image_url TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS daily_reads (
  id BIGSERIAL PRIMARY KEY,
  reader_key TEXT NOT NULL,
  chapter_id BIGINT NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
  read_date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(reader_key, chapter_id, read_date)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id BIGINT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, series_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  series_id BIGINT NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  chapter_id BIGINT REFERENCES chapters(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pro_requests (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contact TEXT NOT NULL,
  note TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Default settings
INSERT INTO settings (key, value) VALUES
  ('site_name', 'MANGABOOK'),
  ('pro_price', '20 000'),
  ('daily_free_limit', '7'),
  ('rating_scale', '10'),
  ('telegram_username', ''),
  ('payment_card', '')
ON CONFLICT (key) DO NOTHING;

-- Default genres
INSERT INTO genres (name, slug) VALUES
  ('Komediya', 'komediya'),
  ('Jangari', 'jangari'),
  ('Murim', 'murim'),
  ('Fantastika', 'fantastika'),
  ('Sarguzasht', 'sarguzasht'),
  ('Romantika', 'romantika'),
  ('Reinkarnatsiya', 'reinkarnatsiya'),
  ('Isekai', 'isekai'),
  ('Drama', 'drama'),
  ('Sehrgarlik', 'sehrgarlik')
ON CONFLICT (slug) DO NOTHING;

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_daily_reads_key_date ON daily_reads(reader_key, read_date);
CREATE INDEX IF NOT EXISTS idx_chapters_series ON chapters(series_id, chapter_number);
CREATE INDEX IF NOT EXISTS idx_chapter_pages_chapter ON chapter_pages(chapter_id, page_number);
CREATE INDEX IF NOT EXISTS idx_comments_series ON comments(series_id, created_at DESC);

-- Required: allow the server (service_role) to access tables via the Data API
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
