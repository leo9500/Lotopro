// LotoPro — Gerador: passo a passo numerado (1 estratégia, 2 quantos
// jogos, 3 gerar). Limite do Grátis: 3 jogos por dia, com contador e
// paywall. Salvar jogo só para quem está logado.
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLottery } from "../context/LotteryContext";
import { useAuth } from "../context/AuthContext";
import { useLotteryData } from "../hooks/use-supabase-query";
import { useDailyGenerationUsage, FREE_DAILY_LIMIT } from "../hooks/use-daily-generation-usage";
import { useSubscription } from "../hooks/use-subscription";
import { COPY } from "../lib/copy";
import { generateGames, type GeneratedGame, type GenerationProfile } from "../lib/game-generator";
import { monthNameOf } from "../lib/lotteries";
import { formatScore } from "../lib/plain-language";
import { supabase } from "../lib/supabase";
import { Seo } from "../components/Seo";
import { EmptyState, LoadingState } from "../components/EmptyState";
import { BallRow } from "../components/Ball";
import { Paywall } from "../components/Paywall";

const PROFILES: { id: GenerationProfile; title: string; text: string }[] = [
  { id: "balanced", title: COPY.profileBalancedTitle, text: COPY.profileBalancedText },
  { id: "conservative", title: COPY.profileConservativeTitle, text: COPY.profileConservativeText },
  { id: "aggressive", title: COPY.profileAggressiveTitle, text: COPY.profileAggressiveText },
];

