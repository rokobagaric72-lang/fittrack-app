import type { Metadata } from "next";
import { Check, CreditCard, ExternalLink } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PLANS, PLAN_IDS, SUBSCRIPTION_STATUS_LABEL, type PlanId } from "@/config/plans";
import { formatDate } from "@/lib/dates";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { stripeStatus } from "@/integrations/stripe/config";
import { openBillingPortalAction, startCheckoutAction } from "@/server/actions/billing";
import { requirePermission } from "@/server/auth/context";
import { monthlyUsage } from "@/server/queries/usage";

export const metadata: Metadata = { title: "Abonnement" };

function Meter({ label, used, limit }: { label: string; used: number; limit: number }) {
  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular text-muted-foreground">{formatNumber(used)} / {formatNumber(limit)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label={label}>
        <div className={cn("h-full rounded-full", pct >= 90 ? "bg-destructive" : pct >= 75 ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function BillingPage({ searchParams }: PageProps<"/abonnement">) {
  const sp = await searchParams;
  const ctx = await requirePermission("billing.manage");
  const [{ data: sub }, usage] = await Promise.all([
    ctx.supabase.from("subscriptions").select("*").eq("workspace_id", ctx.workspace.id).single(),
    monthlyUsage(ctx.supabase, ctx.workspace.id, ctx.workspace.timezone),
  ]);
  const stripe = stripeStatus();
  const stripeReady = stripe.state === "test" || stripe.state === "live";
  const plan = PLANS[(sub?.plan ?? "starter") as PlanId];
  const hasStripeSub = Boolean(sub?.stripe_subscription_id);
  const activeStripe = hasStripeSub && ["active", "trialing", "past_due"].includes(sub?.status ?? "");

  return (
    <div className="space-y-6">
      <PageHeader title="Abonnement" description="Tarif, Zahlungsstatus und Nutzung im laufenden Monat." />

      {sp.status === "erfolg" && (
        <Alert variant="success"><AlertDescription>Vielen Dank! Der Abo-Status wird aktualisiert, sobald Stripe die Zahlung bestätigt (Webhook).</AlertDescription></Alert>
      )}
      {sp.status === "abgebrochen" && <Alert variant="info"><AlertDescription>Der Checkout wurde abgebrochen. Es wurde nichts berechnet.</AlertDescription></Alert>}
      {stripe.state === "test" && (
        <Alert variant="warning"><AlertTitle>Stripe-Testmodus</AlertTitle><AlertDescription>Es werden keine echten Zahlungen ausgeführt. Testkarte: 4242 4242 4242 4242.</AlertDescription></Alert>
      )}
      {stripe.state === "not_configured" && (
        <Alert variant="info"><AlertTitle>Zahlungen nicht verbunden</AlertTitle><AlertDescription>Stripe ist nicht konfiguriert. Die Testphase läuft ohne Zahlungsdaten; ein Tarifabschluss ist erst nach Konfiguration möglich.</AlertDescription></Alert>
      )}
      {stripe.state === "blocked_live" && <Alert variant="destructive"><AlertDescription>{stripe.reason}</AlertDescription></Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CreditCard className="size-4 text-brand-accent" /> Aktueller Tarif</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-2xl font-semibold">{plan.name}</span>
              <Badge variant={sub?.status === "active" ? "success" : sub?.status === "trialing" ? "info" : "warning"}>
                {SUBSCRIPTION_STATUS_LABEL[sub?.status ?? "trialing"] ?? sub?.status}
              </Badge>
              {sub?.livemode === false && hasStripeSub && <Badge variant="warning">Testmodus</Badge>}
            </div>
            {sub?.status === "trialing" && sub.trial_ends_at && <p>Testphase bis {formatDate(sub.trial_ends_at, ctx.workspace.timezone)}.</p>}
            {sub?.current_period_end && <p>Aktueller Zeitraum bis {formatDate(sub.current_period_end, ctx.workspace.timezone)}{sub.cancel_at_period_end ? " – gekündigt zum Periodenende" : ""}.</p>}
            {hasStripeSub && stripeReady && (
              <ActionButton variant="outline" action={openBillingPortalAction}><ExternalLink /> Kundenportal öffnen</ActionButton>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Nutzung in diesem Monat</CardTitle>
            <CardDescription>Gemessen aus echten Anrufen und Leads (ohne Demo-Daten).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Meter label="Anrufe" used={usage.call} limit={plan.limits.callsPerMonth} />
            <Meter label="Leads" used={usage.lead} limit={plan.limits.leadsPerMonth} />
            <p className="text-xs text-muted-foreground">KI-Auswertungen: {formatNumber(usage.ai_extraction)}. Limits dienen der Orientierung und blockieren nicht.</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          const current = sub?.plan === id && activeStripe;
          return (
            <Card key={id} className={cn(p.highlighted && "border-primary ring-1 ring-primary")}>
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>{p.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-3xl font-semibold tabular">{p.priceMonthlyEur} € <span className="text-sm font-normal text-muted-foreground">/ Monat netto</span></p>
                <ul className="space-y-1.5 text-sm">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 text-success" /> {f}</li>)}
                  <li className="text-muted-foreground">{p.limits.callsPerMonth} Anrufe · {p.limits.leadsPerMonth} Leads / Monat</li>
                </ul>
                {current ? (
                  <Badge variant="success">Aktueller Tarif</Badge>
                ) : activeStripe ? (
                  <ActionButton variant="outline" className="w-full" action={openBillingPortalAction} disabled={!stripeReady}>Im Kundenportal wechseln</ActionButton>
                ) : (
                  <ActionButton className="w-full" action={startCheckoutAction.bind(null, { plan: id })} disabled={!stripeReady}>
                    {stripeReady ? `${p.name} abschließen` : "Stripe nicht verbunden"}
                  </ActionButton>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
