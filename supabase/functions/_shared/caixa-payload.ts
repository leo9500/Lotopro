// Normalização do payload da API pública Loterias Caixa.
// Formato da fonte (espelha os resultados da Caixa):
//   { concurso, data: "DD/MM/YYYY", dezenas: ["01", ...], trevos: [...],
//     mesSorte: "Novembro" | 11, timeCoracao: 12,
//     premiacoes: [{ descricao, faixa, ganhadores, valorPremio }] }
// Nenhum valor é inventado: campo ausente ou inválido vira null / [].

export interface CaixaPremiacao {
  descricao?: unknown;
  faixa?: unknown;
  ganhadores?: unknown;
  valorPremio?: unknown;
}

export interface CaixaApiResponse {
  concurso?: unknown;
  data?: unknown;
  dezenas?: unknown;
  trevos?: unknown;
  mesSorte?: unknown;
  timeCoracao?: unknown;
  dezenas2?: unknown;
  segundoSorteio?: unknown;
  premiacoes?: unknown;
}

const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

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

function toNumberList(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const out: number[] = [];
  for (const v of raw) {
    const n = typeof v === "number" ? v : typeof v === "string" ? parseInt(v, 10) : NaN;
    if (Number.isInteger(n)) out.push(n);
  }
  return out;
}

/** Dezenas do sorteio principal, ordenadas, sem duplicatas. */
export function normalizeDrawnNumbers(raw: unknown): number[] {
  return [...new Set(toNumberList(raw))].sort((a, b) => a - b);
}

/** Trevos da +Milionária. */
export function normalizeDrawnClovers(raw: unknown): number[] {
  return normalizeDrawnNumbers(raw);
}

/** Mês da Sorte (Dia de Sorte). */
export function normalizeDrawnMonth(raw: unknown): number | null {
  return normalizeLotteryMonth(raw);
}

/** Time do Coração (Timemania): ID numérico do catálogo. */
export function normalizeDrawnTeam(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isInteger(raw) && raw >= 1) return raw;
  if (typeof raw === "string" && /^\d+$/.test(raw.trim())) {
    const n = parseInt(raw.trim(), 10);
    return n >= 1 ? n : null;
  }
  return null;
}

/** Dezenas do 2º sorteio (Dupla Sena). */
export function normalizeSecondDrawNumbers(raw: unknown): number[] {
  return normalizeDrawnNumbers(raw);
}

export interface PrizeRow {
  tier: number;
  hits: number | null;
  winners: number;
  prize_value: number | null;
}

/**
 * Converte `premiacoes` da Caixa em linhas de prizes.
 * - faixaToHits mapeia a faixa oficial para acertos (loterias "hits").
 * - Nas loterias "tier" (duas matrizes ou dois sorteios) o acerto de
 *   dezenas não é dedutível da faixa, então `hits` fica null.
 */
export function prizeRowsFromPremiacoes(
  premiacoes: unknown,
  faixaToHits: Record<number, number>,
): PrizeRow[] {
  if (!Array.isArray(premiacoes)) return [];
  const rows: PrizeRow[] = [];
  for (const p of premiacoes) {
    if (!p || typeof p !== "object") continue;
    const rec = p as CaixaPremiacao;
    const tier = typeof rec.faixa === "number"
      ? rec.faixa
      : typeof rec.faixa === "string" && /^\d+$/.test(rec.faixa.trim())
        ? parseInt(rec.faixa.trim(), 10)
        : NaN;
    if (!Number.isInteger(tier) || tier < 1) continue;
    const winners = typeof rec.ganhadores === "number"
      ? Math.max(0, Math.floor(rec.ganhadores))
      : 0;
    const prize_value = typeof rec.valorPremio === "number" && Number.isFinite(rec.valorPremio)
      ? rec.valorPremio
      : null;
    rows.push({
      tier,
      hits: faixaToHits[tier] ?? null,
      winners,
      prize_value,
    });
  }
  return rows;
}
