-- LotoPro — 002_rls: Row Level Security.
-- Leitura pública: draws, prizes, number_statistics, plans.
-- Escrita: só service role (Edge Functions) ou o dono da linha.
-- system_settings: leitura pública, UPDATE só admin (service role).

alter table public.draws enable row level security;
alter table public.prizes enable row level security;
alter table public.number_statistics enable row level security;
alter table public.saved_games enable row level security;
alter table public.plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.generation_usage enable row level security;
alter table public.system_settings enable row level security;
alter table public.sync_logs enable row level security;

-- Leitura pública de dados de sorteios, estatísticas e planos.
create policy "draws_select_public" on public.draws
  for select using (true);
create policy "prizes_select_public" on public.prizes
  for select using (true);
create policy "number_statistics_select_public" on public.number_statistics
  for select using (true);
create policy "plans_select_public" on public.plans
  for select using (true);
create policy "system_settings_select_public" on public.system_settings
  for select using (true);

-- Jogos salvos: só o dono (leitura, criação, exclusão).
create policy "saved_games_select_own" on public.saved_games
  for select using (auth.uid() = user_id);
create policy "saved_games_insert_own" on public.saved_games
  for insert with check (auth.uid() = user_id);
create policy "saved_games_delete_own" on public.saved_games
  for delete using (auth.uid() = user_id);

-- Assinaturas: leitura só do dono. Escrita só via service role (webhook).
create policy "user_subscriptions_select_own" on public.user_subscriptions
  for select using (auth.uid() = user_id);

-- Uso de geração: leitura e escrita só do dono (o frontend incrementa o
-- contador do dia; o limite é conferido também no backend antes de gerar).
create policy "generation_usage_select_own" on public.generation_usage
  for select using (auth.uid() = user_id);
create policy "generation_usage_insert_own" on public.generation_usage
  for insert with check (auth.uid() = user_id);
create policy "generation_usage_update_own" on public.generation_usage
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- sync_logs: leitura pública (transparência do sync); escrita só service role.
create policy "sync_logs_select_public" on public.sync_logs
  for select using (true);

-- Sem policy de INSERT/UPDATE/DELETE para draws, prizes,
-- number_statistics, plans, system_settings e user_subscriptions no papel
-- authenticated: só a service role (que ignora o RLS) escreve. Isso é
-- intencional — os dados de sorteio entram apenas pela Edge Function.
