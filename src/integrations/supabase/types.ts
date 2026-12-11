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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      cautions: {
        Row: {
          dossier_id: string
          id: string
          nom: string
          prenom: string
          telephone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dossier_id: string
          id?: string
          nom: string
          prenom: string
          telephone: string
          user_id?: string
        }
        Update: {
          dossier_id?: string
          id?: string
          nom?: string
          prenom?: string
          telephone?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cautions_dossier_id_user_id_fkey"
            columns: ["dossier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "dossiers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      dossiers: {
        Row: {
          created_at: string
          est_reporte: boolean
          id: string
          mois_suivi: string
          montant_demande: number
          montant_valide: number | null
          nom: string
          objet: string
          prenom: string
          quartier_village: string | null
          statut: string
          telephone: string
          urgence_nom: string | null
          urgence_prenom: string | null
          urgence_telephone: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          est_reporte?: boolean
          id?: string
          mois_suivi: string
          montant_demande: number
          montant_valide?: number | null
          nom: string
          objet: string
          prenom: string
          quartier_village?: string | null
          statut?: string
          telephone: string
          urgence_nom?: string | null
          urgence_prenom?: string | null
          urgence_telephone?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          est_reporte?: boolean
          id?: string
          mois_suivi?: string
          montant_demande?: number
          montant_valide?: number | null
          nom?: string
          objet?: string
          prenom?: string
          quartier_village?: string | null
          statut?: string
          telephone?: string
          urgence_nom?: string | null
          urgence_prenom?: string | null
          urgence_telephone?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dossiers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notes_dossiers: {
        Row: {
          audio_base64: string | null
          audio_type: string | null
          auteur: string
          contenu: string
          created_at: string
          dossier_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_base64?: string | null
          audio_type?: string | null
          auteur?: string
          contenu: string
          created_at?: string
          dossier_id: string
          id?: string
          user_id?: string
        }
        Update: {
          audio_base64?: string | null
          audio_type?: string | null
          auteur?: string
          contenu?: string
          created_at?: string
          dossier_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_dossiers_dossier_id_user_id_fkey"
            columns: ["dossier_id", "user_id"]
            isOneToOne: false
            referencedRelation: "dossiers"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      objectifs: {
        Row: {
          mois: string
          montant_objectif: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          mois: string
          montant_objectif: number
          user_id?: string
        }
        Update: {
          mois?: string
          montant_objectif?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "objectifs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      traces_reports: {
        Row: {
          created_at: string
          dossier_id: string
          id: string
          mois_quitte: string
          montant_demande: number
          statut_au_depart: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dossier_id: string
          id?: string
          mois_quitte: string
          montant_demande?: number
          statut_au_depart: string
          user_id?: string
        }
        Update: {
          created_at?: string
          dossier_id?: string
          id?: string
          mois_quitte?: string
          montant_demande?: number
          statut_au_depart?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "traces_reports_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      effacer_donnees: { Args: Record<PropertyKey, never>; Returns: undefined }
      enregistrer_dossier_contacts: {
        Args: { p_cautions: Json; p_dossier: Json; p_id?: string }
        Returns: string
      }
      reporter_dossier: { Args: { p_id: string }; Returns: undefined }
      restaurer_donnees: {
        Args: { p_dossiers: Json; p_objectifs: Json; p_traces: Json }
        Returns: undefined
      }
      restaurer_donnees_avec_notes: {
        Args: {
          p_dossiers: Json
          p_notes: Json
          p_objectifs: Json
          p_traces: Json
        }
        Returns: undefined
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
    Enums: {},
  },
} as const
