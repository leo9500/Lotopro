# LotoPro — CONTRACT.md

Contrato do núcleo. Os agentes de frontend e de pagamentos constroem sobre
o que está aqui e **devem respeitar** as regras abaixo. Se uma regra precisar
mudar, atualize este arquivo junto com o código.

## Layout de arquivos

```
lotopro/
├── package.json            # scripts: dev, build, preview, lint, typecheck, test
├── vite.config.ts          # Vite + React + Tailwind v4 (sem TanStack Router)
├── index.html              # título LotoPro, lang pt-BR, meta description
├── .env.example            # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (sem valores)
├── src/
│   ├── App.tsx             # placeholder do núcleo (frontend substitui)
│   ├── main.tsx            # entry point
│   ├── index.css           # `@import "tailwindcss"`
│   └── lib/
│       ├── lotteries.ts    # config das 8 loterias (fonte de verdade)
│       ├── teams.ts        # TIMEMANIA_TEAM_COUNT = 80
│       ├── scoring.ts      # score 0-100 por dezena
│       ├── game-generator.ts # perfis equilibrado/conservador/agressivo
│       ├── special-draws.ts  # sorteios especiais anuais
│       ├── plain-language.ts # REGRA CENTRAL: sem símbolos de matemática
│       ├── supabase.ts     # cliente (null sem env) + requireSupabase()
│       ├── database.types.ts # tipos do banco (espelho das migrations)
│       └── __tests__/      # vitest (helpers.ts = dados sintéticos de TESTE)
├── supabase/
│   ├── config.toml         # verify_jwt = false nas 2 funções (auth interna)
│   ├── migrations/
│   │   ├── 001_init.sql    # tabelas + seed de plans/system_settings
│   │   ├── 002_rls.sql     # RLS
│   │   └── 003_cron.sql    # pg_cron a cada 6h por loteria (Vault, sem chave)
│   └── functions/
│       ├── deno.json       # import map (@supabase/supabase-js via esm.sh)
│       ├── _shared/        # auth, caixa, caixa-payload, lotteries, scoring, sync-stats
│       ├── sync-lottery/   # POST { lottery, maxContests? } (máx 60)
│       └── backfill-prizes/ # POST { lottery, limit? } (máx 100)
├── CONTRACT.md             # este arquivo
└── README.md               # README inicial (guia de setup é TODO de outro agente)
```

## Loterias (src/lib/lotteries.ts)

Slugs (`LotteryType`, iguais à coluna `lottery` do banco e ao `apiSlug` da
Caixa entre parênteses):

| slug | nome | aposta | universo | extras |
|---|---|---|---|---|
| `lotofacil` | Lotofácil | 15 | 1 a 25 | — |
| `mega_sena` | Mega-Sena | 6 | 1 a 60 | — |
| `mais_milionaria` | +Milionária | 6 | 1 a 50 | 2 trevos de 1 a 6 |
| `quina` | Quina | 5 | 1 a 80 | — |
| `lotomania` | Lotomania | 50 (sorteia 20) | 0 a 99 | 0 acerto também premia |
| `dupla_sena` | Dupla Sena | 6 | 1 a 50 | 2 sorteios por concurso |
| `dia_de_sorte` | Dia de Sorte | 7 | 1 a 31 | mês da sorte (1 a 12) |
| `timemania` | Timemania | 10 (sorteia 7) | 1 a 80 | time do coração (ID 1 a 80) |

- `LotteryConfig.numbersCount` = tamanho da aposta; `drawnCount` = dezenas
  sorteadas (só Lotomania e Timemania diferem).
- `apiSlug`: `lotofacil`, `megasena`, `maismilionaria`, `quina`, `lotomania`,
  `duplasena`, `diadesorte`, `timemania`.
- `faixaToHits` mapeia a faixa oficial da Caixa para acertos; vazio quando
  `prizeKeyMode === "tier"` (+Milionária, Dupla Sena, Dia de Sorte, Timemania).
- A config das Edge Functions vive duplicada em
  `supabase/functions/_shared/lotteries.ts` (Deno não importa de `src/`).
  **Ao mudar uma loteria, mude nos dois lugares.**
- Catálogo de nomes dos times da Timemania: o núcleo guarda só a
  quantidade (`TIMEMANIA_TEAM_COUNT = 80`). O frontend que precisar dos
  nomes deve usar a lista oficial da Caixa e nunca inventar nomes.

## Scoring (src/lib/scoring.ts)

- `calculateAllNumberStats(draws, weights = DEFAULT_WEIGHTS, config)`:
  devolve um `NumberStats` por dezena, com `score` de 0 a 100.
- Pesos padrão: frequência 0,40, atraso 0,30, tendência recente 0,30.
  `normalizeWeights()` normaliza qualquer peso para somar 1; pesos
  inválidos voltam ao padrão. Os pesos efetivos do sync vêm de
  `system_settings` (linha id = 1) e são lidos pela Edge Function.
