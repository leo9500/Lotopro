# LotoPro

Análise estatística das loterias brasileiras em linguagem simples.

Lotofácil, Mega-Sena, +Milionária, Quina, Lotomania, Dupla Sena, Dia de
Sorte e Timemania — com base nos sorteios reais da Caixa, explicada sem
matemática complicada. O app nunca promete acerto: ele mostra o que os
sorteios passados dizem e ajuda a montar jogos equilibrados.

## O que o app faz

- **Dashboard** — último resultado da loteria selecionada, estatísticas
  gerais e aviso quando os dados estão desatualizados.
- **Resultados** — histórico completo com busca por concurso.
- **Estatísticas** — frequência, atraso, tendência recente e nota de 0 a
  100 por dezena, tudo em palavras simples (exemplo: "43 e 51 saíram
  juntos 4 vezes"). Os pesos da nota são configuráveis pelo admin.
- **Gerador inteligente** — perfis equilibrado, conservador e agressivo.
  O perfil equilibrado só entrega jogos com paridade e distribuição por
  faixas balanceadas.
- **Meus jogos** — jogos salvos por usuário, com conferência de acertos
  contra o histórico.
- **Conferir bilhete** — digite as dezenas e veja quantos acertos.
- **Metodologia** — explicação transparente do que o app faz e não faz.
- **Sorteios especiais do ano** — Mega da Virada, Lotofácil da
  Independência, Quina de São João e Dupla Sena de Páscoa, com contagem
  de dias em linguagem simples e o aviso de que o prêmio não acumula.
- **Planos** — Grátis (3 jogos gerados por dia) e Pro ilimitado
  (R$ 9,90 por mês ou R$ 97 por ano), pago no Mercado Pago com liberação
  automática.

## Stack

Vite + React 19 + TypeScript + Tailwind v4 + Supabase (Auth, Postgres
com RLS e Edge Functions em Deno). Testes com Vitest.

## Desenvolvimento local

```bash
npm install
cp .env.example .env.local   # preencher com as chaves do projeto Supabase
npm run dev                  # http://localhost:3000
npm run build
npm run lint
npm run typecheck
npm test
```

Sem Supabase configurado, o app abre mostrando "Sem dados disponíveis" —
o estado honesto previsto. Nenhum dado é inventado: os únicos dados
sintéticos do repositório estão em `src/lib/__tests__/helpers.ts` e só
existem para os testes.

## Setup do Supabase (passos do Leonardo, em ordem)

### 1. Criar um projeto Supabase novo para o LotoPro

Crie um projeto novo em https://supabase.com/dashboard (não reutilize o
projeto do LotoIntel). Anote a URL do projeto e a referência dele
(`<ref-do-projeto>`), que aparece na URL do Dashboard.

### 2. Conectar a CLI e aplicar as migrations

```bash
npm install -g supabase
supabase login
supabase link --project-ref <ref-do-projeto>
supabase db push
```

Isso aplica `supabase/migrations/001_init.sql` (tabelas e seed de planos),
`002_rls.sql` (RLS) e `003_cron.sql` (sincronização automática a cada 6h).

Atenção: a migration `003_cron.sql` precisa de dois segredos no Vault do
Supabase antes de ser aplicada, senão ela falha com erro claro. Crie-os
no SQL Editor do Dashboard:

```sql
select vault.create_secret('<URL base das Edge Functions>', 'supabase_functions_base_url', 'URL base das Edge Functions do LotoPro');
select vault.create_secret('<service_role key do projeto>', 'supabase_service_role_key', 'service_role key para o pg_cron chamar as Edge Functions');
```

A URL base é `https://<ref-do-projeto>.supabase.co/functions/v1`. Depois
de criar os segredos, reaplique a migration (`supabase db push`).

### 3. Deploy das Edge Functions

```bash
supabase functions deploy sync-lottery
supabase functions deploy backfill-prizes
supabase functions deploy mp-webhook
```

### 4. Criar os secrets das Edge Functions

No Dashboard (Edge Functions > Secrets) ou pela CLI
(`supabase secrets set NOME=valor`):

| Secret | Valor |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_ANON_KEY` | chave anon do projeto |
| `SUPABASE_SERVICE_ROLE_KEY` | chave service_role do projeto |
| `ADMIN_EMAILS` | e-mails de admin separados por vírgula |
| `MERCADOPAGO_ACCESS_TOKEN` | access token da aplicação MercadoJP no Mercado Pago |
| `CAIXA_API_BASE_URL` | opcional; padrão é a API pública da Caixa |

Nunca cole nenhum token ou secret em arquivo, mensagem ou PR — só nos
campos de secret do Supabase.

### 5. Primeira carga de resultados

Com as funções no ar, dispare a sincronização uma vez por loteria (ou
aguarde o cron, que roda a cada 6h):

```bash
curl -X POST https://<ref-do-projeto>.supabase.co/functions/v1/sync-lottery \
  -H "Authorization: Bearer <service_role key>" \
  -H "Content-Type: application/json" \
  -d '{"lottery": "lotofacil"}'
