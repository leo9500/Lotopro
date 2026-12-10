// Testes das duplas que mais saem juntas e das médias por faixa,
// com sorteios sintéticos (dados de TESTE, nunca dados reais).
import { describe, expect, it } from "vitest";
import { LOTOFACIL_CONFIG } from "../lotteries";
import { computeTopPairs, rangeAverages } from "../pairs";
import { syntheticDraws } from "./helpers";
import type { LotteryDraw } from "../scoring";

describe("duplas que mais saem juntas", () => {
  it("sem sorteios, o resultado é vazio", () => {
    expect(computeTopPairs([], LOTOFACIL_CONFIG)).toEqual([]);
  });

  it("conta pares dentro do mesmo sorteio", () => {
    const draws: LotteryDraw[] = [
      {
        id: "a",
        contestNumber: 1,
        drawDate: "2026-01-01",
        drawnNumbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      },
      {
        id: "b",
        contestNumber: 2,
        drawDate: "2026-01-02",
        drawnNumbers: [1, 2, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 3, 4, 5],
      },
    ];
    const top = computeTopPairs(draws, LOTOFACIL_CONFIG, 3);
    expect(top[0]).toEqual({ a: 1, b: 2, count: 2 });
    expect(top.length).toBe(3);
  });

  it("funciona com sorteios sintéticos", () => {
    const draws = syntheticDraws(LOTOFACIL_CONFIG, 50);
    const top = computeTopPairs(draws, LOTOFACIL_CONFIG, 5);
    expect(top.length).toBe(5);
    for (const pair of top) {
      expect(pair.a).toBeLessThan(pair.b);
      expect(pair.count).toBeGreaterThan(0);
    }
  });
});

describe("médias por faixa", () => {
  it("sem sorteios, as médias são zero", () => {
    const ranges = rangeAverages([], LOTOFACIL_CONFIG);
    expect(ranges.length).toBe(LOTOFACIL_CONFIG.rangeBuckets);
    expect(ranges.every((r) => r.average === 0)).toBe(true);
  });

  it("as faixas cobrem o volante inteiro sem buracos", () => {
    const draws = syntheticDraws(LOTOFACIL_CONFIG, 20);
    const ranges = rangeAverages(draws, LOTOFACIL_CONFIG);
    expect(ranges[0].start).toBe(LOTOFACIL_CONFIG.minNumber);
    expect(ranges[ranges.length - 1].end).toBe(LOTOFACIL_CONFIG.maxNumber);
    for (let i = 1; i < ranges.length; i++) {
      expect(ranges[i].start).toBe(ranges[i - 1].end + 1);
    }
    const total = ranges.reduce((sum, r) => sum + r.average, 0);
    // Soma dos arredondamentos fica perto das 15 dezenas por sorteio.
    expect(total).toBeGreaterThanOrEqual(13);
    expect(total).toBeLessThanOrEqual(17);
  });
});
