import type { LocalizedText } from '../types';

/**
 * Human help: nationwide counselling and crisis lines. Every phone number was checked on the
 * operator's official website on 2026-12-02 (see sourceId). Emergency numbers 112/110/116117
 * live on the emergency screen.
 */
export type HelpCategory = 'counselling' | 'crisis' | 'family';

export interface HelpContact {
  id: string;
  category: HelpCategory;
  name: LocalizedText;
  description: LocalizedText;
  phones: { number: string; label: LocalizedText }[];
  sourceId: string;
  free: boolean;
}

const t = (en: string, de: string): LocalizedText => ({ en, de });

export const HELP_CONTACTS: readonly HelpContact[] = [
  {
    id: 'mbeon',
    category: 'counselling',
    name: t('mbeon – migration counselling online', 'mbeon – Migrationsberatung online'),
    description: t(
      'Free, confidential online counselling by welfare organisations on residence, work, language courses and everyday questions – via app or chat.',
      'Kostenlose, vertrauliche Online-Beratung von Wohlfahrtsverbänden zu Aufenthalt, Arbeit, Sprachkursen und Alltagsfragen – per App oder Chat.',
    ),
    phones: [],
    sourceId: 'mbeon',
    free: true,
  },
  {
    id: 'telefonseelsorge',
    category: 'crisis',
    name: t('TelefonSeelsorge – someone to talk to', 'TelefonSeelsorge – jemand zum Reden'),
    description: t(
      'Anonymous support around the clock when you feel overwhelmed, lonely or in crisis.',
      'Anonyme Unterstützung rund um die Uhr, wenn du überfordert, einsam oder in einer Krise bist.',
    ),
    phones: [
      { number: '0800 111 0 111', label: t('free of charge', 'kostenfrei') },
      { number: '0800 111 0 222', label: t('free of charge', 'kostenfrei') },
      { number: '116 123', label: t('free of charge', 'kostenfrei') },
    ],
    sourceId: 'telefonseelsorge',
    free: true,
  },
  {
    id: 'hilfetelefon',
    category: 'crisis',
    name: t('Helpline “Violence against women”', 'Hilfetelefon „Gewalt gegen Frauen“'),
    description: t(
      'Confidential advice for women affected by violence, also for relatives – in many languages.',
      'Vertrauliche Beratung für gewaltbetroffene Frauen und Angehörige – in vielen Sprachen.',
    ),
    phones: [{ number: '116 016', label: t('free of charge', 'kostenfrei') }],
    sourceId: 'hilfetelefon',
    free: true,
  },
  {
    id: 'nummergegenkummer',
    category: 'family',
    name: t('Nummer gegen Kummer', 'Nummer gegen Kummer'),
    description: t(
      'Free advice for children and young people, and a separate line for parents.',
      'Kostenlose Beratung für Kinder und Jugendliche sowie ein eigenes Elterntelefon.',
    ),
    phones: [
      { number: '116 111', label: t('children & young people', 'Kinder & Jugendliche') },
      { number: '0800 111 0 550', label: t('parents', 'Eltern') },
    ],
    sourceId: 'nummergegenkummer',
    free: true,
  },
];

/** tel: URI without spaces. */
export const telUri = (number: string) => `tel:${number.replace(/\s/g, '')}`;
