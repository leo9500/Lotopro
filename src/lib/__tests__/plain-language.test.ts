import { describe, expect, it } from "vitest";
import {
  assertNoMathSymbols,
  containsMathSymbol,
  formatDelay,
  formatFrequency,
  formatHits,
  formatNumberList,
  formatNumberPair,
  formatRange,
  formatScore,
} from "../plain-language";

describe("linguagem simples", () => {
  it("par de dezenas usa 'e', nunca '+'", () => {
    expect(formatNumberPair(43, 51)).toBe("43 e 51");
    expect(formatNumberPair(43, 51)).not.toContain("+");
  });

  it("lista de dezenas usa vírgula e 'e'", () => {
    expect(formatNumberList([7, 12, 25])).toBe("7, 12 e 25");
    expect(formatNumberList([7])).toBe("7");
    expect(formatNumberList([])).toBe("");
  });

  it("nota usa 'de 100', nunca '/' ou '%'", () => {
    expect(formatScore(85)).toBe("85 de 100");
    expect(formatScore(85)).not.toContain("/");
    expect(formatScore(100)).toBe("100 de 100");
    expect(formatScore(0)).toBe("0 de 100");
  });

  it("frequência usa 'vezes', nunca '×' ou 'x'", () => {
    expect(formatFrequency(49)).toBe("saiu 49 vezes");
    expect(formatFrequency(1)).toBe("saiu 1 vez");
    expect(formatFrequency(0)).toBe("ainda não saiu");
  });

  it("faixa usa 'a', nunca '–' ou '-'", () => {
    expect(formatRange(11, 15)).toBe("11 a 15");
    expect(formatRange(11, 15)).not.toContain("–");
    expect(formatRange(11, 15)).not.toContain("-");
  });

  it("acertos e atraso em palavras", () => {
    expect(formatHits(11)).toBe("acertou 11 números");
    expect(formatHits(1)).toBe("acertou 1 número");
    expect(formatHits(0)).toBe("não acertou nenhum número");
    expect(formatDelay(12)).toBe("não sai há 12 sorteios");
    expect(formatDelay(1)).toBe("não sai há 1 sorteio");
    expect(formatDelay(0)).toBe("saiu no último sorteio");
  });

  it("detecta símbolos de matemática proibidos", () => {
    for (const bad of ["43 + 51", "49×", "85/100", "a = b", "veja →"]) {
      expect(containsMathSymbol(bad)).toBe(true);
      expect(() => assertNoMathSymbols(bad)).toThrow();
    }
    for (const good of ["43 e 51", "85 de 100", "saiu 49 vezes", "11 a 15", "faltam 21 dias"]) {
      expect(containsMathSymbol(good)).toBe(false);
      expect(() => assertNoMathSymbols(good)).not.toThrow();
    }
  });
});
