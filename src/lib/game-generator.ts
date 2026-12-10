// LotoPro — Gerador inteligente de jogos.
// Adaptado do LotoIntel (src/lib/game-generator.ts), com o rebalanceamento
// do perfil equilibrado exigido pelo contrato (ver `rebalanceBalanced`).
// Sem histórico (stats vazio) não há jogo a gerar — nunca inventar.
import type { NumberStats } from "./scoring";
import {
  LOTOFACIL_CONFIG,
  cloverMatrixConfig,
  monthsMatrixConfig,
  teamsMatrixConfig,
  type LotteryConfig,
} from "./lotteries";

export type GenerationProfile = "balanced" | "conservative" | "aggressive";

export interface GeneratedGame {
  numbers: number[];
  /** Trevos escolhidos (apenas loterias com matriz secundária) */
  clovers?: number[];
  /** Mês de Sorte escolhido, 1..12 (apenas Dia de Sorte). */
  month?: number;
  /** Time do Coração escolhido (ID do catálogo, apenas Timemania). */
  team?: number;
  averageScore: number;
  profile: GenerationProfile;
}

/** Máximo de passos de troca no rebalanceamento do perfil equilibrado. */
export const MAX_REBALANCE_STEPS = 100;

export function generateGames(
  stats: NumberStats[],
  count: number,
  profile: GenerationProfile,
  config: LotteryConfig = LOTOFACIL_CONFIG,
  cloverStats: NumberStats[] = [],
  /** Estatísticas da matriz de meses (Dia de Sorte). */
  monthStats: NumberStats[] = [],
  /** Estatísticas da matriz de times (Timemania). */
  teamStats: NumberStats[] = [],
): GeneratedGame[] {
  if (stats.length === 0 || count <= 0) return [];
  const games: GeneratedGame[] = [];
  const existing = new Set<string>();
  const cloverCfg = cloverMatrixConfig(config);
  const monthCfg = monthsMatrixConfig(config);
  const teamCfg = teamsMatrixConfig(config);

  for (let i = 0; i < count; i++) {
    let attempts = 0;
    let game: number[] | null = null;
    let clovers: number[] | undefined;
    let month: number | undefined;
    let team: number | undefined;
    while (attempts < 100) {
      game = generateSingleGame(stats, profile, config, true);
      clovers = cloverCfg
        ? generateSingleGame(cloverStats, profile, cloverCfg, false)
        : undefined;
      // Mês de Sorte: mesma engine, matriz `months` (nunca uma 8ª dezena).
      // Sem histórico da matriz de meses não há mês a sugerir — nunca inventar.
      month =
        monthCfg && monthStats.length > 0
          ? generateSingleGame(monthStats, profile, monthCfg, false)[0]
          : undefined;
      // Time do Coração: mesma engine, matriz `teams` (nunca uma dezena extra).
      // Sem histórico de times não há time a sugerir — nunca inventar.
      team =
        teamCfg && teamStats.length > 0
          ? generateSingleGame(teamStats, profile, teamCfg, false)[0]
          : undefined;
      const key = `${game.join(",")}|${clovers?.join(",") ?? ""}|${month ?? ""}|${team ?? ""}`;
      if (!existing.has(key)) {
        existing.add(key);
        break;
      }
      attempts++;
    }
    if (game) {
      const avgScore = Math.round(
        game.reduce((sum, n) => sum + (stats.find((s) => s.number === n)?.score || 0), 0) /
          game.length,
      );
      games.push({
        numbers: game.sort((a, b) => a - b),
        ...(clovers ? { clovers: clovers.sort((a, b) => a - b) } : {}),
        ...(typeof month === "number" ? { month } : {}),
        ...(typeof team === "number" ? { team } : {}),
        averageScore: avgScore,
        profile,
      });
    }
  }
  return games;
}

