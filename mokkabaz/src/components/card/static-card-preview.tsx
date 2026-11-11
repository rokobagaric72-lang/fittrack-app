"use client";

import { LoyaltyCard } from "./loyalty-card";

/** Vorschau-Karte für die Landingpage (animiert die ersten Stempel) */
export function StaticCardPreview({ required, reward }: { required: number; reward: string }) {
  const stamps = Math.max(1, Math.min(required - 3, 7));
  return (
    <div className="rotate-[-3deg] transition-transform duration-500 hover:rotate-0">
      <LoyaltyCard name="Ihr Name" stamps={stamps} required={required} rewardTitle={reward} shortCode="MKB · DIGITAL" animateFrom={0} />
    </div>
  );
}
