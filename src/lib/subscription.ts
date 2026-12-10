// LotoPro — Assinatura Pro (Mercado Pago).
// Lê o plano do usuário em user_subscriptions + plans e abre o checkout
// do Mercado Pago no link (init_point) do plano escolhido.
// Os links abaixo são públicos (init_point dos planos criados na conta do
// Leonardo — ver MERCADOPAGO_PLANS.md). Nenhum token ou secret aqui.
import { requireSupabase } from "./supabase";
import type { Database, PlanInterval, SubscriptionStatus } from "./database.types";

export type CheckoutPlan = "monthly" | "yearly";

export interface MercadoPagoPlan {
  slug: string;
  interval: PlanInterval;
  name: string;
  priceLabel: string;
  /** ID do plano no Mercado Pago (preapproval_plan_id). */
  preapprovalPlanId: string;
  /** Link de assinatura do Mercado Pago (init_point). */
  initPoint: string;
}

/** Planos Pro do LotoPro no Mercado Pago (ver MERCADOPAGO_PLANS.md). */
export const MERCADOPAGO_PLANS: Record<CheckoutPlan, MercadoPagoPlan> = {
  monthly: {
    slug: "pro-mensal",
    interval: "monthly",
    name: "Pro mensal",
    priceLabel: "R$ 9,90 por mês",
    preapprovalPlanId: "4bb63b96fd2740d4963ae3d23148bdb8",
    initPoint:
      "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=4bb63b96fd2740d4963ae3d23148bdb8",
  },
  yearly: {
    slug: "pro-anual",
    interval: "yearly",
    name: "Pro anual",
    priceLabel: "R$ 97 por ano",
    preapprovalPlanId: "9a79c3daef764dd9972febb326d79268",
    initPoint:
      "https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=9a79c3daef764dd9972febb326d79268",
  },
};

export interface UserSubscription {
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  planSlug: string | null;
  planName: string | null;
  planInterval: PlanInterval | null;
  mercadopagoPreapprovalId: string | null;
}

type SubscriptionRow = Database["public"]["Tables"]["user_subscriptions"]["Row"] & {
  plan: Database["public"]["Tables"]["plans"]["Row"] | null;
};

/** Assinatura do usuário logado (null quando não há assinatura ou login). */
export async function getUserSubscription(): Promise<UserSubscription | null> {
  const client = requireSupabase();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;
  const { data, error } = await client
    .from("user_subscriptions")
    .select("*, plan:plans(*)")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as SubscriptionRow;
  return {
    status: row.status,
    currentPeriodEnd: row.current_period_end,
    planSlug: row.plan?.slug ?? null,
    planName: row.plan?.name ?? null,
    planInterval: row.plan?.interval ?? null,
    mercadopagoPreapprovalId: row.mercadopago_preapproval_id,
  };
}

/**
 * O usuário tem Pro ativo?
 * - status "active" com período vigente: sim.
 * - status "cancelled" com período pago ainda vigente: sim, até o fim
 *   do período já pago (o webhook mantém current_period_end no cancelamento).
 * - qualquer outro caso: não.
 */
export function isPro(subscription: UserSubscription | null): boolean {
  if (!subscription) return false;
  if (subscription.status !== "active" && subscription.status !== "cancelled") {
    return false;
  }
  if (!subscription.currentPeriodEnd) return subscription.status === "active";
  return new Date(subscription.currentPeriodEnd).getTime() > Date.now();
}

/** Slug do plano do usuário ("gratis" quando não há assinatura Pro). */
export async function getUserPlanSlug(): Promise<string> {
  const subscription = await getUserSubscription();
  if (!subscription || !isPro(subscription)) return "gratis";
  return subscription.planSlug ?? "gratis";
}

/**
 * Abre o checkout do Mercado Pago do plano escolhido em uma nova aba.
 * O pagamento acontece no Mercado Pago; a liberação do Pro é feita pelo
 * webhook (mp-webhook) após a confirmação.
 */
export function startCheckout(plan: CheckoutPlan): void {
  const url = MERCADOPAGO_PLANS[plan].initPoint;
  window.open(url, "_blank", "noopener,noreferrer");
}