export function GeneratorPage() {
  const { lottery } = useLottery();
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { configured, loading, error, stats, cloverStats, monthStats, teamStats } =
    useLotteryData(lottery);
  const usage = useDailyGenerationUsage();

  const [profile, setProfile] = useState<GenerationProfile>("balanced");
  const [count, setCount] = useState(1);
  const [games, setGames] = useState<GeneratedGame[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);

  const maxCount = isPro ? 5 : Math.max(0, Math.min(5, usage.remaining));
  const canGenerate = stats.length > 0 && usage.canGenerate && maxCount > 0;

  function handleGenerate() {
    const wanted = Math.min(count, maxCount);
    if (wanted <= 0) return;
    const generated = generateGames(
      stats,
      wanted,
      profile,
      lottery,
      cloverStats,
      monthStats,
      teamStats,
    );
    setGames(generated);
    setSavedIds(new Set());
    void usage.recordGeneration(generated.length);
    setNotice(
      generated.length === 1
        ? "Jogo gerado. Confira as dezenas abaixo."
        : `${generated.length} jogos gerados. Confira as dezenas abaixo.`,
    );
  }

  async function handleSave(game: GeneratedGame, index: number) {
    if (!user || !supabase) return;
    const { error: saveError } = await supabase.from("saved_games").insert({
      user_id: user.id,
      lottery: lottery.type,
      numbers: game.numbers,
      extra: {
        ...(game.clovers ? { clovers: game.clovers } : {}),
        ...(typeof game.month === "number" ? { lucky_month: game.month } : {}),
        ...(typeof game.team === "number" ? { team_id: game.team } : {}),
      },
      profile: game.profile,
    });
    if (saveError) {
      setNotice("Não foi possível salvar o jogo. Tente de novo.");
      return;
    }
    setSavedIds((prev) => new Set(prev).add(index));
    setNotice("Jogo salvo. Você pode ver ele em Meus jogos.");
  }

  return (
    <div className="space-y-6">
      <Seo title={`Gerador — ${lottery.name}`} />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Gerador de jogos da {lottery.name}
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">
          {COPY.generatorIntro}
        </p>
      </div>

      {!configured && (
        <p className="text-amber-800 dark:text-amber-200">{COPY.noConnectionText}</p>
      )}
      {error && (
        <p className="text-red-800 dark:text-red-200">
          Não foi possível carregar os sorteios. Tente de novo mais tarde.
        </p>
      )}

      <p className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-700 shadow-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
        {isPro
          ? "Você tem o plano Pro: pode gerar jogos sem limite por dia."
          : `${usage.usedToday} de ${FREE_DAILY_LIMIT} jogos gerados hoje. ${COPY.freeLimitText}`}
      </p>

      {!usage.canGenerate && !usage.loading && <Paywall />}

      {loading ? (
        <LoadingState />
      ) : stats.length === 0 ? (
        <EmptyState text="Ainda não há histórico suficiente para gerar jogos desta loteria." />
      ) : (
        <>
          <section
            aria-labelledby="passo-1"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="passo-1"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              Passo 1 de 3: escolher a estratégia
            </h2>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {PROFILES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProfile(item.id)}
                  aria-pressed={profile === item.id}
                  className={`rounded-xl border p-4 text-left ${
                    profile === item.id
                      ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600 dark:bg-emerald-950"
                      : "border-neutral-300 hover:bg-neutral-50 dark:border-neutral-600 dark:hover:bg-neutral-800"
                  }`}
                >
                  <span className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
                    {item.title}
                  </span>
                  <span className="mt-2 block text-neutral-600 dark:text-neutral-300">
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="passo-2"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="passo-2"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              Passo 2 de 3: quantos jogos
            </h2>
            <label className="mt-4 flex items-center gap-3 text-neutral-700 dark:text-neutral-200">
              Quantidade de jogos
              <select
                value={Math.min(count, Math.max(1, maxCount))}
                onChange={(e) => setCount(Number(e.target.value))}
                disabled={maxCount <= 0}
                className="rounded-lg border border-neutral-300 bg-white px-4 py-3 text-base text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-50"
              >
                {Array.from({ length: Math.max(1, maxCount) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "jogo" : "jogos"}
                  </option>
                ))}
              </select>
            </label>
            {!isPro && (
              <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                Restam {usage.remaining} jogos hoje no plano Grátis.
              </p>
            )}
          </section>

          <section
            aria-labelledby="passo-3"
            className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <h2
              id="passo-3"
              className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
            >
              Passo 3 de 3: gerar
            </h2>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="mt-4 rounded-lg bg-emerald-700 px-6 py-3 text-lg font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
            >
              Gerar {Math.min(count, Math.max(1, maxCount)) === 1 ? "1 jogo" : "jogos"}
            </button>
            {notice && (
              <p className="mt-3 text-neutral-700 dark:text-neutral-200" role="status">
                {notice}
              </p>
            )}
          </section>

          {games.length > 0 && (
            <section aria-labelledby="jogos-gerados" className="space-y-4">
              <h2
                id="jogos-gerados"
                className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
              >
                Seus jogos gerados
              </h2>
              {games.map((game, index) => (
                <article
                  key={`${game.numbers.join("-")}-${index}`}
                  className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
                >
                  <p className="font-semibold text-neutral-900 dark:text-neutral-50">
                    Jogo {index + 1} — nota {formatScore(game.averageScore)}
                  </p>
                  <div className="mt-3">
                    <BallRow numbers={game.numbers} />
                  </div>
                  {game.clovers && (
                    <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                      Trevos: {game.clovers.join(" e ")}
                    </p>
                  )}
                  {typeof game.month === "number" && (
                    <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                      Mês da Sorte: {monthNameOf(game.month)}
                    </p>
                  )}
                  {typeof game.team === "number" && (
                    <p className="mt-3 text-neutral-700 dark:text-neutral-200">
                      Time do Coração: time de número {game.team}
                    </p>
                  )}
                  {user ? (
                    <button
                      type="button"
                      onClick={() => void handleSave(game, index)}
                      disabled={savedIds.has(index)}
                      className="mt-4 rounded-lg border border-emerald-700 px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 dark:text-emerald-400 dark:hover:bg-emerald-950"
                    >
                      {savedIds.has(index) ? "Jogo salvo" : "Salvar jogo"}
                    </button>
                  ) : (
                    <p className="mt-4 text-neutral-600 dark:text-neutral-300">
                      <Link
                        to="/login"
                        className="font-medium text-emerald-700 underline dark:text-emerald-400"
                      >
                        Entre na sua conta
                      </Link>{" "}
                      para salvar este jogo.
                    </p>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
