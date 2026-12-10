// LotoPro — Motor de score estatístico (0 a 100 por dezena).
// Adaptado do LotoIntel (src/lib/scoring.ts). Nunca inventa dados: todas as
// funções recebem os sorteios reais (vindos do banco, via sync da Caixa).
// Um score só existe quando há histórico; sem sorteios, o resultado é vazio.
import {
  LOTOFACIL_CONFIG,
  cloverMatrixConfig,
  monthsMatrixConfig,
  teamsMatrixConfig,
  drawnCount,
  totalSlots,
  type LotteryConfig,
} from "./lotteries";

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

/** Pesos padrão: 40 de frequência, 30 de atraso e 30 de tendência recente. */
export const DEFAULT_WEIGHTS: ScoreWeights = {
  frequencyWeight: 0.4,
  delayWeight: 0.3,
  recentTrendWeight: 0.3,
};

/**
 * Normaliza qualquer conjunto de pesos para somar 1, preservando a
 * proporção entre eles. Pesos inválidos (negativos, NaN, soma zero) voltam
 * ao padrão. Usado pelo painel de admin (pesos configuráveis em
 * system_settings) e pelos testes.
 */
export function normalizeWeights(weights: Partial<ScoreWeights>): ScoreWeights {
  const f = weights.frequencyWeight;
  const d = weights.delayWeight;
  const t = weights.recentTrendWeight;
  const valid = (v: unknown): v is number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0;
  if (!valid(f) || !valid(d) || !valid(t)) return { ...DEFAULT_WEIGHTS };
  const sum = f + d + t;
  if (sum <= 0) return { ...DEFAULT_WEIGHTS };
  return {
    frequencyWeight: f / sum,
    delayWeight: d / sum,
    recentTrendWeight: t / sum,
  };
}

export interface LotteryDraw {
  id: string;
  contestNumber: number;
  drawDate: string;
  drawnNumbers: number[];
  /** Trevos sorteados (apenas loterias com matriz secundária, ex. +Milionária) */
  drawnClovers?: number[];
  /** Dezenas do 2º sorteio (apenas Dupla Sena). */
  drawnNumbers2?: number[] | null;
  /** Mês de Sorte sorteado, 1..12 (apenas Dia de Sorte). */
  drawnMonth?: number | null;
  /** Time do Coração sorteado (ID do catálogo, apenas Timemania). */
  drawnTeam?: number | null;
}

/**
 * Converte o histórico em "observações" estatísticas independentes, do
 * concurso mais recente para o mais antigo.
 * - Sorteio único: 1 concurso = 1 observação.
 * - Dupla Sena: 1 concurso = 2 observações (1º sorteio e depois o 2º); um
 *   número presente nos dois sorteios conta duas ocorrências. Nunca há
 *   dedup entre os sorteios.
 */
export function drawObservations(
  draws: LotteryDraw[],
  config: LotteryConfig = LOTOFACIL_CONFIG,
): number[][] {
  const sorted = [...draws].sort((a, b) => b.contestNumber - a.contestNumber);
  if (!config.secondDraw) return sorted.map((d) => d.drawnNumbers ?? []);
  const out: number[][] = [];
  for (const d of sorted) {
    out.push(d.drawnNumbers ?? []);
    if (d.drawnNumbers2 && d.drawnNumbers2.length > 0) out.push(d.drawnNumbers2);
  }
  return out;
}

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

/**
 * Atraso a partir do qual um número é considerado "atrasado".
 * Escala com o volante e com as dezenas efetivamente sorteadas, mantendo o
 * comportamento histórico da Lotofácil (6) como piso.
 */
export function coldDelayThresholdFor(config: LotteryConfig): number {
  return Math.max(6, Math.round((totalSlots(config) / drawnCount(config)) * 2));
}

function computeMatrixStats(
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

  const rawStats = Array.from({ length: slots }, (_, i) => {
    const num = config.minNumber + i;
    const totalFrequency = totalFreq[i];
    const currentDelay = lastSeenIdx[i] === -1 ? totalDraws : lastSeenIdx[i];
    const appearancePercentage = (totalFrequency / totalDraws) * 100;
    return {
      number: num,
      totalFrequency,
      currentDelay,
      last10Frequency: last10Freq[i],
      last20Frequency: last20Freq[i],
      last50Frequency: last50Freq[i],
      appearancePercentage,
    };
  });

  const allFreqs = rawStats.map((s) => s.totalFrequency);
  const allDelays = rawStats.map((s) => s.currentDelay);
  const freqMin = Math.min(...allFreqs);
  const freqMax = Math.max(...allFreqs);
  const delayMin = Math.min(...allDelays);
  const delayMax = Math.max(...allDelays);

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
  const coldDelayThreshold = coldDelayThresholdFor(config);

  for (const stat of stats) {
    if (stat.score >= p75 && stat.currentDelay <= 2) stat.statusLabel = "hot";
    else if (stat.score <= p25 || stat.currentDelay >= coldDelayThreshold)
      stat.statusLabel = "cold";
    else stat.statusLabel = "neutral";
  }
  return stats;
}

/**
 * Calcula estatísticas e scores para todos os números de uma loteria.
 * Retorna [] quando não há sorteios — nunca inventa histórico.
 */
