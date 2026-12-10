// Trava de linguagem simples: varre todos os textos da interface
// (src/lib/copy.ts) e as frases montadas com os helpers, procurando
// símbolos de matemática proibidos. O nome oficial "+Milionária" é a única
// exceção: o "+" ali é da marca, não de uma conta — por isso a ocorrência
// exata é removida antes da varredura.
import { describe, expect, it } from "vitest";
import { allCopyStrings, LOTTERIES_SEO_LIST, SEO_DESCRIPTION } from "../copy";
import {
  assertNoMathSymbols,
  formatDelay,
  formatFrequency,
  formatHits,
  formatNumberList,
  formatNumberPair,
  formatRange,
  formatScore,
} from "../plain-language";
import { NON_ACCUMULATING_NOTE, nextSpecialDrawText } from "../special-draws";

const BRAND_NAME = "+Milionária";

function stripBrandName(text: string): string {
  return text.split(BRAND_NAME).join("Milionária");
}

describe("trava de linguagem simples — textos da interface", () => {
  it("nenhuma frase de copy contém símbolo de matemática", () => {
    for (const text of allCopyStrings()) {
      expect(
        () => assertNoMathSymbols(stripBrandName(text)),
        `frase com símbolo proibido: "${text}"`,
      ).not.toThrow();
    }
  });

  it("a descrição de SEO (com as 8 loterias) não contém símbolo de matemática", () => {
    assertNoMathSymbols(stripBrandName(SEO_DESCRIPTION));
    assertNoMathSymbols(stripBrandName(LOTTERIES_SEO_LIST));
  });

  it("o aviso dos sorteios especiais não contém símbolo de matemática", () => {
    assertNoMathSymbols(NON_ACCUMULATING_NOTE);
    assertNoMathSymbols(nextSpecialDrawText(new Date(2026, 11, 1)));
  });

  it("frases montadas com números reais não contêm símbolo de matemática", () => {
    const samples = [
      `A dezena 12 ${formatFrequency(49)} e ${formatDelay(3)}. Nota: ${formatScore(85)}.`,
      `${formatNumberPair(43, 51)} saíram juntos 4 vezes.`,
      `De ${formatRange(11, 15)}: cerca de 3 por sorteio.`,
      `No concurso 3849, você ${formatHits(11)}.`,
      `A dezena que mais saiu foi a 7: ${formatFrequency(52)}.`,
      `As dezenas foram ${formatNumberList([3, 7, 12, 15, 18])}.`,
      `2 de 3 jogos gerados hoje.`,
      `Página 2 de 5.`,
      `Prêmio da faixa principal: R$ 1.234,56 para 2 ganhadores.`,
    ];
    for (const text of samples) {
      expect(() => assertNoMathSymbols(text), `frase com símbolo proibido: "${text}"`).not.toThrow();
    }
  });
});
