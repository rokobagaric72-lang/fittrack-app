import type { LocalizedText } from '../types';

/**
 * Letter helper (no AI, no upload): a glossary of terms that appear in official German letters
 * plus a guided checklist. Explanations are general – the letter itself is always authoritative.
 */
export interface LetterTerm {
  term: string;
  meaning: LocalizedText;
  /** What it usually means for you – general orientation only. */
  hint: LocalizedText;
  urgent: boolean;
}

const t = (en: string, de: string): LocalizedText => ({ en, de });

export const LETTER_TERMS: readonly LetterTerm[] = [
  {
    term: 'Frist',
    meaning: t('Deadline', 'Zeitraum, bis wann etwas erledigt sein muss'),
    hint: t(
      'Look for the exact date or period (e.g. “innerhalb von zwei Wochen”). Add it as a reminder.',
      'Suche das genaue Datum oder den Zeitraum (z. B. „innerhalb von zwei Wochen“). Lege eine Erinnerung an.',
    ),
    urgent: true,
  },
  {
    term: 'Bescheid',
    meaning: t('Official decision by an authority', 'Verbindliche Entscheidung einer Behörde'),
    hint: t(
      'Read the section “Rechtsbehelfsbelehrung”: it says how and by when you can object.',
      'Lies den Abschnitt „Rechtsbehelfsbelehrung“: Dort steht, wie und bis wann du widersprechen kannst.',
    ),
    urgent: true,
  },
  {
    term: 'Rechtsbehelfsbelehrung',
    meaning: t('Information on how to challenge a decision', 'Hinweis, wie man gegen eine Entscheidung vorgehen kann'),
    hint: t(
      'It names the deadline and the place to send an objection – often one month, but always check the letter.',
      'Sie nennt Frist und Stelle für einen Widerspruch – oft ein Monat, aber prüfe immer den Brief.',
    ),
    urgent: true,
  },
  {
    term: 'Widerspruch',
    meaning: t('Formal objection to a decision', 'Förmlicher Einspruch gegen eine Entscheidung'),
    hint: t(
      'Must usually be in writing and within the deadline. Counselling services can help.',
      'Muss meist schriftlich und fristgerecht erfolgen. Beratungsstellen können helfen.',
    ),
    urgent: true,
  },
  {
    term: 'Anhörung',
    meaning: t('Hearing – you may comment before a decision', 'Anhörung – du darfst dich vor einer Entscheidung äußern'),
    hint: t('A chance to explain your side. Note the reply date.', 'Eine Chance, deine Sicht zu erklären. Beachte das Antwortdatum.'),
    urgent: true,
  },
  {
    term: 'Mahnung',
    meaning: t('Payment reminder', 'Zahlungserinnerung'),
    hint: t(
      'A payment is overdue. Check whether the claim is correct before paying – and beware of fake reminders.',
      'Eine Zahlung ist überfällig. Prüfe, ob die Forderung stimmt – und achte auf gefälschte Mahnungen.',
    ),
    urgent: true,
  },
  {
    term: 'Zahlungsaufforderung',
    meaning: t('Request for payment', 'Aufforderung zu zahlen'),
    hint: t('Check amount, recipient (IBAN) and due date.', 'Prüfe Betrag, Empfänger (IBAN) und Fälligkeit.'),
    urgent: false,
  },
  {
    term: 'Aktenzeichen',
    meaning: t('File / reference number', 'Geschäftszeichen der Behörde'),
    hint: t('Always quote it when you reply or call.', 'Gib es bei jeder Antwort oder jedem Anruf an.'),
    urgent: false,
  },
  {
    term: 'Unterlagen nachreichen',
    meaning: t('Submit missing documents', 'Fehlende Unterlagen einreichen'),
    hint: t('The letter lists what is missing and by when.', 'Der Brief nennt, was fehlt und bis wann.'),
    urgent: true,
  },
  {
    term: 'Vorsprache / Termin',
    meaning: t('Appointment in person', 'Persönlicher Termin'),
    hint: t('Note date, time, address and the documents to bring.', 'Notiere Datum, Uhrzeit, Adresse und mitzubringende Unterlagen.'),
    urgent: true,
  },
  {
    term: 'Beitragsnummer',
    meaning: t('Contribution / account number (e.g. broadcasting fee)', 'Beitragsnummer (z. B. Rundfunkbeitrag)'),
    hint: t('Keep it – you need it for all questions about the account.', 'Bewahre sie auf – du brauchst sie für alle Rückfragen.'),
    urgent: false,
  },
  {
    term: 'Steuer-ID / Identifikationsnummer',
    meaning: t('Tax identification number', 'Steuerliche Identifikationsnummer'),
    hint: t(
      'Usually sent once after registration. Keep the letter safe.',
      'Kommt in der Regel einmalig nach der Anmeldung. Bewahre den Brief gut auf.',
    ),
    urgent: false,
  },
];

export const LETTER_CHECKLIST: readonly LocalizedText[] = [
  t('Who sent the letter? (letterhead, sender address)', 'Wer hat den Brief geschickt? (Briefkopf, Absender)'),
  t('What is the reference number (Aktenzeichen)?', 'Wie lautet das Aktenzeichen?'),
  t('Is there a date or period (Frist) by which you must act?', 'Gibt es ein Datum oder eine Frist, bis wann du handeln musst?'),
  t(
    'What exactly are you asked to do – pay, send documents, attend, reply?',
    'Was genau sollst du tun – zahlen, Unterlagen schicken, erscheinen, antworten?',
  ),
  t('Does it contain a “Rechtsbehelfsbelehrung” (how to object)?', 'Enthält er eine „Rechtsbehelfsbelehrung“ (wie man widerspricht)?'),
  t('If unsure: ask a counselling service before the deadline.', 'Wenn du unsicher bist: Frag vor Fristablauf eine Beratungsstelle.'),
];

export const LETTER_SCAM_SIGNS: readonly LocalizedText[] = [
  t(
    'Payment to a private account or via gift cards / money transfer services',
    'Zahlung auf ein Privatkonto oder per Gutscheinkarte / Bargeldtransfer',
  ),
  t(
    'Threats of immediate arrest or deportation for not paying at once',
    'Drohung mit sofortiger Festnahme oder Abschiebung, wenn nicht sofort gezahlt wird',
  ),
  t('No reference number, unclear sender, many spelling mistakes', 'Kein Aktenzeichen, unklarer Absender, viele Rechtschreibfehler'),
  t(
    'Request for passwords, TANs or copies of your documents by e-mail',
    'Aufforderung, Passwörter, TANs oder Ausweiskopien per E-Mail zu schicken',
  ),
];