export function calculateAllNumberStats(
  draws: LotteryDraw[],
  weights: ScoreWeights = DEFAULT_WEIGHTS,
  config: LotteryConfig = LOTOFACIL_CONFIG,
): NumberStats[] {
  if (draws.length === 0) return [];
  return computeMatrixStats(drawObservations(draws, config), weights, config);
}

/** Estatísticas dos trevos (matriz secundária). [] sem matriz ou sem trevos. */
export function calculateCloverStats(
  draws: LotteryDraw[],
  weights: ScoreWeights = DEFAULT_WEIGHTS,
  config: LotteryConfig = LOTOFACIL_CONFIG,
): NumberStats[] {
  const cloverCfg = cloverMatrixConfig(config);
  if (!cloverCfg) return [];
  const withClovers = draws.filter(
    (d) => Array.isArray(d.drawnClovers) && d.drawnClovers.length > 0,
  );
  if (withClovers.length === 0) return [];
  const sorted = [...withClovers].sort((a, b) => b.contestNumber - a.contestNumber);
  return computeMatrixStats(
    sorted.map((d) => d.drawnClovers as number[]),
    weights,
    cloverCfg,
  );
}

/** Estatísticas da matriz de meses (Dia de Sorte). Universo 1..12. */
export function calculateMonthStats(
  draws: LotteryDraw[],
  weights: ScoreWeights = DEFAULT_WEIGHTS,
  config: LotteryConfig = LOTOFACIL_CONFIG,
): NumberStats[] {
  const monthCfg = monthsMatrixConfig(config);
  if (!monthCfg) return [];
  const withMonth = draws.filter(
    (d) => typeof d.drawnMonth === "number" && d.drawnMonth >= 1 && d.drawnMonth <= 12,
  );
  if (withMonth.length === 0) return [];
  const sorted = [...withMonth].sort((a, b) => b.contestNumber - a.contestNumber);
  return computeMatrixStats(
    sorted.map((d) => [d.drawnMonth as number]),
    weights,
    monthCfg,
  );
}

/** Estatísticas da matriz de times (Timemania). Universo = IDs do catálogo. */
export function calculateTeamStats(
  draws: LotteryDraw[],
  weights: ScoreWeights = DEFAULT_WEIGHTS,
  config: LotteryConfig = LOTOFACIL_CONFIG,
): NumberStats[] {
  const teamCfg = teamsMatrixConfig(config);
  if (!teamCfg) return [];
  const withTeam = draws.filter(
    (d) =>
      typeof d.drawnTeam === "number" &&
      d.drawnTeam >= teamCfg.minNumber &&
      d.drawnTeam <= teamCfg.maxNumber,
  );
  if (withTeam.length === 0) return [];
  const sorted = [...withTeam].sort((a, b) => b.contestNumber - a.contestNumber);
  return computeMatrixStats(
    sorted.map((d) => [d.drawnTeam as number]),
    weights,
    teamCfg,
  );
}

export function getDrawsSummary(
  draws: LotteryDraw[],
  config: LotteryConfig = LOTOFACIL_CONFIG,
) {
  const bucketCount = config.rangeBuckets ?? 5;
  const bucketSize = Math.ceil(totalSlots(config) / bucketCount);
  const bucketLabels = Array.from({ length: bucketCount }, (_, i) => {
    const start = config.minNumber + i * bucketSize;
    const end = Math.min(start + bucketSize - 1, config.maxNumber);
    return `${start}-${end}`;
  });

  if (draws.length === 0) {
    return {
      totalContests: 0,
      lastContest: null as LotteryDraw | null,
      avgRepetition: 0,
      evenOddDistribution: { even: 0, odd: 0 },
      rangeDistribution: Array(bucketCount).fill(0) as number[],
      bucketLabels,
    };
  }
  const sorted = [...draws].sort((a, b) => b.contestNumber - a.contestNumber);
  const observations = drawObservations(draws, config);
  let totalRepetitions = 0;
  for (let i = 0; i < observations.length - 1; i++) {
    const current = new Set(observations[i]);
    totalRepetitions += observations[i + 1].filter((n) => current.has(n)).length;
  }
  const avgRepetition =
    observations.length > 1 ? totalRepetitions / (observations.length - 1) : 0;
  const lastNumbers = config.secondDraw
    ? [...sorted[0].drawnNumbers, ...(sorted[0].drawnNumbers2 ?? [])]
    : sorted[0].drawnNumbers;
  const even = lastNumbers.filter((n) => n % 2 === 0).length;
  const odd = lastNumbers.filter((n) => n % 2 !== 0).length;
  const ranges = Array(bucketCount).fill(0) as number[];
  for (const n of lastNumbers) {
    const idx = Math.min(
      Math.floor((n - config.minNumber) / bucketSize),
      bucketCount - 1,
    );
    ranges[idx]++;
  }

  return {
    totalContests: draws.length,
    lastContest: sorted[0],
    avgRepetition: Math.round(avgRepetition * 10) / 10,
    evenOddDistribution: { even, odd },
    rangeDistribution: ranges,
    bucketLabels,
  };
}
