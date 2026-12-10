// Recálculo de number_statistics após o sync, a partir dos draws reais.
// Lê os pesos de system_settings (linha id = 1); sem linha, usa o padrão
// 40/30/30. Recalcula a matriz principal e as matrizes secundárias
// (trevos, meses, times) quando a loteria as possui.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  calculateAllNumberStats,
  computeMatrixStats,
  DEFAULT_WEIGHTS,
  type ScoreWeights,
} from "./scoring.ts";
import type { LotteryConfig } from "./lotteries.ts";

async function loadWeights(admin: SupabaseClient): Promise<ScoreWeights> {
  const { data } = await admin
    .from("system_settings")
    .select("frequency_weight, delay_weight, recent_trend_weight")
    .eq("id", 1)
    .maybeSingle();
  if (!data) return { ...DEFAULT_WEIGHTS };
  const f = Number(data.frequency_weight);
  const d = Number(data.delay_weight);
  const t = Number(data.recent_trend_weight);
  const sum = f + d + t;
  if (![f, d, t].every(Number.isFinite) || sum <= 0) return { ...DEFAULT_WEIGHTS };
  return { frequencyWeight: f / sum, delayWeight: d / sum, recentTrendWeight: t / sum };
}

export async function recomputeNumberStatistics(
  admin: SupabaseClient,
  cfg: LotteryConfig,
): Promise<{ updated: number }> {
  const weights = await loadWeights(admin);
  const { data: draws, error } = await admin
    .from("draws")
    .select("contest_number, numbers, extra")
    .eq("lottery", cfg.type)
    .order("contest_number", { ascending: false });
  if (error || !draws) {
    console.error(`recompute ${cfg.type}: leitura de draws falhou:`, error?.message);
    return { updated: 0 };
  }

  const rows: Record<string, unknown>[] = [];
  const pushStats = (
    matrix: string,
    stats: ReturnType<typeof calculateAllNumberStats>,
  ) => {
    for (const s of stats) {
      rows.push({
        lottery: cfg.type,
        number: s.number,
        matrix,
        total_frequency: s.totalFrequency,
        current_delay: s.currentDelay,
        last_10_frequency: s.last10Frequency,
        last_20_frequency: s.last20Frequency,
        last_50_frequency: s.last50Frequency,
        score: s.score,
        status_label: s.statusLabel,
        updated_at: new Date().toISOString(),
      });
    }
  };

  pushStats("numbers", calculateAllNumberStats(draws, weights, cfg));

  // Matrizes secundárias: mesmo motor, com config virtual.
  if (cfg.clovers) {
    const virtual: LotteryConfig = {
      ...cfg,
      numbersCount: cfg.clovers.count,
      drawnCount: cfg.clovers.count,
      minNumber: cfg.clovers.min,
      maxNumber: cfg.clovers.max,
    };
    const seq = draws
      .filter((d) => Array.isArray(d.extra?.clovers) && (d.extra?.clovers as number[]).length > 0)
      .map((d) => d.extra?.clovers as number[]);
    if (seq.length > 0) pushStats("clovers", computeMatrixStats(seq, weights, virtual));
  }
  if (cfg.months) {
    const virtual: LotteryConfig = {
      ...cfg,
      numbersCount: 1,
      drawnCount: 1,
      minNumber: 1,
      maxNumber: 12,
    };
    const seq = draws
      .filter((d) => typeof d.extra?.lucky_month === "number")
      .map((d) => [d.extra?.lucky_month as number]);
    if (seq.length > 0) pushStats("months", computeMatrixStats(seq, weights, virtual));
  }
  if (cfg.teams) {
    const virtual: LotteryConfig = {
      ...cfg,
      numbersCount: 1,
      drawnCount: 1,
      minNumber: 1,
      maxNumber: cfg.teams.max,
    };
    const seq = draws
      .filter((d) => typeof d.extra?.team_id === "number")
      .map((d) => [d.extra?.team_id as number]);
    if (seq.length > 0) pushStats("teams", computeMatrixStats(seq, weights, virtual));
  }

  if (rows.length === 0) return { updated: 0 };
  const { error: upsertError } = await admin
    .from("number_statistics")
    .upsert(rows, { onConflict: "lottery,matrix,number" });
  if (upsertError) {
    console.error(`recompute ${cfg.type}: upsert falhou:`, upsertError.message);
    return { updated: 0 };
  }
  return { updated: rows.length };
}
