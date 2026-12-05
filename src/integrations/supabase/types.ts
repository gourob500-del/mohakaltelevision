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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          actor_name: string | null
          created_at: string
          details: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_name?: string | null
          created_at?: string
          details?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string
          actor_name?: string | null
          created_at?: string
          details?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      ads: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          placement: string
          sort_order: number
          starts_at: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          placement?: string
          sort_order?: number
          starts_at?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          placement?: string
          sort_order?: number
          starts_at?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      districts: {
        Row: {
          code: string
          created_at: string
          division_id: string
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          division_id: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          code?: string
          created_at?: string
          division_id?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "districts_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
        ]
      }
      divisions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: []
      }
      epaper_ads: {
        Row: {
          created_at: string
          created_by: string | null
          ends_on: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          organization: string | null
          pages: number[]
          position: string
          size: string
          sort_order: number
          starts_on: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          organization?: string | null
          pages?: number[]
          position?: string
          size?: string
          sort_order?: number
          starts_on?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_on?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          organization?: string | null
          pages?: number[]
          position?: string
          size?: string
          sort_order?: number
          starts_on?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      epaper_cron_key: {
        Row: {
          id: number
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          token?: string
        }
        Update: {
          id?: number
          token?: string
        }
        Relationships: []
      }
      epaper_issues: {
        Row: {
          created_at: string
          generated_at: string
          id: string
          issue_date: string
          news_count: number
          overrides: NonNullable<Json>
          page_count: number
          pages: NonNullable<Json>
          source_date: string
          status: string
          template: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          generated_at?: string
          id?: string
          issue_date: string
          news_count?: number
          overrides?: NonNullable<Json>
          page_count?: number
          pages?: NonNullable<Json>
          source_date: string
          status?: string
          template?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          generated_at?: string
          id?: string
          issue_date?: string
          news_count?: number
          overrides?: NonNullable<Json>
          page_count?: number
          pages?: NonNullable<Json>
          source_date?: string
          status?: string
          template?: NonNullable<Json>
        }
        Relationships: []
      }
      epaper_runs: {
        Row: {
          created_at: string
          id: string
          issue_date: string
          message: string | null
          news_count: number | null
          page_count: number | null
          status: string
          trigger: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          issue_date: string
          message?: string | null
          news_count?: number | null
          page_count?: number | null
          status: string
          trigger: string
        }
        Update: {
          created_at?: string
          id?: string
          issue_date?: string
          message?: string | null
          news_count?: number | null
          page_count?: number | null
          status?: string
          trigger?: string
        }
        Relationships: []
      }
      epaper_settings: {
        Row: {
          automation_enabled: boolean
          id: number
          logo_url: string | null
          page_categories: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          automation_enabled?: boolean
          id?: number
          logo_url?: string | null
          page_categories?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          automation_enabled?: boolean
          id?: number
          logo_url?: string | null
          page_categories?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      epaper_templates: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      facebook_accounts: {
        Row: {
          access_token: string
          connected_by: string
          created_at: string
          facebook_user_id: string
          id: string
          name: string
          token_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          connected_by: string
          created_at?: string
          facebook_user_id: string
          id?: string
          name: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          connected_by?: string
          created_at?: string
          facebook_user_id?: string
          id?: string
          name?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      facebook_oauth_states: {
        Row: {
          admin_user_id: string
          created_at: string
          expires_at: string
          state: string
        }
        ComputedFields: never
        Insert: {
          admin_user_id: string
          created_at?: string
          expires_at: string
          state: string
        }
        Update: {
          admin_user_id?: string
          created_at?: string
          expires_at?: string
          state?: string
        }
        Relationships: []
      }
      facebook_pages: {
        Row: {
          access_token: string
          account_id: string
          auto_enabled: boolean
          category: string | null
          created_at: string
          id: string
          name: string
          page_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          account_id: string
          auto_enabled?: boolean
          category?: string | null
          created_at?: string
          id?: string
          name: string
          page_id: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          account_id?: string
          auto_enabled?: boolean
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          page_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facebook_pages_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "facebook_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      facebook_posts: {
        Row: {
          attempt_count: number
          created_at: string
          error: string | null
          fb_comment_id: string | null
          fb_post_id: string | null
          id: string
          image_path: string | null
          news_id: string
          page_id: string | null
          page_name: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          error?: string | null
          fb_comment_id?: string | null
          fb_post_id?: string | null
          id?: string
          image_path?: string | null
          news_id: string
          page_id?: string | null
          page_name?: string | null
          source?: string
          status: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          error?: string | null
          fb_comment_id?: string | null
          fb_post_id?: string | null
          id?: string
          image_path?: string | null
          news_id?: string
          page_id?: string | null
          page_name?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "facebook_posts_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
        ]
      }
      facebook_settings: {
        Row: {
          access_token: string
          auto_enabled: boolean
          id: number
          page_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          auto_enabled?: boolean
          id?: number
          page_id?: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          auto_enabled?: boolean
          id?: number
          page_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      media: {
        Row: {
          created_at: string
          file_name: string
          id: string
          mime_type: string | null
          path: string
          size_bytes: number | null
          uploaded_by: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          mime_type?: string | null
          path: string
          size_bytes?: number | null
          uploaded_by: string
          url: string
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          mime_type?: string | null
          path?: string
          size_bytes?: number | null
          uploaded_by?: string
          url?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          author_id: string
          caption: string | null
          category_id: string | null
          content: string
          created_at: string
          district_id: string | null
          division_id: string | null
          epaper_exclude: boolean
          featured_image: string | null
          id: string
          images: NonNullable<Json>
          is_breaking: boolean
          is_top: boolean
          location: string | null
          published_at: string | null
          published_by: string | null
          reporter_designation: string | null
          reporter_name: string | null
          review_note: string | null
          slug: string
          source: string | null
          status: Database["public"]["Enums"]["news_status"]
          submitted_at: string | null
          summary: string | null
          title: string
          upazila_id: string | null
          updated_at: string
          video_url: string | null
          views: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          caption?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          district_id?: string | null
          division_id?: string | null
          epaper_exclude?: boolean
          featured_image?: string | null
          id?: string
          images?: NonNullable<Json>
          is_breaking?: boolean
          is_top?: boolean
          location?: string | null
          published_at?: string | null
          published_by?: string | null
          reporter_designation?: string | null
          reporter_name?: string | null
          review_note?: string | null
          slug: string
          source?: string | null
          status?: Database["public"]["Enums"]["news_status"]
          submitted_at?: string | null
          summary?: string | null
          title: string
          upazila_id?: string | null
          updated_at?: string
          video_url?: string | null
          views?: number
        }
        Update: {
          author_id?: string
          caption?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          district_id?: string | null
          division_id?: string | null
          epaper_exclude?: boolean
          featured_image?: string | null
          id?: string
          images?: NonNullable<Json>
          is_breaking?: boolean
          is_top?: boolean
          location?: string | null
          published_at?: string | null
          published_by?: string | null
          reporter_designation?: string | null
          reporter_name?: string | null
          review_note?: string | null
          slug?: string
          source?: string | null
          status?: Database["public"]["Enums"]["news_status"]
          submitted_at?: string | null
          summary?: string | null
          title?: string
          upazila_id?: string | null
          updated_at?: string
          video_url?: string | null
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "news_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_division_id_fkey"
            columns: ["division_id"]
            isOneToOne: false
            referencedRelation: "divisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_upazila_id_fkey"
            columns: ["upazila_id"]
            isOneToOne: false
            referencedRelation: "upazilas"
            referencedColumns: ["id"]
          },
        ]
      }
      news_comments: {
        Row: {
          author_name: string
          body: string
          created_at: string
          id: string
          is_approved: boolean
          news_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_name: string
          body: string
          created_at?: string
          id?: string
          is_approved?: boolean
          news_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          news_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_comments_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
        ]
      }
      news_reports: {
        Row: {
          contact: string | null
          created_at: string
          details: string | null
          id: string
          is_resolved: boolean
          news_id: string
          reason: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact?: string | null
          created_at?: string
          details?: string | null
          id?: string
          is_resolved?: boolean
          news_id: string
          reason: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          details?: string | null
          id?: string
          is_resolved?: boolean
          news_id?: string
          reason?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_reports_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          for_admins: boolean
          id: string
          is_read: boolean
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          for_admins?: boolean
          id?: string
          is_read?: boolean
          title: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          for_admins?: boolean
          id?: string
          is_read?: boolean
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      photo_card_templates: {
        Row: {
          ad_image_url: string | null
          ad_text: string | null
          background_color: string
          background_url: string | null
          created_at: string
          created_by: string | null
          elements: NonNullable<Json>
          height: number
          id: string
          is_active: boolean
          is_builtin: boolean
          name: string
          updated_at: string
          width: number
        }
        ComputedFields: never
        Insert: {
          ad_image_url?: string | null
          ad_text?: string | null
          background_color?: string
          background_url?: string | null
          created_at?: string
          created_by?: string | null
          elements?: NonNullable<Json>
          height?: number
          id?: string
          is_active?: boolean
          is_builtin?: boolean
          name: string
          updated_at?: string
          width?: number
        }
        Update: {
          ad_image_url?: string | null
          ad_text?: string | null
          background_color?: string
          background_url?: string | null
          created_at?: string
          created_by?: string | null
          elements?: NonNullable<Json>
          height?: number
          id?: string
          is_active?: boolean
          is_builtin?: boolean
          name?: string
          updated_at?: string
          width?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          can_publish: boolean
          created_at: string
          designation: string | null
          district_id: string | null
          email: string | null
          full_name: string
          id: string
          joining_date: string
          mobile: string | null
          photo_url: string | null
          representative_id: string | null
          status: Database["public"]["Enums"]["account_status"]
          upazila_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_publish?: boolean
          created_at?: string
          designation?: string | null
          district_id?: string | null
          email?: string | null
          full_name?: string
          id: string
          joining_date?: string
          mobile?: string | null
          photo_url?: string | null
          representative_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          upazila_id?: string | null
          updated_at?: string
        }
        Update: {
          can_publish?: boolean
          created_at?: string
          designation?: string | null
          district_id?: string | null
          email?: string | null
          full_name?: string
          id?: string
          joining_date?: string
          mobile?: string | null
          photo_url?: string | null
          representative_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          upazila_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_upazila_id_fkey"
            columns: ["upazila_id"]
            isOneToOne: false
            referencedRelation: "upazilas"
            referencedColumns: ["id"]
          },
        ]
      }
      upazilas: {
        Row: {
          created_at: string
          district_id: string
          id: string
          is_active: boolean
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district_id: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          district_id?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "upazilas_district_id_fkey"
            columns: ["district_id"]
            isOneToOne: false
            referencedRelation: "districts"
            referencedColumns: ["id"]
          },
        ]
      }
      user_permissions: {
        Row: {
          created_at: string
          id: string
          module: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          module: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          module?: string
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
      website_settings: {
        Row: {
          about_text: string
          contact_email: string | null
          contact_number: string
          editor_name: string
          executive_editor_name: string
          facebook_url: string | null
          favicon_url: string | null
          id: number
          instagram_url: string | null
          logo_url: string | null
          news_editor_name: string
          office_address: string
          publisher_name: string
          site_name: string
          tagline: string
          twitter_url: string | null
          updated_at: string
          watermark_enabled: boolean
          watermark_opacity: number
          watermark_position: string
          website_url: string
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          about_text?: string
          contact_email?: string | null
          contact_number?: string
          editor_name?: string
          executive_editor_name?: string
          facebook_url?: string | null
          favicon_url?: string | null
          id?: number
          instagram_url?: string | null
          logo_url?: string | null
          news_editor_name?: string
          office_address?: string
          publisher_name?: string
          site_name?: string
          tagline?: string
          twitter_url?: string | null
          updated_at?: string
          watermark_enabled?: boolean
          watermark_opacity?: number
          watermark_position?: string
          website_url?: string
          youtube_url?: string | null
        }
        Update: {
          about_text?: string
          contact_email?: string | null
          contact_number?: string
          editor_name?: string
          executive_editor_name?: string
          facebook_url?: string | null
          favicon_url?: string | null
          id?: number
          instagram_url?: string | null
          logo_url?: string | null
          news_editor_name?: string
          office_address?: string
          publisher_name?: string
          site_name?: string
          tagline?: string
          twitter_url?: string | null
          updated_at?: string
          watermark_enabled?: boolean
          watermark_opacity?: number
          watermark_position?: string
          website_url?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_photo_card_template: {
        Args: { _id: string }
        Returns: undefined
      }
      can_publish: { Args: { _user_id: string }; Returns: boolean }
      has_permission: {
        Args: { _module: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_news_views: { Args: { _slug: string }; Returns: undefined }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      next_representative_id: {
        Args: { _district_id: string }
        Returns: string
      }
    }
    Enums: {
      account_status: "PENDING" | "ACTIVE" | "SUSPENDED"
      app_role: "SUPER_ADMIN" | "ADMIN" | "REPRESENTATIVE" | "VISITOR"
      news_status:
        | "DRAFT"
        | "PENDING"
        | "CORRECTION_REQUIRED"
        | "APPROVED"
        | "PUBLISHED"
        | "REJECTED"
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
      account_status: ["PENDING", "ACTIVE", "SUSPENDED"],
      app_role: ["SUPER_ADMIN", "ADMIN", "REPRESENTATIVE", "VISITOR"],
      news_status: [
        "DRAFT",
        "PENDING",
        "CORRECTION_REQUIRED",
        "APPROVED",
        "PUBLISHED",
        "REJECTED",
      ],
    },
  },
} as const
