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
      loyalty_claims: {
        Row: {
          id: string
          user_id: string
          order_date: string
          items: string
          contact: string | null
          status: string
          reply: string | null
          points_awarded: number
          linked_order_id: string | null
          created_at: string
          answered_at: string | null
        }
        Insert: { user_id: string; order_date: string; items: string }
        Update: { status?: string }
        Relationships: []
      }
      checkout_attempts: {
        Row: {
          attempt_key: string
          contacted_at: string | null
          created_at: string | null
          customer_name: string | null
          delivery_address: string | null
          email: string | null
          error_count: number | null
          fulfillment: string | null
          id: string
          item_count: number | null
          items: NonNullable<Json>
          last_error: string | null
          order_ref: string | null
          page_host: string | null
          phone: string | null
          pickup_location: string | null
          required_fulfillment_date: string | null
          stage: string
          subtotal: number | null
          total: number | null
          updated_at: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_key: string
          contacted_at?: string | null
          created_at?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          email?: string | null
          error_count?: number | null
          fulfillment?: string | null
          id?: string
          item_count?: number | null
          items?: NonNullable<Json>
          last_error?: string | null
          order_ref?: string | null
          page_host?: string | null
          phone?: string | null
          pickup_location?: string | null
          required_fulfillment_date?: string | null
          stage: string
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          attempt_key?: string
          contacted_at?: string | null
          created_at?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          email?: string | null
          error_count?: number | null
          fulfillment?: string | null
          id?: string
          item_count?: number | null
          items?: NonNullable<Json>
          last_error?: string | null
          order_ref?: string | null
          page_host?: string | null
          phone?: string | null
          pickup_location?: string | null
          required_fulfillment_date?: string | null
          stage?: string
          subtotal?: number | null
          total?: number | null
          updated_at?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      discount_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          percent: number
          redeemed_at: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          percent?: number
          redeemed_at?: string | null
          source?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          percent?: number
          redeemed_at?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          category: string
          created_at: string
          excluded_ingredients: string | null
          id: string
          item_instructions: string | null
          line_total: number
          order_id: string
          product_id: string
          product_name: string
          protein: string | null
          quantity: number
          seafood: boolean
          size: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          excluded_ingredients?: string | null
          id?: string
          item_instructions?: string | null
          line_total: number
          order_id: string
          product_id: string
          product_name: string
          protein?: string | null
          quantity: number
          seafood?: boolean
          size?: string | null
          unit_price: number
        }
        Update: {
          category?: string
          created_at?: string
          excluded_ingredients?: string | null
          id?: string
          item_instructions?: string | null
          line_total?: number
          order_id?: string
          product_id?: string
          product_name?: string
          protein?: string | null
          quantity?: number
          seafood?: boolean
          size?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          admin_note: string | null
          allergy_info: string | null
          amount_received: number
          completed_at: string | null
          created_at: string
          customer_name: string | null
          delivery_address: string | null
          delivery_fee: number
          delivery_zone: string | null
          discount_amount: number
          discount_code: string | null
          drop_off_instructions: string | null
          email: string | null
          fulfillment: string | null
          fulfillment_window: string | null
          id: string
          idempotency_key: string | null
          items: NonNullable<Json>
          loyalty_points: number
          notes: string | null
          order_ref: string
          payment_method: string | null
          payment_received: boolean
          payment_received_at: string | null
          phone: string | null
          pickup_location: string | null
          recurring_frequency: string
          required_fulfillment_date: string | null
          simple_status: string
          split_for_freshness: boolean
          status: string
          status_updated_at: string
          subtotal: number
          total: number
          used_whatsapp_doublecheck: boolean
          user_id: string | null
          whatsapp_doublecheck_at: string | null
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          allergy_info?: string | null
          amount_received?: number
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_zone?: string | null
          discount_amount?: number
          discount_code?: string | null
          drop_off_instructions?: string | null
          email?: string | null
          fulfillment?: string | null
          fulfillment_window?: string | null
          id?: string
          idempotency_key?: string | null
          items?: NonNullable<Json>
          loyalty_points?: number
          notes?: string | null
          order_ref: string
          payment_method?: string | null
          payment_received?: boolean
          payment_received_at?: string | null
          phone?: string | null
          pickup_location?: string | null
          recurring_frequency?: string
          required_fulfillment_date?: string | null
          simple_status?: string
          split_for_freshness?: boolean
          status?: string
          status_updated_at?: string
          subtotal?: number
          total?: number
          used_whatsapp_doublecheck?: boolean
          user_id?: string | null
          whatsapp_doublecheck_at?: string | null
        }
        Update: {
          admin_note?: string | null
          allergy_info?: string | null
          amount_received?: number
          completed_at?: string | null
          created_at?: string
          customer_name?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_zone?: string | null
          discount_amount?: number
          discount_code?: string | null
          drop_off_instructions?: string | null
          email?: string | null
          fulfillment?: string | null
          fulfillment_window?: string | null
          id?: string
          idempotency_key?: string | null
          items?: NonNullable<Json>
          loyalty_points?: number
          notes?: string | null
          order_ref?: string
          payment_method?: string | null
          payment_received?: boolean
          payment_received_at?: string | null
          phone?: string | null
          pickup_location?: string | null
          recurring_frequency?: string
          required_fulfillment_date?: string | null
          simple_status?: string
          split_for_freshness?: boolean
          status?: string
          status_updated_at?: string
          subtotal?: number
          total?: number
          used_whatsapp_doublecheck?: boolean
          user_id?: string | null
          whatsapp_doublecheck_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          default_address: string | null
          default_delivery_zone: string | null
          default_payment_method: string | null
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          marketing_opt_in: boolean
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_address?: string | null
          default_delivery_zone?: string | null
          default_payment_method?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_address?: string | null
          default_delivery_zone?: string | null
          default_payment_method?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          marketing_opt_in?: boolean
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          rating: number
          status: string
          updated_at: string
          user_id: string | null
          ip_hash: string | null
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          rating: number
          status?: string
          updated_at?: string
          user_id?: string | null
          ip_hash?: string | null
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          rating?: number
          status?: string
          updated_at?: string
          user_id?: string | null
          ip_hash?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: { key: string; value: Json; updated_at: string }
        ComputedFields: never
        Insert: { key: string; value?: Json; updated_at?: string }
        Update: { key?: string; value?: Json; updated_at?: string }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      submit_loyalty_claim: {
        Args: { _order_date: string; _items: string; _contact?: string }
        Returns: string
      }
      loyalty_leaderboard: {
        Args: never
        Returns: { place: number; name: string; points: number }[]
      }
      admin_loyalty_claims: {
        Args: never
        Returns: {
          id: string
          order_date: string
          items: string
          contact: string | null
          status: string
          reply: string | null
          points_awarded: number
          linked_order_id: string | null
          created_at: string
          answered_at: string | null
          customer_name: string | null
          email: string | null
          phone: string | null
        }[]
      }
      admin_answer_loyalty_claim: {
        Args: { _claim_id: string; _status: string; _reply?: string; _order_id?: string; _points?: number }
        Returns: undefined
      }
      submit_review: {
        Args: { _name: string; _rating: number; _body: string; _website?: string }
        Returns: string
      }
      favorite_counts: {
        Args: never
        Returns: { item_id: string; favorites: number }[]
      }
      set_favorite: {
        Args: { _item_id: string; _device_id: string; _on: boolean }
        Returns: number
      }
      top_items_this_week: {
        Args: never
        Returns: { product_id: string; quantity: number }[]
      }
      get_order_status: {
        Args: { _order_ref: string; _phone_last4: string }
        Returns: {
          admin_note: string
          created_at: string
          customer_name: string
          delivery_address: string
          delivery_fee: number
          discount_amount: number
          fulfillment: string
          items: Json
          order_ref: string
          pickup_location: string
          status: string
          status_updated_at: string
          subtotal: number
          total: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mark_order_whatsapp_doublecheck: {
        Args: { _idem: string; _order_ref: string }
        Returns: boolean
      }
      normalize_phone: { Args: { _raw: string }; Returns: string }
      order_exists: { Args: { _idem: string; _ref: string }; Returns: boolean }
      submit_order: {
        Args: { _idem: string; _payload: Json }
        Returns: {
          is_new: boolean
          order_ref: string
        }[]
      }
      upsert_checkout_attempt: {
        Args: { _key: string; _payload: Json }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
