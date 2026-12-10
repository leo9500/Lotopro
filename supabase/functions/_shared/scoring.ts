// Motor de score para as Edge Functions (port de src/lib/scoring.ts).
// Recebe os sorteios reais do banco e devolve as estatísticas por número.
// Sem sorteios, devolve [] — nunca inventa histórico.
import { drawnCount, totalSlots, type LotteryConfig } from "./lotteries.ts";

export interface DbDraw {
  contest_number: number;
  numbers: number[];
  extra: Record<string, unknown> | null;
}

export interface NumberStats {
  number: number;
  totalFrequency: number;
  currentDelay: number;
  last10Frequency: number;
  last20Frequency: number;
  last50Frequency: number;
  appearancePercentage: number;
  freqScore: number;
  delayScore: number;
  trendScore: number;
  score: number;
  statusLabel: "hot" | "neutral" | "cold";
}

export interface ScoreWeights {
  frequencyWeight: number;
  delayWeight: number;
  recentTrendWeight: number;
}

export const DEFAULT_WEIGHTS: ScoreWeights = {
  frequencyWeight: 0.4,
  delayWeight: 0.3,
  recentTrendWeight: 0.3,
};

function minMaxNorm(value: number, min: number, max: number): number {
  if (max === min) return 50;
  return ((value - min) / (max - min)) * 100;
}
function clamp100(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}
function percentile(s: number[], p: number): number {
  const idx = (p / 100) * (s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return s[lo];
  return s[lo] + (s[hi] - s[lo]) * (idx - lo);
}

export function coldDelayThresholdFor(config: LotteryConfig): number {
  return Math.max(6, Math.round((totalSlots(config) / drawnCount(config)) * 2));
}

export function computeMatrixStats(
  sequences: number[][],
  weights: ScoreWeights,
  config: LotteryConfig,
): NumberStats[] {
  const totalDraws = sequences.length;
  if (totalDraws === 0) return [];
  const slots = totalSlots(config);
  const totalFreq = new Array<number>(slots).fill(0);
  const last10Freq = new Array<number>(slots).fill(0);
  const last20Freq = new Array<number>(slots).fill(0);
  const last50Freq = new Array<number>(slots).fill(0);
  const lastSeenIdx = new Array<number>(slots).fill(-1);

  for (let i = 0; i < sequences.length; i++) {
    for (const n of sequences[i]) {
      const idx = n - config.minNumber;
      if (idx < 0 || idx >= slots) continue;
      totalFreq[idx]++;
      if (i < 10) last10Freq[idx]++;
      if (i < 20) last20Freq[idx]++;
      if (i < 50) last50Freq[idx]++;
      if (lastSeenIdx[idx] === -1) lastSeenIdx[idx] = i;
    }
  }

  const rawStats = Array.from({ length: slots }, (_, i) => ({
    number: config.minNumber + i,
    totalFrequency: totalFreq[i],
    currentDelay: lastSeenIdx[i] === -1 ? totalDraws : lastSeenIdx[i],
    last10Frequency: last10Freq[i],
    last20Frequency: last20Freq[i],
    last50Frequency: last50Freq[i],
    appearancePercentage: (totalFreq[i] / totalDraws) * 100,
  }));

  const freqMin = Math.min(...rawStats.map((s) => s.totalFrequency));
  const freqMax = Math.max(...rawStats.map((s) => s.totalFrequency));
  const delayMin = Math.min(...rawStats.map((s) => s.currentDelay));
  const delayMax = Math.max(...rawStats.map((s) => s.currentDelay));

  const stats: NumberStats[] = rawStats.map((raw) => {
    const freqScore = clamp100(minMaxNorm(raw.totalFrequency, freqMin, freqMax));
    const delayScore = clamp100(minMaxNorm(raw.currentDelay, delayMin, delayMax));
    const trendRaw =
      (raw.last10Frequency / Math.min(10, totalDraws)) * 0.5 +
      (raw.last20Frequency / Math.min(20, totalDraws)) * 0.3 +
      (raw.last50Frequency / Math.min(50, totalDraws)) * 0.2;
    const trendScore = clamp100(trendRaw * 100);
    const score = clamp100(
      freqScore * weights.frequencyWeight +
        delayScore * weights.delayWeight +
        trendScore * weights.recentTrendWeight,
    );
    return { ...raw, freqScore, delayScore, trendScore, score, statusLabel: "neutral" as const };
  });

  const sortedScores = [...stats.map((s) => s.score)].sort((a, b) => a - b);
  const p25 = percentile(sortedScores, 25);
  const p75 = percentile(sortedScores, 75);
  const threshold = coldDelayThresholdFor(config);
  for (const stat of stats) {
    if (stat.score >= p75 && stat.currentDelay <= 2) stat.statusLabel = "hot";
    else if (stat.score <= p25 || stat.currentDelay >= threshold) stat.statusLabel = "cold";
    else stat.statusLabel = "neutral";
  }
  return stats;
}

/** Observações do concurso mais recente para o mais antigo (Dupla Sena = 2 por concurso). */
export function drawObservations(draws: DbDraw[], config: LotteryConfig): number[][] {
  const sorted = [...draws].sort((a, b) => b.contest_number - a.contest_number);
  if (!config.secondDraw) return sorted.map((d) => d.numbers ?? []);
  const out: number[][] = [];
  for (const d of sorted) {
    out.push(d.numbers ?? []);
    const second = d.extra?.second_draw_numbers;
    if (Array.isArray(second) && second.length > 0) out.push(second as number[]);
  }
  return out;
}

export function calculateAllNumberStats(
  draws: DbDraw[],
  weights: ScoreWeights,
  config: LotteryConfig,
): NumberStats[] {
  if (draws.length === 0) return [];
  return computeMatrixStats(drawObservations(draws, config), weights, config);
}
