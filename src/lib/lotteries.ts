// Configuração central das 8 loterias suportadas pelo LotoPro.
// Toda lógica que varia entre loterias consulta este módulo.
// Adaptado do LotoIntel (src/lib/lotteries.ts).

import { TIMEMANIA_TEAM_COUNT } from "./teams";

export type LotteryType =
  | "lotofacil"
  | "mega_sena"
  | "mais_milionaria"
  | "quina"
  | "lotomania"
  | "dupla_sena"
  | "dia_de_sorte"
  | "timemania";

/** Matriz secundária (ex.: trevos da +Milionária). */
export interface SecondaryMatrix {
  /** Nome da matriz no singular (ex.: "trevo") */
  label: string;
  /** Nome no plural (ex.: "trevos") */
  labelPlural: string;
  /** Quantos itens o jogador escolhe */
  count: number;
  min: number;
  max: number;
}

/** Nomes oficiais dos meses (índice 1..12). Fonte de verdade da apresentação. */
export const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
] as const;

/** Nome do mês a partir do índice 1..12. Retorna null para valores inválidos. */
export function monthNameOf(month: number | null | undefined): string | null {
  if (typeof month !== "number" || month < 1 || month > 12) return null;
  return MONTH_NAMES[month - 1];
}

/**
 * Normaliza o "Mês da Sorte" vindo da fonte oficial (texto "Novembro" ou
 * número) para o índice interno 1..12. Nunca aceita valor desconhecido.
 */
export function normalizeLotteryMonth(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isInteger(raw) && raw >= 1 && raw <= 12) return raw;
  if (typeof raw !== "string") return null;
  const txt = raw.trim();
  if (/^\d+$/.test(txt)) {
    const n = parseInt(txt, 10);
    return n >= 1 && n <= 12 ? n : null;
  }
  const norm = (v: string) =>
    v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const idx = MONTH_NAMES.findIndex((m) => norm(m) === norm(txt));
  return idx === -1 ? null : idx + 1;
}

export interface LotteryConfig {
  type: LotteryType;
  name: string;
  shortName: string;
  /** Quantos números o jogador escolhe num bilhete simples */
  numbersCount: number;
  /**
   * Quantas dezenas são efetivamente SORTEADAS por concurso.
   * Igual a `numbersCount` em quase todas; exceções: Lotomania (aposta 50,
   * sorteia 20) e Timemania (aposta 10, sorteia 7).
   */
  drawnCount?: number;
  minNumber: number;
  maxNumber: number;
  /** Faixas que pagam prêmio (acertos) */
  payableHits: number[];
  /** Cor de destaque (token semântico) */
  accent: string;
  /** Endpoint da API pública da Caixa (https://loteriascaixa-api.herokuapp.com/api/{apiSlug}/...) */
  apiSlug: string;
  /** Mapa Caixa "faixa" -> acertos (loterias de matriz única) */
  faixaToHits: Record<number, number>;
  /** Matriz secundária de trevos (+Milionária). */
  clovers?: SecondaryMatrix;
  /** Matriz secundária de meses (Dia de Sorte). Universo discreto 1..12. */
  months?: SecondaryMatrix;
  /** Matriz secundária de times (Timemania — "Time do Coração"). */
  teams?: SecondaryMatrix;
  /** Modalidades com DOIS sorteios independentes no mesmo concurso (Dupla Sena). */
  secondDraw?: { label: string; labelShort: string };
  /**
   * Como a coluna de prêmios é interpretada:
   * - "hits": número de acertos de dezenas
   * - "tier": índice da faixa oficial (1..N) — premiação depende de duas
   *   matrizes (+Milionária) ou de dois sorteios (Dupla Sena)
   */
  prizeKeyMode: "hits" | "tier";
  /** Nº de faixas oficiais quando prizeKeyMode === "tier" */
  tierCount?: number;
  /** Quantidade de faixas do gráfico de distribuição por intervalo */
  rangeBuckets?: number;
}

export const LOTOFACIL_CONFIG: LotteryConfig = {
  type: "lotofacil",
  name: "Lotofácil",
  shortName: "Lotofácil",
  numbersCount: 15,
  minNumber: 1,
  maxNumber: 25,
  payableHits: [11, 12, 13, 14, 15],
  accent: "primary",
  apiSlug: "lotofacil",
  faixaToHits: { 1: 15, 2: 14, 3: 13, 4: 12, 5: 11 },
  prizeKeyMode: "hits",
  rangeBuckets: 5,
};

