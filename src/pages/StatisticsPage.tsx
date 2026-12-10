// LotoPro — Estatísticas: ranking das dezenas com frase única por dezena,
// selo de nota, gráfico simples de frequência e atraso, duplas que mais
// saem juntas, faixas e explicação da nota em palavras simples.
import { Link } from "react-router-dom";
import { useLottery } from "../context/LotteryContext";
import { useLotteryData } from "../hooks/use-supabase-query";
import { COPY } from "../lib/copy";
import {
  assertNoMathSymbols,
  formatDelay,
  formatFrequency,
  formatNumberPair,
  formatRange,
  formatScore,
} from "../lib/plain-language";
import { computeTopPairs, rangeAverages } from "../lib/pairs";
import { monthNameOf } from "../lib/lotteries";
import type { NumberStats } from "../lib/scoring";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { Ball } from "../components/Ball";

/** Selo da nota em palavras simples: alta, média ou baixa. Sem fórmula. */
function scoreSeal(score: number): "Nota alta" | "Nota média" | "Nota baixa" {
  if (score >= 70) return "Nota alta";
  if (score <= 40) return "Nota baixa";
  return "Nota média";
}

const SEAL_CLASSES: Record<string, string> = {
  "Nota alta":
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100",
  "Nota média":
    "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100",
  "Nota baixa": "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200",
};

/** Uma frase por dezena, em palavras simples, com a trava de linguagem. */
function numberSentence(stat: NumberStats): string {
  const text = `A dezena ${stat.number} ${formatFrequency(stat.totalFrequency)} e ${formatDelay(stat.currentDelay)}. Nota: ${formatScore(stat.score)}.`;
  assertNoMathSymbols(text);
  return text;
}

function StatRow({ stat, maxFrequency }: { stat: NumberStats; maxFrequency: number }) {
  const seal = scoreSeal(stat.score);
  return (
    <li className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-700">
      <div className="flex flex-wrap items-center gap-3">
        <Ball number={stat.number} />
        <span
          className={`rounded-full px-3 py-1 text-sm font-semibold ${SEAL_CLASSES[seal]}`}
        >
          {seal}
        </span>
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          {formatScore(stat.score)}
        </span>
      </div>
      <p className="mt-2 text-neutral-700 dark:text-neutral-200">
        {numberSentence(stat)}
      </p>
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
        role="img"
        aria-label={formatFrequency(stat.totalFrequency)}
      >
        <div
          className="h-full rounded-full bg-emerald-600"
          style={{ width: `${Math.min(100, Math.max(2, (stat.totalFrequency / Math.max(1, maxFrequency)) * 100))}%` }}
        />
      </div>
    </li>
  );
}

export function StatisticsPage() {
  const { lottery } = useLottery();
  const { configured, loading, error, draws, stats, cloverStats, monthStats, teamStats } =
    useLotteryData(lottery);

  const ranked = [...stats].sort((a, b) => b.score - a.score);
  const maxFrequency = Math.max(1, ...stats.map((s) => s.totalFrequency));
  const pairs = computeTopPairs(draws, lottery, 5);
  const ranges = rangeAverages(draws, lottery);

  return (
    <div className="space-y-6">
      <Seo title={`Estatísticas — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Estatísticas da {lottery.name}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">{COPY.statsIntro}</p>
      </div>

      {!configured && (
        <p className="text-amber-800 dark:text-amber-200">{COPY.noConnectionText}</p>
      )}
      {error && (
        <p className="text-red-800 dark:text-red-200">
          Não foi possível carregar os sorteios. Tente de novo mais tarde.
        </p>
      )}

      {loading ? (
        <LoadingState />
      ) : stats.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section aria-labelledby="ranking">
            <h2
              id="ranking"
              className="mb-3 text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              Ranking das dezenas
            </h2>
            <ul className="space-y-3">
              {ranked.map((stat) => (
                <StatRow key={stat.number} stat={stat} maxFrequency={maxFrequency} />
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="grafico"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="grafico"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              {COPY.frequencyChartTitle}
            </h2>
            <p className="mt-2 text-neutral-600 dark:text-neutral-300">
              {COPY.frequencyChartText}
            </p>
            <ul className="mt-4 space-y-3">
              {ranked.map((stat) => (
                <li key={stat.number}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-neutral-800 dark:text-neutral-100">
                      Dezena {stat.number}
                    </span>
                    <span className="text-neutral-600 dark:text-neutral-300">
                      {formatFrequency(stat.totalFrequency)} — {formatDelay(stat.currentDelay)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${Math.max(2, (stat.totalFrequency / maxFrequency) * 100)}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {pairs.length > 0 && (
            <section
              aria-labelledby="duplas"
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <h2
                id="duplas"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                {COPY.pairsTitle}
              </h2>
              <p className="mt-2 text-neutral-600 dark:text-neutral-300">{COPY.pairsText}</p>
              <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
                {pairs.map((pair) => (
                  <li key={`${pair.a}-${pair.b}`}>
                    {formatNumberPair(pair.a, pair.b)} saíram juntos {pair.count}
                    {pair.count === 1 ? " vez" : " vezes"}.
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="faixas"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="faixas"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              {COPY.rangesTitle}
            </h2>
            <p className="mt-2 text-neutral-600 dark:text-neutral-300">{COPY.rangesText}</p>
            <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
              {ranges.map((range) => (
                <li key={range.start}>
                  De {formatRange(range.start, range.end)}: cerca de {range.average} por
                  sorteio.
                </li>
              ))}
            </ul>
          </section>

          {cloverStats.length > 0 && (
            <section
              aria-labelledby="trevos"
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <h2
                id="trevos"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Trevos
              </h2>
              <p className="mt-2 text-neutral-600 dark:text-neutral-300">
                Os trevos também têm nota, com o mesmo critério das dezenas.
              </p>
              <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
                {[...cloverStats]
                  .sort((a, b) => b.score - a.score)
                  .map((stat) => (
                    <li key={stat.number}>
                      Trevo {stat.number}: {formatFrequency(stat.totalFrequency)} —{" "}
                      {formatScore(stat.score)}.
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {monthStats.length > 0 && (
            <section
              aria-labelledby="meses"
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <h2
                id="meses"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Mês da Sorte
              </h2>
              <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
                {[...monthStats]
                  .sort((a, b) => b.score - a.score)
                  .map((stat) => (
                    <li key={stat.number}>
                      {monthNameOf(stat.number)}: {formatFrequency(stat.totalFrequency)} —{" "}
                      {formatScore(stat.score)}.
                    </li>
                  ))}
              </ul>
            </section>
          )}

          {teamStats.length > 0 && (
            <section
              aria-labelledby="times"
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <h2
                id="times"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Time do Coração
              </h2>
              <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
                {[...teamStats]
                  .sort((a, b) => b.score - a.score)
                  .map((stat) => (
                    <li key={stat.number}>
                      Time de número {stat.number}: {formatFrequency(stat.totalFrequency)} —{" "}
                      {formatScore(stat.score)}.
                    </li>
                  ))}
              </ul>
            </section>
          )}

          <section
            aria-labelledby="como-funciona-a-nota"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="como-funciona-a-nota"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              {COPY.scoreExplainerTitle}
            </h2>
            <p className="mt-2 text-neutral-600 dark:text-neutral-300">
              {COPY.scoreExplainerText}
            </p>
            <Link
              to="/admin"
              className="mt-3 inline-block font-medium text-emerald-700 underline dark:text-emerald-400"
            >
              {COPY.calibrationLinkText}
            </Link>
          </section>
        </>
      )}
    </div>
  );
}
