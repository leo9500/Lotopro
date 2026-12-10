// LotoPro — Linguagem simples.
// REGRA CENTRAL: a interface nunca exibe símbolos de matemática.
// Nada de +, ×, /, =, → ou fórmulas. Quem usa o app odeia matemática:
// os números aparecem em palavras e frases do dia a dia.

/** Símbolos proibidos em qualquer texto exibido na interface. */
export const FORBIDDEN_MATH_SYMBOLS = ["+", "×", "/", "=", "→", "←", "−", "±", "≈", "≠", "∑", "√"] as const;

/** True quando o texto contém algum símbolo de matemática proibido. */
export function containsMathSymbol(text: string): boolean {
  return FORBIDDEN_MATH_SYMBOLS.some((symbol) => text.includes(symbol));
}

/**
 * Lança erro se o texto contiver símbolo de matemática. Use antes de
 * exibir textos montados dinamicamente (ex.: frases com números vindos do
 * banco) — é a trava de segurança da regra central.
 */
export function assertNoMathSymbols(text: string): void {
  const found = FORBIDDEN_MATH_SYMBOLS.find((symbol) => text.includes(symbol));
  if (found) {
    throw new Error(
      `Texto da interface contém símbolo de matemática proibido: "${found}" em "${text}"`,
    );
  }
}

/**
 * Dois números em linguagem simples: "43 e 51".
 * Nunca "43 + 51".
 */
export function formatNumberPair(a: number, b: number): string {
  return `${a} e ${b}`;
}

/**
 * Uma lista de números em linguagem simples: "7, 12 e 25".
 * Nunca com "+" ou "×" entre os números.
 */
export function formatNumberList(numbers: number[]): string {
  if (numbers.length === 0) return "";
  if (numbers.length === 1) return String(numbers[0]);
  if (numbers.length === 2) return formatNumberPair(numbers[0], numbers[1]);
  const head = numbers.slice(0, -1).join(", ");
  return `${head} e ${numbers[numbers.length - 1]}`;
}

/**
 * Nota de 0 a 100 em linguagem simples: "85 de 100".
 * Nunca "85/100" e nunca "85%".
 */
export function formatScore(score: number): string {
  const rounded = Math.max(0, Math.min(100, Math.round(score)));
  return `${rounded} de 100`;
}

/**
 * Frequência histórica em linguagem simples: "saiu 49 vezes".
 * Nunca "49×" e nunca "49x".
 */
export function formatFrequency(times: number): string {
  if (times === 0) return "ainda não saiu";
  if (times === 1) return "saiu 1 vez";
  return `saiu ${times} vezes`;
}

/**
 * Faixa de números em linguagem simples: "11 a 15".
 * Nunca "11–15" e nunca "11-15".
 */
export function formatRange(start: number, end: number): string {
  return `${start} a ${end}`;
}

/** Quantidade de acertos em linguagem simples: "acertou 11 números". */
export function formatHits(hits: number): string {
  if (hits === 0) return "não acertou nenhum número";
  if (hits === 1) return "acertou 1 número";
  return `acertou ${hits} números`;
}

/** Atraso em linguagem simples: "não sai há 12 sorteios". */
export function formatDelay(draws: number): string {
  if (draws <= 0) return "saiu no último sorteio";
  if (draws === 1) return "não sai há 1 sorteio";
  return `não sai há ${draws} sorteios`;
}

/** Valor em reais em linguagem simples, ex. "9 reais e 90 centavos". */
export function formatMoneyBRL(value: number): string {
  const formatted = value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  return formatted;
}
