// LotoPro — Hooks de leitura do Supabase.
// Tudo que vem do banco é dado real da Caixa (via sync). Sem Supabase
// configurado, os hooks devolvem estado vazio honesto, nunca dados inventados.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { calculateAllNumberStats, type LotteryDraw, type NumberStats, type ScoreWeights, DEFAULT_WEIGHTS } from "../lib/scoring";
import { calculateCloverStats, calculateMonthStats, calculateTeamStats } from "../lib/scoring";
import { getLotteryConfig, type LotteryConfig } from "../lib/lotteries";
import { normalizeWeights } from "../lib/scoring";

export interface PrizeRow {
  tier: number;
  hits: number | null;
  winners: number;
  prizeValue: number | null;
}

export interface LotteryData {
  configured: boolean;
  loading: boolean;
  error: string | null;
  draws: LotteryDraw[];
  stats: NumberStats[];
  cloverStats: NumberStats[];
  monthStats: NumberStats[];
  teamStats: NumberStats[];
  weights: ScoreWeights;
  /** Prêmios do concurso mais recente (vazio quando não há dado real). */
  latestPrizes: PrizeRow[];
}

const DRAWS_LIMIT = 300;

/** Sorteios, estatísticas e prêmios da loteria, tudo do banco. */
export function useLotteryData(config: LotteryConfig): LotteryData {
  const [draws, setDraws] = useState<LotteryDraw[]>([]);
  const [latestPrizes, setLatestPrizes] = useState<PrizeRow[]>([]);
  const [weights, setWeights] = useState<ScoreWeights>(DEFAULT_WEIGHTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const configured = Boolean(supabase);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      if (!supabase) {
        setDraws([]);
        setLatestPrizes([]);
        setLoading(false);
        return;
      }
      try {
        const [drawsRes, settingsRes] = await Promise.all([
          supabase
            .from("draws")
            .select("id, contest_number, numbers, draw_date, extra")
            .eq("lottery", config.type)
            .order("contest_number", { ascending: false })
            .limit(DRAWS_LIMIT),
          supabase.from("system_settings").select("frequency_weight, delay_weight, recent_trend_weight").eq("id", 1).maybeSingle(),
        ]);
        if (cancelled) return;
        if (drawsRes.error) throw new Error(drawsRes.error.message);
        const rows = drawsRes.data ?? [];
        const parsed: LotteryDraw[] = rows.map((row) => {
          const extra = (row.extra ?? {}) as {
            clovers?: number[];
            second_draw_numbers?: number[];
            lucky_month?: number;
            team_id?: number;
          };
          return {
            id: row.id,
            contestNumber: row.contest_number,
            drawDate: row.draw_date ?? "",
            drawnNumbers: [...(row.numbers ?? [])].sort((a, b) => a - b),
            drawnClovers: extra.clovers,
            drawnNumbers2: extra.second_draw_numbers ?? null,
            drawnMonth: extra.lucky_month ?? null,
            drawnTeam: extra.team_id ?? null,
          };
        });
        setDraws(parsed);
        if (settingsRes.data) {
          setWeights(
            normalizeWeights({
              frequencyWeight: Number(settingsRes.data.frequency_weight),
              delayWeight: Number(settingsRes.data.delay_weight),
              recentTrendWeight: Number(settingsRes.data.recent_trend_weight),
            }),
          );
        }
        // Prêmios só do concurso mais recente (quando houver).
        if (rows.length > 0) {
          const prizesRes = await supabase
            .from("prizes")
            .select("tier, hits, winners, prize_value")
            .eq("draw_id", rows[0].id)
            .order("tier", { ascending: true });
          if (!cancelled && !prizesRes.error) {
            setLatestPrizes(
              (prizesRes.data ?? []).map((p) => ({
                tier: p.tier,
                hits: p.hits,
                winners: p.winners,
                prizeValue: p.prize_value === null ? null : Number(p.prize_value),
              })),
            );
          }
        } else {
          setLatestPrizes([]);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Não foi possível carregar os sorteios.");
          setDraws([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [config.type]);

  const stats = useMemo(
    () => calculateAllNumberStats(draws, weights, config),
    [draws, weights, config],
  );
  const cloverStats = useMemo(
    () => calculateCloverStats(draws, weights, config),
    [draws, weights, config],
  );
  const monthStats = useMemo(
    () => calculateMonthStats(draws, weights, config),
    [draws, weights, config],
  );
  const teamStats = useMemo(
    () => calculateTeamStats(draws, weights, config),
    [draws, weights, config],
  );

  return { configured, loading, error, draws, stats, cloverStats, monthStats, teamStats, weights, latestPrizes };
}

/** Prêmios de uma lista de sorteios (para a página de resultados). */
export function useDrawPrizes(drawIds: string[]): Map<string, PrizeRow[]> {
  const [prizes, setPrizes] = useState<Map<string, PrizeRow[]>>(new Map());
  const key = drawIds.join(",");
  useEffect(() => {
    if (!supabase || drawIds.length === 0) {
      setPrizes(new Map());
      return;
    }
    let cancelled = false;
    supabase
      .from("prizes")
      .select("draw_id, tier, hits, winners, prize_value")
      .in("draw_id", drawIds)
      .order("tier", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled || error) return;
        const map = new Map<string, PrizeRow[]>();
        for (const p of data ?? []) {
          const row: PrizeRow = {
            tier: p.tier,
            hits: p.hits,
            winners: p.winners,
            prizeValue: p.prize_value === null ? null : Number(p.prize_value),
          };
          const list = map.get(p.draw_id) ?? [];
          list.push(row);
          map.set(p.draw_id, list);
        }
        setPrizes(map);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);
  return prizes;
}

/** Config da loteria a partir do slug da URL (padrão: Lotofácil). */
export function useLotteryFromParam(slug: string | undefined): LotteryConfig {
  return useMemo(() => getLotteryConfig(slug ?? undefined), [slug]);
}
