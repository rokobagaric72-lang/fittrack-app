import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { AppNotification, CustomerReward, LoyaltyCard, Promotion, Reward, Settings } from "@/lib/types";

/**
 * Lädt alle Daten der Kundenkarte über den Benutzer-Client –
 * Row Level Security stellt sicher, dass nur eigene Daten sichtbar sind.
 */
export async function loadCardState(userId: string) {
  const supabase = await createClient();
  const [card, settings, rewards, notifications, promotions] = await Promise.all([
    supabase.from("loyalty_cards").select("*").eq("customer_id", userId).maybeSingle<LoyaltyCard>(),
    supabase.from("settings").select("*").maybeSingle<Settings>(),
    supabase
      .from("customer_rewards")
      .select("*")
      .eq("customer_id", userId)
      .eq("status", "available")
      .order("earned_at", { ascending: true })
      .returns<CustomerReward[]>(),
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .is("read_at", null)
      .order("created_at", { ascending: false })
      .limit(5)
      .returns<AppNotification[]>(),
    supabase.from("promotions").select("*").order("starts_at").returns<Promotion[]>(),
  ]);

  let primaryReward: Reward | null = null;
  if (settings.data?.primary_reward_id) {
    const { data } = await supabase
      .from("rewards")
      .select("*")
      .eq("id", settings.data.primary_reward_id)
      .maybeSingle<Reward>();
    primaryReward = data;
  }

  const now = Date.now();
  const availableRewards = (rewards.data ?? []).filter((r) => !r.expires_at || new Date(r.expires_at).getTime() > now);
  const activePromotions = (promotions.data ?? []).filter(
    (p) => new Date(p.starts_at).getTime() <= now && new Date(p.ends_at).getTime() > now,
  );

  return {
    card: card.data,
    required: primaryReward?.stamps_required ?? 10,
    rewardTitle: primaryReward?.title ?? "Eine Prämie",
    rewards: availableRewards,
    notifications: notifications.data ?? [],
    promotions: activePromotions,
    referral: {
      enabled: settings.data?.referral_enabled ?? false,
      bonus: settings.data?.referral_bonus_stamps ?? 0,
    },
  };
}

export type CardState = Awaited<ReturnType<typeof loadCardState>>;
