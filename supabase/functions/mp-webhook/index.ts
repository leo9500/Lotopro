// mp-webhook — Edge Function do LotoPro.
// Recebe notificações do Mercado Pago (webhook / IPN) sobre assinaturas
// Pro e ativa ou cancela o acesso no banco.
//
// POST /functions/v1/mp-webhook
// Corpo (webhook): { "type": "preapproval" | "payment", "data": { "id": "<id>" } }
// IPN (query): ?topic=preapproval&id=<id> ou ?type=payment&data.id=<id>
//
// Segurança: verify_jwt = false no config.toml, mas NADA é confiado na
// notificação em si — cada evento é validado buscando o recurso na API do
// Mercado Pago com o secret MERCADOPAGO_ACCESS_TOKEN (Deno.env).
// A ativação usa o e-mail do pagador: ele precisa ser o mesmo e-mail da
// conta LotoPro, porque o checkout pelo init_point não carrega o id do
// usuário. Idempotente: notificações repetidas do mesmo estado não
// reescrevem a assinatura. Tudo é registrado em sync_logs
// (triggered_by "mp-webhook").
import { CORS_HEADERS, json, jsonError } from "../_shared/auth.ts";
import {
  MP_PLAN_BY_PREAPPROVAL_PLAN_ID,
  computePeriodEnd,
  fetchPayment,
  fetchPreapproval,
  mapPreapprovalStatus,
} from "../_shared/mercadopago.ts";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function serviceRoleClient(): SupabaseClient | null {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return createClient(url, key);
}

async function logWebhook(
  admin: SupabaseClient,
  status: "ok" | "up_to_date" | "error",
  message: string,
): Promise<void> {
  const { error } = await admin.from("sync_logs").insert({
    lottery: null,
    status,
    message: message.slice(0, 500),
    contests_added: 0,
    latest_contest: null,
    triggered_by: "mp-webhook",
    duration_ms: null,
  });
  if (error) console.error("mp-webhook: log falhou:", error.message);
}

/** Encontra o usuário do Supabase pelo e-mail (paginando a lista admin). */
async function findUserIdByEmail(
  admin: SupabaseClient,
  email: string,
): Promise<string | null> {
  const wanted = email.trim().toLowerCase();
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) {
      console.error("mp-webhook: listUsers falhou:", error.message);
      return null;
    }
    const found = data.users.find(
      (u) => u.email?.toLowerCase() === wanted,
    );
    if (found) return found.id;
    if (data.users.length < 1000) return null;
    page++;
  }
}

interface Notification {
  type: string;
  resourceId: string;
}

