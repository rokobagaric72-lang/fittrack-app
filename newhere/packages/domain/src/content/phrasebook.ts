import type { LocalizedText } from '../types';

/**
 * Phrasebook: practical German sentences with translations. Works offline.
 * Arabic and Ukrainian translations are machine-assisted and marked for review (see docs/CONTENT_POLICY.md).
 */
export const PHRASE_CATEGORIES = ['authority', 'doctor', 'housing', 'university', 'work', 'school', 'shopping'] as const;
export type PhraseCategory = (typeof PHRASE_CATEGORIES)[number];

export interface Phrase {
  id: string;
  category: PhraseCategory;
  /** The German sentence to say or show. */
  german: string;
  translation: { en: string; ar: string; uk: string };
}

export const PHRASE_CATEGORY_TITLES: Record<PhraseCategory, LocalizedText> = {
  authority: {
    en: 'At the Bürgeramt / authority',
    de: 'Beim Bürgeramt / bei Behörden',
    ar: 'في مكتب المواطنين / الدائرة الرسمية',
    uk: 'У бюргерамті / установі',
  },
  doctor: { en: 'At the doctor', de: 'Beim Arzt', ar: 'عند الطبيب', uk: 'У лікаря' },
  housing: { en: 'Finding a flat', de: 'Bei der Wohnungssuche', ar: 'البحث عن شقة', uk: 'Пошук житла' },
  university: { en: 'At university', de: 'An der Hochschule', ar: 'في الجامعة', uk: 'В університеті' },
  work: { en: 'At work', de: 'Beim Arbeitgeber', ar: 'في العمل', uk: 'На роботі' },
  school: { en: 'At school / daycare', de: 'In Schule und Kita', ar: 'في المدرسة / الحضانة', uk: 'У школі / садочку' },
  shopping: { en: 'Everyday & shopping', de: 'Alltag & Einkaufen', ar: 'الحياة اليومية والتسوق', uk: 'Побут і покупки' },
};

const p = (id: string, category: PhraseCategory, german: string, en: string, ar: string, uk: string): Phrase => ({
  id,
  category,
  german,
  translation: { en, ar, uk },
});

