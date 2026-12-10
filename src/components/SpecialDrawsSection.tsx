// LotoPro — Sorteios especiais do ano (Mega da Virada, Lotofácil da
// Independência, Quina de São João, Dupla Sena de Páscoa).
// Mostra a contagem em palavras simples e o aviso de que o prêmio não
// acumula. Cada cartão leva à loteria do sorteio.
import { Link } from "react-router-dom";
import { COPY } from "../lib/copy";
import { daysLeftText, specialDrawsOfYear } from "../lib/special-draws";
import { formatDateShortBR } from "../lib/dates";
import { LOTTERY_CONFIGS } from "../lib/lotteries";

export function SpecialDrawsSection() {
  const year = new Date().getFullYear();
  const draws = specialDrawsOfYear(year);
  return (
    <section
      aria-labelledby="sorteios-especiais"
      className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
    >
      <h2
        id="sorteios-especiais"
        className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
      >
        {COPY.specialDrawsTitle}
      </h2>
      <p className="mt-2 text-neutral-600 dark:text-neutral-300">{COPY.specialDrawsText}</p>
      <ul className="mt-4 space-y-4">
        {draws.map((draw) => {
          const lottery = LOTTERY_CONFIGS[draw.lottery];
          return (
            <li
              key={draw.name}
              className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-700"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-neutral-900 dark:text-neutral-50">
                  {draw.name}
                </p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  {formatDateShortBR(draw.date)} de {year} — {daysLeftText(draw.date)}
                </p>
              </div>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                {draw.nonAccumulatingNote}
              </p>
              <Link
                to={`/resultados?loteria=${lottery.type}`}
                className="mt-2 inline-block font-medium text-emerald-700 underline dark:text-emerald-400"
              >
                Ver os resultados da {lottery.name}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
        {COPY.specialDrawConfirmNote}
      </p>
    </section>
  );
}
