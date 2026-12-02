import type { IsoDate, LocalizedText } from '../types';

/**
 * City-specific resources for pilot cities. Only links that were opened and checked
 * (or that the city links itself on its official homepage) are listed – never guessed URLs.
 * Pilot: Darmstadt (Hesse). No partnership with any institution is implied.
 */
export type LocalResourceKind = 'appointment' | 'authority' | 'childcare' | 'school' | 'university' | 'city';

export interface LocalResource {
  id: string;
  city: string;
  state: 'HE';
  kind: LocalResourceKind;
  title: LocalizedText;
  description: LocalizedText;
  url: string;
  /** Task templates this resource helps with. */
  taskIds: string[];
  /** How the link was verified. */
  verification: LocalizedText;
  verifiedAt: IsoDate;
}

const t = (en: string, de: string): LocalizedText => ({ en, de });
const ON_CITY_HOMEPAGE = t('Linked on the official homepage darmstadt.de', 'Auf der offiziellen Startseite darmstadt.de verlinkt');
const PAGE_CHECKED = t('Official page opened and checked', 'Offizielle Seite aufgerufen und geprüft');

export const LOCAL_RESOURCES: readonly LocalResource[] = [
  {
    id: 'da-appointment-registration',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'appointment',
    title: t('Book an appointment: registration & passports', 'Termin buchen: Melde- und Passwesen'),
    description: t(
      'Official online appointment booking of the City of Darmstadt for residence registration (Anmeldung).',
      'Offizielle Online-Terminvergabe der Stadt Darmstadt für das Melde- und Passwesen (Anmeldung).',
    ),
    url: 'https://tevis.ekom21.de/stdar/select2?md=4',
    taskIds: ['register_address'],
    verification: ON_CITY_HOMEPAGE,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-kita-portal',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'childcare',
    title: t('Darmstadt childcare portal (Kita)', 'Kita-Portal Darmstadt'),
    description: t(
      'Official portal of the city for finding and applying for childcare places.',
      'Offizielles Portal der Stadt zur Suche und Anmeldung von Betreuungsplätzen.',
    ),
    url: 'https://kinderbetreuung.darmstadt.de/',
    taskIds: ['look_into_daycare'],
    verification: ON_CITY_HOMEPAGE,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-schools',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'school',
    title: t('Schools in Darmstadt', 'Schulen in Darmstadt'),
    description: t('City information on schools and all-day offers.', 'Informationen der Stadt zu Schulen und Ganztagsangeboten.'),
    url: 'https://www.darmstadt.de/leben/bildung/schulen',
    taskIds: ['register_child_school'],
    verification: PAGE_CHECKED,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-city',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'city',
    title: t('City of Darmstadt – services', 'Stadt Darmstadt – Service'),
    description: t(
      'Official city website with all municipal services, including the immigration office.',
      'Offizielle Website der Stadt mit allen Dienstleistungen, auch der Ausländerbehörde.',
    ),
    url: 'https://www.darmstadt.de',
    taskIds: ['apply_residence_permit', 'extend_residence_permit', 'register_broadcasting_fee'],
    verification: PAGE_CHECKED,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-hda-international',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'university',
    title: t('h_da – International', 'h_da – International'),
    description: t('International pages of Darmstadt University of Applied Sciences.', 'Internationale Seiten der Hochschule Darmstadt.'),
    url: 'https://h-da.de/hochschule/international',
    taskIds: ['university_admission', 'complete_enrolment', 'student_work_rules'],
    verification: PAGE_CHECKED,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-hda-advice',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'university',
    title: t('h_da – advice for international students', 'h_da – Beratung international'),
    description: t(
      'Study advice for international applicants and students at h_da.',
      'Studienberatung für internationale Studieninteressierte und Studierende der h_da.',
    ),
    url: 'https://h-da.de/studium/beratung/studienberatung/beratung-international',
    taskIds: ['university_admission', 'complete_enrolment'],
    verification: PAGE_CHECKED,
    verifiedAt: '2026-12-02',
  },
  {
    id: 'da-tu-study',
    city: 'Darmstadt',
    state: 'HE',
    kind: 'university',
    title: t('TU Darmstadt – studying', 'TU Darmstadt – Studieren'),
    description: t(
      'Application, admission and services for students at TU Darmstadt.',
      'Bewerbung, Zulassung und Service für Studierende der TU Darmstadt.',
    ),
    url: 'https://www.tu-darmstadt.de/studieren/index.de.jsp',
    taskIds: ['university_admission', 'complete_enrolment'],
    verification: PAGE_CHECKED,
    verifiedAt: '2026-12-02',
  },
];

export const PILOT_CITIES = ['Darmstadt'] as const;

const norm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function isPilotCity(city: string | undefined): boolean {
  return !!city && PILOT_CITIES.some((c) => norm(c) === norm(city));
}

export function localResourcesFor(city: string | undefined, taskId?: string): LocalResource[] {
  if (!isPilotCity(city)) return [];
  return LOCAL_RESOURCES.filter((r) => norm(r.city) === norm(city!) && (!taskId || r.taskIds.includes(taskId)));
}
