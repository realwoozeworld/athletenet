export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRole = "athlete" | "scout" | "club";
export type ShortlistStage = "watching" | "reviewed" | "invited";
export type ApplicationStatus = "pending" | "invited" | "declined";

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  role: ProfileRole;
  position: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  wingspan_cm: number | null;
  passport: string | null;
  status: string | null;
  team: string | null;
  country: string | null;
  is_verified: boolean;
  ppg: number | null;
  rpg: number | null;
  apg: number | null;
  spg: number | null;
  fg_pct: number | null;
  created_at: string;
};

export type TryoutRow = {
  id: string;
  creator_id: string | null;
  club_name: string;
  league: string;
  location: string;
  position_needed: string;
  passport_req: string;
  deadline: string;
  salary_tier: string;
  created_at: string;
};

export type ShortlistRow = {
  id: string;
  scout_id: string;
  athlete_id: string;
  stage: ShortlistStage;
  private_note: string;
  created_at: string;
};

export type TryoutApplicationRow = {
  id: string;
  tryout_id: string;
  athlete_id: string;
  status: ApplicationStatus;
  created_at: string;
};

type TableDefinition<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDefinition<
        ProfileRow,
        Pick<ProfileRow, "id" | "email" | "full_name"> &
          Partial<Omit<ProfileRow, "id" | "email" | "full_name">>,
        Partial<ProfileRow>
      >;
      posts: TableDefinition<
        {
          id: string;
          author_id: string | null;
          category: string;
          content: string;
          video_url: string | null;
          applauds: number;
          created_at: string;
        },
        {
          id?: string;
          author_id?: string | null;
          category?: string;
          content: string;
          video_url?: string | null;
          applauds?: number;
          created_at?: string;
        },
        Partial<{
          author_id: string | null;
          category: string;
          content: string;
          video_url: string | null;
          applauds: number;
        }>
      >;
      tryouts: TableDefinition<
        TryoutRow,
        Omit<TryoutRow, "id" | "created_at"> &
          Partial<Pick<TryoutRow, "id" | "created_at">>,
        Partial<Omit<TryoutRow, "id" | "created_at">>
      >;
      messages: TableDefinition<
        {
          id: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          attachment_type: string | null;
          is_read: boolean;
          created_at: string;
        },
        {
          id?: string;
          sender_id: string;
          receiver_id: string;
          content: string;
          attachment_type?: string | null;
          is_read?: boolean;
          created_at?: string;
        },
        Partial<{
          sender_id: string;
          receiver_id: string;
          content: string;
          attachment_type: string | null;
          is_read: boolean;
        }>
      >;
      shortlists: TableDefinition<
        ShortlistRow,
        Omit<ShortlistRow, "id" | "created_at"> &
          Partial<Pick<ShortlistRow, "id" | "created_at">>,
        Partial<Omit<ShortlistRow, "id" | "created_at">>
      >;
      tryout_applications: TableDefinition<
        TryoutApplicationRow,
        Omit<TryoutApplicationRow, "id" | "created_at"> &
          Partial<Pick<TryoutApplicationRow, "id" | "created_at">>,
        Partial<Omit<TryoutApplicationRow, "id" | "created_at">>
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
