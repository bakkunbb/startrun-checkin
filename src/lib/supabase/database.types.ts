
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  "public": {
          Tables: {
            "activity_record_files": {
                  Row: {
                    "created_at": string,"idx": number,"record_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"idx": number,"record_id": string,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"idx"?: number,"record_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_record_files_record_id_fkey"
      columns: ["record_id"]
isOneToOne: false
      referencedRelation: "activity_records"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_records": {
                  Row: {
                    "avg_hr": number | null,"created_at": string,"distance_m": number | null,"duration_s": number | null,"id": string,"member_id": string,"raw": Json | null,"session_id": string,"source": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avg_hr"?: number | null,"created_at"?: string,"distance_m"?: number | null,"duration_s"?: number | null,"id"?: string,"member_id": string,"raw"?: Json | null,"session_id": string,"source": string,"updated_at"?: string
                  }
                  Update: {
                    "avg_hr"?: number | null,"created_at"?: string,"distance_m"?: number | null,"duration_s"?: number | null,"id"?: string,"member_id"?: string,"raw"?: Json | null,"session_id"?: string,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_records_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_records_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_records_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"attendances": {
                  Row: {
                    "checked_in_at": string,"member_id": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checked_in_at"?: string,"member_id": string,"session_id": string
                  }
                  Update: {
                    "checked_in_at"?: string,"member_id"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendances_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendances_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendances_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"dues_payments": {
                  Row: {
                    "id": string,"member_id": string,"note": string | null,"quarter": string,"requested_at": string,"reviewed_at": string | null,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"member_id": string,"note"?: string | null,"quarter": string,"requested_at"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "id"?: string,"member_id"?: string,"note"?: string | null,"quarter"?: string,"requested_at"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dues_payments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dues_payments_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"groups": {
                  Row: {
                    "created_at": string,"id": string,"max_10k_s": number | null,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"max_10k_s"?: number | null,"name": string,"sort_order": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"max_10k_s"?: number | null,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"group_id": string | null,"id": string,"must_change_password": boolean,"name": string,"pb_10k_s": number | null,"pb_full_s": number | null,"pb_half_s": number | null,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"group_id"?: string | null,"id": string,"must_change_password"?: boolean,"name": string,"pb_10k_s"?: number | null,"pb_full_s"?: number | null,"pb_half_s"?: number | null,"role"?: string
                  }
                  Update: {
                    "created_at"?: string,"group_id"?: string | null,"id"?: string,"must_change_password"?: boolean,"name"?: string,"pb_10k_s"?: number | null,"pb_full_s"?: number | null,"pb_half_s"?: number | null,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    }
                  ]
                },"rsvps": {
                  Row: {
                    "created_at": string,"member_id": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"member_id": string,"session_id": string
                  }
                  Update: {
                    "created_at"?: string,"member_id"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rsvps_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rsvps_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rsvps_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_checkin_tokens": {
                  Row: {
                    "created_at": string,"session_id": string,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"session_id": string,"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"session_id"?: string,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_checkin_tokens_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_checkin_tokens_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_details": {
                  Row: {
                    "details": string,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "details": string,"session_id": string
                  }
                  Update: {
                    "details"?: string,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_details_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_details_session_id_fkey"
      columns: ["session_id"]
isOneToOne: true
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"session_group_values": {
                  Row: {
                    "group_id": string,"session_id": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": string,"session_id": string,"value": string
                  }
                  Update: {
                    "group_id"?: string,"session_id"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "session_group_values_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "groups"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_group_values_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "session_slots"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "session_group_values_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "training_sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"training_categories": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"id": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name": string,"sort_order": number
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"training_sessions": {
                  Row: {
                    "cancelled_at": string | null,"category_id": string,"created_at": string,"created_by": string,"id": string,"location": string,"starts_at": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"category_id": string,"created_at"?: string,"created_by": string,"id"?: string,"location": string,"starts_at": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"category_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"location"?: string,"starts_at"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_sessions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "training_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "training_sessions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "rsvp_people": {
                  Row: {
                    "group_id": string | null,"member_id": string | null,"name": string | null,"session_id": string | null,"starts_at": string | null
                  }
                  ComputedFields: never
                  Relationships: []
                },"session_slots": {
                  Row: {
                    "cancelled": boolean | null,"id": string,"location": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                           "cancelled"?: never,"id"?: string | null,"location"?: never,"starts_at"?: string | null
                         }
                        Update: {
                           "cancelled"?: never,"id"?: string | null,"location"?: never,"starts_at"?: string | null
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "can_request_quarter":
{ Args: { "p_quarter": string }; Returns: boolean
                           },
"can_write_record":
{ Args: { "p_member_id": string,"p_session_id": string }; Returns: boolean
                           },
"check_in":
{ Args: { "p_session_id": string,"p_token": string }; Returns: {
              "checked_in_at": string,
"member_id": string,
"session_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "attendances"
        isOneToOne: true
        isSetofReturn: false
      } },
"current_quarter":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"group_for_10k":
{ Args: { "p_10k_s": number }; Returns: string
                           },
"has_attended":
{ Args: { "p_session_id": string }; Returns: boolean
                           },
"is_active_member":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_rsvp_open":
{ Args: { "p_session_id": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"meta_int":
{ Args: { "p_key": string,"p_meta": Json }; Returns: number
                           },
"my_group_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"owns_record":
{ Args: { "p_record_id": string,"p_write": boolean }; Returns: boolean
                           },
"quarter_of":
{ Args: { "p_at": string }; Returns: string
                           },
"quarter_start":
{ Args: { "p_quarter": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
