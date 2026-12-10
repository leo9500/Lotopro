// LotoPro — Tipos do banco (gerados à mão, espelho do schema em
// supabase/migrations/001_init.sql). Se o schema mudar, atualize aqui e no
// CONTRACT.md. Não há dados inventados: os tipos descrevem só o que existe.
// Cada tabela carrega `Relationships: []`: sem ele, o tipo não estende
// GenericSchema e o cliente tipado devolve `never` em todas as consultas.

export type LotterySlug =
  | "lotofacil"
  | "mega_sena"
  | "mais_milionaria"
  | "quina"
  | "lotomania"
  | "dupla_sena"
  | "dia_de_sorte"
  | "timemania";

export type PlanInterval = "free" | "monthly" | "yearly";
export type SubscriptionStatus = "active" | "past_due" | "cancelled" | "expired";
export type SyncStatus = "ok" | "up_to_date" | "error";

export interface Database {
  public: {
    Tables: {
      draws: {
        Row: {
          id: string;
          lottery: LotterySlug;
          contest_number: number;
          numbers: number[];
          draw_date: string | null;
          extra: DrawExtra | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lottery: LotterySlug;
          contest_number: number;
          numbers: number[];
          draw_date?: string | null;
          extra?: DrawExtra | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lottery?: LotterySlug;
          contest_number?: number;
          numbers?: number[];
          draw_date?: string | null;
          extra?: DrawExtra | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      prizes: {
        Row: {
          id: string;
          draw_id: string;
          tier: number;
          hits: number | null;
          winners: number;
          prize_value: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          draw_id: string;
          tier: number;
          hits?: number | null;
          winners?: number;
          prize_value?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          draw_id?: string;
          tier?: number;
          hits?: number | null;
          winners?: number;
          prize_value?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
      number_statistics: {
        Row: {
          id: string;
          lottery: LotterySlug;
          number: number;
          matrix: string;
          total_frequency: number;
          current_delay: number;
          last_10_frequency: number;
          last_20_frequency: number;
          last_50_frequency: number;
          score: number;
          status_label: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lottery: LotterySlug;
          number: number;
          matrix?: string;
          total_frequency?: number;
          current_delay?: number;
          last_10_frequency?: number;
          last_20_frequency?: number;
          last_50_frequency?: number;
          score?: number;
          status_label?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lottery?: LotterySlug;
          number?: number;
          matrix?: string;
          total_frequency?: number;
          current_delay?: number;
          last_10_frequency?: number;
          last_20_frequency?: number;
          last_50_frequency?: number;
          score?: number;
          status_label?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      saved_games: {
        Row: {
          id: string;
          user_id: string;
          lottery: LotterySlug;
          numbers: number[];
          extra: DrawExtra | null;
          profile: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lottery: LotterySlug;
          numbers: number[];
          extra?: DrawExtra | null;
          profile?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lottery?: LotterySlug;
          numbers?: number[];
          extra?: DrawExtra | null;
          profile?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          id: string;
          slug: string;
          name: string;
          price_cents: number;
          interval: PlanInterval;
          daily_game_limit: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          price_cents?: number;
          interval?: PlanInterval;
          daily_game_limit: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          price_cents?: number;
          interval?: PlanInterval;
          daily_game_limit?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      user_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string;
          status: SubscriptionStatus;
          mercadopago_preapproval_id: string | null;
          current_period_end: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id: string;
          status?: SubscriptionStatus;
          mercadopago_preapproval_id?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan_id?: string;
          status?: SubscriptionStatus;
          mercadopago_preapproval_id?: string | null;
          current_period_end?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      generation_usage: {
        Row: {
          id: string;
          user_id: string;
          used_date: string;
          games_generated: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          used_date: string;
          games_generated?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          used_date?: string;
          games_generated?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      system_settings: {
        Row: {
          id: number;
          frequency_weight: number;
          delay_weight: number;
          recent_trend_weight: number;
          updated_at: string;
        };
        Insert: {
          id?: number;
          frequency_weight?: number;
          delay_weight?: number;
          recent_trend_weight?: number;
          updated_at?: string;
        };
        Update: {
          id?: number;
          frequency_weight?: number;
          delay_weight?: number;
          recent_trend_weight?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      sync_logs: {
        Row: {
          id: string;
          lottery: LotterySlug | null;
          status: SyncStatus;
          message: string | null;
          contests_added: number;
          latest_contest: number | null;
          triggered_by: string | null;
          duration_ms: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          lottery?: LotterySlug | null;
          status: SyncStatus;
          message?: string | null;
          contests_added?: number;
          latest_contest?: number | null;
          triggered_by?: string | null;
          duration_ms?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          lottery?: LotterySlug | null;
          status?: SyncStatus;
          message?: string | null;
          contests_added?: number;
          latest_contest?: number | null;
          triggered_by?: string | null;
          duration_ms?: number | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}

/**
 * Conteúdo extra de um sorteio (coluna `extra` JSONB de draws e saved_games).
 * Um único campo por loteria; os demais ficam ausentes (nunca null inventado).
 */
export interface DrawExtra {
  /** Trevos sorteados/escolhidos (+Milionária, 2 números de 1 a 6). */
  clovers?: number[];
  /** Dezenas do 2º sorteio (Dupla Sena). */
  second_draw_numbers?: number[];
  /** Mês da Sorte (Dia de Sorte, 1..12). */
  lucky_month?: number;
  /** Time do Coração (Timemania, ID do catálogo 1..80). */
  team_id?: number;
}
