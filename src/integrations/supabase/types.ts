export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          actie: string
          actor_id: string | null
          actor_type: string
          created_at: string
          id: string
          nieuwe_waarde: Json | null
          oude_waarde: Json | null
          record_id: string | null
          tabel: string
        }
        ComputedFields: never
        Insert: {
          actie: string
          actor_id?: string | null
          actor_type?: string
          created_at?: string
          id?: string
          nieuwe_waarde?: Json | null
          oude_waarde?: Json | null
          record_id?: string | null
          tabel: string
        }
        Update: {
          actie?: string
          actor_id?: string | null
          actor_type?: string
          created_at?: string
          id?: string
          nieuwe_waarde?: Json | null
          oude_waarde?: Json | null
          record_id?: string | null
          tabel?: string
        }
        Relationships: []
      }
      availability: {
        Row: {
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      employees: {
        Row: {
          archived_at: string | null
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          auteur_id: string | null
          auteur_naam: string
          created_at: string
          id: string
          pagina: string
          status: string
          tekst: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auteur_id?: string | null
          auteur_naam?: string
          created_at?: string
          id?: string
          pagina?: string
          status?: string
          tekst: string
          updated_at?: string
        }
        Update: {
          auteur_id?: string | null
          auteur_naam?: string
          created_at?: string
          id?: string
          pagina?: string
          status?: string
          tekst?: string
          updated_at?: string
        }
        Relationships: []
      }
      personal_notes: {
        Row: {
          created_at: string
          datum: string
          id: string
          owner_id: string
          tekst: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          id?: string
          owner_id: string
          tekst?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          datum?: string
          id?: string
          owner_id?: string
          tekst?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_documents: {
        Row: {
          bestandsnaam: string
          created_at: string
          grootte: number | null
          id: string
          mimetype: string | null
          pad: string
          project_id: string
          uploader_id: string | null
        }
        ComputedFields: never
        Insert: {
          bestandsnaam: string
          created_at?: string
          grootte?: number | null
          id?: string
          mimetype?: string | null
          pad: string
          project_id: string
          uploader_id?: string | null
        }
        Update: {
          bestandsnaam?: string
          created_at?: string
          grootte?: number | null
          id?: string
          mimetype?: string | null
          pad?: string
          project_id?: string
          uploader_id?: string | null
        }
        Relationships: []
      }
      project_meta: {
        Row: {
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_taken: {
        Row: {
          created_at: string
          duur: number
          groep: string
          id: string
          percentage: number
          project_id: string
          start: string | null
          taaknaam: string
          type: string
          updated_at: string
          volgnummer: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duur?: number
          groep?: string
          id?: string
          percentage?: number
          project_id: string
          start?: string | null
          taaknaam?: string
          type?: string
          updated_at?: string
          volgnummer?: number
        }
        Update: {
          created_at?: string
          duur?: number
          groep?: string
          id?: string
          percentage?: number
          project_id?: string
          start?: string | null
          taaknaam?: string
          type?: string
          updated_at?: string
          volgnummer?: number
        }
        Relationships: []
      }
      projects: {
        Row: {
          archived_at: string | null
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      rol_rechten: {
        Row: {
          rechten: NonNullable<Json>
          rol: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          rechten?: NonNullable<Json>
          rol: string
          updated_at?: string
        }
        Update: {
          rechten?: NonNullable<Json>
          rol?: string
          updated_at?: string
        }
        Relationships: []
      }
      uren: {
        Row: {
          beoordeeld_door_naam: string | null
          beoordeeld_op: string | null
          created_at: string
          created_by: string | null
          datum: string
          eind_tijd: string
          employee_id: string
          id: string
          opmerking: string
          pauze_min: number
          project_id: string | null
          soort: string
          start_tijd: string
          status: string
          updated_at: string
          uren: number
        }
        ComputedFields: never
        Insert: {
          beoordeeld_door_naam?: string | null
          beoordeeld_op?: string | null
          created_at?: string
          created_by?: string | null
          datum: string
          eind_tijd?: string
          employee_id: string
          id?: string
          opmerking?: string
          pauze_min?: number
          project_id?: string | null
          soort?: string
          start_tijd?: string
          status?: string
          updated_at?: string
          uren?: number
        }
        Update: {
          beoordeeld_door_naam?: string | null
          beoordeeld_op?: string | null
          created_at?: string
          created_by?: string | null
          datum?: string
          eind_tijd?: string
          employee_id?: string
          id?: string
          opmerking?: string
          pauze_min?: number
          project_id?: string | null
          soort?: string
          start_tijd?: string
          status?: string
          updated_at?: string
          uren?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      werk_gereed: {
        Row: {
          created_at: string
          created_by: string | null
          datum: string
          employee_id: string
          foto_pad: string | null
          id: string
          opmerking: string
          project_id: string
          soort: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          datum: string
          employee_id: string
          foto_pad?: string | null
          id?: string
          opmerking?: string
          project_id: string
          soort?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          datum?: string
          employee_id?: string
          foto_pad?: string | null
          id?: string
          opmerking?: string
          project_id?: string
          soort?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
        }[]
      }
      admin_set_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      archive_record: {
        Args: { _archiveren: boolean; _record_id: string; _tabel: string }
        Returns: undefined
      }
      before_user_created_maasmond: { Args: { event: Json }; Returns: Json }
      bootstrap_my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      can_plan: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      heeft_recht: { Args: { _recht: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_projectleider_van: { Args: { _pid: string }; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      lees_geschiedenis: {
        Args: { _limit?: number; _record_id?: string; _voor?: string }
        Returns: {
          actie: string
          created_at: string
          id: string
          nieuwe_waarde: Json
          oude_waarde: Json
          record_id: string
          tabel: string
          wie: string
        }[]
      }
      mag_gereed_foto_zien: { Args: { _pad: string }; Returns: boolean }
      mag_inloggen: { Args: { _email: string }; Returns: boolean }
      mag_werk_zien: { Args: { _pid: string }; Returns: boolean }
      mijn_medewerker_id: { Args: Record<PropertyKey, never>; Returns: string }
      patch_app_settings: {
        Args: { _changes?: Json; _expected_updated_at?: string; _paths?: Json }
        Returns: Json
      }
      rol_voor_email: {
        Args: { _email: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      save_planning_rows: {
        Args: { _actie?: string; _delete_ids?: string[]; _upserts?: Json }
        Returns: Json
      }
      set_project_status: {
        Args: { _project_id: string; _status: string }
        Returns: Json
      }
      write_audit: {
        Args: {
          _actie: string
          _nieuw: Json
          _oud: Json
          _record_id: string
          _tabel: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "beheerder"
        | "planner"
        | "projectleider"
        | "financieel"
        | "medewerker"
        | "vestigingsmanager"
        | "hoofddirectie"
        | "werkvoorbereider"
        | "stoffeerder"
        | "onderaannemer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "beheerder",
        "planner",
        "projectleider",
        "financieel",
        "medewerker",
        "vestigingsmanager",
        "hoofddirectie",
        "werkvoorbereider",
        "stoffeerder",
        "onderaannemer",
      ],
    },
  },
} as const
