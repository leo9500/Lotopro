// Espelho mínimo de src/lib/lotteries.ts para as Edge Functions (Deno).
// Edge Functions não importam de src/, então a config vive aqui também.
// Se mudar uma loteria em src/lib/lotteries.ts, mude aqui também.

export type LotteryType =
  | "lotofacil"
  | "mega_sena"
  | "mais_milionaria"
  | "quina"
  | "lotomania"
  | "dupla_sena"
  | "dia_de_sorte"
  | "timemania";

export interface SecondaryMatrix {
  label: string;
  labelPlural: string;
  count: number;
  min: number;
  max: number;
}

export interface LotteryConfig {
  type: LotteryType;
  name: string;
  numbersCount: number;
  drawnCount?: number;
  minNumber: number;
  maxNumber: number;
  apiSlug: string;
  faixaToHits: Record<number, number>;
  clovers?: SecondaryMatrix;
  months?: SecondaryMatrix;
  teams?: SecondaryMatrix;
  secondDraw?: { label: string; labelShort: string };
  prizeKeyMode: "hits" | "tier";
}

export const LOTTERY_CONFIGS: Record<LotteryType, LotteryConfig> = {
  lotofacil: {
    type: "lotofacil", name: "Lotofácil", numbersCount: 15,
    minNumber: 1, maxNumber: 25, apiSlug: "lotofacil",
    faixaToHits: { 1: 15, 2: 14, 3: 13, 4: 12, 5: 11 }, prizeKeyMode: "hits",
  },
  mega_sena: {
    type: "mega_sena", name: "Mega-Sena", numbersCount: 6,
    minNumber: 1, maxNumber: 60, apiSlug: "megasena",
    faixaToHits: { 1: 6, 2: 5, 3: 4 }, prizeKeyMode: "hits",
  },
  mais_milionaria: {
    type: "mais_milionaria", name: "+Milionária", numbersCount: 6,
    minNumber: 1, maxNumber: 50, apiSlug: "maismilionaria",
    faixaToHits: {},
    clovers: { label: "trevo", labelPlural: "trevos", count: 2, min: 1, max: 6 },
    prizeKeyMode: "tier",
  },
  quina: {
    type: "quina", name: "Quina", numbersCount: 5,
    minNumber: 1, maxNumber: 80, apiSlug: "quina",
    faixaToHits: { 1: 5, 2: 4, 3: 3, 4: 2 }, prizeKeyMode: "hits",
  },
  lotomania: {
    type: "lotomania", name: "Lotomania", numbersCount: 50, drawnCount: 20,
    minNumber: 0, maxNumber: 99, apiSlug: "lotomania",
    faixaToHits: { 1: 20, 2: 19, 3: 18, 4: 17, 5: 16, 6: 15, 7: 0 },
    prizeKeyMode: "hits",
  },
  dupla_sena: {
    type: "dupla_sena", name: "Dupla Sena", numbersCount: 6,
    minNumber: 1, maxNumber: 50, apiSlug: "duplasena",
    faixaToHits: {},
    secondDraw: { label: "2º sorteio", labelShort: "2º" },
    prizeKeyMode: "tier",
  },
  dia_de_sorte: {
    type: "dia_de_sorte", name: "Dia de Sorte", numbersCount: 7, drawnCount: 7,
    minNumber: 1, maxNumber: 31, apiSlug: "diadesorte",
    faixaToHits: {},
    months: { label: "Mês de Sorte", labelPlural: "Mês de Sorte", count: 1, min: 1, max: 12 },
    prizeKeyMode: "tier",
  },
  timemania: {
    type: "timemania", name: "Timemania", numbersCount: 10, drawnCount: 7,
    minNumber: 1, maxNumber: 80, apiSlug: "timemania",
    faixaToHits: {},
    teams: { label: "Time do Coração", labelPlural: "Times do Coração", count: 1, min: 1, max: 80 },
    prizeKeyMode: "tier",
  },
};

export function getLotteryConfig(type: string): LotteryConfig {
  const cfg = (LOTTERY_CONFIGS as Record<string, LotteryConfig>)[type];
  if (!cfg) throw new Error(`Loteria desconhecida: ${type}`);
  return cfg;
}

export function totalSlots(cfg: LotteryConfig): number {
  return cfg.maxNumber - cfg.minNumber + 1;
}

export function drawnCount(cfg: LotteryConfig): number {
  return cfg.drawnCount ?? cfg.numbersCount;
}
