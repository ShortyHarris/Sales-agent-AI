// Transcribed from Supabase's type generator output for project utwxoyuqlsjaocuakyme
// (tables, plus the one RPC the dashboard calls). Regenerate with:
// supabase gen types typescript --project-id utwxoyuqlsjaocuakyme > src/types/db.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      account_members: {
        Row: {
          account_id: string
          created_at: string
          role: string
          user_id: string
        }
        Insert: {
          account_id: string
          created_at?: string
          role?: string
          user_id: string
        }
        Update: {
          account_id?: string
          created_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_members_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          allowed_domains: string[]
          booking_link: string | null
          business_phone: string | null
          business_whatsapp: string | null
          contact_channel: string
          created_at: string
          id: string
          monthly_spend_cap_usd: number
          name: string
          paused: boolean
          plan: string
          pricing_url: string | null
          sales_goal: string
          shorty_harris_account_ref: string | null
          signup_link: string | null
          stripe_account_id: string | null
          website_url: string | null
          widget_color: string
          widget_hide_paths: string[]
          widget_key: string
          widget_logo_url: string | null
          widget_show_paths: string[]
        }
        Insert: {
          allowed_domains?: string[]
          booking_link?: string | null
          business_phone?: string | null
          business_whatsapp?: string | null
          contact_channel?: string
          created_at?: string
          id?: string
          monthly_spend_cap_usd?: number
          name: string
          paused?: boolean
          plan?: string
          pricing_url?: string | null
          sales_goal?: string
          shorty_harris_account_ref?: string | null
          signup_link?: string | null
          stripe_account_id?: string | null
          website_url?: string | null
          widget_color?: string
          widget_hide_paths?: string[]
          widget_key?: string
          widget_logo_url?: string | null
          widget_show_paths?: string[]
        }
        Update: {
          allowed_domains?: string[]
          booking_link?: string | null
          business_phone?: string | null
          business_whatsapp?: string | null
          contact_channel?: string
          created_at?: string
          id?: string
          monthly_spend_cap_usd?: number
          name?: string
          paused?: boolean
          plan?: string
          pricing_url?: string | null
          sales_goal?: string
          shorty_harris_account_ref?: string | null
          signup_link?: string | null
          stripe_account_id?: string | null
          website_url?: string | null
          widget_color?: string
          widget_hide_paths?: string[]
          widget_key?: string
          widget_logo_url?: string | null
          widget_show_paths?: string[]
        }
        Relationships: [

        ]
      }
      approvals: {
        Row: {
          account_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          kind: string
          payload: Json
          status: string
          thread_id: string | null
        }
        Insert: {
          account_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          kind: string
          payload?: Json
          status?: string
          thread_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          kind?: string
          payload?: Json
          status?: string
          thread_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approvals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          source_type: string
          content: string | null
          questions: string[]
          storage_path: string | null
          mime: string | null
          byte_size: number | null
          error: string | null
          chunk_count: number
          topics: string[]
          quality: Json
          parent_id: string | null
          linkable: boolean
          crawl_options: Json | null
          refresh_interval: string
          last_synced_at: string | null
          content_hash: string | null
          created_by: string | null
          updated_at: string
          account_id: string
          created_at: string
          id: string
          product_id: string | null
          source_url: string | null
          status: string
          title: string
          conflicts_checked_at: string | null
        }
        Insert: {
          source_type?: string
          content?: string | null
          questions?: string[]
          storage_path?: string | null
          mime?: string | null
          byte_size?: number | null
          error?: string | null
          chunk_count?: number
          topics?: string[]
          quality?: Json
          parent_id?: string | null
          linkable?: boolean
          crawl_options?: Json | null
          refresh_interval?: string
          last_synced_at?: string | null
          content_hash?: string | null
          created_by?: string | null
          updated_at?: string
          account_id: string
          created_at?: string
          id?: string
          product_id?: string | null
          source_url?: string | null
          status?: string
          title: string
          conflicts_checked_at?: string | null
        }
        Update: {
          source_type?: string
          content?: string | null
          questions?: string[]
          storage_path?: string | null
          mime?: string | null
          byte_size?: number | null
          error?: string | null
          chunk_count?: number
          topics?: string[]
          quality?: Json
          parent_id?: string | null
          linkable?: boolean
          crawl_options?: Json | null
          refresh_interval?: string
          last_synced_at?: string | null
          content_hash?: string | null
          created_by?: string | null
          updated_at?: string
          account_id?: string
          created_at?: string
          id?: string
          product_id?: string | null
          source_url?: string | null
          status?: string
          title?: string
          conflicts_checked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_chunks: {
        Row: {
          chunk_index: number
          account_id: string
          content: string
          created_at: string
          document_id: string
          embedding: string | null
          id: string
          product_id: string | null
        }
        Insert: {
          chunk_index?: number
          account_id: string
          content: string
          created_at?: string
          document_id: string
          embedding?: string | null
          id?: string
          product_id?: string | null
        }
        Update: {
          chunk_index?: number
          account_id?: string
          content?: string
          created_at?: string
          document_id?: string
          embedding?: string | null
          id?: string
          product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_chunks_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_chunks_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_chunks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_settings: {
        Row: {
          account_id: string
          who_we_serve: string | null
          countries: string | null
          turn_away: string | null
          alert_emails: string[]
          alert_tiers: string[]
          daily_summary: boolean
          updated_at: string
        }
        Insert: {
          account_id: string
          who_we_serve?: string | null
          countries?: string | null
          turn_away?: string | null
          alert_emails?: string[]
          alert_tiers?: string[]
          daily_summary?: boolean
          updated_at?: string
        }
        Update: {
          account_id?: string
          who_we_serve?: string | null
          countries?: string | null
          turn_away?: string | null
          alert_emails?: string[]
          alert_tiers?: string[]
          daily_summary?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_settings_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_segments: {
        Row: {
          id: string
          account_id: string
          name: string
          who: string | null
          good_when: string | null
          not_a_fit_when: string | null
          min_size: number | null
          size_unit: string | null
          route: string
          exceptions: string | null
          questions: string[]
          sort: number
          active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          account_id: string
          name: string
          who?: string | null
          good_when?: string | null
          not_a_fit_when?: string | null
          min_size?: number | null
          size_unit?: string | null
          route?: string
          exceptions?: string | null
          questions?: string[]
          sort?: number
          active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          account_id?: string
          name?: string
          who?: string | null
          good_when?: string | null
          not_a_fit_when?: string | null
          min_size?: number | null
          size_unit?: string | null
          route?: string
          exceptions?: string | null
          questions?: string[]
          sort?: number
          active?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_segments_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      thread_scores: {
        Row: {
          thread_id: string
          account_id: string
          segment_id: string | null
          fit: number
          intent: number
          tier: string
          reason: string | null
          positives: string[]
          negatives: string[]
          route: string | null
          page_url: string | null
          messages_scored: number
          scored_at: string
          owner_label: string | null
          owner_label_at: string | null
          product_ids: string[]
        }
        Insert: {
          thread_id: string
          account_id: string
          segment_id?: string | null
          fit: number
          intent: number
          tier: string
          reason?: string | null
          positives?: string[]
          negatives?: string[]
          route?: string | null
          page_url?: string | null
          messages_scored?: number
          scored_at?: string
          owner_label?: string | null
          owner_label_at?: string | null
          product_ids?: string[]
        }
        Update: {
          thread_id?: string
          account_id?: string
          segment_id?: string | null
          fit?: number
          intent?: number
          tier?: string
          reason?: string | null
          positives?: string[]
          negatives?: string[]
          route?: string | null
          page_url?: string | null
          messages_scored?: number
          scored_at?: string
          owner_label?: string | null
          owner_label_at?: string | null
          product_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "thread_scores_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_scores_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: true
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thread_scores_segment_id_fkey"
            columns: ["segment_id"]
            isOneToOne: false
            referencedRelation: "lead_segments"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_alerts: {
        Row: {
          id: string
          account_id: string
          thread_id: string
          tier: string
          status: string
          seen_at: string | null
          created_at: string
          sent_at: string | null
        }
        Insert: {
          id?: string
          account_id: string
          thread_id: string
          tier: string
          status?: string
          seen_at?: string | null
          created_at?: string
          sent_at?: string | null
        }
        Update: {
          id?: string
          account_id?: string
          thread_id?: string
          tier?: string
          status?: string
          seen_at?: string | null
          created_at?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_alerts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_alerts_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_gaps: {
        Row: {
          times_asked: number
          last_asked_at: string
          status: string
          product_id: string | null
          document_id: string | null
          source: string
          suggested_answer: string | null
          dismiss_reason: string | null
          account_id: string
          created_at: string
          id: string
          page_url: string | null
          question: string
          resolved: boolean
          thread_id: string | null
          conflict_document_id: string | null
          conflict_detail: Json | null
        }
        Insert: {
          times_asked?: number
          last_asked_at?: string
          status?: string
          product_id?: string | null
          document_id?: string | null
          source?: string
          suggested_answer?: string | null
          dismiss_reason?: string | null
          account_id: string
          created_at?: string
          id?: string
          page_url?: string | null
          question: string
          resolved?: boolean
          thread_id?: string | null
          conflict_document_id?: string | null
          conflict_detail?: Json | null
        }
        Update: {
          times_asked?: number
          last_asked_at?: string
          status?: string
          product_id?: string | null
          document_id?: string | null
          source?: string
          suggested_answer?: string | null
          dismiss_reason?: string | null
          account_id?: string
          created_at?: string
          id?: string
          page_url?: string | null
          question?: string
          resolved?: boolean
          thread_id?: string | null
          conflict_document_id?: string | null
          conflict_detail?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_gaps_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_gaps_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_exam_questions: {
        Row: {
          account_id: string
          created_at: string
          id: string
          last_answer: string | null
          last_result: string | null
          last_run_at: string | null
          must_mention: string[]
          product_id: string | null
          question: string
        }
        Insert: {
          account_id: string
          created_at?: string
          id?: string
          last_answer?: string | null
          last_result?: string | null
          last_run_at?: string | null
          must_mention?: string[]
          product_id?: string | null
          question: string
        }
        Update: {
          account_id?: string
          created_at?: string
          id?: string
          last_answer?: string | null
          last_result?: string | null
          last_run_at?: string | null
          must_mention?: string[]
          product_id?: string | null
          question?: string
        }
        Relationships: []
      }
      kb_activity: {
        Row: {
          account_id: string
          created_at: string
          document_id: string | null
          id: string
          kind: string
          message: string
        }
        Insert: {
          account_id: string
          created_at?: string
          document_id?: string | null
          id?: string
          kind: string
          message: string
        }
        Update: {
          account_id?: string
          created_at?: string
          document_id?: string | null
          id?: string
          kind?: string
          message?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          account_id: string
          content: string
          created_at: string
          id: string
          model: string | null
          role: string
          thread_id: string
        }
        Insert: {
          account_id: string
          content: string
          created_at?: string
          id?: string
          model?: string | null
          role: string
          thread_id: string
        }
        Update: {
          account_id?: string
          content?: string
          created_at?: string
          id?: string
          model?: string | null
          role?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      page_nudges: {
        Row: {
          account_id: string
          chips: Json
          created_at: string
          nudge: string
          page_path: string
        }
        Insert: {
          account_id: string
          chips?: Json
          created_at?: string
          nudge: string
          page_path: string
        }
        Update: {
          account_id?: string
          chips?: Json
          created_at?: string
          nudge?: string
          page_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_nudges_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [

        ]
      }
      products: {
        Row: {
          account_id: string
          active: boolean
          audience: string | null
          availability: string
          checkout_url: string | null
          created_at: string
          description: string | null
          faqs: Json
          id: string
          name: string
          next_step: string | null
          playbook: Json
          price_text: string | null
          product_url: string | null
        }
        Insert: {
          account_id: string
          active?: boolean
          audience?: string | null
          availability?: string
          checkout_url?: string | null
          created_at?: string
          description?: string | null
          faqs?: Json
          id?: string
          name: string
          next_step?: string | null
          playbook?: Json
          price_text?: string | null
          product_url?: string | null
        }
        Update: {
          account_id?: string
          active?: boolean
          audience?: string | null
          availability?: string
          checkout_url?: string | null
          created_at?: string
          description?: string | null
          faqs?: Json
          id?: string
          name?: string
          next_step?: string | null
          playbook?: Json
          price_text?: string | null
          product_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      spend_log: {
        Row: {
          account_id: string
          cost_usd: number
          created_at: string
          id: string
          kind: string
          provider: string | null
          thread_id: string | null
          tokens_in: number | null
          tokens_out: number | null
        }
        Insert: {
          account_id: string
          cost_usd?: number
          created_at?: string
          id?: string
          kind: string
          provider?: string | null
          thread_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Update: {
          account_id?: string
          cost_usd?: number
          created_at?: string
          id?: string
          kind?: string
          provider?: string | null
          thread_id?: string | null
          tokens_in?: number | null
          tokens_out?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "spend_log_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spend_log_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      suppression: {
        Row: {
          account_id: string
          created_at: string
          email: string
          id: string
          reason: string
        }
        Insert: {
          account_id: string
          created_at?: string
          email: string
          id?: string
          reason?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          email?: string
          id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppression_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          account_id: string
          channel: string
          contact_consent_at: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          external_id: string | null
          id: string
          preferred_contact: string | null
          status: string
          summary: string | null
          updated_at: string
        }
        Insert: {
          account_id: string
          channel: string
          contact_consent_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          preferred_contact?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          channel?: string
          contact_consent_at?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          external_id?: string | null
          id?: string
          preferred_contact?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "threads_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      create_account: {
        Args: { p_name: string; p_website?: string }
        Returns: {
          allowed_domains: string[]
          booking_link: string | null
          business_phone: string | null
          business_whatsapp: string | null
          contact_channel: string
          created_at: string
          id: string
          monthly_spend_cap_usd: number
          name: string
          paused: boolean
          plan: string
          pricing_url: string | null
          sales_goal: string
          shorty_harris_account_ref: string | null
          signup_link: string | null
          stripe_account_id: string | null
          website_url: string | null
          widget_color: string
          widget_hide_paths: string[]
          widget_key: string
          widget_logo_url: string | null
          widget_show_paths: string[]
        }
        SetofOptions: { from: "*"; to: "accounts"; isOneToOne: true; isSetofReturn: false }
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

type PublicTables = Database["public"]["Tables"]
export type Tables<T extends keyof PublicTables> = PublicTables[T]["Row"]
export type TablesInsert<T extends keyof PublicTables> = PublicTables[T]["Insert"]
export type TablesUpdate<T extends keyof PublicTables> = PublicTables[T]["Update"]
