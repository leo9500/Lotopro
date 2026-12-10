import { describe, expect, it } from "vitest";
import {
  calculateAllNumberStats,
  DEFAULT_WEIGHTS,
  normalizeWeights,
} from "../scoring";
import { LOTOFACIL_CONFIG, MEGA_SENA_CONFIG } from "../lotteries";
import { syntheticDraws } from "./helpers";

describe("normalizeWeights", () => {
  it("mantém o padrão 40/30/30", () => {
    expect(DEFAULT_WEIGHTS).toEqual({
      frequencyWeight: 0.4,
      delayWeight: 0.3,
      recentTrendWeight: 0.3,
    });
    const sum =
      DEFAULT_WEIGHTS.frequencyWeight +
      DEFAULT_WEIGHTS.delayWeight +
      DEFAULT_WEIGHTS.recentTrendWeight;
    expect(sum).toBeCloseTo(1, 10);
  });

  it("normaliza pesos que não somam 1, preservando a proporção", () => {
    const w = normalizeWeights({ frequencyWeight: 40, delayWeight: 30, recentTrendWeight: 30 });
    expect(w.frequencyWeight).toBeCloseTo(0.4, 10);
    expect(w.delayWeight).toBeCloseTo(0.3, 10);
    expect(w.recentTrendWeight).toBeCloseTo(0.3, 10);
    expect(w.frequencyWeight + w.delayWeight + w.recentTrendWeight).toBeCloseTo(1, 10);
  });

  it("normaliza pesos iguais para um terço cada", () => {
    const w = normalizeWeights({ frequencyWeight: 1, delayWeight: 1, recentTrendWeight: 1 });
    expect(w.frequencyWeight).toBeCloseTo(1 / 3, 10);
    expect(w.delayWeight).toBeCloseTo(1 / 3, 10);
    expect(w.recentTrendWeight).toBeCloseTo(1 / 3, 10);
  });

  it("volta ao padrão com pesos inválidos", () => {
    expect(normalizeWeights({ frequencyWeight: -1, delayWeight: 1, recentTrendWeight: 1 })).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({ frequencyWeight: 0, delayWeight: 0, recentTrendWeight: 0 })).toEqual(DEFAULT_WEIGHTS);
    expect(normalizeWeights({})).toEqual(DEFAULT_WEIGHTS);
  });
});

describe("calculateAllNumberStats", () => {
  it("retorna vazio sem sorteios (nunca inventa dados)", () => {
    expect(calculateAllNumberStats([])).toEqual([]);
    expect(calculateAllNumberStats([], DEFAULT_WEIGHTS, MEGA_SENA_CONFIG)).toEqual([]);
  });

  it("calcula um score de 0 a 100 para cada dezena da Lotofácil", () => {
    const draws = syntheticDraws(LOTOFACIL_CONFIG, 120);
    const stats = calculateAllNumberStats(draws);
    expect(stats).toHaveLength(25);
    for (const s of stats) {
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
      expect(s.totalFrequency).toBeGreaterThanOrEqual(0);
      expect(["hot", "neutral", "cold"]).toContain(s.statusLabel);
    }
    // A soma das frequências é 120 concursos x 15 dezenas.
    const total = stats.reduce((sum, s) => sum + s.totalFrequency, 0);
    expect(total).toBe(120 * 15);
  });

  it("frequência, atraso e tendência respondem ao histórico", () => {
    // Dezena 1 em todos os concursos, dezena 25 em nenhum.
    const draws = syntheticDraws(LOTOFACIL_CONFIG, 50).map((d) => ({
      ...d,
      drawnNumbers: [...d.drawnNumbers.filter((n) => n !== 25), 1]
        .slice(0, 15)
        .sort((a, b) => a - b),
    }));
    const stats = calculateAllNumberStats(draws);
    const one = stats.find((s) => s.number === 1)!;
    const twentyFive = stats.find((s) => s.number === 25)!;
    expect(one.totalFrequency).toBeGreaterThan(twentyFive.totalFrequency);
    expect(one.currentDelay).toBe(0);
    expect(twentyFive.currentDelay).toBeGreaterThan(0);
  });

  it("pesos diferentes mudam o score", () => {
    const draws = syntheticDraws(MEGA_SENA_CONFIG, 100);
    const a = calculateAllNumberStats(draws, { frequencyWeight: 1, delayWeight: 0, recentTrendWeight: 0 }, MEGA_SENA_CONFIG);
    const b = calculateAllNumberStats(draws, { frequencyWeight: 0, delayWeight: 0, recentTrendWeight: 1 }, MEGA_SENA_CONFIG);
    const scoresA = a.map((s) => s.score).join(",");
    const scoresB = b.map((s) => s.score).join(",");
    expect(scoresA).not.toBe(scoresB);
  });
});
