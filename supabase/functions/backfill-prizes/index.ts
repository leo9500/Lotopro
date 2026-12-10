// backfill-prizes — Edge Function do LotoPro.
// Preenche os prêmios dos sorteios que já estão no banco mas sem linhas em
// prizes (ex.: concursos importados antes da tabela de prêmios existir).
//
// POST /functions/v1/backfill-prizes
//   body: { "lottery": "lotofacil", "limit": 100 }
// Resposta: { success, message, checked, filled, lottery_type }
// Só admin (service role ou JWT de admin). Não apaga prêmios existentes:
// usa upsert por (draw_id, tier).
import { CORS_HEADERS, json, jsonError, requireAdmin, writeSyncLog } from "../_shared/auth.ts";
import { fetchCaixaContest, lotteryConfigOrNull } from "../_shared/caixa.ts";
import { prizeRowsFromPremiacoes } from "../_shared/caixa-payload.ts";

const MAX_DRAWS_PER_RUN = 100;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const startedAt = Date.now();
  const auth = await requireAdmin(req);
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => ({}))) as {
    lottery?: unknown;
    limit?: unknown;
  };
  const cfg = lotteryConfigOrNull(body.lottery);
  if (!cfg) return jsonError("Campo 'lottery' inválido ou ausente.", 400);
  const limit =
    typeof body.limit === "number" && body.limit > 0
      ? Math.min(Math.floor(body.limit), MAX_DRAWS_PER_RUN)
      : MAX_DRAWS_PER_RUN;

  // Sorteios sem nenhum prêmio registrado.
  const { data: draws, error } = await auth.admin
    .from("draws")
    .select("id, contest_number")
    .eq("lottery", cfg.type)
    .order("contest_number", { ascending: false })
    .limit(limit * 3);
  if (error || !draws) {
    return jsonError("Não foi possível listar os sorteios.", 500);
  }

  const { data: withPrizes } = await auth.admin
    .from("prizes")
    .select("draw_id")
    .in(
      "draw_id",
      draws.map((d) => d.id),
    );
  const hasPrizes = new Set((withPrizes ?? []).map((p) => p.draw_id));
  const missing = draws.filter((d) => !hasPrizes.has(d.id)).slice(0, limit);

  let filled = 0;
  for (const draw of missing) {
    const payload = await fetchCaixaContest(cfg, draw.contest_number);
    if (!payload) continue;
    const rows = prizeRowsFromPremiacoes(payload.premiacoes, cfg.faixaToHits);
    if (rows.length === 0) continue;
    const { error: insertError } = await auth.admin.from("prizes").upsert(
      rows.map((row) => ({ draw_id: draw.id, ...row })),
      { onConflict: "draw_id,tier" },
    );
    if (!insertError) filled++;
  }

  const message = `Verificados ${missing.length} sorteios sem prêmios; prêmios preenchidos em ${filled}.`;
  await writeSyncLog(auth.admin, {
    lottery_type: cfg.type,
    status: "ok",
    message,
    contests_added: filled,
    latest_contest: null,
    triggered_by: auth.triggeredBy,
    duration_ms: Date.now() - startedAt,
  });
  return json({
    success: true,
    message,
    checked: missing.length,
    filled,
    lottery_type: cfg.type,
  });
});
