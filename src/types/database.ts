export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      ad_placements: {
        Row: {
          body: string | null;
          created_at: string;
          ends_at: string;
          headline: string | null;
          id: string;
          image_alt: string;
          image_path: string;
          slot: Database["public"]["Enums"]["ad_slot"];
          sponsor_id: string;
          starts_at: string;
          target_url: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string | null;
          created_at?: string;
          ends_at: string;
          headline?: string | null;
          id?: string;
          image_alt: string;
          image_path: string;
          slot: Database["public"]["Enums"]["ad_slot"];
          sponsor_id: string;
          starts_at: string;
          target_url: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          ends_at?: string;
          headline?: string | null;
          id?: string;
          image_alt?: string;
          image_path?: string;
          slot?: Database["public"]["Enums"]["ad_slot"];
          sponsor_id?: string;
          starts_at?: string;
          target_url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ad_placements_sponsor_id_fkey";
            columns: ["sponsor_id"];
            isOneToOne: false;
            referencedRelation: "sponsors";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          confirm_token: string;
          confirmed_at: string | null;
          created_at: string;
          email: string;
          id: string;
          provider_contact_id: string | null;
          source: string | null;
          status: Database["public"]["Enums"]["subscriber_status"];
          unsubscribed_at: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          confirm_token?: string;
          confirmed_at?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          provider_contact_id?: string | null;
          source?: string | null;
          status?: Database["public"]["Enums"]["subscriber_status"];
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          confirm_token?: string;
          confirmed_at?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          provider_contact_id?: string | null;
          source?: string | null;
          status?: Database["public"]["Enums"]["subscriber_status"];
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      post_attachments: {
        Row: {
          created_at: string;
          description: string | null;
          download_count: number;
          file_name: string;
          id: string;
          mime_type: string | null;
          post_id: string;
          size_bytes: number | null;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          download_count?: number;
          file_name: string;
          id?: string;
          mime_type?: string | null;
          post_id: string;
          size_bytes?: number | null;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          download_count?: number;
          file_name?: string;
          id?: string;
          mime_type?: string | null;
          post_id?: string;
          size_bytes?: number | null;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_attachments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_credits: {
        Row: {
          behance_url: string | null;
          credit_role: string | null;
          id: string;
          instagram_url: string | null;
          name: string;
          portfolio_url: string | null;
          post_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          behance_url?: string | null;
          credit_role?: string | null;
          id?: string;
          instagram_url?: string | null;
          name: string;
          portfolio_url?: string | null;
          post_id: string;
          sort_order?: number;
        };
        Update: {
          behance_url?: string | null;
          credit_role?: string | null;
          id?: string;
          instagram_url?: string | null;
          name?: string;
          portfolio_url?: string | null;
          post_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "post_credits_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_media: {
        Row: {
          alt_text: string;
          blur_data_url: string | null;
          caption: string | null;
          created_at: string;
          credit: string | null;
          dominant_color: string | null;
          height: number | null;
          id: string;
          kind: Database["public"]["Enums"]["media_kind"];
          post_id: string;
          sort_order: number;
          storage_path: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_text: string;
          blur_data_url?: string | null;
          caption?: string | null;
          created_at?: string;
          credit?: string | null;
          dominant_color?: string | null;
          height?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["media_kind"];
          post_id: string;
          sort_order?: number;
          storage_path: string;
          width?: number | null;
        };
        Update: {
          alt_text?: string;
          blur_data_url?: string | null;
          caption?: string | null;
          created_at?: string;
          credit?: string | null;
          dominant_color?: string | null;
          height?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["media_kind"];
          post_id?: string;
          sort_order?: number;
          storage_path?: string;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_software: {
        Row: {
          post_id: string;
          software_id: number;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          software_id: number;
        };
        Update: {
          post_id?: string;
          software_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "post_software_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_software_software_id_fkey";
            columns: ["software_id"];
            isOneToOne: false;
            referencedRelation: "software";
            referencedColumns: ["id"];
          },
        ];
      };
      post_tags: {
        Row: {
          post_id: string;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          tag_id: number;
        };
        Update: {
          post_id?: string;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          body: NonNullable<Json>;
          body_text: string;
          canonical_url: string | null;
          cover_alt: string | null;
          cover_blur: string | null;
          cover_height: number | null;
          cover_path: string | null;
          cover_width: number | null;
          created_at: string;
          dek: string | null;
          featured_rank: number | null;
          id: string;
          is_featured: boolean;
          noindex: boolean;
          og_image_path: string | null;
          published_at: string | null;
          reading_minutes: number;
          search_vector: unknown;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          source_name: string | null;
          source_url: string | null;
          sponsor_id: string | null;
          status: Database["public"]["Enums"]["post_status"];
          submission_id: string | null;
          title: string;
          type: Database["public"]["Enums"]["post_type"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: NonNullable<Json>;
          body_text?: string;
          canonical_url?: string | null;
          cover_alt?: string | null;
          cover_blur?: string | null;
          cover_height?: number | null;
          cover_path?: string | null;
          cover_width?: number | null;
          created_at?: string;
          dek?: string | null;
          featured_rank?: number | null;
          id?: string;
          is_featured?: boolean;
          noindex?: boolean;
          og_image_path?: string | null;
          published_at?: string | null;
          reading_minutes?: number;
          search_vector?: unknown;
          seo_description?: string | null;
          seo_title?: string | null;
          slug: string;
          source_name?: string | null;
          source_url?: string | null;
          sponsor_id?: string | null;
          status?: Database["public"]["Enums"]["post_status"];
          submission_id?: string | null;
          title: string;
          type?: Database["public"]["Enums"]["post_type"];
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          body?: NonNullable<Json>;
          body_text?: string;
          canonical_url?: string | null;
          cover_alt?: string | null;
          cover_blur?: string | null;
          cover_height?: number | null;
          cover_path?: string | null;
          cover_width?: number | null;
          created_at?: string;
          dek?: string | null;
          featured_rank?: number | null;
          id?: string;
          is_featured?: boolean;
          noindex?: boolean;
          og_image_path?: string | null;
          published_at?: string | null;
          reading_minutes?: number;
          search_vector?: unknown;
          seo_description?: string | null;
          seo_title?: string | null;
          slug?: string;
          source_name?: string | null;
          source_url?: string | null;
          sponsor_id?: string | null;
          status?: Database["public"]["Enums"]["post_status"];
          submission_id?: string | null;
          title?: string;
          type?: Database["public"]["Enums"]["post_type"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_sponsor_id_fkey";
            columns: ["sponsor_id"];
            isOneToOne: false;
            referencedRelation: "sponsors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_submission_fk";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          behance_url: string | null;
          bio: string | null;
          created_at: string;
          display_name: string;
          id: string;
          instagram_url: string | null;
          is_staff: boolean | null;
          role: Database["public"]["Enums"]["app_role"] | null;
          updated_at: string;
          username: string;
          website_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          behance_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          instagram_url?: string | null;
          is_staff?: never;
          role?: Database["public"]["Enums"]["app_role"] | null;
          updated_at?: string;
          username: string;
          website_url?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          behance_url?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          instagram_url?: string | null;
          is_staff?: never;
          role?: Database["public"]["Enums"]["app_role"] | null;
          updated_at?: string;
          username?: string;
          website_url?: string | null;
        };
        Relationships: [];
      };
      software: {
        Row: {
          created_at: string;
          id: number;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: never;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      sponsors: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          url: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          url?: string;
        };
        Relationships: [];
      };
      submission_media: {
        Row: {
          alt_text: string;
          created_at: string;
          id: string;
          sort_order: number;
          storage_path: string;
          submission_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          storage_path: string;
          submission_id: string;
        };
        Update: {
          alt_text?: string;
          created_at?: string;
          id?: string;
          sort_order?: number;
          storage_path?: string;
          submission_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submission_media_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          client_hash: string | null;
          contact_email: string;
          contact_name: string;
          created_at: string;
          credits: NonNullable<Json>;
          editor_notes: string | null;
          id: string;
          project_url: string;
          published_post_id: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          rights_confirmed: boolean;
          software_ids: number[];
          status: Database["public"]["Enums"]["submission_status"];
          studio_name: string | null;
          summary: string;
          tag_ids: number[];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          client_hash?: string | null;
          contact_email: string;
          contact_name: string;
          created_at?: string;
          credits?: NonNullable<Json>;
          editor_notes?: string | null;
          id?: string;
          project_url: string;
          published_post_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_confirmed: boolean;
          software_ids?: number[];
          status?: Database["public"]["Enums"]["submission_status"];
          studio_name?: string | null;
          summary: string;
          tag_ids?: number[];
          title: string;
          updated_at?: string;
        };
        Update: {
          client_hash?: string | null;
          contact_email?: string;
          contact_name?: string;
          created_at?: string;
          credits?: NonNullable<Json>;
          editor_notes?: string | null;
          id?: string;
          project_url?: string;
          published_post_id?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          rights_confirmed?: boolean;
          software_ids?: number[];
          status?: Database["public"]["Enums"]["submission_status"];
          studio_name?: string | null;
          summary?: string;
          tag_ids?: number[];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_published_post_id_fkey";
            columns: ["published_post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          created_at: string;
          description: string | null;
          id: number;
          is_collection: boolean;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: never;
          is_collection?: boolean;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: never;
          is_collection?: boolean;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      block_text: { Args: { doc: Json }; Returns: string };
      can_edit_post: { Args: { p_post_id: string }; Returns: boolean };
      current_app_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      has_role: {
        Args: { p_min: Database["public"]["Enums"]["app_role"] };
        Returns: boolean;
      };
      post_is_visible: { Args: { p_post_id: string }; Returns: boolean };
      post_search_vector: {
        Args: {
          p_body_text: string;
          p_dek: string;
          p_post_id: string;
          p_title: string;
        };
        Returns: unknown;
      };
      prefix_tsquery: { Args: { q: string }; Returns: unknown };
      register_download: {
        Args: { p_attachment_id: string };
        Returns: undefined;
      };
      search_posts: {
        Args: {
          p_featured?: boolean;
          p_limit?: number;
          p_offset?: number;
          p_software?: string[];
          p_tag?: string;
          p_type?: Database["public"]["Enums"]["post_type"];
          q?: string;
        };
        Returns: {
          author_id: string;
          cover_alt: string;
          cover_path: string;
          dek: string;
          id: string;
          is_featured: boolean;
          is_sponsored: boolean;
          published_at: string;
          rank: number;
          reading_minutes: number;
          slug: string;
          title: string;
          type: Database["public"]["Enums"]["post_type"];
        }[];
      };
      try_uuid: { Args: { p: string }; Returns: string };
    };
    Enums: {
      ad_slot: "home" | "article";
      app_role: "author" | "editor" | "admin";
      media_kind: "image" | "video";
      post_status: "draft" | "in_review" | "published" | "archived";
      post_type:
        | "project"
        | "case_study"
        | "roundup"
        | "tutorial"
        | "article"
        | "interview";
      submission_status:
        "new" | "in_review" | "accepted" | "declined" | "published";
      subscriber_status: "pending" | "confirmed" | "unsubscribed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      ad_slot: ["home", "article"],
      app_role: ["author", "editor", "admin"],
      media_kind: ["image", "video"],
      post_status: ["draft", "in_review", "published", "archived"],
      post_type: [
        "project",
        "case_study",
        "roundup",
        "tutorial",
        "article",
        "interview",
      ],
      submission_status: [
        "new",
        "in_review",
        "accepted",
        "declined",
        "published",
      ],
      subscriber_status: ["pending", "confirmed", "unsubscribed"],
    },
  },
} as const;
