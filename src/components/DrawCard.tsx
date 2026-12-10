// LotoPro — Cartão de um concurso: bolinhas, data e prêmio da faixa
// principal quando houver dado real.
import { Link } from "react-router-dom";
import type { LotteryDraw } from "../lib/scoring";
import { formatDateBR } from "../lib/dates";
import { formatMoneyBRL, formatNumberList } from "../lib/plain-language";
import { drawLabel, hasSecondDraw, monthNameOf, type LotteryConfig } from "../lib/lotteries";
import { BallRow } from "./Ball";
import type { PrizeRow } from "../hooks/use-supabase-query";

export function DrawCard({
  draw,
  config,
  prizes,
  detailLink = false,
}: {
  draw: LotteryDraw;
  config: LotteryConfig;
  prizes?: PrizeRow[];
  detailLink?: boolean;
}) {
  const topPrize = prizes?.find((p) => p.tier === 1);
  return (
    <article className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          Concurso {draw.contestNumber}
        </h3>
        <time className="text-sm text-neutral-500 dark:text-neutral-400">
          {formatDateBR(draw.drawDate)}
        </time>
      </div>
      <div className="mt-4">
        <BallRow numbers={draw.drawnNumbers} />
      </div>
      {hasSecondDraw(config) && draw.drawnNumbers2 && draw.drawnNumbers2.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-neutral-600 dark:text-neutral-300">
            {drawLabel(config, 2)}
          </p>
          <BallRow numbers={draw.drawnNumbers2} size="sm" />
        </div>
      )}
      {draw.drawnClovers && draw.drawnClovers.length > 0 && (
        <p className="mt-3 text-neutral-700 dark:text-neutral-200">
          Trevos: {formatNumberList(draw.drawnClovers)}
        </p>
      )}
      {typeof draw.drawnMonth === "number" && (
        <p className="mt-3 text-neutral-700 dark:text-neutral-200">
          Mês da Sorte: {monthNameOf(draw.drawnMonth)}
        </p>
      )}
      {typeof draw.drawnTeam === "number" && (
        <p className="mt-3 text-neutral-700 dark:text-neutral-200">
          Time do Coração: time de número {draw.drawnTeam}
        </p>
      )}
      {topPrize && topPrize.prizeValue !== null && (
        <p className="mt-3 text-neutral-700 dark:text-neutral-200">
          Prêmio da faixa principal: {formatMoneyBRL(topPrize.prizeValue)}
          {topPrize.winners > 0 &&
            (topPrize.winners === 1
              ? " para 1 ganhador"
              : ` para ${topPrize.winners} ganhadores`)}
        </p>
      )}
      {detailLink && (
        <Link
          to={`/resultados?concurso=${draw.contestNumber}`}
          className="mt-4 inline-block font-medium text-emerald-700 underline dark:text-emerald-400"
        >
          Ver no histórico
        </Link>
      )}
    </article>
  );
}
