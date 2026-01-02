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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      actuators: {
        Row: {
          actuator_id: string
          actuator_name: string
          actuator_type: string | null
          failure_symptoms: string | null
          problem_id: string
          testing_procedure: string | null
        }
        Insert: {
          actuator_id?: string
          actuator_name: string
          actuator_type?: string | null
          failure_symptoms?: string | null
          problem_id: string
          testing_procedure?: string | null
        }
        Update: {
          actuator_id?: string
          actuator_name?: string
          actuator_type?: string | null
          failure_symptoms?: string | null
          problem_id?: string
          testing_procedure?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "actuators_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      cost_estimation: {
        Row: {
          cost_id: string
          currency: string | null
          labor_cost: number | null
          last_updated: string | null
          part_cost_max: number | null
          part_cost_min: number | null
          problem_id: string
          total_cost_estimate: number | null
        }
        Insert: {
          cost_id?: string
          currency?: string | null
          labor_cost?: number | null
          last_updated?: string | null
          part_cost_max?: number | null
          part_cost_min?: number | null
          problem_id: string
          total_cost_estimate?: number | null
        }
        Update: {
          cost_id?: string
          currency?: string | null
          labor_cost?: number | null
          last_updated?: string | null
          part_cost_max?: number | null
          part_cost_min?: number | null
          problem_id?: string
          total_cost_estimate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cost_estimation_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      dtc_codes: {
        Row: {
          dtc_code: string
          dtc_description: string | null
          dtc_id: string
          dtc_type: string | null
          obd_standard: string | null
          problem_id: string
        }
        Insert: {
          dtc_code: string
          dtc_description?: string | null
          dtc_id?: string
          dtc_type?: string | null
          obd_standard?: string | null
          problem_id: string
        }
        Update: {
          dtc_code?: string
          dtc_description?: string | null
          dtc_id?: string
          dtc_type?: string | null
          obd_standard?: string | null
          problem_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dtc_codes_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      labor_rates: {
        Row: {
          hourly_rate: number | null
          labor_hours: number | null
          labor_id: string
          problem_id: string
          region: string | null
          skill_level: string | null
          total_labor_cost: number | null
        }
        Insert: {
          hourly_rate?: number | null
          labor_hours?: number | null
          labor_id?: string
          problem_id: string
          region?: string | null
          skill_level?: string | null
          total_labor_cost?: number | null
        }
        Update: {
          hourly_rate?: number | null
          labor_hours?: number | null
          labor_id?: string
          problem_id?: string
          region?: string | null
          skill_level?: string | null
          total_labor_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "labor_rates_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      parts_factors: {
        Row: {
          component_name: string
          component_type: string | null
          failure_cause: string | null
          part_id: string
          problem_id: string
          replacement_interval: string | null
          wear_indicator: string | null
        }
        Insert: {
          component_name: string
          component_type?: string | null
          failure_cause?: string | null
          part_id?: string
          problem_id: string
          replacement_interval?: string | null
          wear_indicator?: string | null
        }
        Update: {
          component_name?: string
          component_type?: string | null
          failure_cause?: string | null
          part_id?: string
          problem_id?: string
          replacement_interval?: string | null
          wear_indicator?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parts_factors_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      problem_relations: {
        Row: {
          primary_problem_id: string
          related_problem_id: string
          relation_id: string
          relation_type: string
        }
        Insert: {
          primary_problem_id: string
          related_problem_id: string
          relation_id?: string
          relation_type: string
        }
        Update: {
          primary_problem_id?: string
          related_problem_id?: string
          relation_id?: string
          relation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_relations_primary_problem_id_fkey"
            columns: ["primary_problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
          {
            foreignKeyName: "problem_relations_related_problem_id_fkey"
            columns: ["related_problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      problems: {
        Row: {
          created_at: string
          description: string | null
          problem_code: string
          problem_id: string
          problem_name: string
          severity_level: string
          system_category: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          problem_code: string
          problem_id?: string
          problem_name: string
          severity_level: string
          system_category: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          problem_code?: string
          problem_id?: string
          problem_name?: string
          severity_level?: string
          system_category?: string
          updated_at?: string
        }
        Relationships: []
      }
      safety_precautions: {
        Row: {
          emergency_procedure: string | null
          hazard_type: string | null
          ppe_required: string | null
          precaution_type: string | null
          problem_id: string
          safety_description: string
          safety_id: string
          warning_level: string | null
        }
        Insert: {
          emergency_procedure?: string | null
          hazard_type?: string | null
          ppe_required?: string | null
          precaution_type?: string | null
          problem_id: string
          safety_description: string
          safety_id?: string
          warning_level?: string | null
        }
        Update: {
          emergency_procedure?: string | null
          hazard_type?: string | null
          ppe_required?: string | null
          precaution_type?: string | null
          problem_id?: string
          safety_description?: string
          safety_id?: string
          warning_level?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "safety_precautions_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      sensors: {
        Row: {
          failure_mode: string | null
          problem_id: string
          sensor_id: string
          sensor_location: string | null
          sensor_name: string
          testing_method: string | null
        }
        Insert: {
          failure_mode?: string | null
          problem_id: string
          sensor_id?: string
          sensor_location?: string | null
          sensor_name: string
          testing_method?: string | null
        }
        Update: {
          failure_mode?: string | null
          problem_id?: string
          sensor_id?: string
          sensor_location?: string | null
          sensor_name?: string
          testing_method?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sensors_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      solutions: {
        Row: {
          difficulty_level: string | null
          estimated_time: number | null
          problem_id: string
          solution_id: string
          solution_step: string
          special_notes: string | null
          step_order: number
        }
        Insert: {
          difficulty_level?: string | null
          estimated_time?: number | null
          problem_id: string
          solution_id?: string
          solution_step: string
          special_notes?: string | null
          step_order: number
        }
        Update: {
          difficulty_level?: string | null
          estimated_time?: number | null
          problem_id?: string
          solution_id?: string
          solution_step?: string
          special_notes?: string | null
          step_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "solutions_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      symptoms: {
        Row: {
          frequency: string | null
          occurrence_condition: string | null
          problem_id: string
          symptom_description: string
          symptom_id: string
          symptom_type: string | null
        }
        Insert: {
          frequency?: string | null
          occurrence_condition?: string | null
          problem_id: string
          symptom_description: string
          symptom_id?: string
          symptom_type?: string | null
        }
        Update: {
          frequency?: string | null
          occurrence_condition?: string | null
          problem_id?: string
          symptom_description?: string
          symptom_id?: string
          symptom_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "symptoms_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      technical_theory: {
        Row: {
          failure_mechanism: string | null
          preventive_measures: string | null
          problem_id: string
          reference_links: string | null
          system_operation: string | null
          technical_explanation: string | null
          theory_id: string
          theory_title: string
        }
        Insert: {
          failure_mechanism?: string | null
          preventive_measures?: string | null
          problem_id: string
          reference_links?: string | null
          system_operation?: string | null
          technical_explanation?: string | null
          theory_id?: string
          theory_title: string
        }
        Update: {
          failure_mechanism?: string | null
          preventive_measures?: string | null
          problem_id?: string
          reference_links?: string | null
          system_operation?: string | null
          technical_explanation?: string | null
          theory_id?: string
          theory_title?: string
        }
        Relationships: [
          {
            foreignKeyName: "technical_theory_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
      tools: {
        Row: {
          alternative_tool: string | null
          is_mandatory: boolean | null
          solution_id: string
          tool_category: string | null
          tool_id: string
          tool_name: string
          tool_specification: string | null
        }
        Insert: {
          alternative_tool?: string | null
          is_mandatory?: boolean | null
          solution_id: string
          tool_category?: string | null
          tool_id?: string
          tool_name: string
          tool_specification?: string | null
        }
        Update: {
          alternative_tool?: string | null
          is_mandatory?: boolean | null
          solution_id?: string
          tool_category?: string | null
          tool_id?: string
          tool_name?: string
          tool_specification?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tools_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["solution_id"]
          },
        ]
      }
      vehicle_models: {
        Row: {
          engine_type: string | null
          manufacturer: string
          market_region: string | null
          model_id: string
          model_name: string
          problem_id: string
          transmission_type: string | null
          year_range: string | null
        }
        Insert: {
          engine_type?: string | null
          manufacturer: string
          market_region?: string | null
          model_id?: string
          model_name: string
          problem_id: string
          transmission_type?: string | null
          year_range?: string | null
        }
        Update: {
          engine_type?: string | null
          manufacturer?: string
          market_region?: string | null
          model_id?: string
          model_name?: string
          problem_id?: string
          transmission_type?: string | null
          year_range?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_models_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["problem_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
