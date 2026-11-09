export type AppRole = "customer" | "staff" | "admin";
export type RewardStatus = "available" | "redeemed" | "expired" | "cancelled";
export type RewardSource = "stamps" | "birthday" | "referral" | "welcome" | "manual" | "promotion";
export type StampKind =
  | "scan"
  | "manual_add"
  | "manual_remove"
  | "promotion_bonus"
  | "referral_bonus"
  | "welcome_bonus"
  | "reward_unlocked";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  birthday: string | null;
  referral_code: string;
  referred_by: string | null;
  marketing_consent: boolean;
  push_consent: boolean;
  privacy_accepted_at: string | null;
  is_blocked: boolean;
  blocked_reason: string | null;
  blocked_at: string | null;
  last_visit_at: string | null;
  created_at: string;
}

export interface LoyaltyCard {
  id: string;
  customer_id: string;
  public_id: string;
  short_code: string;
  stamps: number;
  lifetime_stamps: number;
  rewards_earned: number;
  rewards_redeemed: number;
  last_stamp_at: string | null;
  created_at: string;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  stamps_required: number;
  active: boolean;
  created_at: string;
}

export interface CustomerReward {
  id: string;
  customer_id: string;
  reward_id: string | null;
  title: string;
  description: string;
  source: RewardSource;
  status: RewardStatus;
  earned_at: string;
  expires_at: string | null;
  redeemed_at: string | null;
  note: string | null;
}

export interface StampTransaction {
  id: string;
  card_id: string;
  customer_id: string;
  delta: number;
  kind: StampKind;
  balance_after: number;
  actor_id: string | null;
  note: string | null;
  created_at: string;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  bonus_stamps: number;
  starts_at: string;
  ends_at: string;
  weekdays: number[] | null;
  active: boolean;
}

export interface Settings {
  primary_reward_id: string | null;
  scan_cooldown_seconds: number;
  max_stamps_per_scan: number;
  reward_validity_days: number | null;
  welcome_bonus_stamps: number;
  referral_enabled: boolean;
  referral_bonus_stamps: number;
  birthday_enabled: boolean;
  birthday_reward_id: string | null;
}

export interface AppNotification {
  id: string;
  kind: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface AuditEntry {
  id: number;
  actor_id: string | null;
  actor_role: AppRole | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  ip: string | null;
  created_at: string;
}