export const PHRASES: readonly Phrase[] = [
  p(
    'a1',
    'authority',
    'Guten Tag, ich habe einen Termin um 10 Uhr.',
    'Hello, I have an appointment at 10 o’clock.',
    'مرحباً، لدي موعد في الساعة العاشرة.',
    'Добрий день, у мене запис на 10 годину.',
  ),
  p(
    'a2',
    'authority',
    'Ich möchte meinen Wohnsitz anmelden.',
    'I would like to register my address.',
    'أريد تسجيل عنوان سكني.',
    'Я хочу зареєструвати місце проживання.',
  ),
  p(
    'a3',
    'authority',
    'Welche Unterlagen brauche ich dafür?',
    'Which documents do I need for this?',
    'ما هي المستندات التي أحتاجها لذلك؟',
    'Які документи мені для цього потрібні?',
  ),
  p(
    'a4',
    'authority',
    'Können Sie bitte langsamer sprechen?',
    'Could you please speak more slowly?',
    'هل يمكنك التحدث ببطء أكثر من فضلك؟',
    'Чи не могли б ви говорити повільніше?',
  ),
  p(
    'a5',
    'authority',
    'Ich verstehe diesen Brief nicht. Können Sie ihn mir erklären?',
    'I don’t understand this letter. Could you explain it to me?',
    'لا أفهم هذه الرسالة. هل يمكنك شرحها لي؟',
    'Я не розумію цього листа. Можете мені пояснити?',
  ),
  p(
    'a6',
    'authority',
    'Bis wann muss ich das erledigen?',
    'By when do I have to do this?',
    'متى يجب أن أنجز ذلك؟',
    'До якого терміну я маю це зробити?',
  ),
  p(
    'd1',
    'doctor',
    'Ich möchte einen Termin vereinbaren.',
    'I would like to make an appointment.',
    'أريد حجز موعد.',
    'Я хочу записатися на прийом.',
  ),
  p(
    'd2',
    'doctor',
    'Ich habe seit drei Tagen Fieber.',
    'I have had a fever for three days.',
    'لدي حمى منذ ثلاثة أيام.',
    'У мене температура вже три дні.',
  ),
  p(
    'd3',
    'doctor',
    'Hier ist meine Versichertenkarte.',
    'Here is my health insurance card.',
    'هذه بطاقة التأمين الصحي الخاصة بي.',
    'Ось моя картка медичного страхування.',
  ),
  p(
    'd4',
    'doctor',
    'Ich bin allergisch gegen Penicillin.',
    'I am allergic to penicillin.',
    'لدي حساسية من البنسلين.',
    'У мене алергія на пеніцилін.',
  ),
  p('d5', 'doctor', 'Brauche ich ein Rezept?', 'Do I need a prescription?', 'هل أحتاج إلى وصفة طبية؟', 'Чи потрібен мені рецепт?'),
  p('h1', 'housing', 'Ist die Wohnung noch frei?', 'Is the flat still available?', 'هل الشقة ما زالت متاحة؟', 'Квартира ще вільна?'),
  p(
    'h2',
    'housing',
    'Wie hoch ist die Warmmiete?',
    'How much is the rent including utilities?',
    'كم يبلغ الإيجار شاملاً التكاليف الإضافية؟',
    'Яка оренда з комунальними платежами?',
  ),
  p(
    'h3',
    'housing',
    'Wann kann ich die Wohnung besichtigen?',
    'When can I view the flat?',
    'متى يمكنني معاينة الشقة؟',
    'Коли я можу подивитися квартиру?',
  ),
  p(
    'h4',
    'housing',
    'Bekomme ich eine Wohnungsgeberbestätigung?',
    'Will I get a landlord confirmation?',
    'هل سأحصل على تأكيد من المؤجر؟',
    'Чи отримаю я підтвердження від орендодавця?',
  ),
  p('h5', 'housing', 'Die Heizung funktioniert nicht.', 'The heating is not working.', 'التدفئة لا تعمل.', 'Опалення не працює.'),
  p(
    'u1',
    'university',
    'Wo finde ich das International Office?',
    'Where can I find the International Office?',
    'أين أجد مكتب الشؤون الدولية؟',
    'Де знаходиться міжнародний відділ?',
  ),
  p(
    'u2',
    'university',
    'Ich möchte mich für die Prüfung anmelden.',
    'I would like to register for the exam.',
    'أريد التسجيل في الامتحان.',
    'Я хочу зареєструватися на іспит.',
  ),
  p(
    'u3',
    'university',
    'Ich brauche eine Immatrikulationsbescheinigung.',
    'I need a certificate of enrolment.',
    'أحتاج إلى شهادة تسجيل جامعي.',
    'Мені потрібна довідка про зарахування.',
  ),
  p(
    'u4',
    'university',
    'Bis wann muss ich den Semesterbeitrag bezahlen?',
    'By when do I have to pay the semester fee?',
    'متى يجب أن أدفع رسوم الفصل الدراسي؟',
    'До якого терміну потрібно сплатити семестровий внесок?',
  ),
  p(
    'w1',
    'work',
    'Ich bin heute krank und kann nicht kommen.',
    'I am sick today and cannot come.',
    'أنا مريض اليوم ولا أستطيع الحضور.',
    'Я сьогодні хворий і не можу прийти.',
  ),
  p(
    'w2',
    'work',
    'Wann bekomme ich meine Gehaltsabrechnung?',
    'When will I get my payslip?',
    'متى سأحصل على كشف الراتب؟',
    'Коли я отримаю розрахунковий лист?',
  ),
  p(
    'w3',
    'work',
    'Können Sie mir das bitte schriftlich geben?',
    'Could you give me that in writing, please?',
    'هل يمكنك إعطائي ذلك كتابياً من فضلك؟',
    'Чи можете дати мені це письмово?',
  ),
  p(
    'w4',
    'work',
    'Ich möchte Urlaub beantragen.',
    'I would like to apply for leave.',
    'أريد تقديم طلب إجازة.',
    'Я хочу подати заяву на відпустку.',
  ),
  p(
    's1',
    'school',
    'Ich möchte mein Kind anmelden.',
    'I would like to register my child.',
    'أريد تسجيل طفلي.',
    'Я хочу записати свою дитину.',
  ),
  p(
    's2',
    'school',
    'Gibt es eine Sprachförderklasse?',
    'Is there a language support class?',
    'هل يوجد صف لدعم اللغة؟',
    'Чи є клас мовної підтримки?',
  ),
  p('s3', 'school', 'Mein Kind ist heute krank.', 'My child is sick today.', 'طفلي مريض اليوم.', 'Моя дитина сьогодні хвора.'),
  p('s4', 'school', 'Wann ist der Elternabend?', 'When is the parents’ evening?', 'متى اجتماع أولياء الأمور؟', 'Коли батьківські збори?'),
  p('e1', 'shopping', 'Kann ich mit Karte bezahlen?', 'Can I pay by card?', 'هل يمكنني الدفع بالبطاقة؟', 'Чи можу я заплатити карткою?'),
  p(
    'e2',
    'shopping',
    'Wo ist der Pfandautomat?',
    'Where is the bottle return machine?',
    'أين جهاز إرجاع العبوات؟',
    'Де автомат для повернення пляшок?',
  ),
  p(
    'e3',
    'shopping',
    'Eine Fahrkarte nach Frankfurt, bitte.',
    'One ticket to Frankfurt, please.',
    'تذكرة إلى فرانكفورت من فضلك.',
    'Один квиток до Франкфурта, будь ласка.',
  ),
  p(
    'e4',
    'shopping',
    'Entschuldigung, können Sie mir helfen?',
    'Excuse me, can you help me?',
    'عذراً، هل يمكنك مساعدتي؟',
    'Вибачте, ви можете мені допомогти?',
  ),
];

/** Translation for the UI locale; German users see the phrase itself. */
export function phraseTranslation(phrase: Phrase, locale: string): string | null {
  if (locale === 'de') return null;
  if (locale === 'ar' || locale === 'uk') return phrase.translation[locale];
  return phrase.translation.en;
}
