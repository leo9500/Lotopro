-- LotoPro — 003_cron: sincronização automática a cada 6h (pg_cron + pg_net).
--
-- Pré-requisitos (criar no Vault do projeto Supabase, nunca hardcodar):
--   vault secret "supabase_functions_base_url"
--     ex.: https://<project-ref>.supabase.co/functions/v1
--   vault secret "supabase_service_role_key"
--     a service_role key do projeto (a mesma usada pelas Edge Functions).
--
-- Cada loteria tem seu próprio job, escalonado em minutos diferentes para
-- não bater tudo ao mesmo tempo (00, 05, 10, 15, 20, 25, 30 e 35 de cada
-- ciclo de 6 horas). O corpo chama POST /sync-lottery com {"lottery": ...}.
-- Se o Vault ainda não tiver os segredos, o job falha e registra o erro no
-- log do pg_cron — crie os segredos antes de aplicar esta migration.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare
  base_url text;
  service_key text;
  jobs text[][] := array[
    ['sync-lotofacil', '0 */6 * * *', 'lotofacil'],
    ['sync-mega-sena', '5 */6 * * *', 'mega_sena'],
    ['sync-mais-milionaria', '10 */6 * * *', 'mais_milionaria'],
    ['sync-quina', '15 */6 * * *', 'quina'],
    ['sync-lotomania', '20 */6 * * *', 'lotomania'],
    ['sync-dupla-sena', '25 */6 * * *', 'dupla_sena'],
    ['sync-dia-de-sorte', '30 */6 * * *', 'dia_de_sorte'],
    ['sync-timemania', '35 */6 * * *', 'timemania']
  ];
  job text[];
begin
  select decrypted_secret into base_url
    from vault.decrypted_secrets where name = 'supabase_functions_base_url';
  select decrypted_secret into service_key
    from vault.decrypted_secrets where name = 'supabase_service_role_key';

  if base_url is null or service_key is null then
    raise exception 'Vault sem supabase_functions_base_url ou supabase_service_role_key; crie os segredos e reaplique a migration 003.';
  end if;

  foreach job slice 1 in array jobs loop
    perform cron.schedule(
      job[1],
      job[2],
      format(
        $cmd$
        select net.http_post(
          url := %L || '/sync-lottery',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || %L
          ),
          body := jsonb_build_object('lottery', %L)
        );
        $cmd$,
        base_url, service_key, job[3]
      )
    );
  end loop;
end $$;