- `statusLabel`: `hot` (score no quartil superior e atraso até 2),
  `cold` (score no quartil inferior ou atraso acima do limiar),
  `neutral` no resto.
- **Sem sorteios, o resultado é `[]`.** Nenhuma função inventa histórico.
- Dupla Sena: cada concurso conta como 2 observações (nunca dedup entre
  os dois sorteios).
- `LotteryDraw` é a entrada: `{ contestNumber, drawDate, drawnNumbers,
  drawnClovers?, drawnNumbers2?, drawnMonth?, drawnTeam? }`.

## Gerador (src/lib/game-generator.ts)

- `generateGames(stats, count, profile, config, cloverStats?, monthStats?, teamStats?)`
  devolve `GeneratedGame[]` (`numbers`, `clovers?`, `month?`, `team?`,
  `averageScore`, `profile`).
- Perfis: `balanced` (60% do top de score + resto, com rebalanceamento),
  `conservative` (só números fora de `cold`), `aggressive` (quentes +
  atrasados).
- **Contrato do perfil equilibrado** (`isBalanced()` verifica):
  - paridade: `|pares - ímpares| <= 2`;
  - faixas: no máximo `ceil(N/faixas) + 1` por faixa e no mínimo 1 por
    faixa quando `N >= faixas` (faixas = `rangeBuckets` da config).
  - `rebalanceBalanced()` corrige com trocas de menor perda de score, em
    no máximo 100 passos (`MAX_REBALANCE_STEPS`).
  - Conservador e agressivo **não** passam pelo rebalanceamento.
- Matriz secundária (trevo/mês/time) usa a mesma engine, sem
  rebalanceamento; sem histórico da matriz, o campo fica ausente —
  **nunca** inventar trevo, mês ou time.
- Sem `stats`, `generateGames` devolve `[]`.

## Sorteios especiais (src/lib/special-draws.ts)

- `specialDrawsOfYear(ano)`: Dupla Sena de Páscoa (Páscoa pelo computus
  gregoriano), Quina de São João (24 de junho), Lotofácil da
  Independência (7 de setembro — a Caixa confirma o dia exato a cada
  ano; conferir no anúncio oficial antes de exibir), Mega da Virada
  (31 de dezembro).
- `nextSpecialDraw(from?)` devolve o próximo com `daysLeft` e
  `daysLeftText` ("faltam 21 dias", "falta 1 dia", "é hoje").
- Todo sorteio especial carrega `nonAccumulatingNote`: **o prêmio não
  acumula** — se ninguém acertar tudo, vai para a faixa seguinte. O
  frontend deve exibir esse aviso junto ao evento.

## Linguagem simples (src/lib/plain-language.ts) — REGRA CENTRAL

- **A interface nunca exibe símbolos de matemática** (`+`, `×`, `/`, `=`,
  `→`, fórmulas). A pessoa que usa o app odeia matemática.
- Usar os helpers, nunca formatar na mão:
  - par de dezenas: `formatNumberPair(43, 51)` → "43 e 51";
  - lista: `formatNumberList([7, 12, 25])` → "7, 12 e 25";
  - nota: `formatScore(85)` → "85 de 100";
  - frequência: `formatFrequency(49)` → "saiu 49 vezes";
  - faixa: `formatRange(11, 15)` → "11 a 15";
  - acertos: `formatHits(11)` → "acertou 11 números";
  - atraso: `formatDelay(12)` → "não sai há 12 sorteios".
- `assertNoMathSymbols(text)` lança erro se o texto contiver símbolo
  proibido — usar antes de exibir textos montados dinamicamente.
- O frontend deve aplicar a mesma regra a qualquer texto novo que criar.

## Supabase — cliente (src/lib/supabase.ts)

- `supabase` é `null` quando `VITE_SUPABASE_URL` ou
  `VITE_SUPABASE_ANON_KEY` não estão definidos; `isSupabaseConfigured()`
  verifica. A interface deve mostrar "sem conexão" nesse caso, nunca
  dados inventados. `requireSupabase()` lança erro claro.
- Tipos em `src/lib/database.types.ts` (gerados à mão, espelho de
  `001_init.sql`). Ao mudar o schema, atualizar os dois.

## Banco (supabase/migrations/)

### Tabelas

| tabela | conteúdo principal |
|---|---|
| `draws` | um sorteio por concurso: `lottery`, `contest_number` (único por loteria), `numbers int[]`, `draw_date`, `extra jsonb` |
| `prizes` | uma linha por faixa: `draw_id`, `tier`, `hits` (null quando `prizeKeyMode = tier`), `winners`, `prize_value` |
| `number_statistics` | por dezena: `lottery`, `number`, `matrix` (`numbers`, `clovers`, `months`, `teams`), frequências, `current_delay`, `score`, `status_label` |
| `saved_games` | `user_id`, `lottery`, `numbers`, `extra`, `profile` |
| `plans` | seed: `gratis` (R$ 0, 3 jogos/dia), `pro-mensal` (R$ 9,90), `pro-anual` (R$ 97) |
| `user_subscriptions` | `user_id` (único), `plan_id`, `status`, `mercadopago_preapproval_id`, `current_period_end` |
| `generation_usage` | `user_id`, `used_date`, `games_generated` (único por usuário e dia) |
| `system_settings` | 1 linha (id = 1): pesos do score |
| `sync_logs` | `lottery`, `status` (`ok`, `up_to_date`, `error`), `message`, `contests_added`, `latest_contest`, `triggered_by`, `duration_ms` |

