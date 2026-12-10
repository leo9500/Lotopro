// LotoPro — Sorteios especiais anuais.
// Datas fixas no calendário (Mega da Virada, Independência, São João) e a
// Páscoa calculada pelo computus gregoriano para cada ano.
// Linguagem simples: o texto diz "faltam N dias" e lembra que o prêmio
// não acumula — se ninguém acertar, o prêmio vai para a faixa seguinte.

export type SpecialDrawLottery =
  | "mega_sena"
  | "lotofacil"
  | "quina"
  | "dupla_sena";

export interface SpecialDraw {
  /** Loteria do sorteio especial. */
  lottery: SpecialDrawLottery;
  /** Nome do sorteio especial, ex. "Mega da Virada". */
  name: string;
  /** Data do sorteio (meia-noite local). */
  date: Date;
  /** Aviso fixo: o prêmio não acumula. */
  nonAccumulatingNote: string;
}

export const NON_ACCUMULATING_NOTE =
  "O prêmio não acumula: se ninguém acertar todos os números, o prêmio vai para quem acertar a faixa seguinte.";

function atMidnight(year: number, monthIndex: number, day: number): Date {
  return new Date(year, monthIndex, day, 0, 0, 0, 0);
}

/**
 * Data da Páscoa (domingo) pelo computus gregoriano (algoritmo anônimo).
 * Verificado: 2025 é 20 de abril, 2026 é 5 de abril, 2027 é 28 de março,
 * 2028 é 16 de abril.
 */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = março, 4 = abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return atMidnight(year, month - 1, day);
}

/**
 * Todos os sorteios especiais de um ano.
 * - Lotofácil da Independência: 7 de setembro (Dia da Independência). A
 *   Caixa confirma o dia exato a cada ano; a data aqui é a referência do
 *   feriado e deve ser conferida no anúncio oficial antes de exibir.
 * - Quina de São João: 24 de junho (dia de São João).
 */
export function specialDrawsOfYear(year: number): SpecialDraw[] {
  return [
    {
      lottery: "dupla_sena",
      name: "Dupla Sena de Páscoa",
      date: easterSunday(year),
      nonAccumulatingNote: NON_ACCUMULATING_NOTE,
    },
    {
      lottery: "quina",
      name: "Quina de São João",
      date: atMidnight(year, 5, 24),
      nonAccumulatingNote: NON_ACCUMULATING_NOTE,
    },
    {
      lottery: "lotofacil",
      name: "Lotofácil da Independência",
      date: atMidnight(year, 8, 7),
      nonAccumulatingNote: NON_ACCUMULATING_NOTE,
    },
    {
      lottery: "mega_sena",
      name: "Mega da Virada",
      date: atMidnight(year, 11, 31),
      nonAccumulatingNote: NON_ACCUMULATING_NOTE,
    },
  ];
}

/** Quantos dias faltam de `from` até `date` (0 = hoje, negativo = passou). */
export function daysUntil(date: Date, from: Date = new Date()): number {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(date).getTime() - startOfDay(from).getTime()) / msPerDay);
}

/** Texto em linguagem simples: "faltam 21 dias", "falta 1 dia" ou "é hoje". */
export function daysLeftText(date: Date, from: Date = new Date()): string {
  const days = daysUntil(date, from);
  if (days <= 0) return "é hoje";
  if (days === 1) return "falta 1 dia";
  return `faltam ${days} dias`;
}

export interface NextSpecialDraw extends SpecialDraw {
  /** Dias que faltam (0 = hoje). */
  daysLeft: number;
  /** Texto pronto para a interface, ex. "faltam 21 dias". */
  daysLeftText: string;
}

/** O próximo sorteio especial a partir de `from` (hoje por padrão). */
export function nextSpecialDraw(from: Date = new Date()): NextSpecialDraw {
  const year = from.getFullYear();
  const candidates = [...specialDrawsOfYear(year), ...specialDrawsOfYear(year + 1)];
  const upcoming = candidates
    .filter((d) => daysUntil(d.date, from) >= 0)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
  const next = upcoming[0];
  const daysLeft = daysUntil(next.date, from);
  return { ...next, daysLeft, daysLeftText: daysLeftText(next.date, from) };
}

/** Texto completo do próximo sorteio especial, pronto para exibir. */
export function nextSpecialDrawText(from: Date = new Date()): string {
  const next = nextSpecialDraw(from);
  return `${next.name} ${next.daysLeftText}. ${next.nonAccumulatingNote}`;
}
