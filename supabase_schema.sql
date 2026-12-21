-- ==============================================================================
-- 情境與體感餐廳推薦器 — Supabase (PostgreSQL) 選用雲端資料庫 Schema
-- 若想從本地 SQLite 升級為雲端 DB，請在 Supabase SQL Editor 執行此檔案，
-- 並將 SUPABASE_URL 與 SUPABASE_SERVICE_ROLE_KEY 填入 server.py 最上方設定區。
-- ==============================================================================

create table if not exists public.users (
  id text primary key,
  nickname text not null default '美食探險家',
  default_radius_m integer not null default 800,
  default_price_level integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.dining_logs (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  place_id text not null,
  place_name text not null,
  eaten_at timestamptz not null default now(),
  rating integer check (rating between 1 and 5),
  tag text default ''
);

create index if not exists idx_dining_logs_user_eaten
  on public.dining_logs (user_id, eaten_at desc);

create table if not exists public.place_preferences (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  place_id text not null,
  place_name text not null,
  status text not null check (status in ('whitelist', 'blacklist')),
  note text default '',
  updated_at timestamptz not null default now(),
  unique (user_id, place_id)
);

-- 建議：正式上線時啟用 RLS，僅讓後端 Service Role Key 讀寫
alter table public.users enable row level security;
alter table public.dining_logs enable row level security;
alter table public.place_preferences enable row level security;