function generateSingleGame(
  stats: NumberStats[],
  profile: GenerationProfile,
  cfg: LotteryConfig,
  rebalance: boolean,
): number[] {
  const sorted = [...stats].sort((a, b) => b.score - a.score);
  const selected = new Set<number>();
  const N = cfg.numbersCount;

  if (profile === "balanced") {
    // Top metade ponderada + resto
    const topSize = Math.max(N, Math.ceil(stats.length * 0.45));
    const top = sorted.slice(0, topSize);
    const rest = sorted.slice(topSize);
    const targetTop = Math.ceil(N * 0.6);
    for (const s of shuffle(top)) {
      if (selected.size >= targetTop) break;
      selected.add(s.number);
    }
    for (const s of shuffle(rest)) {
      if (selected.size >= N) break;
      selected.add(s.number);
    }
  } else if (profile === "conservative") {
    const stable = sorted.filter((s) => s.statusLabel !== "cold");
    for (const s of shuffle(stable)) {
      if (selected.size >= N) break;
      selected.add(s.number);
    }
  } else {
    const hot = sorted.filter((s) => s.statusLabel === "hot");
    const cold = sorted.filter((s) => s.statusLabel === "cold");
    const neutral = sorted.filter((s) => s.statusLabel === "neutral");
    const halfHot = Math.ceil(N * 0.45);
    const withCold = Math.ceil(N * 0.7);
    for (const s of shuffle(hot)) {
      if (selected.size >= halfHot) break;
      selected.add(s.number);
    }
    for (const s of shuffle(cold)) {
      if (selected.size >= withCold) break;
      selected.add(s.number);
    }
    for (const s of shuffle(neutral)) {
      if (selected.size >= N) break;
      selected.add(s.number);
    }
  }
  // Fallback: completar com qualquer número
  if (selected.size < N) {
    for (const s of shuffle(sorted)) {
      if (selected.size >= N) break;
      selected.add(s.number);
    }
  }
  let numbers = ensureFill([...selected], cfg);
  // Perfil equilibrado: rebalancear paridade e faixas (contrato).
  // Conservador e agressivo NÃO passam pelo rebalanceamento.
  if (profile === "balanced" && rebalance) {
    numbers = rebalanceBalanced(numbers, stats, cfg);
  }
  return numbers.sort((a, b) => a - b);
}

