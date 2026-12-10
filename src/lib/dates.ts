// LotoPro — Datas em linguagem simples (pt-BR).
// Formata datas como "10 de dezembro de 2026" e mede a idade de um
// sorteio em dias, para o aviso de dados desatualizados.

/** Data em português, ex. "10 de dezembro de 2026". */
export function formatDateBR(date: string | Date | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Data curta, ex. "10 de dezembro". */
export function formatDateShortBR(date: Date): string {
  return date.toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
}

/** Quantos dias inteiros se passaram desde `date` até hoje. */
export function daysSince(date: string | Date | null | undefined): number | null {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return null;
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(new Date()).getTime() - startOfDay(d).getTime()) / msPerDay);
}

/** Texto simples da idade de um sorteio, ex. "há 3 dias" ou "hoje". */
export function daysAgoText(date: string | Date | null | undefined): string {
  const days = daysSince(date);
  if (days === null) return "";
  if (days <= 0) return "hoje";
  if (days === 1) return "há 1 dia";
  return `há ${days} dias`;
}
