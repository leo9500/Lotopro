// LotoPro — Resultados: histórico com busca por concurso e paginação.
// Cada concurso mostra bolinhas, data e prêmio da faixa principal quando
// houver dado real. A URL aceita ?concurso= e ?loteria=.
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useLottery } from "../context/LotteryContext";
import { useDrawPrizes, useLotteryData } from "../hooks/use-supabase-query";
import { COPY } from "../lib/copy";
import { isLotteryType } from "../lib/lotteries";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { DrawCard } from "../components/DrawCard";

const PAGE_SIZE = 10;

export function ResultsPage() {
  const { lottery, setLottery } = useLottery();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState(searchParams.get("concurso") ?? "");

  // ?loteria= muda a loteria selecionada; ?concurso= abre a busca.
  useEffect(() => {
    const slug = searchParams.get("loteria");
    if (slug && isLotteryType(slug) && slug !== lottery.type) setLottery(slug);
    const contest = searchParams.get("concurso");
    if (contest) setQuery(contest);
  }, [searchParams]);

  const { configured, loading, error, draws } = useLotteryData(lottery);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return draws;
    const num = Number(q);
    if (!Number.isInteger(num)) return draws;
    return draws.filter((d) => d.contestNumber === num);
  }, [draws, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageDraws = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const prizes = useDrawPrizes(pageDraws.map((d) => d.id));

  function applySearch(value: string) {
    setQuery(value);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) next.set("concurso", value.trim());
    else next.delete("concurso");
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="space-y-6">
      <Seo title={`Resultados — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Resultados da {lottery.name}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          O histórico completo dos sorteios registrados, do mais recente para o
          mais antigo.
        </p>
      </div>

      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex flex-wrap items-end gap-3"
        role="search"
      >
        <label className="flex flex-col gap-1 font-medium text-neutral-700 dark:text-neutral-200">
          Buscar por concurso
          <input
            type="search"
            inputMode="numeric"
            value={query}
            onChange={(e) => applySearch(e.target.value)}
            placeholder="Exemplo: 3849"
            className="rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
          />
        </label>
        {query.trim() !== "" && (
          <button
            type="button"
            onClick={() => applySearch("")}
            className="rounded-lg border border-neutral-300 px-4 py-3 font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Limpar busca
          </button>
        )}
      </form>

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
      ) : filtered.length === 0 ? (
        <EmptyState
          text={
            query.trim() !== ""
              ? "Nenhum concurso com esse número foi encontrado para esta loteria."
              : COPY.noDataText
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {pageDraws.map((draw) => (
              <DrawCard
                key={draw.id}
                draw={draw}
                config={lottery}
                prizes={prizes.get(draw.id)}
              />
            ))}
          </div>
          <nav
            className="flex items-center justify-between gap-3"
            aria-label="Paginação dos resultados"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="rounded-lg border border-neutral-300 px-4 py-3 font-medium text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-200"
            >
              Página anterior
            </button>
            <p className="text-neutral-600 dark:text-neutral-300">
              Página {safePage} de {pageCount}
            </p>
            <button
              type="button"
              disabled={safePage >= pageCount}
              onClick={() => setPage(safePage + 1)}
              className="rounded-lg border border-neutral-300 px-4 py-3 font-medium text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-200"
            >
              Próxima página
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
