import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handleRouteError } from "@/lib/http";

export const dynamic = "force-dynamic";

/** DSGVO Art. 15/20: Export aller gespeicherten Daten als JSON. */
export async function GET() {
  try {
    const session = await assertRole(["customer", "staff", "admin"]);
    const supabase = await createClient();
    const [profile, card, transactions, rewards, notifications] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", session.userId).maybeSingle(),
      supabase.from("loyalty_cards").select("short_code, stamps, lifetime_stamps, rewards_earned, rewards_redeemed, last_stamp_at, created_at").eq("customer_id", session.userId).maybeSingle(),
      supabase.from("stamp_transactions").select("id, delta, kind, balance_after, note, created_at").eq("customer_id", session.userId).order("created_at"),
      supabase.from("customer_rewards").select("id, title, description, source, status, earned_at, expires_at, redeemed_at").eq("customer_id", session.userId).order("earned_at"),
      supabase.from("notifications").select("title, body, created_at, read_at").eq("user_id", session.userId).order("created_at"),
    ]);
    const body = JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        controller: "Mokkabaz, Darmstädter Str. 12, 64521 Groß-Gerau",
        profile: profile.data,
        loyalty_card: card.data,
        stamp_history: transactions.data,
        rewards: rewards.data,
        notifications: notifications.data,
      },
      null,
      2,
    );
    return new Response(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="mokkabaz-daten-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
