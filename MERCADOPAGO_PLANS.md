# LotoPro — Planos do Mercado Pago

Planos de assinatura recorrente criados na conta do Leonardo
(collector_id 343957304) em 2026-12-10, via API `POST /preapproval_plan`.
Os links `init_point` abaixo são os checkouts que o assinante abre para
assinar o plano. Nenhum token ou secret está neste arquivo.

## Pro Mensal

- Nome: LotoPro Pro Mensal
- Preço: R$ 9,90 por mês
- Recorrência: a cada 1 mês, sem data de fim
- ID do plano (`preapproval_plan_id`): `4bb63b96fd2740d4963ae3d23148bdb8`
- Link de assinatura (`init_point`):
  https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=4bb63b96fd2740d4963ae3d23148bdb8

## Pro Anual

- Nome: LotoPro Pro Anual
- Preço: R$ 97 por ano
- Recorrência: a cada 12 meses, sem data de fim
- ID do plano (`preapproval_plan_id`): `9a79c3daef764dd9972febb326d79268`
- Link de assinatura (`init_point`):
  https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=9a79c3daef764dd9972febb326d79268

## Observações

- O `back_url` dos dois planos aponta hoje para
  https://www.instagram.com/leonardohrs95 (perfil do Leonardo), porque o
  LotoPro ainda não tem URL pública. Quando o app tiver endereço público,
  atualizar o `back_url` dos planos no painel do Mercado Pago para a
  página de planos do LotoPro.
- Os métodos de pagamento não foram restringidos na criação do plano
  (`payment_methods_allowed` vazio): o Mercado Pago oferece no checkout
  os meios disponíveis para assinatura (cartão; Pix quando disponível
  para o plano).
- Os planos foram conferidos de volta pela API (`GET /preapproval_plan/{id}`):
  nome, valor, recorrência e status `active` conferem nos dois.

## O que o Leonardo ainda precisa fazer para o Pro funcionar

Nada abaixo foi feito por este agente — são passos manuais do Leonardo,
na ordem:

1. **Criar o secret do Mercado Pago no Supabase.**
   No Dashboard do Supabase do projeto LotoPro: Edge Functions > Secrets
   (ou `supabase secrets set` na CLI), criar o secret
   `MERCADOPAGO_ACCESS_TOKEN` com o access token da aplicação MercadoJP.
   Não colar o token em nenhum arquivo, mensagem ou PR — só no campo de
   secret do Supabase.

2. **Fazer deploy da função `mp-webhook`.**
   O código já existe em `supabase/functions/mp-webhook/index.ts` neste
   repositório. Deploy com a CLI do Supabase
   (`supabase functions deploy mp-webhook`) ou pelo Dashboard.
   A função precisa dos secrets `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` e `MERCADOPAGO_ACCESS_TOKEN`.

3. **Configurar a URL do webhook no Mercado Pago.**
   No painel de desenvolvedores do Mercado Pago, na aplicação MercadoJP,
   seção de notificações (IPN / Webhooks), cadastrar a URL da função
   depois do deploy:
   `https://<ref-do-projeto>.supabase.co/functions/v1/mp-webhook`
   (trocar `<ref-do-projeto>` pela referência do projeto Supabase).
   A função valida cada notificação consultando a API do Mercado Pago,
   então só notificações reais ativam o Pro.

4. **Conferir a primeira assinatura real.**
   Depois de assinar pelo link de um dos planos, verificar no banco que
   a linha em `user_subscriptions` ficou com `status = active` e
   `current_period_end` preenchido. A ativação usa o e-mail do pagador
   no Mercado Pago: ele precisa ser o mesmo e-mail da conta LotoPro.
