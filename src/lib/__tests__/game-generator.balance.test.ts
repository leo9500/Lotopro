import { describe, expect, it } from "vitest";
import { calculateAllNumberStats, DEFAULT_WEIGHTS } from "../scoring";
import {
  generateGames,
  isBalanced,
  rangeBucketOf,
  rangeLimits,
} from "../game-generator";
import {
  DIA_DE_SORTE_CONFIG,
  DUPLA_SENA_CONFIG,
  LOTOFACIL_CONFIG,
  LOTOMANIA_CONFIG,
  MAIS_MILIONARIA_CONFIG,
  MEGA_SENA_CONFIG,
  QUINA_CONFIG,
  TIMEMANIA_CONFIG,
  type LotteryConfig,
} from "../lotteries";
import { syntheticDraws } from "./helpers";

const CONFIGS: LotteryConfig[] = [
  LOTOFACIL_CONFIG,
  MEGA_SENA_CONFIG,
  MAIS_MILIONARIA_CONFIG,
  QUINA_CONFIG,
  LOTOMANIA_CONFIG,
  DUPLA_SENA_CONFIG,
  DIA_DE_SORTE_CONFIG,
  TIMEMANIA_CONFIG,
];

describe("perfil equilibrado", () => {
  it("respeita paridade e faixas em vários jogos e loterias", () => {
    for (const cfg of CONFIGS) {
      const stats = calculateAllNumberStats(syntheticDraws(cfg, 120, cfg.numbersCount * 7), DEFAULT_WEIGHTS, cfg);
      expect(stats.length).toBeGreaterThan(0);
      const games = generateGames(stats, 20, "balanced", cfg);
      expect(games).toHaveLength(20);
      for (const game of games) {
        expect(game.numbers).toHaveLength(cfg.numbersCount);
        expect(new Set(game.numbers).size).toBe(cfg.numbersCount);
        expect(isBalanced(game.numbers, cfg)).toBe(true);
      }
    }
  });

  it("paridade: diferença entre pares e ímpares é no máximo 2", () => {
    const stats = calculateAllNumberStats(syntheticDraws(LOTOFACIL_CONFIG, 120), DEFAULT_WEIGHTS, LOTOFACIL_CONFIG);
    const games = generateGames(stats, 30, "balanced", LOTOFACIL_CONFIG);
    for (const game of games) {
      const evens = game.numbers.filter((n) => n % 2 === 0).length;
      const odds = game.numbers.length - evens;
      expect(Math.abs(evens - odds)).toBeLessThanOrEqual(2);
    }
  });

  it("faixas: no máximo ceil(N/faixas)+1 por faixa e no mínimo 1 quando N >= faixas", () => {
    for (const cfg of CONFIGS) {
      const stats = calculateAllNumberStats(syntheticDraws(cfg, 120, cfg.numbersCount * 7), DEFAULT_WEIGHTS, cfg);
      const games = generateGames(stats, 10, "balanced", cfg);
      const { maxPerBucket, minPerBucket } = rangeLimits(cfg);
      const bucketCount = cfg.rangeBuckets ?? 5;
      for (const game of games) {
        const counts = new Array<number>(bucketCount).fill(0);
        for (const n of game.numbers) counts[rangeBucketOf(n, cfg)]++;
        for (const c of counts) {
          expect(c).toBeLessThanOrEqual(maxPerBucket);
          expect(c).toBeGreaterThanOrEqual(minPerBucket);
        }
      }
    }
  });

  it("conservador e agressivo geram jogos válidos sem o rebalanceamento", () => {
    const stats = calculateAllNumberStats(syntheticDraws(MEGA_SENA_CONFIG, 120), DEFAULT_WEIGHTS, MEGA_SENA_CONFIG);
    for (const profile of ["conservative", "aggressive"] as const) {
      const games = generateGames(stats, 10, profile, MEGA_SENA_CONFIG);
      expect(games).toHaveLength(10);
      for (const game of games) {
        expect(game.numbers).toHaveLength(6);
        expect(new Set(game.numbers).size).toBe(6);
        expect(game.profile).toBe(profile);
      }
    }
  });

  it("sem histórico não gera jogo (nunca inventa dados)", () => {
    expect(generateGames([], 5, "balanced", LOTOFACIL_CONFIG)).toEqual([]);
  });
});
