// Acesso à fonte pública de resultados e upsert em draws / prizes.
// Compartilhado por sync-lottery e backfill-prizes.
//
// Fonte: API pública Loterias Caixa (não oficial, espelha os resultados da
// Caixa Econômica Federal):
//   https://loteriascaixa-api.herokuapp.com/api/{apiSlug}/latest
//   https://loteriascaixa-api.herokuapp.com/api/{apiSlug}/{concurso}
// A base pode ser sobrescrita pelo secret CAIXA_API_BASE_URL.
// NUNCA usar endpoint externo do Lovable. Nenhum token no código.
import { getLotteryConfig, type LotteryConfig } from "./lotteries.ts";
import {
  normalizeDrawnClovers,
  normalizeDrawnMonth,
  normalizeDrawnNumbers,
  normalizeDrawnTeam,
  normalizeSecondDrawNumbers,
  prizeRowsFromPremiacoes,
  type CaixaApiResponse,
} from "./caixa-payload.ts";
import type { SupabaseClient } from "@supabase/supabase-js";

export function caixaBaseUrl(): string {
  return (Deno.env.get("CAIXA_API_BASE_URL") ?? "https://loteriascaixa-api.herokuapp.com").replace(
    /\/$/,
    "",
  );
}

export function lotteryConfigOrNull(type: unknown): LotteryConfig | null {
  if (typeof type !== "string") return null;
  try {
    return getLotteryConfig(type);
  } catch {
    return null;
  }
}

/** Busca um concurso na API pública. Devolve null em 404/erro de rede. */
export async function fetchCaixaContest(
  cfg: LotteryConfig,
  contest: number | "latest",
): Promise<CaixaApiResponse | null> {
  const url = `${caixaBaseUrl()}/api/${cfg.apiSlug}/${contest}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "LotoPro-sync/1.0" },
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    console.error(`fetch ${url} falhou:`, (e as Error).message);
    return null;
  }
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  if (!data || typeof data !== "object") return null;
  return data as CaixaApiResponse;
}

/** "DD/MM/YYYY" -> "YYYY-MM-DD". Null quando a data não é válida. */
export function parseCaixaDate(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const m = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = new Date(Date.UTC(Number(yyyy), Number(mm) - 1, Number(dd)));
  if (
    d.getUTCFullYear() !== Number(yyyy) ||
    d.getUTCMonth() !== Number(mm) - 1 ||
    d.getUTCDate() !== Number(dd)
  ) {
    return null;
  }
  return `${yyyy}-${mm}-${dd}`;
}

export interface NormalizedDraw {
  lottery: string;
  contest_number: number;
  numbers: number[];
  draw_date: string | null;
  extra: Record<string, unknown>;
}

/** Normaliza o payload da Caixa para o formato da tabela draws. Null se inválido. */
export function normalizeCaixaDraw(
  cfg: LotteryConfig,
  payload: CaixaApiResponse,
): NormalizedDraw | null {
  if (typeof payload.concurso !== "number" || !Number.isInteger(payload.concurso)) return null;
  const numbers = normalizeDrawnNumbers(payload.dezenas);
  const expected = cfg.drawnCount ?? cfg.numbersCount;
  if (numbers.length !== expected) return null;

  const extra: Record<string, unknown> = {};
  if (cfg.clovers) {
    const clovers = normalizeDrawnClovers(payload.trevos);
    if (clovers.length === cfg.clovers.count) extra.clovers = clovers;
  }
  if (cfg.months) {
    const month = normalizeDrawnMonth(payload.mesSorte);
    if (month !== null) extra.lucky_month = month;
  }
  if (cfg.teams) {
    const team = normalizeDrawnTeam(payload.timeCoracao);
    if (team !== null) extra.team_id = team;
  }
  if (cfg.secondDraw) {
    const second = normalizeSecondDrawNumbers(payload.dezenas2 ?? payload.segundoSorteio);
    if (second.length > 0) extra.second_draw_numbers = second;
  }

  return {
    lottery: cfg.type,
    contest_number: payload.concurso,
    numbers,
    draw_date: parseCaixaDate(payload.data),
    extra,
  };
}

/**
 * Upsert de um sorteio + seus prêmios. Devolve true quando o concurso foi
 * inserido agora (false quando já existia).
 */
export async function upsertDrawWithPrizes(
  admin: SupabaseClient,
  cfg: LotteryConfig,
  payload: CaixaApiResponse,
): Promise<boolean> {
  const draw = normalizeCaixaDraw(cfg, payload);
  if (!draw) return false;

  const { data: existing } = await admin
    .from("draws")
    .select("id")
    .eq("lottery", cfg.type)
    .eq("contest_number", draw.contest_number)
    .maybeSingle();
  if (existing) return false;

  const { data: inserted, error } = await admin
    .from("draws")
    .insert(draw)
    .select("id")
    .single();
  if (error || !inserted) {
    console.error(`upsert draw ${cfg.type} #${draw.contest_number} falhou:`, error?.message);
    return false;
  }

  const prizeRows = prizeRowsFromPremiacoes(payload.premiacoes, cfg.faixaToHits);
  if (prizeRows.length > 0) {
    const { error: prizeError } = await admin.from("prizes").insert(
      prizeRows.map((row) => ({ draw_id: inserted.id, ...row })),
    );
    if (prizeError) console.error("upsert prizes falhou:", prizeError.message);
  }
  return true;
}
