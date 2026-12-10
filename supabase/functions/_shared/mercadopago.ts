// Mercado Pago — helpers da Edge Function mp-webhook (LotoPro).
// O access token NUNCA está no código: vem de Deno.env
// (secret MERCADOPAGO_ACCESS_TOKEN do Supabase).
// Os IDs abaixo são identificadores públicos dos planos criados na conta
// do Leonardo (ver MERCADOPAGO_PLANS.md na raiz do repo).

/** Plano do Mercado Pago (preapproval_plan_id) -> slug do plano no banco. */
export const MP_PLAN_BY_PREAPPROVAL_PLAN_ID: Record<string, string> = {
  "4bb63b96fd2740d4963ae3d23148bdb8": "pro-mensal",
  "9a79c3daef764dd9972febb326d79268": "pro-anual",
};

const MP_API_BASE = "https://api.mercadopago.com";

export interface MpPreapproval {
  id: string;
  preapproval_plan_id?: string | null;
  payer_email?: string | null;
  status?: string | null;
  date_created?: string | null;
  next_payment_date?: string | null;
  external_reference?: string | null;
  auto_recurring?: {
    frequency?: number | null;
    frequency_type?: string | null;
    transaction_amount?: number | null;
    currency_id?: string | null;
    start_date?: string | null;
    end_date?: string | null;
  } | null;
}

export interface MpPayment {
  id: number;
  status?: string | null;
  status_detail?: string | null;
  payer?: { email?: string | null } | null;
}

async function mpGet<T>(path: string, token: string): Promise<T | null> {
  const res = await fetch(`${MP_API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    console.error(`Mercado Pago GET ${path} falhou: HTTP ${res.status}`);
    return null;
  }
  return (await res.json()) as T;
}

export function fetchPreapproval(
  preapprovalId: string,
  token: string,
): Promise<MpPreapproval | null> {
  return mpGet<MpPreapproval>(`/preapproval/${preapprovalId}`, token);
}

export function fetchPayment(
  paymentId: string,
  token: string,
): Promise<MpPayment | null> {
  return mpGet<MpPayment>(`/v1/payments/${paymentId}`, token);
}

/** Status da assinatura no Mercado Pago -> status em user_subscriptions. */
export function mapPreapprovalStatus(
  status: string | null | undefined,
): "active" | "past_due" | "cancelled" | null {
  switch ((status ?? "").toLowerCase()) {
    case "authorized":
      return "active";
    case "paused":
      return "past_due";
    case "cancelled":
      return "cancelled";
    default:
      // "pending" e outros: assinatura ainda não autorizada; não ativa nada.
      return null;
  }
}

/**
 * Fim do período atual da assinatura.
 * Prefere `next_payment_date` do Mercado Pago; sem ela, soma a recorrência
 * (1 mês no mensal, 12 meses no anual) à data de início da assinatura.
 */
export function computePeriodEnd(preapproval: MpPreapproval): string | null {
  if (preapproval.next_payment_date) {
    return new Date(preapproval.next_payment_date).toISOString();
  }
  const startRaw =
    preapproval.auto_recurring?.start_date ?? preapproval.date_created;
  if (!startRaw) return null;
  const start = new Date(startRaw);
  if (Number.isNaN(start.getTime())) return null;
  const frequency = preapproval.auto_recurring?.frequency ?? 1;
  const frequencyType = preapproval.auto_recurring?.frequency_type ?? "months";
  const end = new Date(start);
  if (frequencyType === "days") {
    end.setUTCDate(end.getUTCDate() + frequency);
  } else {
    // "months" (o plano anual usa frequency 12, frequency_type months).
    end.setUTCMonth(end.getUTCMonth() + frequency);
  }
  return end.toISOString();
}
