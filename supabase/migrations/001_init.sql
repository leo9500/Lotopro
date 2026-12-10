-- LotoPro — 001_init: tabelas principais.
-- Convenção: `lottery` usa o slug (lotofacil, mega_sena, mais_milionaria,
-- quina, lotomania, dupla_sena, dia_de_sorte, timemania), igual ao `type`
-- de src/lib/lotteries.ts. Nenhum dado de sorteio é seeded: o banco nasce
-- vazio e é preenchido pela Edge Function sync-lottery com dados reais.

create extension if not exists "pgcrypto";

-- Sorteios (um registro por concurso; Dupla Sena guarda o 2º sorteio em extra).
create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  lottery text not null check (lottery in (
    'lotofacil', 'mega_sena', 'mais_milionaria', 'quina',
    'lotomania', 'dupla_sena', 'dia_de_sorte', 'timemania'
  )),
  contest_number integer not null check (contest_number > 0),
  numbers integer[] not null default '{}',
  draw_date date,
  -- Extras por loteria (ver DrawExtra em src/lib/database.types.ts):
  -- clovers (trevos), second_draw_numbers, lucky_month, team_id.
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lottery, contest_number)
);

-- Prêmios por faixa de um sorteio (uma linha por faixa oficial).
create table if not exists public.prizes (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.draws (id) on delete cascade,
  tier integer not null check (tier >= 1),
  hits integer,
  winners integer not null default 0 check (winners >= 0),
  prize_value numeric(14, 2),
  created_at timestamptz not null default now(),
  unique (draw_id, tier)
);

-- Estatísticas por dezena, recalculadas pelo sync (fonte: draws reais).
-- `matrix`: 'numbers' (dezenas) ou 'clovers' | 'months' | 'teams'.
create table if not exists public.number_statistics (
  id uuid primary key default gen_random_uuid(),
  lottery text not null check (lottery in (
    'lotofacil', 'mega_sena', 'mais_milionaria', 'quina',
    'lotomania', 'dupla_sena', 'dia_de_sorte', 'timemania'
  )),
  number integer not null,
  matrix text not null default 'numbers' check (matrix in ('numbers', 'clovers', 'months', 'teams')),
  total_frequency integer not null default 0 check (total_frequency >= 0),
  current_delay integer not null default 0 check (current_delay >= 0),
  last_10_frequency integer not null default 0 check (last_10_frequency >= 0),
  last_20_frequency integer not null default 0 check (last_20_frequency >= 0),
  last_50_frequency integer not null default 0 check (last_50_frequency >= 0),
  score integer not null default 0 check (score >= 0 and score <= 100),
  status_label text not null default 'neutral' check (status_label in ('hot', 'neutral', 'cold')),
  updated_at timestamptz not null default now(),
  unique (lottery, matrix, number)
);

-- Jogos salvos pelo usuário (só o dono lê/escreve — ver 002_rls.sql).
create table if not exists public.saved_games (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lottery text not null check (lottery in (
    'lotofacil', 'mega_sena', 'mais_milionaria', 'quina',
    'lotomania', 'dupla_sena', 'dia_de_sorte', 'timemania'
  )),
  numbers integer[] not null default '{}',
  extra jsonb not null default '{}'::jsonb,
  profile text check (profile in ('balanced', 'conservative', 'aggressive')),
  created_at timestamptz not null default now()
);

-- Planos (seed fixa abaixo; preços em centavos).
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  price_cents integer not null default 0 check (price_cents >= 0),
  interval text not null default 'free' check (interval in ('free', 'monthly', 'yearly')),
  daily_game_limit integer not null check (daily_game_limit >= 0),
  created_at timestamptz not null default now()
);

insert into public.plans (slug, name, price_cents, interval, daily_game_limit)
values
  ('gratis', 'Grátis', 0, 'free', 3),
  ('pro-mensal', 'Pro mensal', 990, 'monthly', 1000000),
  ('pro-anual', 'Pro anual', 9700, 'yearly', 1000000)
on conflict (slug) do nothing;

-- Assinaturas (o agente de pagamentos preenche via webhook do Mercado Pago).
create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled', 'expired')),
  mercadopago_preapproval_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

-- Uso diário de geração de jogos (limite do plano Grátis: 3 jogos/dia).
create table if not exists public.generation_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  used_date date not null,
  games_generated integer not null default 0 check (games_generated >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, used_date)
);

-- Configuração do sistema: pesos do score (1 linha, id = 1).
create table if not exists public.system_settings (
  id integer primary key,
  frequency_weight numeric(5, 4) not null default 0.4000 check (frequency_weight >= 0),
  delay_weight numeric(5, 4) not null default 0.3000 check (delay_weight >= 0),
  recent_trend_weight numeric(5, 4) not null default 0.3000 check (recent_trend_weight >= 0),
  updated_at timestamptz not null default now()
);

insert into public.system_settings (id, frequency_weight, delay_weight, recent_trend_weight)
values (1, 0.4000, 0.3000, 0.3000)
on conflict (id) do nothing;

-- Log de cada execução de sincronização.
create table if not exists public.sync_logs (
  id uuid primary key default gen_random_uuid(),
  lottery text check (lottery in (
    'lotofacil', 'mega_sena', 'mais_milionaria', 'quina',
    'lotomania', 'dupla_sena', 'dia_de_sorte', 'timemania'
  )),
  status text not null check (status in ('ok', 'up_to_date', 'error')),
  message text,
  contests_added integer not null default 0 check (contests_added >= 0),
  latest_contest integer,
  triggered_by text,
  duration_ms integer,
  created_at timestamptz not null default now()
);

-- Índices.
create index if not exists draws_lottery_contest_idx on public.draws (lottery, contest_number desc);
create index if not exists draws_draw_date_idx on public.draws (draw_date desc);
create index if not exists prizes_draw_id_idx on public.prizes (draw_id);
create index if not exists number_statistics_lottery_matrix_idx on public.number_statistics (lottery, matrix);
create index if not exists saved_games_user_idx on public.saved_games (user_id, created_at desc);
create index if not exists user_subscriptions_user_idx on public.user_subscriptions (user_id);
create index if not exists generation_usage_user_date_idx on public.generation_usage (user_id, used_date);
create index if not exists sync_logs_created_idx on public.sync_logs (created_at desc);