```

Repita trocando o `lottery` por `mega_sena`, `mais_milionaria`,
`quina`, `lotomania`, `dupla_sena`, `dia_de_sorte` e `timemania`.
Para preencher prêmios de sorteios antigos, use `backfill-prizes` com
o mesmo formato de chamada.

Confira no Dashboard que os jobs `sync-*` existem:

```sql
select jobname, schedule, active from cron.job order by jobname;
```

### 6. Configurar o webhook no Mercado Pago

No painel de desenvolvedores do Mercado Pago, na aplicação MercadoJP,
seção de notificações (IPN / Webhooks), cadastre a URL:

```
https://<ref-do-projeto>.supabase.co/functions/v1/mp-webhook
```

A função valida cada notificação consultando a API do Mercado Pago,
então só notificações reais ativam o Pro.

## Hospedagem

### Opção A — Lovable (recomendado, igual ao LotoIntel)

Importe o repositório `leo9500/lotopro` no Lovable. Configure as
variáveis de ambiente do projeto:

```
VITE_SUPABASE_URL=https://<ref-do-projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<chave anon>
VITE_ADMIN_EMAILS=<seu e-mail>
```

O deploy acompanha a branch `main`.

### Opção B — Vercel

Importe o repositório na Vercel com as mesmas variáveis de ambiente.
Build command: `npm run build`. Output directory: `dist`.

## Planos e Mercado Pago

Os planos de assinatura já existem na conta do Leonardo (criados via
API em 2026-12-10, status `active`). Detalhes completos em
`MERCADOPAGO_PLANS.md`.

| Plano | Preço | ID (`preapproval_plan_id`) | Link de assinatura |
|---|---|---|---|
| LotoPro Pro Mensal | R$ 9,90 por mês | `4bb63b96fd2740d4963ae3d23148bdb8` | https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=4bb63b96fd2740d4963ae3d23148bdb8 |
| LotoPro Pro Anual | R$ 97 por ano | `9a79c3daef764dd9972febb326d79268` | https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=9a79c3daef764dd9972febb326d79268 |

O `back_url` dos dois planos aponta hoje para o Instagram do Leonardo,
porque o LotoPro ainda não tinha URL pública quando os planos foram
criados. Quando o app tiver endereço público, atualize o `back_url` no
painel do Mercado Pago para a página de planos do LotoPro.

Como funciona a liberação: o assinante paga no checkout do Mercado Pago
(Pix ou cartão); o Mercado Pago avisa o webhook (`mp-webhook`), que
confere o pagamento na API e ativa o Pro em `user_subscriptions`
automaticamente. A ativação usa o e-mail do pagador, que precisa ser o
mesmo e-mail da conta LotoPro. Para conferir a primeira assinatura real,
verifique no banco que a linha ficou com `status = active` e
`current_period_end` preenchido.

## Testes e CI

```bash
npm test   # 38 testes: score, gerador, sorteios especiais, linguagem simples
```

O GitHub App usado para subir este código não tem permissão de
workflows, então o arquivo `.github/workflows/ci.yml` não pode ser
criado pela API. Crie-o manualmente pela interface web do GitHub
(repo > Add file > Create new file, caminho
`.github/workflows/ci.yml`) com este conteúdo:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

## Regra central: linguagem simples

A interface nunca exibe símbolos de matemática (`+`, `×`, `/`, `=`,
`→`, fórmulas). Use os helpers de `src/lib/plain-language.ts`:

- par de dezenas: `formatNumberPair(43, 51)` → "43 e 51"
- nota: `formatScore(85)` → "85 de 100"
- frequência: `formatFrequency(49)` → "saiu 49 vezes"
- faixa: `formatRange(11, 15)` → "11 a 15"

A única exceção é o nome oficial "+Milionária", que mantém o `+`
porque é o nome da loteria. Todo texto novo precisa passar pela trava
`assertNoMathSymbols` (há um teste que varre os textos da interface).

## Estrutura

- `src/lib/lotteries.ts` — config das 8 loterias (fonte de verdade)
- `src/lib/scoring.ts` — score de 0 a 100 por dezena (pesos configuráveis)
- `src/lib/game-generator.ts` — gerador com perfis equilibrado,
  conservador e agressivo
- `src/lib/special-draws.ts` — sorteios especiais anuais
- `src/lib/plain-language.ts` — helpers de linguagem simples
- `src/lib/subscription.ts` — planos e checkout do Mercado Pago
- `src/pages/` — Dashboard, Resultados, Estatísticas, Gerador,
  Meus jogos, Conferir bilhete, Metodologia, Planos, Admin e Login
- `supabase/migrations/` — schema, RLS e cron de sincronização
- `supabase/functions/` — `sync-lottery`, `backfill-prizes`, `mp-webhook`
- `CONTRACT.md` — contratos técnicos do projeto
- `MERCADOPAGO_PLANS.md` — planos criados e passos do webhook
