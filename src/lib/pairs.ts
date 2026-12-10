// LotoPro — Duplas que mais saem juntas.
// Conta, no histórico real, quantas vezes cada par de dezenas apareceu no
// mesmo sorteio. Dupla Sena conta como 2 observações por concurso (nunca
// dedup entre os dois sorteios), igual ao motor de score.
// Sem sorteios, o resultado é vazio — nunca inventa duplas.
import { drawObservations, type LotteryDraw } from "./scoring";
import { LOTOFACIL_CONFIG, type LotteryConfig } from "./lotteries";

export interface TopPair {
  a: number;
  b: number;
  count: number;
}

/** As duplas mais frequentes do histórico, da mais repetida para a menos. */
export function computeTopPairs(
  draws: LotteryDraw[],
  config: LotteryConfig = LOTOFACIL_CONFIG,
  top = 5,
): TopPair[] {
  if (draws.length === 0) return [];
  const counts = new Map<string, TopPair>();
  for (const obs of drawObservations(draws, config)) {
    const sorted = [...obs].sort((x, y) => x - y);
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const key = `${sorted[i]}-${sorted[j]}`;
        const existing = counts.get(key);
        if (existing) existing.count += 1;
        else counts.set(key, { a: sorted[i], b: sorted[j], count: 1 });
      }
    }
  }
  return [...counts.values()]
    .sort((x, y) => y.count - x.count || x.a - y.a || x.b - y.b)
    .slice(0, top);
}

/**
 * Média de dezenas por faixa em cada sorteio, arredondada.
 * Devolve uma linha por faixa: início, fim e média ("cerca de 3 por sorteio").
 */
export function rangeAverages(
  draws: LotteryDraw[],
  config: LotteryConfig = LOTOFACIL_CONFIG,
): { start: number; end: number; average: number }[] {
  const bucketCount = config.rangeBuckets ?? 5;
  const slots = config.maxNumber - config.minNumber + 1;
  const bucketSize = Math.ceil(slots / bucketCount);
  const observations = drawObservations(draws, config);
  const totals = new Array<number>(bucketCount).fill(0);
  for (const obs of observations) {
    for (const n of obs) {
      const idx = Math.min(
        Math.floor((n - config.minNumber) / bucketSize),
        bucketCount - 1,
      );
      totals[idx]++;
    }
  }
  return Array.from({ length: bucketCount }, (_, i) => {
    const start = config.minNumber + i * bucketSize;
    const end = Math.min(start + bucketSize - 1, config.maxNumber);
    const average =
      observations.length > 0 ? Math.round(totals[i] / observations.length) : 0;
    return { start, end, average };
  });
}
