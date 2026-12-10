// LotoPro — Conferir bilhete: o usuário digita as dezenas do jogo e vê
// contra qual concurso confere e quantos acertos.
import { useMemo, useState } from "react";
import { useLottery } from "../context/LotteryContext";
import { useLotteryData } from "../hooks/use-supabase-query";
import { COPY } from "../lib/copy";
import { formatHits } from "../lib/plain-language";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { BallRow } from "../components/Ball";

export function CheckTicketPage() {
  const { lottery } = useLottery();
  const { loading, draws } = useLotteryData(lottery);
  const [input, setInput] = useState("");
  const [contestNumber, setContestNumber] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = draws[0] ?? null;
  const selectedContest = useMemo(
    () =>
      draws.find((d) => d.contestNumber === contestNumber) ??
      latest ??
      null,
    [draws, contestNumber, latest],
  );

  function parseNumbers(text: string): number[] {
    return text
      .split(/[\s,;]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => Number(part))
      .filter((n) => Number.isInteger(n));
  }

  function handleCheck() {
    setChecked(false);
    setError(null);
    const numbers = parseNumbers(input);
    const unique = [...new Set(numbers)];
    if (unique.length !== lottery.numbersCount) {
      setError(
        `Digite ${lottery.numbersCount} dezenas diferentes, separadas por vírgula ou espaço.`,
      );
      return;
    }
    if (unique.some((n) => n < lottery.minNumber || n > lottery.maxNumber)) {
      setError(
        `As dezenas da ${lottery.name} vão de ${lottery.minNumber} a ${lottery.maxNumber}. Confira os números digitados.`,
      );
      return;
    }
    setChecked(true);
  }

  const typed = checked ? parseNumbers(input) : [];
  const typedSet = new Set(typed);
  const hits = selectedContest
    ? selectedContest.drawnNumbers.filter((n) => typedSet.has(n))
    : [];
  const hitSet = new Set(hits);

  return (
    <div className="space-y-6">
      <Seo title={`Conferir bilhete — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Conferir bilhete da {lottery.name}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.checkTicketIntro}
        </p>
      </div>

      {loading ? (
        <LoadingState />
      ) : draws.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section
            aria-labelledby="seu-jogo"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="seu-jogo"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              Seu jogo
            </h2>
            <label className="mt-4 block font-medium text-neutral-700 dark:text-neutral-200">
              Dezenas do bilhete, separadas por vírgula ou espaço
              <input
                type="text"
                inputMode="numeric"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setChecked(false);
                }}
                placeholder={`Exemplo: 3, 7, 12, 15, 18, 21, 25`}
                className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
              />
            </label>
            <label className="mt-4 block font-medium text-neutral-700 dark:text-neutral-200">
              Concurso para conferir
              <select
                value={selectedContest?.contestNumber ?? ""}
                onChange={(e) => {
                  setContestNumber(Number(e.target.value));
                  setChecked(false);
                }}
                className="mt-2 rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
              >
                {draws.slice(0, 30).map((draw) => (
                  <option key={draw.id} value={draw.contestNumber}>
                    Concurso {draw.contestNumber}
                  </option>
                ))}
              </select>
            </label>
            {error && (
              <p className="mt-3 text-red-800 dark:text-red-200" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleCheck}
              className="mt-4 rounded-lg bg-emerald-700 px-6 py-3 text-lg font-semibold text-white hover:bg-emerald-800"
            >
              Conferir
            </button>
          </section>

          {checked && selectedContest && (
            <section
              aria-labelledby="resultado-conferencia"
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              <h2
                id="resultado-conferencia"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Resultado da conferência
              </h2>
              <p className="mt-2 text-lg text-neutral-700 dark:text-neutral-200">
                No concurso {selectedContest.contestNumber}, você {formatHits(hits.length)}.
              </p>
              <p className="mt-2 text-neutral-600 dark:text-neutral-300">
                As dezenas em verde foram as que você acertou.
              </p>
              <div className="mt-4">
                <BallRow numbers={selectedContest.drawnNumbers} matched={hitSet} />
              </div>
              <p className="mt-4 text-neutral-600 dark:text-neutral-300">Seu jogo:</p>
              <div className="mt-2">
                <BallRow numbers={[...typed].sort((a, b) => a - b)} matched={hitSet} />
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
