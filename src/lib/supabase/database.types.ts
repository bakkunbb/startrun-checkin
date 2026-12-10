export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      activities: {
        Row: {
          avg_hr: number | null;
          calories: number | null;
          distance_m: number;
          duration_s: number;
          external_id: string | null;
          id: string;
          member_id: string;
          note: string | null;
          source: string;
          split_unit_m: number | null;
          started_at: string;
          synced_at: string;
        };
        ComputedFields: never;
        Insert: {
          avg_hr?: number | null;
          calories?: number | null;
          distance_m: number;
          duration_s: number;
          external_id?: string | null;
          id: string;
          member_id: string;
          note?: string | null;
          source: string;
          split_unit_m?: number | null;
          started_at: string;
          synced_at?: string;
        };
        Update: {
          avg_hr?: number | null;
          calories?: number | null;
          distance_m?: number;
          duration_s?: number;
          external_id?: string | null;
          id?: string;
          member_id?: string;
          note?: string | null;
          source?: string;
          split_unit_m?: number | null;
          started_at?: string;
          synced_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activities_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_segments: {
        Row: {
          activity_id: string;
          distance_m: number;
          duration_s: number;
          hr: number | null;
          idx: number;
          kind: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id: string;
          distance_m: number;
          duration_s: number;
          hr?: number | null;
          idx: number;
          kind: string;
        };
        Update: {
          activity_id?: string;
          distance_m?: number;
          duration_s?: number;
          hr?: number | null;
          idx?: number;
          kind?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_segments_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
        ];
      };
      attendances: {
        Row: {
          checked_in_at: string;
          id: string;
          member_id: string;
          session_id: string;
        };
        ComputedFields: never;
        Insert: {
          checked_in_at?: string;
          id?: string;
          member_id: string;
          session_id: string;
        };
        Update: {
          checked_in_at?: string;
          id?: string;
          member_id?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendances_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendances_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "training_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      dues_payments: {
        Row: {
          confirmed_at: string;
          confirmed_by: string;
          id: string;
          member_id: string;
          note: string | null;
          quarter: string;
        };
        ComputedFields: never;
        Insert: {
          confirmed_at?: string;
          confirmed_by: string;
          id?: string;
          member_id: string;
          note?: string | null;
          quarter: string;
        };
        Update: {
          confirmed_at?: string;
          confirmed_by?: string;
          id?: string;
          member_id?: string;
          note?: string | null;
          quarter?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dues_payments_confirmed_by_fkey";
            columns: ["confirmed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "dues_payments_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      groups: {
        Row: {
          created_at: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          grade: string;
          group_id: string | null;
          id: string;
          name: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          grade?: string;
          group_id?: string | null;
          id: string;
          name: string;
          role?: string;
        };
        Update: {
          created_at?: string;
          grade?: string;
          group_id?: string | null;
          id?: string;
          name?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
        ];
      };
      rsvps: {
        Row: {
          created_at: string;
          id: string;
          member_id: string;
          session_id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          member_id: string;
          session_id: string;
          status: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          member_id?: string;
          session_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rsvps_member_id_fkey";
            columns: ["member_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "rsvps_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "training_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      session_checkin_tokens: {
        Row: {
          created_at: string;
          session_id: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          session_id: string;
          token?: string;
        };
        Update: {
          created_at?: string;
          session_id?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_checkin_tokens_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: true;
            referencedRelation: "training_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      session_group_plans: {
        Row: {
          group_id: string;
          id: string;
          plan: string;
          session_id: string;
        };
        ComputedFields: never;
        Insert: {
          group_id: string;
          id?: string;
          plan: string;
          session_id: string;
        };
        Update: {
          group_id?: string;
          id?: string;
          plan?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "session_group_plans_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "groups";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "session_group_plans_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "training_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      training_sessions: {
        Row: {
          created_at: string;
          created_by: string;
          ends_at: string | null;
          id: string;
          location: string;
          starts_at: string;
          title: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          ends_at?: string | null;
          id?: string;
          location: string;
          starts_at: string;
          title?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          ends_at?: string | null;
          id?: string;
          location?: string;
          starts_at?: string;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "training_sessions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_in: {
        Args: { p_session_id: string; p_token: string };
        Returns: {
          checked_in_at: string;
          id: string;
          member_id: string;
          session_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "attendances";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      is_active_member: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
