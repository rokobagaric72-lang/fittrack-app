import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth";
import { loadCardState } from "@/lib/data/customer";
import { CardDashboard } from "@/components/customer/card-dashboard";
import { publicEnv } from "@/lib/env";
import { isAppleWalletConfigured } from "@/lib/wallet/apple";

export const metadata: Metadata = { title: "Meine Stempelkarte" };

export default async function CardPage({ searchParams }: PageProps<"/karte">) {
  const session = await requireCustomer();
  const state = await loadCardState(session.userId);
  const { willkommen } = await searchParams;
  return (
    <CardDashboard
      initial={{ ok: true, blocked: session.profile.is_blocked, ...state }}
      name={session.profile.full_name}
      referralCode={session.profile.referral_code}
      siteUrl={publicEnv.siteUrl}
      welcome={willkommen === "1"}
      appleWallet={isAppleWalletConfigured()}
    />
  );
}
