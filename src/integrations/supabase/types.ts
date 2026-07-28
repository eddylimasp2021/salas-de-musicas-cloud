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
      access_denied_logs: {
        Row: {
          created_at: string
          details: Json
          endpoint: string | null
          id: string
          reason: string
          role: string | null
          room: string | null
          route: string | null
          tenant_id: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json
          endpoint?: string | null
          id?: string
          reason: string
          role?: string | null
          room?: string | null
          route?: string | null
          tenant_id?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json
          endpoint?: string | null
          id?: string
          reason?: string
          role?: string | null
          room?: string | null
          route?: string | null
          tenant_id?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      access_requests: {
        Row: {
          created_at: string
          id: string
          message: string | null
          requested_role: Database["public"]["Enums"]["app_role"]
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          room: string | null
          status: string
          tenant_id: string
          updated_at: string
          user_email: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          room?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          room?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      access_throttle: {
        Row: {
          attempts: number
          blocked_until: string | null
          created_at: string
          endpoint: string
          id: string
          strikes: number
          total_attempts: number
          updated_at: string
          user_id: string
          window_start: string
        }
        Insert: {
          attempts?: number
          blocked_until?: string | null
          created_at?: string
          endpoint: string
          id?: string
          strikes?: number
          total_attempts?: number
          updated_at?: string
          user_id: string
          window_start?: string
        }
        Update: {
          attempts?: number
          blocked_until?: string | null
          created_at?: string
          endpoint?: string
          id?: string
          strikes?: number
          total_attempts?: number
          updated_at?: string
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          created_at: string
          id: string
          name: string
          profile_id: string | null
          status: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          profile_id?: string | null
          status?: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          profile_id?: string | null
          status?: string
          type?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          target_id: string | null
          target_type: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      certificates: {
        Row: {
          course_name: string
          created_at: string
          id: string
          instructor_name: string | null
          issue_date: string
          tenant_id: string
          user_id: string
          verification_code: string
        }
        Insert: {
          course_name: string
          created_at?: string
          id?: string
          instructor_name?: string | null
          issue_date?: string
          tenant_id: string
          user_id: string
          verification_code: string
        }
        Update: {
          course_name?: string
          created_at?: string
          id?: string
          instructor_name?: string | null
          issue_date?: string
          tenant_id?: string
          user_id?: string
          verification_code?: string
        }
        Relationships: []
      }
      course_materials: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          external_url: string | null
          file_url: string | null
          id: string
          position: number
          tenant_id: string
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          file_url?: string | null
          id?: string
          position?: number
          tenant_id: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          external_url?: string | null
          file_url?: string | null
          id?: string
          position?: number
          tenant_id?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_materials_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_published: boolean
          tenant_id: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          tenant_id: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_published?: boolean
          tenant_id?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      email_provider_settings: {
        Row: {
          created_at: string
          from_email: string | null
          from_name: string
          id: string
          notifications_enabled: boolean
          provider: string
          reply_to: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          from_email?: string | null
          from_name?: string
          id?: string
          notifications_enabled?: boolean
          provider?: string
          reply_to?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          from_email?: string | null
          from_name?: string
          id?: string
          notifications_enabled?: boolean
          provider?: string
          reply_to?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      notification_deliveries: {
        Row: {
          attempts: number
          body: string | null
          channel: string
          created_at: string
          error: string | null
          event: string
          html: string | null
          id: string
          last_attempt_at: string | null
          link: string | null
          max_attempts: number
          metadata: Json
          next_attempt_at: string | null
          status: string
          subject: string | null
          to_email: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          body?: string | null
          channel: string
          created_at?: string
          error?: string | null
          event: string
          html?: string | null
          id?: string
          last_attempt_at?: string | null
          link?: string | null
          max_attempts?: number
          metadata?: Json
          next_attempt_at?: string | null
          status?: string
          subject?: string | null
          to_email?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          body?: string | null
          channel?: string
          created_at?: string
          error?: string | null
          event?: string
          html?: string | null
          id?: string
          last_attempt_at?: string | null
          link?: string | null
          max_attempts?: number
          metadata?: Json
          next_attempt_at?: string | null
          status?: string
          subject?: string | null
          to_email?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_prefs: {
        Row: {
          created_at: string
          email_enabled: boolean
          events: Json
          push_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_enabled?: boolean
          events?: Json
          push_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_enabled?: boolean
          events?: Json
          push_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          application_fee_amount: number | null
          created_at: string
          currency: string
          failure_reason: string | null
          id: string
          metadata: Json | null
          payment_method: string
          product_id: string | null
          status: string
          stripe_charge_id: string | null
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          application_fee_amount?: number | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string
          product_id?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          application_fee_amount?: number | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          metadata?: Json | null
          payment_method?: string
          product_id?: string | null
          status?: string
          stripe_charge_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      permission_audit: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          details: Json
          expires_at: string | null
          id: string
          reason: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          room: string | null
          target_email: string | null
          target_user_id: string | null
          tenant_id: string | null
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json
          expires_at?: string | null
          id?: string
          reason?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          room?: string | null
          target_email?: string | null
          target_user_id?: string | null
          tenant_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          details?: Json
          expires_at?: string | null
          id?: string
          reason?: string | null
          role?: Database["public"]["Enums"]["app_role"] | null
          room?: string | null
          target_email?: string | null
          target_user_id?: string | null
          tenant_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          interval: string
          name: string
          price: number
          tenant_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          interval?: string
          name: string
          price?: number
          tenant_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          interval?: string
          name?: string
          price?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      room_access_grants: {
        Row: {
          auto_renew: boolean
          created_at: string
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          id: string
          renew_days: number
          revoked_at: string | null
          revoked_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          room: string
          sla_minutes: number
          status: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_renew?: boolean
          created_at?: string
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          renew_days?: number
          revoked_at?: string | null
          revoked_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          room?: string
          sla_minutes?: number
          status?: string
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_renew?: boolean
          created_at?: string
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          id?: string
          renew_days?: number
          revoked_at?: string | null
          revoked_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          room?: string
          sla_minutes?: number
          status?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          id: string
          product_id: string
          status: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          product_id: string
          status?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          product_id?: string
          status?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_access_policies: {
        Row: {
          auto_renew: boolean
          created_at: string
          default_grant_days: number
          id: string
          level1_attempts: number
          level1_block_minutes: number
          level2_attempts: number
          level2_block_minutes: number
          level3_attempts: number
          level3_block_minutes: number
          level4_attempts: number
          level4_block_minutes: number
          room_type: string
          sla_minutes: number
          tenant_id: string
          updated_at: string
          window_minutes: number
        }
        Insert: {
          auto_renew?: boolean
          created_at?: string
          default_grant_days?: number
          id?: string
          level1_attempts?: number
          level1_block_minutes?: number
          level2_attempts?: number
          level2_block_minutes?: number
          level3_attempts?: number
          level3_block_minutes?: number
          level4_attempts?: number
          level4_block_minutes?: number
          room_type?: string
          sla_minutes?: number
          tenant_id: string
          updated_at?: string
          window_minutes?: number
        }
        Update: {
          auto_renew?: boolean
          created_at?: string
          default_grant_days?: number
          id?: string
          level1_attempts?: number
          level1_block_minutes?: number
          level2_attempts?: number
          level2_block_minutes?: number
          level3_attempts?: number
          level3_block_minutes?: number
          level4_attempts?: number
          level4_block_minutes?: number
          room_type?: string
          sla_minutes?: number
          tenant_id?: string
          updated_at?: string
          window_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "tenant_access_policies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_alert_settings: {
        Row: {
          cooldown_minutes: number
          created_at: string
          default_failure_pct: number
          default_p95_ms: number
          email_enabled: boolean
          evaluation_window_minutes: number
          min_event_count: number
          notify_email: string | null
          notify_webhook_url: string | null
          per_event_thresholds: Json
          tenant_id: string
          updated_at: string
          webhook_enabled: boolean
        }
        Insert: {
          cooldown_minutes?: number
          created_at?: string
          default_failure_pct?: number
          default_p95_ms?: number
          email_enabled?: boolean
          evaluation_window_minutes?: number
          min_event_count?: number
          notify_email?: string | null
          notify_webhook_url?: string | null
          per_event_thresholds?: Json
          tenant_id: string
          updated_at?: string
          webhook_enabled?: boolean
        }
        Update: {
          cooldown_minutes?: number
          created_at?: string
          default_failure_pct?: number
          default_p95_ms?: number
          email_enabled?: boolean
          evaluation_window_minutes?: number
          min_event_count?: number
          notify_email?: string | null
          notify_webhook_url?: string | null
          per_event_thresholds?: Json
          tenant_id?: string
          updated_at?: string
          webhook_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "tenant_alert_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          created_at: string
          id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_stripe_credentials: {
        Row: {
          stripe_secret_key: string | null
          stripe_webhook_secret: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          stripe_secret_key?: string | null
          stripe_webhook_secret?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_stripe_credentials_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          card_enabled: boolean
          created_at: string
          id: string
          name: string
          owner_id: string
          pix_enabled: boolean
          platform_fee_percent: number
          slug: string
          stripe_account_id: string | null
          stripe_charges_enabled: boolean
          stripe_mode: string
          stripe_onboarding_completed: boolean
          stripe_payouts_enabled: boolean
          stripe_publishable_key: string | null
          theme_color: string | null
        }
        Insert: {
          card_enabled?: boolean
          created_at?: string
          id?: string
          name: string
          owner_id: string
          pix_enabled?: boolean
          platform_fee_percent?: number
          slug: string
          stripe_account_id?: string | null
          stripe_charges_enabled?: boolean
          stripe_mode?: string
          stripe_onboarding_completed?: boolean
          stripe_payouts_enabled?: boolean
          stripe_publishable_key?: string | null
          theme_color?: string | null
        }
        Update: {
          card_enabled?: boolean
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          pix_enabled?: boolean
          platform_fee_percent?: number
          slug?: string
          stripe_account_id?: string | null
          stripe_charges_enabled?: boolean
          stripe_mode?: string
          stripe_onboarding_completed?: boolean
          stripe_payouts_enabled?: boolean
          stripe_publishable_key?: string | null
          theme_color?: string | null
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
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
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      video_reviews: {
        Row: {
          comments: Json | null
          created_at: string
          id: string
          status: string | null
          student_id: string | null
          tenant_id: string | null
          title: string
          video_url: string
        }
        Insert: {
          comments?: Json | null
          created_at?: string
          id?: string
          status?: string | null
          student_id?: string | null
          tenant_id?: string | null
          title: string
          video_url: string
        }
        Update: {
          comments?: Json | null
          created_at?: string
          id?: string
          status?: string | null
          student_id?: string | null
          tenant_id?: string | null
          title?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_reviews_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_reviews_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_alert_history: {
        Row: {
          channels: string[]
          details: Json | null
          email_status: string | null
          event_type: string
          id: string
          metric: string
          notified_at: string
          tenant_id: string
          threshold: number
          value: number
          webhook_status: string | null
        }
        Insert: {
          channels?: string[]
          details?: Json | null
          email_status?: string | null
          event_type: string
          id?: string
          metric: string
          notified_at?: string
          tenant_id: string
          threshold: number
          value: number
          webhook_status?: string | null
        }
        Update: {
          channels?: string[]
          details?: Json | null
          email_status?: string | null
          event_type?: string
          id?: string
          metric?: string
          notified_at?: string
          tenant_id?: string
          threshold?: number
          value?: number
          webhook_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "webhook_alert_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_logs: {
        Row: {
          created_at: string
          error_message: string | null
          event_id: string | null
          event_type: string | null
          http_status: number | null
          id: string
          payload: Json | null
          processing_ms: number | null
          signature_valid: boolean
          status: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          processing_ms?: number | null
          signature_valid?: boolean
          status?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_id?: string | null
          event_type?: string | null
          http_status?: number | null
          id?: string
          payload?: Json | null
          processing_ms?: number | null
          signature_valid?: boolean
          status?: string
          tenant_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_access_block: { Args: { _endpoint: string }; Returns: Json }
      clear_access_throttle: { Args: { _endpoint: string }; Returns: undefined }
      ensure_super_admin: { Args: { target_email: string }; Returns: undefined }
      get_tenant_payment_info: {
        Args: { _tenant_id: string }
        Returns: {
          card_enabled: boolean
          id: string
          name: string
          pix_enabled: boolean
          slug: string
          stripe_publishable_key: string
          stripe_ready: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_room_access: {
        Args: { _room: string; _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      is_tenant_member: {
        Args: { _tenant_id: string; _user_id: string }
        Returns: boolean
      }
      log_access_denied: {
        Args: {
          _details?: Json
          _endpoint?: string
          _reason: string
          _role?: string
          _room?: string
          _route?: string
          _tenant_id?: string
        }
        Returns: string
      }
      process_room_grant_lifecycle: { Args: never; Returns: number }
      register_denied_attempt: {
        Args: { _endpoint: string; _window_minutes?: number }
        Returns: Json
      }
      register_denied_attempt_v2: {
        Args: { _endpoint: string; _room_type?: string; _tenant_id?: string }
        Returns: Json
      }
      shares_tenant_with: {
        Args: { _other_user: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "teacher" | "student"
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
    Enums: {
      app_role: ["admin", "teacher", "student"],
    },
  },
} as const
