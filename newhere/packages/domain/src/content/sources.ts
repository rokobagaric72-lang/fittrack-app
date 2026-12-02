import type { LocalizedText } from '../types';

export type SourceKind = 'law' | 'federal' | 'state' | 'municipal' | 'university' | 'nonprofit';

export interface OfficialSource {
  id: string;
  name: LocalizedText;
  publisher: string;
  url: string;
  kind: SourceKind;
  /**
   * Date an editor last confirmed the URL and its relevance.
   * `null` means: not yet verified by a human editor (see docs/CONTENT_POLICY.md).
   */
  lastCheckedAt: string | null;
}

const t = (en: string, de: string): LocalizedText => ({ en, de });

/**
 * Official sources. We deliberately link to portal home pages unless a URL scheme is
 * stable and well known (e.g. gesetze-im-internet.de). No guessed deep links.
 */
export const OFFICIAL_SOURCES: readonly OfficialSource[] = [
  {
    id: 'bmg_17',
    name: t('Federal Registration Act, § 17 (BMG)', 'Bundesmeldegesetz, § 17 (BMG)'),
    publisher: 'Bundesministerium der Justiz',
    url: 'https://www.gesetze-im-internet.de/bmg/__17.html',
    kind: 'law',
    lastCheckedAt: null,
  },
  {
    id: 'aufenthg_81',
    name: t('Residence Act, § 81 (AufenthG)', 'Aufenthaltsgesetz, § 81 (AufenthG)'),
    publisher: 'Bundesministerium der Justiz',
    url: 'https://www.gesetze-im-internet.de/aufenthg_2004/__81.html',
    kind: 'law',
    lastCheckedAt: null,
  },
  {
    id: 'auswaertiges_amt',
    name: t('Federal Foreign Office – visa information', 'Auswärtiges Amt – Visainformationen'),
    publisher: 'Auswärtiges Amt',
    url: 'https://www.auswaertiges-amt.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'make_it_in_germany',
    name: t('Make it in Germany – official portal for skilled workers', 'Make it in Germany – Portal der Bundesregierung für Fachkräfte'),
    publisher: 'Bundesregierung',
    url: 'https://www.make-it-in-germany.com',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'bamf',
    name: t('Federal Office for Migration and Refugees (BAMF)', 'Bundesamt für Migration und Flüchtlinge (BAMF)'),
    publisher: 'BAMF',
    url: 'https://www.bamf.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'daad',
    name: t('DAAD – German Academic Exchange Service', 'DAAD – Deutscher Akademischer Austauschdienst'),
    publisher: 'DAAD',
    url: 'https://www.daad.de',
    kind: 'nonprofit',
    lastCheckedAt: null,
  },
  {
    id: 'anerkennung',
    name: t('Recognition in Germany – official portal', 'Anerkennung in Deutschland – Informationsportal'),
    publisher: 'BIBB / BMBF',
    url: 'https://www.anerkennung-in-deutschland.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'arbeitsagentur',
    name: t('Federal Employment Agency (incl. Familienkasse)', 'Bundesagentur für Arbeit (inkl. Familienkasse)'),
    publisher: 'Bundesagentur für Arbeit',
    url: 'https://www.arbeitsagentur.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'verwaltung_bund',
    name: t('Federal administration portal – find services and offices', 'Verwaltungsportal des Bundes – Leistungen und Behörden finden'),
    publisher: 'Bund',
    url: 'https://verwaltung.bund.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'rundfunkbeitrag',
    name: t('Broadcasting fee – ARD ZDF Deutschlandradio Beitragsservice', 'Rundfunkbeitrag – ARD ZDF Deutschlandradio Beitragsservice'),
    publisher: 'Beitragsservice',
    url: 'https://www.rundfunkbeitrag.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'verbraucherzentrale',
    name: t('Consumer advice centres', 'Verbraucherzentralen'),
    publisher: 'Verbraucherzentrale',
    url: 'https://www.verbraucherzentrale.de',
    kind: 'nonprofit',
    lastCheckedAt: null,
  },
  {
    id: 'nr116117',
    name: t('116117 – medical on-call service', '116117 – Ärztlicher Bereitschaftsdienst'),
    publisher: 'Kassenärztliche Bundesvereinigung',
    url: 'https://www.116117.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'bzst',
    name: t('Federal Central Tax Office – tax ID', 'Bundeszentralamt für Steuern – Steuer-ID'),
    publisher: 'BZSt',
    url: 'https://www.bzst.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'studierendenwerke',
    name: t('Deutsches Studierendenwerk', 'Deutsches Studierendenwerk'),
    publisher: 'DSW',
    url: 'https://www.studierendenwerke.de',
    kind: 'nonprofit',
    lastCheckedAt: null,
  },
  {
    id: 'bmg_health',
    name: t('Federal Ministry of Health', 'Bundesministerium für Gesundheit'),
    publisher: 'BMG',
    url: 'https://www.bundesgesundheitsministerium.de',
    kind: 'federal',
    lastCheckedAt: null,
  },
  {
    id: 'kmk',
    name: t('Standing Conference of the Ministers of Education (KMK)', 'Kultusministerkonferenz (KMK)'),
    publisher: 'KMK',
    url: 'https://www.kmk.org',
    kind: 'federal',
    lastCheckedAt: null,
  },
] as const;

export function getSource(id: string): OfficialSource | undefined {
  return OFFICIAL_SOURCES.find((s) => s.id === id);
}