function parseNotification(req: Request, body: unknown): Notification | null {
  const url = new URL(req.url);
  // IPN via query string: ?topic=preapproval&id=... ou ?type=payment&data.id=...
  const queryType = url.searchParams.get("topic") ??
    url.searchParams.get("type");
  const queryId = url.searchParams.get("id") ??
    url.searchParams.get("data.id");
  if (queryType && queryId) {
    return { type: queryType, resourceId: queryId };
  }
  // Webhook via corpo JSON: { type, data: { id } }
  if (body && typeof body === "object") {
    const b = body as { type?: unknown; data?: { id?: unknown } };
    const type = typeof b.type === "string" ? b.type : null;
    const id = b.data && typeof b.data.id !== "undefined"
      ? String(b.data.id)
      : null;
    if (type && id) return { type, resourceId: id };
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonError("Method not allowed", 405);

  const startedAt = Date.now();
  const admin = serviceRoleClient();
  const mpToken = Deno.env.get("MERCADOPAGO_ACCESS_TOKEN");
  if (!admin || !mpToken) {
    return jsonError(
      "Servidor sem SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou MERCADOPAGO_ACCESS_TOKEN.",
      500,
    );
  }

  const body = await req.json().catch(() => null);
  const notification = parseNotification(req, body);
  if (!notification) {
    await logWebhook(admin, "error", "Notificação sem tipo ou id do recurso.");
    return jsonError("Notificação sem tipo ou id do recurso.", 400);
  }

  const fail = async (message: string, status = 502) => {
    await logWebhook(admin, "error", message);
    return jsonError(message, status);
  };

  // --- Notificação de assinatura (preapproval) ---
  if (notification.type === "preapproval") {
    const preapproval = await fetchPreapproval(notification.resourceId, mpToken);
    if (!preapproval) {
      return fail(
        `Assinatura ${notification.resourceId} não encontrada no Mercado Pago.`,
      );
    }
    const status = mapPreapprovalStatus(preapproval.status);
    if (!status) {
      const message =
        `Assinatura ${preapproval.id} com status "${preapproval.status ?? "?"}: nenhuma ação.`;
      await logWebhook(admin, "up_to_date", message);
      return json({ success: true, message, ignored: true });
    }
    const planSlug = preapproval.preapproval_plan_id
      ? MP_PLAN_BY_PREAPPROVAL_PLAN_ID[preapproval.preapproval_plan_id]
      : undefined;
    if (!planSlug) {
      return fail(
        `Assinatura ${preapproval.id} usa um plano desconhecido (${preapproval.preapproval_plan_id ?? "?"}).`,
        400,
      );
    }
    if (!preapproval.payer_email) {
      return fail(`Assinatura ${preapproval.id} sem e-mail do pagador.`, 400);
    }
    const userId = await findUserIdByEmail(admin, preapproval.payer_email);
    if (!userId) {
      return fail(
        `Nenhuma conta LotoPro com o e-mail do pagador da assinatura ${preapproval.id}.`,
        400,
      );
    }
    const { data: plan } = await admin
      .from("plans")
      .select("id")
      .eq("slug", planSlug)
      .maybeSingle();
    if (!plan) {
      return fail(`Plano "${planSlug}" não existe no banco.`, 500);
    }

    // No cancelamento o fim do período pago é mantido, para o acesso
    // continuar até o fim do período já pago (ver isPro em subscription.ts).
    const periodEnd = computePeriodEnd(preapproval);

    // Idempotência: mesmo estado já registrado, não reescreve.
    const { data: existing } = await admin
      .from("user_subscriptions")
      .select("status, mercadopago_preapproval_id, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();
    if (
      existing &&
      existing.mercadopago_preapproval_id === preapproval.id &&
      existing.status === status &&
      (existing.current_period_end ?? null) === (periodEnd ?? null)
    ) {
      const message =
        `Assinatura ${preapproval.id} já processada (status ${status}).`;
      await logWebhook(admin, "up_to_date", message);
      return json({ success: true, message, already_processed: true });
    }

    const { error } = await admin.from("user_subscriptions").upsert(
      {
        user_id: userId,
        plan_id: plan.id,
        status,
        mercadopago_preapproval_id: preapproval.id,
        current_period_end: periodEnd,
      },
      { onConflict: "user_id" },
    );
    if (error) {
      return fail(`Falha ao salvar assinatura: ${error.message}`, 500);
    }
    const message = status === "active"
      ? `Pro ativado para o usuário ${userId} (plano ${planSlug}, assinatura ${preapproval.id}).`
      : `Assinatura ${preapproval.id} marcada como ${status} para o usuário ${userId}.`;
    await logWebhook(admin, "ok", message);
    return json({
      success: true,
      message,
      user_id: userId,
      plan: planSlug,
      status,
      current_period_end: periodEnd,
      duration_ms: Date.now() - startedAt,
    });
  }

  // --- Notificação de pagamento (payment) ---
  if (notification.type === "payment") {
    const payment = await fetchPayment(notification.resourceId, mpToken);
    if (!payment) {
      return fail(
        `Pagamento ${notification.resourceId} não encontrado no Mercado Pago.`,
      );
    }
    if (payment.status !== "approved") {
      const message =
        `Pagamento ${payment.id} com status "${payment.status ?? "?"}: nenhuma ação.`;
      await logWebhook(admin, "up_to_date", message);
      return json({ success: true, message, ignored: true });
    }
    // Pagamento aprovado: se já existe assinatura desse pagador marcada
    // como pendente, reativa. A ativação principal vem da notificação
    // preapproval; aqui só garantimos que um pagamento aprovado não
    // deixe o Pro suspenso.
    const payerEmail = payment.payer?.email;
    if (!payerEmail) {
      const message = `Pagamento ${payment.id} aprovado, sem e-mail do pagador para vincular.`;
      await logWebhook(admin, "ok", message);
      return json({ success: true, message });
    }
    const userId = await findUserIdByEmail(admin, payerEmail);
    if (!userId) {
      const message =
        `Pagamento ${payment.id} aprovado, mas nenhuma conta LotoPro usa o e-mail do pagador.`;
      await logWebhook(admin, "ok", message);
      return json({ success: true, message });
    }
    const { data: existing } = await admin
      .from("user_subscriptions")
      .select("id, status")
      .eq("user_id", userId)
      .maybeSingle();
    if (existing && existing.status !== "active") {
      const { error } = await admin
        .from("user_subscriptions")
        .update({ status: "active" })
        .eq("id", existing.id);
      if (error) return fail(`Falha ao reativar assinatura: ${error.message}`, 500);
    }
    const message = `Pagamento ${payment.id} aprovado (usuário ${userId}).`;
    await logWebhook(admin, "ok", message);
    return json({ success: true, message, duration_ms: Date.now() - startedAt });
  }

  const message = `Tipo de notificação ignorado: "${notification.type}".`;
  await logWebhook(admin, "up_to_date", message);
  return json({ success: true, message, ignored: true });
});
