// LotoPro — Meus jogos: jogos salvos do usuário logado, cada um com a
// conferência de acertos contra o histórico e botão excluir.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLottery } from "../context/LotteryContext";
import { useAuth } from "../context/AuthContext";
import { useLotteryData } from "../hooks/use-supabase-query";
import { COPY } from "../lib/copy";
import { formatDateBR } from "../lib/dates";
import { formatHits } from "../lib/plain-language";
import { monthNameOf } from "../lib/lotteries";
import { supabase } from "../lib/supabase";
import type { LotteryDraw } from "../lib/scoring";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { BallRow } from "../components/Ball";

interface SavedGame {
  id: string;
  lottery: string;
  numbers: number[];
  extra: {
    clovers?: number[];
    lucky_month?: number;
    team_id?: number;
  } | null;
  profile: string | null;
  createdAt: string;
}

/** Melhor resultado de um jogo contra o histórico (mais acertos). */
function bestHit(
  numbers: number[],
  draws: LotteryDraw[],
): { hits: number; contestNumber: number } | null {
  const picked = new Set(numbers);
  let best: { hits: number; contestNumber: number } | null = null;
  for (const draw of draws) {
    const observations = [draw.drawnNumbers];
    if (draw.drawnNumbers2) observations.push(draw.drawnNumbers2);
    for (const obs of observations) {
      const hits = obs.filter((n) => picked.has(n)).length;
      if (!best || hits > best.hits) best = { hits, contestNumber: draw.contestNumber };
    }
  }
  return best;
}

const PROFILE_NAMES: Record<string, string> = {
  balanced: "Equilibrado",
  conservative: "Conservador",
  aggressive: "Agressivo",
};

export function MyGamesPage() {
  const { lottery } = useLottery();
  const { user, loading: authLoading } = useAuth();
  const { loading: drawsLoading, draws } = useLotteryData(lottery);
  const [games, setGames] = useState<SavedGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !user) {
      setGames([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: queryError } = await supabase
      .from("saved_games")
      .select("id, lottery, numbers, extra, profile, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (queryError) {
      setError("Não foi possível carregar seus jogos salvos.");
      setGames([]);
    } else {
      setGames(
        (data ?? []).map((row) => ({
          id: row.id,
          lottery: row.lottery,
          numbers: [...(row.numbers ?? [])].sort((a, b) => a - b),
          extra: row.extra,
          profile: row.profile,
          createdAt: row.created_at,
        })),
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    const { error: deleteError } = await supabase
      .from("saved_games")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (deleteError) {
      setError("Não foi possível excluir o jogo. Tente de novo.");
      return;
    }
    setGames((prev) => prev.filter((g) => g.id !== id));
  }

  const gamesOfLottery = games.filter((g) => g.lottery === lottery.type);

  return (
    <div className="space-y-6">
      <Seo title={`Meus jogos — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          {COPY.savedGamesTitle}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.savedGamesText}
        </p>
      </div>

      {authLoading || loading || drawsLoading ? (
        <LoadingState />
      ) : !user ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-neutral-700 dark:text-neutral-200">
            Você precisa entrar na sua conta para ver seus jogos salvos.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800"
          >
            Entrar
          </Link>
        </div>
      ) : error ? (
        <p className="text-red-800 dark:text-red-200">{error}</p>
      ) : gamesOfLottery.length === 0 ? (
        <EmptyState
          text={
            games.length === 0
              ? "Você ainda não salvou nenhum jogo. Gere um jogo e salve ele aqui."
              : `Você não tem jogos salvos da ${lottery.name}. Troque a loteria no topo da página para ver os jogos das outras loterias.`
          }
        />
      ) : (
        <div className="space-y-4">
          {gamesOfLottery.map((game) => {
            const best = bestHit(game.numbers, draws);
            return (
              <article
                key={game.id}
                className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-neutral-900 dark:text-neutral-50">
                    Jogo salvo em {formatDateBR(game.createdAt)}
                    {game.profile && PROFILE_NAMES[game.profile]
                      ? ` — ${PROFILE_NAMES[game.profile]}`
                      : ""}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleDelete(game.id)}
                    className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-400 dark:hover:bg-red-950"
                  >
                    Excluir
                  </button>
                </div>
                <div className="mt-3">
                  <BallRow numbers={game.numbers} />
                </div>
                {game.extra?.clovers && (
                  <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                    Trevos: {game.extra.clovers.join(" e ")}
                  </p>
                )}
                {typeof game.extra?.lucky_month === "number" && (
                  <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                    Mês da Sorte: {monthNameOf(game.extra.lucky_month)}
                  </p>
                )}
                {typeof game.extra?.team_id === "number" && (
                  <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                    Time do Coração: time de número {game.extra.team_id}
                  </p>
                )}
                {best ? (
                  <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                    No histórico da {lottery.name}, você {formatHits(best.hits)} no concurso{" "}
                    {best.contestNumber}.
                  </p>
                ) : (
                  <p className="mt-3 text-neutral-600 dark:text-neutral-300">
                    Ainda não há sorteios registrados para conferir este jogo.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
