// LotoPro — Cliente Supabase (frontend).
// Retorna null quando as variáveis de ambiente não estão configuradas, para
// que a interface mostre o estado honesto "sem conexão" em vez de inventar
// dados ou quebrar. O frontend deve sempre verificar `isSupabaseConfigured()`.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export const supabase: SupabaseClient<Database> | null =
  supabaseUrl && supabaseAnonKey
    ? createClient<Database>(supabaseUrl, supabaseAnonKey)
    : null;

/** Cliente garantido ou erro claro (use só em telas que exigem Supabase). */
export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      "Supabase não configurado: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.local (veja .env.example).",
    );
  }
  return supabase;
}
