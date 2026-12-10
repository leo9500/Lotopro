// LotoPro — Dashboard: último resultado, estatísticas gerais curtas,
// aviso de dados desatualizados e sorteios especiais do ano.
import { Link } from "react-router-dom";
import { useLottery } from "../context/LotteryContext";
import { useLotteryData } from "../hooks/use-supabase-query";
import { COPY } from "../lib/copy";
import { daysAgoText, daysSince } from "../lib/dates";
import { formatDelay, formatFrequency, formatNumberList } from "../lib/plain-language";
import { getDrawsSummary } from "../lib/scoring";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { DrawCard } from "../components/DrawCard";
import { SpecialDrawsSection } from "../components/SpecialDrawsSection";

const STALE_DAYS = 5;

export function DashboardPage() {
  const { lottery } = useLottery();
  const { configured, loading, error, draws, stats, latestPrizes } = useLotteryData(lottery);

  const latest = draws[0] ?? null;
  const lastDate = latest?.drawDate ?? null;
  const ageDays = daysSince(lastDate);
  const stale = ageDays !== null && ageDays > STALE_DAYS;
  const summary = getDrawsSummary(draws, lottery);
  const mostFrequent = [...stats].sort((a, b) => b.totalFrequency - a.totalFrequency)[0];
  const longestDelay = [...stats].sort((a, b) => b.currentDelay - a.currentDelay)[0];
  const topPrize = latestPrizes.find((p) => p.tier === 1);

  return (
    <div className="space-y-6">
      <Seo title={`Início — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          {lottery.name}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">{COPY.appTagline}</p>
      </div>

      {!configured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950">
          <p className="text-amber-800 dark:text-amber-200">{COPY.noConnectionText}</p>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-700 dark:bg-red-950">
          <p className="text-red-800 dark:text-red-200">
            Não foi possível carregar os sorteios. Tente de novo mais tarde.
          </p>
        </div>
      )}

      {stale && latest && (
        <div
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950"
          role="alert"
        >
          <p className="font-semibold text-amber-900 dark:text-amber-100">
            {COPY.staleDataTitle}
          </p>
          <p className="mt-1 text-amber-800 dark:text-amber-200">
            {COPY.staleDataText} O último sorteio registrado foi {daysAgoText(lastDate)}.
          </p>
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : !latest ? (
        <EmptyState />
      ) : (
        <>
          <section aria-labelledby="ultimo-resultado">
            <h2
              id="ultimo-resultado"
              className="mb-3 text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              {COPY.latestDrawTitle}
            </h2>
            <p className="mb-3 text-neutral-600 dark:text-neutral-300">{COPY.latestDrawText}</p>
            <DrawCard draw={latest} config={lottery} prizes={latestPrizes} detailLink />
            {!topPrize && (
              <p className="mt-3 text-neutral-600 dark:text-neutral-300">
                Ainda não há informação de prêmio para esta loteria.
              </p>
            )}
          </section>

          <section
            aria-labelledby="resumo"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="resumo"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              {COPY.dashboardStatsTitle}
            </h2>
            <p className="mt-2 text-neutral-600 dark:text-neutral-300">
              {COPY.dashboardStatsText}
            </p>
            <ul className="mt-4 space-y-2 text-neutral-700 dark:text-neutral-200">
              <li>
                Sorteios registrados: {summary.totalContests}
                {summary.totalContests === 1 ? " sorteio" : " sorteios"}
              </li>
              {mostFrequent && (
                <li>
                  A dezena que mais saiu foi a {mostFrequent.number}:{" "}
                  {formatFrequency(mostFrequent.totalFrequency)}.
                </li>
              )}
              {longestDelay && longestDelay.currentDelay > 0 && (
                <li>
                  A dezena {longestDelay.number} {formatDelay(longestDelay.currentDelay)}.
                </li>
              )}
              {summary.lastContest && (
                <li>
                  No último sorteio, as dezenas foram{" "}
                  {formatNumberList(summary.lastContest.drawnNumbers)}.
                </li>
              )}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to="/estatisticas"
                className="rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800"
              >
                Ver as estatísticas
              </Link>
              <Link
                to="/gerador"
                className="rounded-lg border border-emerald-700 px-5 py-3 font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
              >
                Gerar um jogo
              </Link>
            </div>
          </section>
        </>
      )}

      <SpecialDrawsSection />
    </div>
  );
}
