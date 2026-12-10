// Hand-written to match supabase/migrations. Once the Supabase project exists you
// can regenerate this with: npx supabase gen types typescript --project-id <id>

export type MissionStatus =
  | 'offered'
  | 'accepted'
  | 'declined'
  | 'submitted'
  | 'completed'
  | 'failed'
  | 'cancelled';
export type RedemptionStatus = 'requested' | 'fulfilled' | 'cancelled';

export type Crew = {
  id: string;
  name: string;
  invite_code: string;
  max_members: number;
  created_at: string;
};

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  crew_id: string | null;
  created_at: string;
};

export type Mission = {
  id: string;
  crew_id: string;
  giver_id: string;
  assignee_id: string;
  title: string;
  description: string | null;
  points: number;
  deadline: string | null;
  status: MissionStatus;
  submit_note: string | null;
  review_note: string | null;
  created_at: string;
  accepted_at: string | null;
  submitted_at: string | null;
  resolved_at: string | null;
};

export type Reward = {
  id: string;
  crew_id: string;
  created_by: string;
  title: string;
  description: string | null;
  cost: number;
  is_active: boolean;
  created_at: string;
};

export type RewardRedemption = {
  id: string;
  crew_id: string;
  reward_id: string;
  redeemed_by: string;
  cost: number;
  status: RedemptionStatus;
  created_at: string;
  resolved_at: string | null;
};

export type PointLedgerEntry = {
  id: string;
  crew_id: string;
  profile_id: string;
  delta: number;
  reason: 'mission_completed' | 'reward_redeemed' | 'reward_refunded' | 'adjustment';
  mission_id: string | null;
  redemption_id: string | null;
  created_at: string;
};

export type ProfileStats = {
  profile_id: string;
  crew_id: string | null;
  balance: number;
  lifetime_earned: number;
  missions_completed: number;
};

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      crews: Table<Crew, never, never>;
      profiles: Table<Profile, never, Pick<Partial<Profile>, 'display_name' | 'avatar_url'>>;
      missions: Table<Mission, never, never>;
      rewards: Table<
        Reward,
        Pick<Reward, 'crew_id' | 'created_by' | 'title' | 'cost'> & Partial<Pick<Reward, 'description'>>,
        Partial<Pick<Reward, 'title' | 'description' | 'cost' | 'is_active'>>
      >;
      reward_redemptions: Table<RewardRedemption, never, never>;
      point_ledger: Table<PointLedgerEntry, never, never>;
    };
    Views: {
      profile_stats: { Row: ProfileStats; Relationships: [] };
    };
    Functions: {
      my_crew_id: { Args: Record<string, never>; Returns: string | null };
      create_crew: { Args: { crew_name: string }; Returns: Crew };
      join_crew: { Args: { code: string }; Returns: Crew };
      create_mission: {
        Args: {
          p_assignee_id: string;
          p_title: string;
          p_description: string | null;
          p_points: number;
          p_deadline?: string | null;
        };
        Returns: Mission;
      };
      respond_to_mission: { Args: { p_mission_id: string; p_accept: boolean }; Returns: Mission };
      submit_mission: { Args: { p_mission_id: string; p_note?: string | null }; Returns: Mission };
      review_mission: {
        Args: { p_mission_id: string; p_decision: 'approve' | 'reject' | 'fail'; p_note?: string | null };
        Returns: Mission;
      };
      cancel_mission: { Args: { p_mission_id: string }; Returns: Mission };
      redeem_reward: { Args: { p_reward_id: string }; Returns: RewardRedemption };
      resolve_redemption: { Args: { p_redemption_id: string; p_fulfilled: boolean }; Returns: RewardRedemption };
    };
    Enums: {
      mission_status: MissionStatus;
      redemption_status: RedemptionStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