- `draws.extra` (`DrawExtra`): `clovers`, `second_draw_numbers`,
  `lucky_month`, `team_id` — só o campo da loteria, os demais ausentes.
- O banco nasce **vazio** de sorteios: nenhum seed de resultados. O sync
  preenche com dados reais da Caixa.

### RLS (002_rls.sql)

- Leitura pública: `draws`, `prizes`, `number_statistics`, `plans`,
  `system_settings`, `sync_logs`.
- `saved_games`: só o dono (select/insert/delete).
- `user_subscriptions`: leitura só do dono; escrita só via service role
  (webhook do Mercado Pago — agente de pagamentos).
- `generation_usage`: só o dono (select/insert/update).
- Sem policy de escrita para `draws`, `prizes`, `number_statistics`,
  `plans`, `system_settings` no papel authenticated: só a service role
  escreve (Edge Functions). `system_settings` UPDATE é só admin/service role.

## Edge Functions (supabase/functions/)

Fonte de resultados: API pública Loterias Caixa
`https://loteriascaixa-api.herokuapp.com/api/{apiSlug}/latest` e
`/{concurso}` (base sobrescrita pelo secret `CAIXA_API_BASE_URL`).
**Nunca usar endpoint externo do Lovable. Nenhum token/secret no código.**

### `sync-lottery`

- `POST /functions/v1/sync-lottery`, body `{ "lottery": "<slug>", "maxContests": 60 }`.
- Importa os concursos que faltam (do mais recente para o mais antigo,
  **máx 60 por execução**), faz upsert de `draws` + `prizes`, recalcula
  `number_statistics` e grava em `sync_logs`.
- Resposta: `{ success, message, added, latest, lottery_type }`.
- Auth (dentro da função, `verify_jwt = false`): Bearer com a
  `SUPABASE_SERVICE_ROLE_KEY` (pg_cron) ou JWT de usuário cujo e-mail
  está em `ADMIN_EMAILS` (lista separada por vírgula, secret).

### `backfill-prizes`

- `POST /functions/v1/backfill-prizes`, body `{ "lottery": "<slug>", "limit": 100 }`.
- Preenche `prizes` dos sorteios que estão no banco sem prêmios (upsert
  por `draw_id, tier`; nunca apaga prêmios existentes).
- Resposta: `{ success, message, checked, filled, lottery_type }`.
- Mesma auth de `sync-lottery`.

### Cron (003_cron.sql)

- Um job `pg_cron` por loteria, a cada 6h, escalonado (minutos 00, 05, 10,
  15, 20, 25, 30 e 35).
- A URL base e a service role key vêm do Vault (`supabase_functions_base_url`
  e `supabase_service_role_key`) — **nunca hardcodadas**. Sem os segredos
  no Vault, a migration 003 falha com erro claro; crie-os e reaplique.

### Secrets das Edge Functions (Supabase Dashboard → Edge Functions)

| secret | uso |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | cliente admin e validação de JWT |
| `ADMIN_EMAILS` | e-mails de admin separados por vírgula |
| `CAIXA_API_BASE_URL` | opcional; padrão é a API pública da Caixa |

## Planos e pagamentos (para o agente de pagamentos)

- Preços (seed em `001_init.sql`, em centavos): Grátis R$ 0 (limite
  3 jogos/dia), Pro mensal R$ 9,90, Pro anual R$ 97.
- O limite do Grátis é conferido em `generation_usage` (uma linha por
  usuário e dia, `games_generated`); o Pro tem limite efetivamente
  ilimitado (`daily_game_limit = 1000000` na seed — o frontend deve
  tratar o Pro como sem limite, não exibir o número).
- `user_subscriptions.mercadopago_preapproval_id` guarda a assinatura do
  Mercado Pago; o webhook atualiza `status` e `current_period_end`.
- O runtime do app não chama conectores de pagamento dentro do frontend:
  checkout e webhook são do agente de pagamentos.

## Honestidade dos dados (vale para todos os agentes)

- Sem dados reais, estado vazio honesto: nunca inventar sorteios,
  frequências, prêmios, trevos, meses ou times.
- Os únicos dados sintéticos do repo estão em
  `src/lib/__tests__/helpers.ts` e só existem para os testes.
- Textos da interface seguem `plain-language.ts` (sem matemática).