function ensureFill(numbers: number[], cfg: LotteryConfig): number[] {
  const N = cfg.numbersCount;
  while (numbers.length > N) numbers.pop();
  while (numbers.length < N) {
    const n =
      Math.floor(Math.random() * (cfg.maxNumber - cfg.minNumber + 1)) + cfg.minNumber;
    if (!numbers.includes(n)) numbers.push(n);
  }
  return numbers.sort((a, b) => a - b);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------------------------------------------------------------------------
// Rebalanceamento do perfil equilibrado (contrato do LotoPro)
// ---------------------------------------------------------------------------

/** Índice da faixa de um número (faixas de tamanho igual sobre o volante). */
export function rangeBucketOf(n: number, cfg: LotteryConfig): number {
  const bucketCount = cfg.rangeBuckets ?? 5;
  const bucketSize = Math.ceil(
    (cfg.maxNumber - cfg.minNumber + 1) / bucketCount,
  );
  return Math.min(
    Math.floor((n - cfg.minNumber) / bucketSize),
    bucketCount - 1,
  );
}

/** Limites por faixa: no máximo ceil(N/faixas)+1, no mínimo 1 quando N >= faixas. */
export function rangeLimits(cfg: LotteryConfig): { maxPerBucket: number; minPerBucket: number } {
  const bucketCount = cfg.rangeBuckets ?? 5;
  const N = cfg.numbersCount;
  return {
    maxPerBucket: Math.ceil(N / bucketCount) + 1,
    minPerBucket: N >= bucketCount ? 1 : 0,
  };
}

/**
 * Verifica as duas regras do perfil equilibrado:
 * - paridade: |pares - ímpares| <= 2
 * - faixas: no máximo `maxPerBucket` por faixa e no mínimo `minPerBucket`
 *   por faixa (o mínimo só vale quando N >= faixas).
 */
export function isBalanced(game: number[], cfg: LotteryConfig): boolean {
  const evens = game.filter((n) => n % 2 === 0).length;
  const odds = game.length - evens;
  if (Math.abs(evens - odds) > 2) return false;
  const { maxPerBucket, minPerBucket } = rangeLimits(cfg);
  const bucketCount = cfg.rangeBuckets ?? 5;
  const counts = new Array<number>(bucketCount).fill(0);
  for (const n of game) counts[rangeBucketOf(n, cfg)]++;
  return counts.every((c) => c <= maxPerBucket && c >= minPerBucket);
}

/**
 * Rebalanceia um jogo equilibrado com trocas que preservam o score.
 *
 * Três fases, sempre com a troca de menor perda de score (o número que
 * entra tem o score mais próximo do número que sai):
 *  1. faixas abaixo do mínimo: entra um número da faixa vazia, sai um
 *     número da faixa com mais números;
 *  2. faixas acima do máximo: sai um número da faixa cheia, entra um
 *     número da faixa com menos números;
 *  3. paridade: troca dentro da mesma faixa (preserva as faixas) ou, se
 *     não houver, entre faixas com folga no mínimo e no máximo.
 * No máximo 100 trocas. Devolve o jogo (ordenado) mesmo que o equilíbrio
 * perfeito não seja alcançável — o chamador verifica com `isBalanced`.
 */
export function rebalanceBalanced(
  game: number[],
  stats: NumberStats[],
  cfg: LotteryConfig,
): number[] {
  const scoreOf = new Map(stats.map((s) => [s.number, s.score]));
  const current = [...game].sort((a, b) => a - b);
  const { maxPerBucket, minPerBucket } = rangeLimits(cfg);
  const bucketCount = cfg.rangeBuckets ?? 5;
  let steps = 0;

  const counts = (): number[] => {
    const c = new Array<number>(bucketCount).fill(0);
    for (const n of current) c[rangeBucketOf(n, cfg)]++;
    return c;
  };
  const parityGap = (): { gap: number; majorityEven: boolean } => {
    const evens = current.filter((n) => n % 2 === 0).length;
    const odds = current.length - evens;
    return { gap: Math.abs(evens - odds), majorityEven: evens > odds };
  };
  const inGame = (n: number): boolean => current.includes(n);
  /** Melhor número fora do jogo numa faixa, com a paridade pedida. */
  const bestInBucket = (
    bucket: number,
    wantEven: boolean | null,
    outNum: number,
  ): number | null => {
    let best: number | null = null;
    let bestLoss = Infinity;
    for (const s of stats) {
      const n = s.number;
      if (inGame(n) || rangeBucketOf(n, cfg) !== bucket) continue;
      if (wantEven !== null && (n % 2 === 0) !== wantEven) continue;
      const loss = Math.abs(s.score - (scoreOf.get(outNum) ?? 50));
      if (loss < bestLoss) {
        bestLoss = loss;
        best = n;
      }
    }
    return best;
  };
  const swap = (outNum: number, inNum: number): void => {
    const idx = current.indexOf(outNum);
    if (idx === -1) return;
    current[idx] = inNum;
    steps++;
  };

  while (steps < MAX_REBALANCE_STEPS && !isBalanced(current, cfg)) {
    const before = steps;
    const c = counts();
    const { gap, majorityEven } = parityGap();

    // Fase 1: faixa abaixo do mínimo.
    const under = c.findIndex((x) => x < minPerBucket);
    if (under !== -1) {
      const outCandidates = current
        .filter((n) => c[rangeBucketOf(n, cfg)] > minPerBucket)
        .sort((a, b) => {
          const aMaj = (a % 2 === 0) === majorityEven ? 0 : 1;
          const bMaj = (b % 2 === 0) === majorityEven ? 0 : 1;
          return aMaj - bMaj || (scoreOf.get(a) ?? 50) - (scoreOf.get(b) ?? 50);
        });
      for (const outNum of outCandidates) {
        const inNum = bestInBucket(under, null, outNum);
        if (inNum !== null) {
          swap(outNum, inNum);
          break;
        }
      }
      if (steps > before) continue;
    }

    // Fase 2: faixa acima do máximo.
    const over = c.findIndex((x) => x > maxPerBucket);
    if (over !== -1) {
      const target = c.indexOf(Math.min(...c));
      const outCandidates = current
        .filter((n) => rangeBucketOf(n, cfg) === over)
        .sort((a, b) => (scoreOf.get(a) ?? 50) - (scoreOf.get(b) ?? 50));
      for (const outNum of outCandidates) {
        const inNum = bestInBucket(target, null, outNum);
        if (inNum !== null) {
          swap(outNum, inNum);
          break;
        }
      }
      if (steps > before) continue;
    }

    // Fase 3: paridade.
    if (gap > 2) {
      let swapped = false;
      // 3a) Dentro da mesma faixa (não mexe nas faixas).
      const outCandidates = current
        .filter((n) => (n % 2 === 0) === majorityEven)
        .sort((a, b) => (scoreOf.get(a) ?? 50) - (scoreOf.get(b) ?? 50));
      for (const outNum of outCandidates) {
        const inNum = bestInBucket(rangeBucketOf(outNum, cfg), !majorityEven, outNum);
        if (inNum !== null) {
          swap(outNum, inNum);
          swapped = true;
          break;
        }
      }
      if (swapped) continue;
      // 3b) Entre faixas com folga (sai de faixa acima do mínimo, entra em faixa abaixo do máximo).
      for (const outNum of outCandidates) {
        const outBucket = rangeBucketOf(outNum, cfg);
        if (c[outBucket] <= minPerBucket) continue;
        for (let target = 0; target < bucketCount; target++) {
          if (c[target] >= maxPerBucket) continue;
          const inNum = bestInBucket(target, !majorityEven, outNum);
          if (inNum !== null) {
            swap(outNum, inNum);
            swapped = true;
            break;
          }
        }
        if (swapped) break;
      }
      if (swapped) continue;
    }

    // Nenhuma troca possível sem piorar: encerrar.
    break;
  }
  return current.sort((a, b) => a - b);
}