export const MEGA_SENA_CONFIG: LotteryConfig = {
  type: "mega_sena",
  name: "Mega-Sena",
  shortName: "Mega",
  numbersCount: 6,
  minNumber: 1,
  maxNumber: 60,
  payableHits: [4, 5, 6],
  accent: "success",
  apiSlug: "megasena",
  faixaToHits: { 1: 6, 2: 5, 3: 4 },
  prizeKeyMode: "hits",
  rangeBuckets: 6,
};

export const MAIS_MILIONARIA_CONFIG: LotteryConfig = {
  type: "mais_milionaria",
  name: "+Milionária",
  shortName: "+Milionária",
  numbersCount: 6,
  minNumber: 1,
  maxNumber: 50,
  payableHits: [2, 3, 4, 5, 6],
  accent: "accent",
  apiSlug: "maismilionaria",
  faixaToHits: {},
  clovers: { label: "trevo", labelPlural: "trevos", count: 2, min: 1, max: 6 },
  prizeKeyMode: "tier",
  tierCount: 10,
  rangeBuckets: 5,
};

export const QUINA_CONFIG: LotteryConfig = {
  type: "quina",
  name: "Quina",
  shortName: "Quina",
  numbersCount: 5,
  minNumber: 1,
  maxNumber: 80,
  payableHits: [2, 3, 4, 5],
  accent: "accent",
  apiSlug: "quina",
  faixaToHits: { 1: 5, 2: 4, 3: 3, 4: 2 },
  prizeKeyMode: "hits",
  rangeBuckets: 8,
};

export const LOTOMANIA_CONFIG: LotteryConfig = {
  type: "lotomania",
  name: "Lotomania",
  shortName: "Lotomania",
  // Aposta 50 dezenas; o sorteio revela 20. 0 acerto também premia.
  numbersCount: 50,
  drawnCount: 20,
  minNumber: 0,
  maxNumber: 99,
  payableHits: [0, 15, 16, 17, 18, 19, 20],
  accent: "primary",
  apiSlug: "lotomania",
  faixaToHits: { 1: 20, 2: 19, 3: 18, 4: 17, 5: 16, 6: 15, 7: 0 },
  prizeKeyMode: "hits",
  rangeBuckets: 10,
};

export const DUPLA_SENA_CONFIG: LotteryConfig = {
  type: "dupla_sena",
  name: "Dupla Sena",
  shortName: "Dupla",
  numbersCount: 6,
  minNumber: 1,
  maxNumber: 50,
  payableHits: [3, 4, 5, 6],
  accent: "accent",
  apiSlug: "duplasena",
  faixaToHits: {},
  secondDraw: { label: "2º sorteio", labelShort: "2º" },
  prizeKeyMode: "tier",
  tierCount: 8,
  rangeBuckets: 5,
};

export const DIA_DE_SORTE_CONFIG: LotteryConfig = {
  type: "dia_de_sorte",
  name: "Dia de Sorte",
  shortName: "Dia de Sorte",
  numbersCount: 7,
  drawnCount: 7,
  minNumber: 1,
  maxNumber: 31,
  payableHits: [4, 5, 6, 7],
  accent: "success",
  apiSlug: "diadesorte",
  faixaToHits: {},
  months: { label: "Mês de Sorte", labelPlural: "Mês de Sorte", count: 1, min: 1, max: 12 },
  prizeKeyMode: "tier",
  tierCount: 5,
  rangeBuckets: 4,
};

export const TIMEMANIA_CONFIG: LotteryConfig = {
  type: "timemania",
  name: "Timemania",
  shortName: "Timemania",
  // Aposta simples: 10 dezenas de 1 a 80. O concurso sorteia 7 dezenas.
  numbersCount: 10,
  drawnCount: 7,
  minNumber: 1,
  maxNumber: 80,
  payableHits: [3, 4, 5, 6, 7],
  accent: "primary",
  apiSlug: "timemania",
  faixaToHits: {},
  teams: {
    label: "Time do Coração",
    labelPlural: "Times do Coração",
    count: 1,
    min: 1,
    max: TIMEMANIA_TEAM_COUNT,
  },
  prizeKeyMode: "tier",
  tierCount: 6,
  rangeBuckets: 8,
};

