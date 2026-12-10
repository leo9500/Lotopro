// sync-lottery — Edge Function do LotoPro.
// Busca o último resultado na API pública da Caixa e preenche os concursos
// que faltam no banco, um a um, do mais recente para o mais antigo.
//
// POST /functions/v1/sync-lottery  body: { "lottery": "lotofacil" }
// Resposta: { success, message, added, latest, lottery_type }
// Chamadores: pg_cron (service_role key via Vault, ver migration 003) e o
// botão "Sincronizar agora" do admin (JWT de admin).
import { CORS_HEADERS, json, jsonError, requireAdmin, writeSyncLog } from "../_shared/auth.ts";
import { fetchCaixaContest, lotteryConfigOrNull, upsertDrawWithPrizes } from "../_shared/caixa.ts";
import { recomputeNumberStatistics } from "../_shared/sync-stats.ts";

/** Máximo de concursos buscados por execução (evita timeout da função). */
const MAX_CONTESTS_PER_RUN = 60;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const startedAt = Date.now();
  const auth = await requireAdmin(req);
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => ({}))) as {
    lottery?: unknown;
    maxContests?: unknown;
  };
  const cfg = lotteryConfigOrNull(body.lottery);
  if (!cfg) return jsonError("Campo 'lottery' inválido ou ausente.", 400);
  const maxContests =
    typeof body.maxContests === "number" && body.maxContests > 0
      ? Math.min(Math.floor(body.maxContests), MAX_CONTESTS_PER_RUN)
      : MAX_CONTESTS_PER_RUN;

  const fail = async (message: string, status = 502) => {
    await writeSyncLog(auth.admin, {
      lottery_type: cfg.type,
      status: "error",
      message,
      contests_added: 0,
      latest_contest: null,
      triggered_by: auth.triggeredBy,
      duration_ms: Date.now() - startedAt,
    });
    return jsonError(message, status);
  };

  const latest = await fetchCaixaContest(cfg, "latest");
  if (!latest || typeof latest.concurso !== "number") {
    return fail("Não foi possível consultar a API da Caixa. Tente novamente em alguns minutos.");
  }

  const { data: newest } = await auth.admin
    .from("draws")
    .select("contest_number")
    .eq("lottery", cfg.type)
    .order("contest_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  const dbLatest = newest?.contest_number ?? 0;

  if (latest.concurso <= dbLatest) {
    const message = `Nenhum concurso novo (${cfg.name} já está no concurso ${dbLatest}).`;
    await writeSyncLog(auth.admin, {
      lottery_type: cfg.type,
      status: "up_to_date",
      message,
      contests_added: 0,
      latest_contest: dbLatest,
      triggered_by: auth.triggeredBy,
      duration_ms: Date.now() - startedAt,
    });
    return json({ success: true, message, added: 0, latest: dbLatest, lottery_type: cfg.type });
  }

  let added = 0;
  let stoppedAt: number | null = null;
  for (let contest = latest.concurso; contest > dbLatest && added < maxContests; contest--) {
    const payload = contest === latest.concurso ? latest : await fetchCaixaContest(cfg, contest);
    if (!payload) {
      stoppedAt = contest;
      break;
    }
    const inserted = await upsertDrawWithPrizes(auth.admin, cfg, payload);
    if (inserted) added++;
  }

  await recomputeNumberStatistics(auth.admin, cfg);

  const message =
    stoppedAt !== null
      ? `Sincronizados ${added} concursos até o ${stoppedAt + 1}; o concurso ${stoppedAt} falhou e será tentado na próxima execução.`
      : `Sincronizados ${added} concursos novos de ${cfg.name}.`;
  await writeSyncLog(auth.admin, {
    lottery_type: cfg.type,
    status: "ok",
    message,
    contests_added: added,
    latest_contest: latest.concurso,
    triggered_by: auth.triggeredBy,
    duration_ms: Date.now() - startedAt,
  });
  return json({ success: true, message, added, latest: latest.concurso, lottery_type: cfg.type });
});
