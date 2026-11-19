import { SettingsNav } from "@/components/settings/settings-nav";
import { PageHeader } from "@/components/shared/page-header";

export default function SettingsLayout({ children }: LayoutProps<"/einstellungen">) {
  return (
    <div>
      <PageHeader title="Einstellungen" description="Betrieb, Team, Benachrichtigungen, Integrationen und Datenschutz verwalten." />
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <SettingsNav />
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </div>
  );
}
