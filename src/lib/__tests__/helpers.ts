// Auxiliares de teste: sorteios sintéticos determinísticos (seed fixa).
// São dados de TESTE, não dados reais — nunca entram no app.
import type { LotteryDraw } from "../scoring";
import type { LotteryConfig } from "../lotteries";

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Gera `count` concursos sintéticos para a config dada. */
export function syntheticDraws(
  cfg: LotteryConfig,
  count: number,
  seed = 42,
): LotteryDraw[] {
  const rand = mulberry32(seed);
  const drawn = cfg.drawnCount ?? cfg.numbersCount;
  const draws: LotteryDraw[] = [];
  for (let c = 1; c <= count; c++) {
    const pool: number[] = [];
    for (let n = cfg.minNumber; n <= cfg.maxNumber; n++) pool.push(n);
    const numbers: number[] = [];
    for (let i = 0; i < drawn; i++) {
      const idx = Math.floor(rand() * pool.length);
      numbers.push(pool.splice(idx, 1)[0]);
    }
    draws.push({
      id: `test-${cfg.type}-${c}`,
      contestNumber: c,
      drawDate: "2026-01-01",
      drawnNumbers: numbers.sort((a, b) => a - b),
    });
  }
  return draws;
}
