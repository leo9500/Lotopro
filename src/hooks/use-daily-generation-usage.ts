// LotoPro — Uso diário do gerador (use-daily-generation-usage).
// Limite do plano Grátis: 3 jogos por dia.
// Com login, o contador vive na tabela generation_usage. Sem login, conta
// localmente no navegador e trata como Grátis. O Pro não tem limite.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "./use-subscription";

export const FREE_DAILY_LIMIT = 3;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function localKey(): string {
  return `lotopro:usage:${todayKey()}`;
}

function readLocal(): number {
  try {
    return Number(localStorage.getItem(localKey()) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export interface DailyUsage {
  usedToday: number;
  limit: number;
  remaining: number;
  canGenerate: boolean;
  loading: boolean;
  /** Registra jogos gerados (nunca deixa o contador passar do limite). */
  recordGeneration: (count: number) => Promise<void>;
}

export function useDailyGenerationUsage(): DailyUsage {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const [usedToday, setUsedToday] = useState(0);
  const [loading, setLoading] = useState(true);

  const limit = isPro ? Number.POSITIVE_INFINITY : FREE_DAILY_LIMIT;

  useEffect(() => {
    if (!supabase || !user) {
      setUsedToday(readLocal());
      setLoading(false);
      return;
    }
    const client = supabase;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const { data, error } = await client
          .from("generation_usage")
          .select("games_generated")
          .eq("user_id", user.id)
          .eq("used_date", todayKey())
          .maybeSingle();
        if (cancelled) return;
        if (error || !data) setUsedToday(readLocal());
        else setUsedToday(data.games_generated);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setUsedToday(readLocal());
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const recordGeneration = useCallback(
    async (count: number) => {
      const next = Math.min(usedToday + count, FREE_DAILY_LIMIT);
      setUsedToday(next);
      try {
        localStorage.setItem(localKey(), String(next));
      } catch {
        // Sem acesso ao armazenamento: o contador vale só nesta visita.
      }
      if (!supabase || !user) return;
      try {
        const { data } = await supabase
          .from("generation_usage")
          .select("id, games_generated")
          .eq("user_id", user.id)
          .eq("used_date", todayKey())
          .maybeSingle();
        if (data) {
          await supabase
            .from("generation_usage")
            .update({ games_generated: Math.min(data.games_generated + count, FREE_DAILY_LIMIT) })
            .eq("id", data.id);
        } else {
          await supabase.from("generation_usage").insert({
            user_id: user.id,
            used_date: todayKey(),
            games_generated: Math.min(count, FREE_DAILY_LIMIT),
          });
        }
      } catch {
        // O contador local já foi atualizado; o banco tenta de novo amanhã.
      }
    },
    [usedToday, user],
  );

  return {
    usedToday,
    limit,
    remaining: Math.max(0, limit - usedToday),
    canGenerate: usedToday < limit,
    loading,
    recordGeneration,
  };
}