export const LOTTERY_CONFIGS: Record<LotteryType, LotteryConfig> = {
  lotofacil: LOTOFACIL_CONFIG,
  mega_sena: MEGA_SENA_CONFIG,
  mais_milionaria: MAIS_MILIONARIA_CONFIG,
  quina: QUINA_CONFIG,
  lotomania: LOTOMANIA_CONFIG,
  dupla_sena: DUPLA_SENA_CONFIG,
  dia_de_sorte: DIA_DE_SORTE_CONFIG,
  timemania: TIMEMANIA_CONFIG,
};

export const LOTTERY_LIST: LotteryConfig[] = [
  LOTOFACIL_CONFIG,
  MEGA_SENA_CONFIG,
  MAIS_MILIONARIA_CONFIG,
  QUINA_CONFIG,
  LOTOMANIA_CONFIG,
  DUPLA_SENA_CONFIG,
  DIA_DE_SORTE_CONFIG,
  TIMEMANIA_CONFIG,
];

export function isLotteryType(v: unknown): v is LotteryType {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(LOTTERY_CONFIGS, v);
}

export function getLotteryConfig(type: string | null | undefined): LotteryConfig {
  if (isLotteryType(type)) return LOTTERY_CONFIGS[type];
  return LOTOFACIL_CONFIG;
}

/** Quantidade total de "slots" do volante (usado em normalizações de score). */
export function totalSlots(cfg: LotteryConfig): number {
  return cfg.maxNumber - cfg.minNumber + 1;
}

/** Quantas dezenas o concurso sorteia (diferente da aposta só na Lotomania e na Timemania). */
export function drawnCount(cfg: LotteryConfig): number {
  return cfg.drawnCount ?? cfg.numbersCount;
}

/** Faixas de acertos premiadas, da maior para a menor (0 acerto vai ao final). */
export function payableHitsDesc(cfg: LotteryConfig): number[] {
  return [...cfg.payableHits].sort((a, b) => {
    if (a === 0) return 1;
    if (b === 0) return -1;
    return b - a;
  });
}

/** True quando o concurso realiza dois sorteios independentes (Dupla Sena). */
export function hasSecondDraw(cfg: LotteryConfig): boolean {
  return Boolean(cfg.secondDraw);
}

/** Quantos sorteios cada concurso realiza (1 na maioria, 2 na Dupla Sena). */
export function drawsPerContest(cfg: LotteryConfig): number {
  return cfg.secondDraw ? 2 : 1;
}

/** Rótulo do sorteio (1-indexado) — usado apenas na apresentação. */
export function drawLabel(cfg: LotteryConfig, index: number): string {
  if (!cfg.secondDraw) return "Sorteio";
  return index === 2 ? "2º sorteio" : "1º sorteio";
}

/** Config "virtual" para tratar a matriz de trevos com o mesmo motor de score. */
export function cloverMatrixConfig(cfg: LotteryConfig): LotteryConfig | null {
  if (!cfg.clovers) return null;
  return {
    ...cfg,
    numbersCount: cfg.clovers.count,
    drawnCount: cfg.clovers.count,
    minNumber: cfg.clovers.min,
    maxNumber: cfg.clovers.max,
  };
}

/** Config "virtual" para tratar a matriz de meses com o mesmo motor de score. */
export function monthsMatrixConfig(cfg: LotteryConfig): LotteryConfig | null {
  if (!cfg.months) return null;
  return {
    ...cfg,
    numbersCount: cfg.months.count,
    drawnCount: cfg.months.count,
    minNumber: cfg.months.min,
    maxNumber: cfg.months.max,
  };
}

/** Config "virtual" para tratar a matriz de times com o mesmo motor de score. */
export function teamsMatrixConfig(cfg: LotteryConfig): LotteryConfig | null {
  if (!cfg.teams) return null;
  return {
    ...cfg,
    numbersCount: cfg.teams.count,
    drawnCount: cfg.teams.count,
    minNumber: cfg.teams.min,
    maxNumber: cfg.teams.max,
  };
}

/** Tipo da matriz secundária da loteria (null quando não houver). */
export function secondaryMatrixKind(
  cfg: LotteryConfig,
): "clovers" | "months" | "teams" | null {
  if (cfg.clovers) return "clovers";
  if (cfg.months) return "months";
  if (cfg.teams) return "teams";
  return null;
}
