// Autenticação das Edge Functions do LotoPro (verify_jwt = false no
// config.toml, então a auth é feita aqui dentro).
// Quem pode chamar:
//  - pg_cron / automações: Bearer com a SUPABASE_SERVICE_ROLE_KEY.
//  - Admin humano: JWT de usuário cujo e-mail está em ADMIN_EMAILS
//    (variável de ambiente, lista separada por vírgula).
// Nunca há token ou secret no código: tudo vem de Deno.env.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

export function jsonError(message: string, status = 400): Response {
  return json({ success: false, message }, status);
}

export interface AdminAuth {
  /** Cliente service role (ignora RLS) para as escritas do sync. */
  admin: SupabaseClient;
  triggeredBy: string;
}

function serviceRoleClient(): SupabaseClient | null {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function requireAdmin(req: Request): Promise<AdminAuth | Response> {
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return jsonError("Autorização ausente.", 401);

  const admin = serviceRoleClient();
  if (!admin) {
    return jsonError("Servidor sem SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY.", 500);
  }

  // 1) Service role key (pg_cron e automações internas).
  if (token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
    return { admin, triggeredBy: "cron" };
  }

  // 2) JWT de usuário: precisa estar na lista de admins.
  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await userClient.auth.getUser(token);
  if (error || !data.user?.email) {
    return jsonError("Sessão inválida.", 401);
  }
  const adminEmails = (Deno.env.get("ADMIN_EMAILS") ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!adminEmails.includes(data.user.email.toLowerCase())) {
    return jsonError("Acesso restrito a administradores.", 403);
  }
  return { admin, triggeredBy: `admin:${data.user.email}` };
}

export interface SyncLogInput {
  lottery_type: string;
  status: "ok" | "up_to_date" | "error";
  message: string;
  contests_added: number;
  latest_contest: number | null;
  triggered_by: string;
  duration_ms: number;
}

export async function writeSyncLog(
  admin: SupabaseClient,
  input: SyncLogInput,
): Promise<void> {
  const { error } = await admin.from("sync_logs").insert({
    lottery: input.lottery_type,
    status: input.status,
    message: input.message,
    contests_added: input.contests_added,
    latest_contest: input.latest_contest,
    triggered_by: input.triggered_by,
    duration_ms: input.duration_ms,
  });
  if (error) console.error("writeSyncLog falhou:", error.message);
}
