// LotoPro — Plano do usuário (use-subscription).
// Sem tabela, sem linha ou com qualquer erro, trata como Grátis.
// Nunca quebra o app: o plano Pro só vale quando há assinatura ativa real.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

export type PlanSlug = "gratis" | "pro";

export interface SubscriptionInfo {
  plan: PlanSlug;
  isPro: boolean;
  planName: string;
  loading: boolean;
}

const FREE: SubscriptionInfo = {
  plan: "gratis",
  isPro: false,
  planName: "Grátis",
  loading: false,
};

export function useSubscription(): SubscriptionInfo {
  const { user } = useAuth();
  const [info, setInfo] = useState<SubscriptionInfo>({ ...FREE, loading: true });

  useEffect(() => {
    if (!supabase || !user) {
      setInfo({ ...FREE, loading: false });
      return;
    }
    const client = supabase;
    let cancelled = false;
    setInfo((prev) => ({ ...prev, loading: true }));
    (async () => {
      try {
        const { data, error } = await client
          .from("user_subscriptions")
          .select("plan_id, status")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled || error || !data || data.status !== "active") {
          if (!cancelled) setInfo({ ...FREE, loading: false });
          return;
        }
        const { data: plan, error: planError } = await client
          .from("plans")
          .select("slug, name")
          .eq("id", data.plan_id)
          .maybeSingle();
        if (cancelled) return;
        if (planError || !plan || !plan.slug.startsWith("pro")) {
          setInfo({ ...FREE, loading: false });
          return;
        }
        setInfo({ plan: "pro", isPro: true, planName: plan.name, loading: false });
      } catch {
        if (!cancelled) setInfo({ ...FREE, loading: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  return info;
}
