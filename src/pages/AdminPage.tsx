// LotoPro — Admin: calibragem do score.
// Três controles de peso que normalizam ao salvar (normalizeWeights).
// Visível só para admin: e-mail em VITE_ADMIN_EMAILS ou papel admin no
// Supabase. A gravação em system_settings depende da permissão do banco;
// sem permissão, o app avisa em vez de fingir que salvou.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isAdminUser, useAuth } from "../context/AuthContext";
import { COPY } from "../lib/copy";
import { DEFAULT_WEIGHTS, normalizeWeights, type ScoreWeights } from "../lib/scoring";
import { supabase } from "../lib/supabase";
import { Seo } from "../components/Seo";
import { LoadingState } from "../components/EmptyState";

function weightLabel(value: number): string {
  return `${Math.round(value * 100)} de 100`;
}

export function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const isAdmin = isAdminUser(user);
  const [weights, setWeights] = useState<ScoreWeights>(DEFAULT_WEIGHTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !isAdmin) {
      setLoading(false);
      return;
    }
    const client = supabase;
    (async () => {
      try {
        const { data, error } = await client
          .from("system_settings")
          .select("frequency_weight, delay_weight, recent_trend_weight")
          .eq("id", 1)
          .maybeSingle();
        if (!error && data) {
          setWeights(
            normalizeWeights({
              frequencyWeight: Number(data.frequency_weight),
              delayWeight: Number(data.delay_weight),
              recentTrendWeight: Number(data.recent_trend_weight),
            }),
          );
        }
      } catch {
        // Sem pesos salvos, mantém o padrão.
      } finally {
        setLoading(false);
      }
    })();
  }, [isAdmin]);

  async function handleSave() {
    if (!supabase) return;
    setSaving(true);
    setNotice(null);
    const normalized = normalizeWeights(weights);
    setWeights(normalized);
    const { error } = await supabase
      .from("system_settings")
      .update({
        frequency_weight: normalized.frequencyWeight,
        delay_weight: normalized.delayWeight,
        recent_trend_weight: normalized.recentTrendWeight,
      })
      .eq("id", 1);
    if (error) {
      setNotice(
        "Não foi possível salvar a calibragem. Só o administrador do banco pode mudar estes pesos.",
      );
    } else {
      setNotice("Calibragem salva. Os pesos foram ajustados para somar o total fixo.");
    }
    setSaving(false);
  }

  const sliders: {
    key: keyof ScoreWeights;
    label: string;
    help: string;
  }[] = [
    {
      key: "frequencyWeight",
      label: "Quantas vezes a dezena já saiu",
      help: "Peso da frequência no histórico.",
    },
    {
      key: "delayWeight",
      label: "Há quanto tempo a dezena não sai",
      help: "Peso do atraso desde a última aparição.",
    },
    {
      key: "recentTrendWeight",
      label: "Como a dezena se comportou nos sorteios recentes",
      help: "Peso da tendência dos últimos sorteios.",
    },
  ];

  return (
    <div className="space-y-6">
      <Seo title="Admin — Calibragem do score" />
      <div>
        <h1 className="text-3xl font-bold text-neutral-900 dark:text-neutral-50">
          Calibragem do score
        </h1>
        <p className="mt-2 text-lg text-neutral-600 dark:text-neutral-300">{COPY.adminIntro}</p>
      </div>

      {authLoading || loading ? (
        <LoadingState />
      ) : !user || !isAdmin ? (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            {COPY.adminRestrictedTitle}
          </p>
          <p className="mt-2 text-neutral-600 dark:text-neutral-300">
            {COPY.adminRestrictedText}
          </p>
          {!user && (
            <Link
              to="/login"
              className="mt-4 inline-block rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white hover:bg-emerald-800"
            >
              Entrar
            </Link>
          )}
        </div>
      ) : (
        <section
          aria-labelledby="pesos"
          className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <h2
            id="pesos"
            className="text-xl font-semibold text-neutral-900 dark:text-neutral-50"
          >
            Pesos da nota
          </h2>
          <div className="mt-4 space-y-6">
            {sliders.map((slider) => (
              <div key={slider.key}>
                <label className="block font-medium text-neutral-700 dark:text-neutral-200">
                  {slider.label} — {weightLabel(weights[slider.key])}
                  <span className="mt-1 block text-sm font-normal text-neutral-500 dark:text-neutral-400">
                    {slider.help}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(weights[slider.key] * 100)}
                    onChange={(e) =>
                      setWeights((prev) => ({
                        ...prev,
                        [slider.key]: Number(e.target.value) / 100,
                      }))
                    }
                    className="mt-2 w-full"
                    aria-label={slider.label}
                  />
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="mt-6 rounded-lg bg-emerald-700 px-6 py-3 text-lg font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
          >
            {saving ? "Salvando..." : "Salvar calibragem"}
          </button>
          {notice && (
            <p className="mt-3 text-neutral-700 dark:text-neutral-200" role="status">
              {notice}
            </p>
          )}
          <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">
            Ao salvar, os três pesos são ajustados para somar o total fixo. A
            próxima sincronização de sorteios já usa a nova calibragem.
          </p>
        </section>
      )}
    </div>
  );
}
