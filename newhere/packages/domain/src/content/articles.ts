import type { LocalizedText } from '../types';
import type { Article, AuthorityGuide } from './model';

/**
 * MVP knowledge library (bundled with the app so it works offline and without login).
 *
 * EDITORIAL STATUS: drafts by the product team, status "pending_review".
 * They must be reviewed by subject-matter experts before being marked "published".
 * No addresses, opening hours, fees or appointment availability are stated on purpose:
 * users are referred to official portals instead.
 */
const t = (en: string, de: string): LocalizedText => ({ en, de });

const base = {
  scope: { country: 'DE' as const },
  validFrom: '2026-01-01',
  lastReviewedAt: null,
  nextReviewAt: null,
  version: 1,
  status: 'pending_review' as const,
  editor: null,
};

const FIND_VIA_PORTAL = t(
  'Use the official federal administration portal or the website of your city to find the office responsible for your address. NewHere does not list addresses or opening hours because they change frequently.',
  'Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.',
);

const guide = (g: AuthorityGuide): AuthorityGuide => g;

export const ARTICLES: readonly Article[] = [
  // ───────────── Authority guides ─────────────
  {
    ...base,
    id: 'guide-buergeramt',
    slug: 'buergeramt',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: [],
    title: t('Citizens’ office', 'Bürgeramt'),
    germanTerm: 'Bürgeramt / Einwohnermeldeamt',
    summary: t(
      'The local office where you register your address and get your registration certificate.',
      'Die lokale Behörde, bei der du deinen Wohnsitz anmeldest und deine Meldebescheinigung erhältst.',
    ),
    sections: [],
    guide: guide({
      authority: 'buergeramt',
      whatItDoes: t(
        'Handles residence registration (Anmeldung, Ummeldung, Abmeldung) and many other local administrative services.',
        'Zuständig für das Meldewesen (Anmeldung, Ummeldung, Abmeldung) und viele weitere kommunale Dienstleistungen.',
      ),
      whenNeeded: t(
        'When you move into a flat in Germany or move within Germany. The registration deadline is two weeks after moving in (§ 17 BMG).',
        'Wenn du in Deutschland eine Wohnung beziehst oder innerhalb Deutschlands umziehst. Die Anmeldefrist beträgt zwei Wochen nach dem Einzug (§ 17 BMG).',
      ),
      documents: [
        t('Passport or ID card', 'Reisepass oder Personalausweis'),
        t('Landlord confirmation (Wohnungsgeberbestätigung)', 'Wohnungsgeberbestätigung'),
        t('Completed registration form', 'Ausgefülltes Anmeldeformular'),
        t('Marriage/birth certificates if registering family members', 'Heirats-/Geburtsurkunden bei Anmeldung von Familienangehörigen'),
      ],
      howToPrepare: [
        t('Book an appointment early – many cities require one.', 'Buche früh einen Termin – viele Städte verlangen einen.'),
        t(
          'Download and fill in the form in advance if your city offers it.',
          'Lade das Formular vorab herunter und fülle es aus, falls deine Stadt es anbietet.',
        ),
      ],
      findOffice: FIND_VIA_PORTAL,
      appointment: t(
        'Most cities offer online appointment booking on their official website. NewHere links to official pages only.',
        'Die meisten Städte bieten Online-Terminbuchung auf ihrer offiziellen Website an. NewHere verlinkt nur auf offizielle Seiten.',
      ),
      questionsToAsk: [
        t('When will I receive my registration certificate?', 'Wann erhalte ich meine Meldebescheinigung?'),
        t('Is my tax ID sent automatically?', 'Wird meine Steuer-ID automatisch verschickt?'),
      ],
      mistakesToAvoid: [
        t('Missing the landlord confirmation.', 'Die Wohnungsgeberbestätigung vergessen.'),
        t(
          'Not putting your name on the letterbox – official letters may not reach you.',
          'Den Namen nicht an den Briefkasten schreiben – Behördenpost erreicht dich sonst evtl. nicht.',
        ),
      ],
    }),
    sourceIds: ['bmg_17', 'verwaltung_bund'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-auslaenderbehoerde',
    slug: 'auslaenderbehoerde',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: [],
    title: t('Immigration office', 'Ausländerbehörde'),
    germanTerm: 'Ausländerbehörde',
    summary: t(
      'Decides on residence permits and their extension for people from non-EU countries.',
      'Entscheidet über Aufenthaltstitel und deren Verlängerung für Menschen aus Nicht-EU-Staaten.',
    ),
    sections: [],
    guide: guide({
      authority: 'auslaenderbehoerde',
      whatItDoes: t(
        'Issues and extends residence permits and answers questions on residence law. In some cities it is called “Welcome Center” or similar.',
        'Erteilt und verlängert Aufenthaltstitel und beantwortet aufenthaltsrechtliche Fragen. In manchen Städten heißt sie „Welcome Center“ o. Ä.',
      ),
      whenNeeded: t(
        'If you are not an EU/EEA/Swiss citizen and need a residence permit or an extension.',
        'Wenn du keine EU-/EWR-/Schweizer Staatsangehörigkeit hast und einen Aufenthaltstitel oder eine Verlängerung brauchst.',
      ),
      documents: [
        t('Passport', 'Reisepass'),
        t('Biometric photo', 'Biometrisches Foto'),
        t('Registration certificate', 'Meldebescheinigung'),
        t('Proof of health insurance', 'Krankenversicherungsnachweis'),
        t('Proof of purpose and financing', 'Nachweise zu Zweck und Finanzierung'),
      ],
      howToPrepare: [
        t('Request the document list of your local office.', 'Fordere die Unterlagenliste deiner Behörde an.'),
        t(
          'Apply well before your current visa or permit expires.',
          'Beantrage rechtzeitig vor Ablauf deines aktuellen Visums oder Titels.',
        ),
        t('Bring originals and copies.', 'Bring Originale und Kopien mit.'),
      ],
      findOffice: FIND_VIA_PORTAL,
      appointment: t(
        'Appointments are often scarce. Contact the office as early as possible via its official channels and keep proof of your contact attempts.',
        'Termine sind oft knapp. Kontaktiere die Behörde so früh wie möglich über ihre offiziellen Kanäle und bewahre Nachweise deiner Kontaktversuche auf.',
      ),
      questionsToAsk: [
        t('Which documents do I need exactly?', 'Welche Unterlagen brauche ich genau?'),
        t('What applies while my application is being processed?', 'Was gilt, während mein Antrag bearbeitet wird?'),
      ],
      mistakesToAvoid: [
        t('Waiting until shortly before expiry.', 'Bis kurz vor Ablauf warten.'),
        t(
          'Relying on forum posts instead of the office’s own information.',
          'Sich auf Forenbeiträge statt auf die Informationen der Behörde verlassen.',
        ),
      ],
    }),
    sourceIds: ['aufenthg_81', 'bamf', 'make_it_in_germany'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-finanzamt',
    slug: 'finanzamt',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: ['work', 'vocational_training', 'self_employed'],
    title: t('Tax office', 'Finanzamt'),
    germanTerm: 'Finanzamt',
    summary: t(
      'Responsible for income tax, tax returns and – for self-employed people – a tax number.',
      'Zuständig für Einkommensteuer, Steuererklärungen und – bei Selbstständigen – die Steuernummer.',
    ),
    sections: [],
    guide: guide({
      authority: 'finanzamt',
      whatItDoes: t(
        'Collects taxes and processes tax returns. Your tax ID (Steuer-ID) is issued by the Federal Central Tax Office, not the local Finanzamt.',
        'Erhebt Steuern und bearbeitet Steuererklärungen. Die Steuer-ID vergibt das Bundeszentralamt für Steuern, nicht das örtliche Finanzamt.',
      ),
      whenNeeded: t(
        'For tax returns, questions about your tax class, or when starting self-employment.',
        'Für Steuererklärungen, Fragen zur Steuerklasse oder bei Aufnahme einer Selbstständigkeit.',
      ),
      documents: [t('Tax ID', 'Steuer-ID'), t('Income statements', 'Einkommensnachweise')],
      howToPrepare: [
        t('Find your responsible Finanzamt by your address.', 'Finde dein zuständiges Finanzamt anhand deiner Adresse.'),
        t(
          'Many processes work online via the official ELSTER portal.',
          'Viele Vorgänge funktionieren online über das offizielle ELSTER-Portal.',
        ),
      ],
      findOffice: FIND_VIA_PORTAL,
      appointment: t('Contact your Finanzamt via its official channels.', 'Kontaktiere dein Finanzamt über die offiziellen Kanäle.'),
      questionsToAsk: [t('Which tax class applies to me?', 'Welche Steuerklasse gilt für mich?')],
      mistakesToAvoid: [t('Ignoring letters from the tax office.', 'Briefe vom Finanzamt ignorieren.')],
    }),
    sourceIds: ['bzst', 'verwaltung_bund'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-agentur-fuer-arbeit',
    slug: 'agentur-fuer-arbeit',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: ['work', 'job_seeking', 'vocational_training'],
    title: t('Federal Employment Agency', 'Agentur für Arbeit'),
    germanTerm: 'Agentur für Arbeit',
    summary: t(
      'Job placement, career counselling and the official job portal.',
      'Arbeitsvermittlung, Berufsberatung und offizielle Jobbörse.',
    ),
    sections: [],
    guide: guide({
      authority: 'agentur_fuer_arbeit',
      whatItDoes: t(
        'Offers job search support, career and training counselling. The Jobcenter is a separate office responsible for basic income support.',
        'Bietet Unterstützung bei der Jobsuche sowie Berufs- und Ausbildungsberatung. Das Jobcenter ist eine eigene Stelle für die Grundsicherung.',
      ),
      whenNeeded: t(
        'When looking for work or an apprenticeship, or when your job ends.',
        'Bei der Suche nach Arbeit oder Ausbildung oder wenn dein Job endet.',
      ),
      documents: [t('Passport / ID', 'Pass / Ausweis'), t('CV and certificates', 'Lebenslauf und Zeugnisse')],
      howToPrepare: [t('Create an account on the official website.', 'Lege ein Konto auf der offiziellen Website an.')],
      findOffice: FIND_VIA_PORTAL,
      appointment: t('Book via the official website or hotline.', 'Termin über die offizielle Website oder Hotline.'),
      questionsToAsk: [t('Is my qualification recognised for this job?', 'Ist mein Abschluss für diesen Job anerkannt?')],
      mistakesToAvoid: [t('Missing reporting obligations when your job ends.', 'Meldepflichten bei Jobende versäumen.')],
    }),
    sourceIds: ['arbeitsagentur'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-familienkasse',
    slug: 'familienkasse',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: ['family_reunion'],
    title: t('Family benefits office', 'Familienkasse'),
    germanTerm: 'Familienkasse',
    summary: t('Decides on child benefit (Kindergeld).', 'Entscheidet über das Kindergeld.'),
    sections: [],
    guide: guide({
      authority: 'familienkasse',
      whatItDoes: t(
        'Processes applications for child benefit and related payments.',
        'Bearbeitet Anträge auf Kindergeld und verwandte Leistungen.',
      ),
      whenNeeded: t(
        'If you have children and want to check eligibility for child benefit.',
        'Wenn du Kinder hast und deinen Kindergeldanspruch prüfen möchtest.',
      ),
      documents: [
        t('Tax IDs of parent and child', 'Steuer-IDs von Elternteil und Kind'),
        t('Proof of residence status if applicable', 'Ggf. Nachweis des Aufenthaltsstatus'),
      ],
      howToPrepare: [
        t('Read the eligibility conditions on the official website.', 'Lies die Anspruchsvoraussetzungen auf der offiziellen Website.'),
      ],
      findOffice: FIND_VIA_PORTAL,
      appointment: t('Applications can usually be submitted online.', 'Anträge können meist online gestellt werden.'),
      questionsToAsk: [t('Which documents prove my eligibility?', 'Welche Nachweise belegen meinen Anspruch?')],
      mistakesToAvoid: [t('Not reporting changes (e.g. moving abroad).', 'Änderungen nicht melden (z. B. Wegzug ins Ausland).')],
    }),
    sourceIds: ['arbeitsagentur'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-migrationsberatung',
    slug: 'migrationsberatung',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: [],
    title: t('Migration counselling', 'Migrationsberatung'),
    germanTerm: 'Migrationsberatung für erwachsene Zugewanderte (MBE)',
    summary: t(
      'Free, confidential counselling for adult immigrants – not an authority.',
      'Kostenlose, vertrauliche Beratung für erwachsene Zugewanderte – keine Behörde.',
    ),
    sections: [],
    guide: guide({
      authority: 'migrationsberatung',
      whatItDoes: t(
        'Welfare organisations offer counselling on residence, work, language courses and everyday questions, funded by the federal government.',
        'Wohlfahrtsverbände beraten – vom Bund gefördert – zu Aufenthalt, Arbeit, Sprachkursen und Alltagsfragen.',
      ),
      whenNeeded: t(
        'Whenever you are unsure about your residence status or next steps.',
        'Immer wenn du dir bei deinem Aufenthaltsstatus oder den nächsten Schritten unsicher bist.',
      ),
      documents: [
        t('Passport and all residence documents', 'Pass und alle Aufenthaltsdokumente'),
        t('Letters you received', 'Erhaltene Briefe'),
      ],
      howToPrepare: [t('Write down your questions.', 'Schreibe deine Fragen auf.')],
      findOffice: t(
        'BAMF provides an official search for counselling services near you.',
        'Das BAMF bietet eine offizielle Suche nach Beratungsstellen in deiner Nähe.',
      ),
      appointment: t('Contact the counselling service directly.', 'Kontaktiere die Beratungsstelle direkt.'),
      questionsToAsk: [t('Which residence steps apply to me?', 'Welche aufenthaltsrechtlichen Schritte gelten für mich?')],
      mistakesToAvoid: [
        t('Paying for “visa agents” who promise guaranteed results.', 'Für „Visa-Agenten“ zahlen, die garantierte Ergebnisse versprechen.'),
      ],
    }),
    sourceIds: ['bamf'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'guide-schulamt',
    slug: 'schulamt',
    kind: 'authority_guide',
    category: 'authorities',
    audiences: ['school', 'family_reunion'],
    title: t('School authority', 'Schulamt'),
    germanTerm: 'Staatliches Schulamt',
    summary: t('Helps parents find the responsible school for their child.', 'Hilft Eltern, die zuständige Schule für ihr Kind zu finden.'),
    sections: [],
    guide: guide({
      authority: 'schulamt',
      whatItDoes: t(
        'Supervises schools and assigns or advises on school places. School law is a matter for each federal state.',
        'Beaufsichtigt Schulen und vermittelt bzw. berät zu Schulplätzen. Schulrecht ist Ländersache.',
      ),
      whenNeeded: t('When your school-age child arrives in Germany.', 'Wenn dein schulpflichtiges Kind nach Deutschland kommt.'),
      documents: [
        t("Child's passport / birth certificate", 'Pass / Geburtsurkunde des Kindes'),
        t('Registration certificate', 'Meldebescheinigung'),
        t('Previous school reports', 'Bisherige Zeugnisse'),
      ],
      howToPrepare: [t('Have previous school reports translated if possible.', 'Lass bisherige Zeugnisse nach Möglichkeit übersetzen.')],
      findOffice: FIND_VIA_PORTAL,
      appointment: t('Contact the Schulamt of your city or district.', 'Kontaktiere das Schulamt deiner Stadt bzw. deines Kreises.'),
      questionsToAsk: [t('Is there a language support class?', 'Gibt es eine Sprachförderklasse?')],
      mistakesToAvoid: [
        t('Waiting with registration – school attendance is compulsory.', 'Mit der Anmeldung warten – es besteht Schulpflicht.'),
      ],
    }),
    sourceIds: ['kmk'],
    legallyRelevant: true,
  },

  // ───────────── Knowledge articles ─────────────
  {
    ...base,
    id: 'article-emergency',
    slug: 'emergency-numbers',
    kind: 'article',
    category: 'emergency',
    audiences: [],
    essential: true,
    title: t('Emergencies & important numbers', 'Notfälle & wichtige Nummern'),
    germanTerm: 'Notruf',
    summary: t('Who to call in an emergency – free of charge from any phone.', 'Wen du im Notfall anrufst – kostenlos von jedem Telefon.'),
    sections: [
      {
        heading: t('Life-threatening emergency or fire: 112', 'Lebensgefahr oder Feuer: 112'),
        body: t('Ambulance and fire brigade. Works across the EU.', 'Rettungsdienst und Feuerwehr. Funktioniert EU-weit.'),
      },
      {
        heading: t('Police: 110', 'Polizei: 110'),
        body: t('Crimes, threats, accidents with injured persons.', 'Straftaten, Bedrohungen, Unfälle mit Verletzten.'),
      },
      {
        heading: t('Medical on-call service: 116117', 'Ärztlicher Bereitschaftsdienst: 116117'),
        body: t(
          'When you need a doctor urgently but it is not life-threatening, and practices are closed.',
          'Wenn du dringend ärztliche Hilfe brauchst, es aber nicht lebensbedrohlich ist und Praxen geschlossen sind.',
        ),
      },
      {
        heading: t('What to say', 'Was du sagen solltest'),
        bullets: [
          t('Where did it happen?', 'Wo ist es passiert?'),
          t('What happened?', 'Was ist passiert?'),
          t('How many people are affected?', 'Wie viele Betroffene?'),
          t('Wait for questions.', 'Warte auf Rückfragen.'),
        ],
      },
    ],
    sourceIds: ['nr116117'],
    legallyRelevant: false,
  },
  {
    ...base,
    id: 'article-health-system',
    slug: 'health-system',
    kind: 'article',
    category: 'health',
    audiences: [],
    title: t('How the German health system works', 'So funktioniert das deutsche Gesundheitssystem'),
    germanTerm: 'Gesundheitssystem',
    summary: t(
      'Insurance, family doctors, specialists and pharmacies in a nutshell.',
      'Versicherung, Hausarzt, Facharzt und Apotheke im Überblick.',
    ),
    sections: [
      {
        heading: t('Insurance is mandatory', 'Versicherungspflicht'),
        body: t(
          'Everyone living in Germany must have health insurance – statutory (gesetzlich) or private. Which one applies depends on your situation.',
          'Alle, die in Deutschland leben, müssen krankenversichert sein – gesetzlich oder privat. Was für dich gilt, hängt von deiner Situation ab.',
        ),
      },
      {
        heading: t('Family doctor first', 'Zuerst zum Hausarzt'),
        body: t(
          'For most issues, start with a general practitioner (Hausarzt). They refer you to specialists if needed.',
          'Bei den meisten Beschwerden gehst du zuerst zur Hausarztpraxis. Sie überweist dich bei Bedarf an Fachärzte.',
        ),
      },
      {
        heading: t('Pharmacies', 'Apotheken'),
        body: t(
          'Prescription medicine is only available in pharmacies (Apotheke). Outside opening hours, emergency pharmacies take turns.',
          'Verschreibungspflichtige Medikamente gibt es nur in der Apotheke. Außerhalb der Öffnungszeiten gibt es Notdienst-Apotheken.',
        ),
      },
      {
        heading: t('Important', 'Wichtig'),
        body: t(
          'This information is for orientation only and does not replace medical advice.',
          'Diese Informationen dienen der Orientierung und ersetzen keine medizinische Beratung.',
        ),
      },
    ],
    sourceIds: ['bmg_health', 'nr116117'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'article-housing-scams',
    slug: 'housing-scams',
    kind: 'article',
    category: 'housing',
    audiences: [],
    title: t('Housing search & scam protection', 'Wohnungssuche & Schutz vor Betrug'),
    germanTerm: 'Wohnungsbetrug',
    summary: t('Typical warning signs of fake rental offers.', 'Typische Warnsignale gefälschter Wohnungsangebote.'),
    sections: [
      {
        heading: t('Cold rent vs. warm rent', 'Kaltmiete vs. Warmmiete'),
        body: t(
          'Cold rent (Kaltmiete) excludes utilities. Warm rent (Warmmiete) includes heating and service charges (Nebenkosten).',
          'Die Kaltmiete enthält keine Nebenkosten. Die Warmmiete enthält Heizung und Nebenkosten.',
        ),
      },
      {
        heading: t('Warning signs', 'Warnsignale'),
        bullets: [
          t('You are asked to pay before a verified viewing.', 'Du sollst vor einer verifizierten Besichtigung zahlen.'),
          t('The offer is unusually cheap.', 'Das Angebot ist ungewöhnlich günstig.'),
          t('Pressure to pay immediately.', 'Druck, sofort zu zahlen.'),
          t(
            'Unusual payment methods (gift cards, money transfer services).',
            'Ungewöhnliche Zahlungswege (Gutscheinkarten, Bargeldtransferdienste).',
          ),
          t(
            'The “landlord” is abroad and wants to send keys by post.',
            'Der „Vermieter“ ist im Ausland und will Schlüssel per Post schicken.',
          ),
          t('Requests for copies of your passport before any contact.', 'Forderung nach Passkopien vor jedem Kontakt.'),
        ],
      },
      {
        heading: t('No guarantee', 'Keine Garantie'),
        body: t(
          'These signs are hints, not proof. If in doubt, ask a consumer advice centre.',
          'Diese Merkmale sind Hinweise, kein Beweis. Frage im Zweifel eine Verbraucherzentrale.',
        ),
      },
    ],
    sourceIds: ['verbraucherzentrale', 'studierendenwerke'],
    legallyRelevant: false,
  },
  {
    ...base,
    id: 'article-banking',
    slug: 'banking-basics',
    kind: 'article',
    category: 'finance',
    audiences: [],
    title: t('Banking basics: IBAN, SEPA & direct debit', 'Bank-Grundlagen: IBAN, SEPA & Lastschrift'),
    germanTerm: 'Girokonto',
    summary: t('What you need to know about German bank accounts.', 'Was du über Girokonten in Deutschland wissen solltest.'),
    sections: [
      {
        heading: t('Current account (Girokonto)', 'Girokonto'),
        body: t(
          'Used for rent, salary and contracts. Compare monthly fees.',
          'Für Miete, Gehalt und Verträge. Vergleiche die monatlichen Gebühren.',
        ),
      },
      {
        heading: t('IBAN and SEPA', 'IBAN und SEPA'),
        body: t(
          'Your IBAN identifies your account. SEPA transfers work in euros across Europe.',
          'Die IBAN identifiziert dein Konto. SEPA-Überweisungen funktionieren in Euro europaweit.',
        ),
      },
      {
        heading: t('Direct debit (Lastschrift)', 'Lastschrift'),
        body: t(
          'Many contracts collect payments by direct debit. You can usually reclaim an unauthorised debit – check the conditions with your bank.',
          'Viele Verträge buchen per Lastschrift ab. Eine nicht autorisierte Lastschrift kannst du in der Regel zurückholen – prüfe die Bedingungen bei deiner Bank.',
        ),
      },
      {
        heading: t('No financial advice', 'Keine Finanzberatung'),
        body: t('NewHere does not recommend specific banks or products.', 'NewHere empfiehlt keine bestimmten Banken oder Produkte.'),
      },
    ],
    sourceIds: ['verbraucherzentrale'],
    legallyRelevant: false,
  },
  {
    ...base,
    id: 'article-public-transport',
    slug: 'public-transport',
    kind: 'article',
    category: 'everyday',
    audiences: [],
    title: t('Getting around: public transport', 'Unterwegs mit Bus und Bahn'),
    germanTerm: 'ÖPNV',
    summary: t('Tickets, validation and fines.', 'Tickets, Entwertung und Bußgelder.'),
    sections: [
      {
        heading: t('Buy before you ride', 'Erst kaufen, dann fahren'),
        body: t(
          'Most systems have no barriers – you need a valid ticket before boarding. Some paper tickets must be validated.',
          'Meist gibt es keine Schranken – du brauchst vor dem Einsteigen ein gültiges Ticket. Manche Papiertickets müssen entwertet werden.',
        ),
      },
      {
        heading: t('Fare evasion', 'Fahren ohne Ticket'),
        body: t(
          'Riding without a valid ticket leads to an increased fare and can have further consequences.',
          'Fahren ohne gültiges Ticket kostet ein erhöhtes Beförderungsentgelt und kann weitere Folgen haben.',
        ),
      },
      {
        heading: t('Subscription tickets', 'Abo-Tickets'),
        body: t(
          'Students often have a semester ticket. The Deutschlandticket is a monthly subscription for local transport nationwide.',
          'Studierende haben oft ein Semesterticket. Das Deutschlandticket ist ein bundesweit gültiges Monatsabo für den Nahverkehr.',
        ),
      },
    ],
    sourceIds: [],
    legallyRelevant: false,
  },
  {
    ...base,
    id: 'article-study-start',
    slug: 'study-start',
    kind: 'article',
    category: 'study',
    audiences: ['study'],
    title: t('Starting your studies in Germany', 'Studienstart in Deutschland'),
    germanTerm: 'Studienbeginn',
    summary: t(
      'Enrolment, semester contribution, ECTS and the International Office.',
      'Immatrikulation, Semesterbeitrag, ECTS und International Office.',
    ),
    sections: [
      {
        heading: t('Enrolment (Immatrikulation)', 'Immatrikulation'),
        body: t(
          'Officially makes you a student. Your university sets the deadline.',
          'Macht dich offiziell zur/zum Studierenden. Die Frist legt deine Hochschule fest.',
        ),
      },
      {
        heading: t('Semester contribution', 'Semesterbeitrag'),
        body: t(
          'Paid every semester; often includes a public transport ticket. Re-registration (Rückmeldung) is required each semester.',
          'Wird jedes Semester gezahlt und enthält oft ein Nahverkehrsticket. Jedes Semester ist eine Rückmeldung nötig.',
        ),
      },
      {
        heading: t('ECTS & exams', 'ECTS & Prüfungen'),
        body: t(
          'Credits measure workload. You usually have to register for exams separately – check your examination regulations (Prüfungsordnung).',
          'Leistungspunkte messen den Arbeitsaufwand. Für Prüfungen musst du dich meist gesondert anmelden – prüfe deine Prüfungsordnung.',
        ),
      },
      {
        heading: t('Who helps', 'Wer hilft'),
        bullets: [
          t('International Office of your university', 'International Office deiner Hochschule'),
          t('Studierendenwerk (housing, food, counselling)', 'Studierendenwerk (Wohnen, Mensa, Beratung)'),
        ],
      },
    ],
    sourceIds: ['daad', 'studierendenwerke'],
    legallyRelevant: false,
  },
  {
    ...base,
    id: 'article-work-basics',
    slug: 'work-basics',
    kind: 'article',
    category: 'work',
    audiences: ['work', 'vocational_training', 'job_seeking'],
    title: t('Working in Germany: the basics', 'Arbeiten in Deutschland: Grundlagen'),
    germanTerm: 'Arbeitsvertrag',
    summary: t('Contract, probation, payslip and social security.', 'Vertrag, Probezeit, Gehaltsabrechnung und Sozialversicherung.'),
    sections: [
      {
        heading: t('Employment contract', 'Arbeitsvertrag'),
        body: t(
          'Read it carefully before signing: working hours, salary, holidays, probation period and notice periods.',
          'Lies ihn vor der Unterschrift sorgfältig: Arbeitszeit, Gehalt, Urlaub, Probezeit und Kündigungsfristen.',
        ),
      },
      {
        heading: t('Payslip', 'Gehaltsabrechnung'),
        body: t(
          'Shows gross salary, taxes and social security contributions (pension, unemployment, health and long-term care insurance).',
          'Zeigt Bruttogehalt, Steuern und Sozialversicherungsbeiträge (Rente, Arbeitslosen-, Kranken- und Pflegeversicherung).',
        ),
      },
      {
        heading: t('Your rights', 'Deine Rechte'),
        body: t(
          'Minimum wage, paid holidays and protection against discrimination apply to everyone. Current amounts are published by official sources.',
          'Mindestlohn, bezahlter Urlaub und Schutz vor Diskriminierung gelten für alle. Aktuelle Beträge veröffentlichen offizielle Stellen.',
        ),
      },
    ],
    sourceIds: ['make_it_in_germany', 'arbeitsagentur'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'article-school-system',
    slug: 'school-system',
    kind: 'article',
    category: 'family',
    audiences: ['school', 'family_reunion'],
    title: t('The German school system', 'Das deutsche Schulsystem'),
    germanTerm: 'Schulsystem',
    summary: t(
      'Compulsory schooling, school types and state differences.',
      'Schulpflicht, Schularten und Unterschiede zwischen Bundesländern.',
    ),
    sections: [
      {
        heading: t('Compulsory schooling', 'Schulpflicht'),
        body: t(
          'School attendance is compulsory. Details are regulated by each federal state.',
          'Es besteht Schulpflicht. Details regeln die Bundesländer.',
        ),
      },
      {
        heading: t('School types', 'Schularten'),
        body: t(
          'After primary school (Grundschule), children attend different secondary schools. Names and structure differ by state.',
          'Nach der Grundschule besuchen Kinder verschiedene weiterführende Schulen. Bezeichnungen und Aufbau unterscheiden sich je Bundesland.',
        ),
      },
      {
        heading: t('Language support', 'Sprachförderung'),
        body: t(
          'Many schools offer preparatory or welcome classes for children learning German.',
          'Viele Schulen bieten Vorbereitungs- bzw. Willkommensklassen für Kinder, die Deutsch lernen.',
        ),
      },
    ],
    sourceIds: ['kmk'],
    legallyRelevant: true,
  },
  {
    ...base,
    id: 'article-everyday-rules',
    slug: 'everyday-rules',
    kind: 'article',
    category: 'everyday',
    audiences: [],
    title: t('Everyday life: recycling, deposits & quiet hours', 'Alltag: Mülltrennung, Pfand & Ruhezeiten'),
    germanTerm: 'Alltag',
    summary: t('Distinguishing laws, local rules and social customs.', 'Gesetze, lokale Regeln und Gepflogenheiten unterscheiden.'),
    sections: [
      {
        heading: t('Waste separation (local rule)', 'Mülltrennung (lokale Regel)'),
        body: t(
          'Your municipality decides the bins and colours. Check your house rules or city website.',
          'Deine Kommune legt Tonnen und Farben fest. Prüfe Hausordnung oder Website der Stadt.',
        ),
      },
      {
        heading: t('Bottle deposit (Pfand)', 'Pfand'),
        body: t(
          'Many bottles and cans carry a deposit that you get back at return machines in supermarkets.',
          'Auf viele Flaschen und Dosen gibt es Pfand, das du an Rückgabeautomaten im Supermarkt zurückbekommst.',
        ),
      },
      {
        heading: t('Sundays and quiet hours', 'Sonntage und Ruhezeiten'),
        body: t(
          'Most shops are closed on Sundays and public holidays. Quiet hours are set by state law, municipal rules and house rules.',
          'Die meisten Geschäfte sind sonn- und feiertags geschlossen. Ruhezeiten ergeben sich aus Landesrecht, kommunalen Regeln und Hausordnungen.',
        ),
      },
    ],
    sourceIds: [],
    legallyRelevant: false,
  },
];

export function getArticle(id: string): Article | undefined {
  return ARTICLES.find((a) => a.id === id);
}
