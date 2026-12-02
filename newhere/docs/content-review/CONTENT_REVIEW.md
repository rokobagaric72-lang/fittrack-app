# NewHere – content review package

Generated 2026-12-02 from `packages/domain`. Do not edit by hand – regenerate with `pnpm --filter @newhere/domain gen:review`.

Please check every item for **legal correctness, completeness, applicability rules and wording**.
Mark the boxes and add comments. After review, the editor sets `lastReviewedAt` and the item can be published.

Reviewer: ______________________  Organisation: ______________________  Date: __________

## 1. Journey tasks (32)

### Visa- und Einreisebestimmungen prüfen / Check visa and entry requirements  `check_entry_requirements` v1

- **Phase:** before_arrival · **Priority:** critical · **Authority:** embassy
- **Applies when:** citizenship ∈ {third_country}
- **Description (DE):** Ob du ein Visum brauchst, hängt von deiner Staatsangehörigkeit und dem Aufenthaltszweck ab. Prüfe die offiziellen Informationen des Auswärtigen Amts und der deutschen Auslandsvertretung in deinem Land.
- **Steps (DE):** Finde die für dich zuständige deutsche Botschaft bzw. das Konsulat. → Lies nach, welche Visumart zu deinem Zweck passt (Studium, Arbeit, Familie …). → Beachte Bearbeitungszeiten – Termine können Wochen oder Monate dauern.
- **Documents (DE):** Reisepass oder Personalausweis
- **Sources:** auswaertiges_amt, make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Nationales Visum beantragen / Apply for your national visa  `apply_visa` v1

- **Phase:** before_arrival · **Priority:** critical · **Authority:** embassy
- **Applies when:** citizenship ∈ {third_country} AND hasVisa ∈ {no}
- **Depends on:** check_entry_requirements
- **Description (DE):** Vereinbare einen Termin bei der deutschen Auslandsvertretung und reiche deinen Antrag mit allen Unterlagen ein. Über den Antrag entscheidet ausschließlich die Behörde.
- **Steps (DE):** Buche den Visumstermin so früh wie möglich. → Bereite die von deiner Auslandsvertretung genannten Unterlagen vor. → Bewahre Kopien aller eingereichten Unterlagen auf.
- **Documents (DE):** Reisepass oder Personalausweis; Biometrisches Passfoto; Nachweis des Zwecks (Zulassung, Vertrag …); Finanzierungsnachweis
- **Sources:** auswaertiges_amt

- [ ] correct  - [ ] needs change  — comments: ______________________

### Prüfen, ob du ein Sperrkonto brauchst / Check whether you need a blocked account  `check_blocked_account` v1

- **Phase:** before_arrival · **Priority:** high · **Authority:** bank
- **Applies when:** purpose ∈ {study} (unknown → no) AND citizenship ∈ {third_country}
- **Depends on:** check_entry_requirements
- **Description (DE):** Viele Studierende aus Nicht-EU-Staaten weisen ihre Finanzierung mit einem Sperrkonto nach. Der geforderte Betrag ändert sich regelmäßig – verwende immer den Wert aus der offiziellen Quelle bzw. von deiner Botschaft.
- **Steps (DE):** Frage deine Botschaft, welche Finanzierungsnachweise akzeptiert werden. → Vergleiche Anbieter und ihre Gebühren.
- **Documents (DE):** Reisepass oder Personalausweis
- **Sources:** auswaertiges_amt, daad

- [ ] correct  - [ ] needs change  — comments: ______________________

### Studienplatz sichern / Secure your university admission  `university_admission` v1

- **Phase:** before_arrival · **Priority:** critical · **Authority:** university
- **Applies when:** purpose ∈ {study} (unknown → no)
- **Description (DE):** Bewirb dich an deiner Hochschule und nimm die Zulassung an. Bewerbungsfristen unterscheiden sich je nach Hochschule – prüfe die offizielle Website der Hochschule.
- **Steps (DE):** Prüfe die Bewerbungsfrist deines Studiengangs. → Reiche deine Bewerbung ein (direkt oder über uni-assist, falls gefordert). → Nimm die Zulassung an und speichere den Zulassungsbescheid.
- **Documents (DE):** Hochschulzugangsberechtigung / bisherige Abschlüsse; Sprachnachweise
- **Sources:** daad

- [ ] correct  - [ ] needs change  — comments: ______________________

### Anerkennung deiner Abschlüsse prüfen / Check recognition of your qualifications  `check_recognition` v1

- **Phase:** before_arrival · **Priority:** high · **Authority:** anerkennungsstelle
- **Applies when:** purpose ∈ {work, job_seeking, vocational_training} (unknown → no)
- **Description (DE):** Für manche Berufe ist die Anerkennung deines ausländischen Abschlusses Pflicht, für andere hilfreich. Der offizielle Anerkennungs-Finder zeigt, welche Stelle zuständig ist.
- **Steps (DE):** Nutze den Anerkennungs-Finder für deinen Beruf. → Sammle Zeugnisse und beglaubigte Übersetzungen.
- **Documents (DE):** Abschlusszeugnisse; Beglaubigte Übersetzungen
- **Sources:** anerkennung, make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Finanzen für die ersten Monate planen / Plan your finances for the first months  `plan_finances` v1

- **Phase:** before_arrival · **Priority:** medium · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Kaution, erste Miete, Versicherung und Alltagskosten fallen oft an, bevor das erste Gehalt oder Stipendium eingeht.
- **Steps (DE):** Liste einmalige Kosten auf (Kaution, Möbel, Reise). → Schätze die monatlichen Kosten für deine Stadt.
- **Documents (DE):** –
- **Sources:** make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Krankenversicherung abschließen / Arrange health insurance  `arrange_health_insurance` v1

- **Phase:** before_arrival · **Priority:** critical · **Authority:** health_insurer
- **Applies when:** everyone
- **Description (DE):** In Deutschland besteht Krankenversicherungspflicht. Ob eine gesetzliche oder private Versicherung passt, hängt von deiner Situation ab (z. B. Studium, Beschäftigung, Alter).
- **Steps (DE):** Kläre, ob du gesetzlich versichert sein kannst bzw. musst. → Wähle eine Krankenkasse und beantrage die Mitgliedschaft. → Bewahre die Versicherungsbescheinigung auf – du brauchst sie oft.
- **Documents (DE):** Reisepass oder Personalausweis; Zulassung oder Arbeitsvertrag
- **Sources:** bmg_health, make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Wohnung finden / Find a place to live  `find_housing` v1

- **Phase:** before_arrival · **Priority:** high · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Beginne früh – in vielen Städten ist Wohnraum knapp. Zahle niemals Geld vor einer verifizierten Besichtigung und einem unterschriebenen Vertrag.
- **Steps (DE):** Lege dein Budget fest (Kaltmiete vs. Warmmiete). → Studierende: Bewirb dich beim Studierendenwerk für ein Wohnheim. → Lies die Warnsignale für Betrug, bevor du Geld überweist.
- **Documents (DE):** Reisepass oder Personalausweis; Einkommens- oder Finanzierungsnachweis
- **Sources:** studierendenwerke, verbraucherzentrale

- [ ] correct  - [ ] needs change  — comments: ______________________

### Wichtige Dokumente vorbereiten / Prepare your important documents  `prepare_documents` v1

- **Phase:** before_arrival · **Priority:** high · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Nimm Originale und Kopien mit. Manche Behörden verlangen beglaubigte Übersetzungen ausländischer Dokumente.
- **Steps (DE):** Prüfe, ob dein Pass lange genug gültig ist. → Sammle ggf. Geburts- und Heiratsurkunden. → Erstelle digitale und Papierkopien.
- **Documents (DE):** Reisepass oder Personalausweis; Geburtsurkunde; Zeugnisse und Diplome
- **Sources:** make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Notrufnummern speichern / Save emergency numbers  `save_emergency_numbers` v1

- **Phase:** first_days · **Priority:** high · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** 112: Feuerwehr & medizinische Notfälle. 110: Polizei. 116117: Ärztlicher Bereitschaftsdienst, wenn Praxen geschlossen sind.
- **Steps (DE):** Speichere 112, 110 und 116117 in deinem Telefon.
- **Documents (DE):** –
- **Sources:** nr116117

- [ ] correct  - [ ] needs change  — comments: ______________________

### Deutsche Handynummer besorgen / Get a German phone number  `get_phone_number` v1

- **Phase:** first_days · **Priority:** medium · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Für Prepaid-SIM-Karten ist eine Identitätsprüfung nötig. Vergleiche Laufzeit und Kündigungsfrist, bevor du einen Vertrag abschließt.
- **Steps (DE):** Wähle Prepaid oder Vertrag. → Schließe die Identitätsprüfung ab.
- **Documents (DE):** Reisepass oder Personalausweis
- **Sources:** verbraucherzentrale

- [ ] correct  - [ ] needs change  — comments: ______________________

### Öffentlichen Nahverkehr verstehen / Understand local public transport  `understand_public_transport` v1

- **Phase:** first_days · **Priority:** low · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Tickets musst du meist vor dem Einsteigen kaufen. Studierende erhalten oft ein Semesterticket; außerdem gibt es das bundesweite Deutschlandticket.
- **Steps (DE):** Installiere die App deines Verkehrsverbunds.
- **Documents (DE):** –
- **Sources:** –

- [ ] correct  - [ ] needs change  — comments: ______________________

### Wohnungsgeberbestätigung einholen / Get the landlord confirmation  `get_landlord_confirmation` v1

- **Phase:** first_days · **Priority:** critical · **Authority:** –
- **Applies when:** everyone
- **Depends on:** find_housing
- **Description (DE):** Dein Vermieter (bzw. Hauptmieter) muss deinen Einzug schriftlich bestätigen. Du brauchst dieses Dokument für die Anmeldung.
- **Steps (DE):** Bitte deinen Vermieter bei der Schlüsselübergabe um das Formular. → Prüfe, ob Namen und Adresse korrekt sind.
- **Documents (DE):** –
- **Sources:** bmg_17, verwaltung_bund

- [ ] correct  - [ ] needs change  — comments: ______________________

### Wohnsitz anmelden / Register your address  `register_address` v1

- **Phase:** first_weeks · **Priority:** critical · **Authority:** buergeramt
- **Applies when:** everyone
- **Deadline:** legal – 14 days relative to `moveIn` – Innerhalb von zwei Wochen nach dem Einzug (§ 17 Abs. 1 BMG).
- **Depends on:** get_landlord_confirmation
- **Description (DE):** Wer in Deutschland eine Wohnung bezieht, muss sich bei der Meldebehörde (Bürgeramt / Einwohnermeldeamt) anmelden. Du erhältst eine Meldebescheinigung.
- **Steps (DE):** Buche einen Termin bei deinem Bürgeramt (oft online). → Fülle das Anmeldeformular aus. → Bewahre die Meldebescheinigung gut auf.
- **Documents (DE):** Reisepass oder Personalausweis; Wohnungsgeberbestätigung; Anmeldeformular
- **Sources:** bmg_17, verwaltung_bund

- [ ] correct  - [ ] needs change  — comments: ______________________

### Girokonto eröffnen / Open a bank account  `open_bank_account` v1

- **Phase:** first_weeks · **Priority:** high · **Authority:** bank
- **Applies when:** everyone
- **Description (DE):** Für Miete, Gehalt und Verträge brauchst du ein Girokonto. Jede Verbraucherin und jeder Verbraucher mit rechtmäßigem Aufenthalt in der EU hat Anspruch auf ein Basiskonto.
- **Steps (DE):** Vergleiche Kontoführungsgebühren. → Frage, welche Unterlagen die Bank verlangt.
- **Documents (DE):** Reisepass oder Personalausweis; Meldebescheinigung
- **Sources:** verbraucherzentrale

- [ ] correct  - [ ] needs change  — comments: ______________________

### Steuer-ID erhalten / Receive your tax ID  `receive_tax_id` v1

- **Phase:** first_weeks · **Priority:** medium · **Authority:** finanzamt
- **Applies when:** everyone
- **Depends on:** register_address
- **Description (DE):** Nach der Anmeldung schickt dir das Bundeszentralamt für Steuern in der Regel deine Steuer-ID per Post. Arbeitgeber benötigen sie.
- **Steps (DE):** Sorge dafür, dass dein Name am Briefkasten steht. → Kommt der Brief nicht an, fordere sie beim BZSt erneut an.
- **Documents (DE):** –
- **Sources:** bzst

- [ ] correct  - [ ] needs change  — comments: ______________________

### Aufenthaltsstatus klären / Clarify your residence status  `clarify_residence_status` v1

- **Phase:** first_weeks · **Priority:** critical · **Authority:** migrationsberatung
- **Applies when:** (citizenship ∈ {unknown} OR citizenship ∈ {third_country} (unknown → no) AND hasResidencePermit ∈ {unknown})
- **Description (DE):** Uns fehlen Informationen, um zu erkennen, welche aufenthaltsrechtlichen Schritte für dich gelten. Kostenlose Migrationsberatungen helfen dir bei der Klärung. NewHere kann keine rechtliche Bewertung vornehmen.
- **Steps (DE):** Finde eine Migrationsberatung in deiner Nähe. → Nimm deinen Pass und alle Aufenthaltsdokumente mit.
- **Documents (DE):** Reisepass oder Personalausweis
- **Sources:** bamf

- [ ] correct  - [ ] needs change  — comments: ______________________

### Aufenthaltstitel beantragen / Apply for your residence permit  `apply_residence_permit` v1

- **Phase:** first_weeks · **Priority:** critical · **Authority:** auslaenderbehoerde
- **Applies when:** citizenship ∈ {third_country} AND hasResidencePermit ∈ {no}
- **Deadline:** recommended – -56 days relative to `permitExpiry` – Empfehlung: etwa 8 Wochen vor Ablauf deines aktuellen Visums beantragen. Deine Ausländerbehörde kann andere Zeiten vorgeben.
- **Depends on:** register_address
- **Description (DE):** Wenn du mit einem nationalen Visum eingereist bist, musst du in der Regel vor Ablauf des Visums bei der Ausländerbehörde einen Aufenthaltstitel beantragen. Termine sind oft knapp – buche früh.
- **Steps (DE):** Finde deine zuständige Ausländerbehörde. → Beantrage einen Termin und frage nach der Unterlagenliste. → Trage das Ablaufdatum deines Visums ein, damit wir dich erinnern können.
- **Documents (DE):** Reisepass oder Personalausweis; Biometrisches Passfoto; Meldebescheinigung; Nachweis der Krankenversicherung; Nachweis über Zweck und Finanzierung
- **Sources:** aufenthg_81, bamf

- [ ] correct  - [ ] needs change  — comments: ______________________

### Rundfunkbeitrag anmelden / Register for the broadcasting fee  `register_broadcasting_fee` v1

- **Phase:** first_weeks · **Priority:** medium · **Authority:** beitragsservice
- **Applies when:** everyone
- **Depends on:** find_housing
- **Description (DE):** Der Rundfunkbeitrag wird pro Wohnung erhoben, nicht pro Person. In einer WG prüfe, ob schon jemand zahlt.
- **Steps (DE):** Frage Mitbewohnende, ob die Wohnung schon angemeldet ist. → Melde dich bei Bedarf online auf der offiziellen Website an.
- **Documents (DE):** –
- **Sources:** rundfunkbeitrag

- [ ] correct  - [ ] needs change  — comments: ______________________

### Immatrikulation abschließen / Complete your enrolment  `complete_enrolment` v1

- **Phase:** first_weeks · **Priority:** critical · **Authority:** university
- **Applies when:** purpose ∈ {study} (unknown → no)
- **Deadline:** recommended – 0 days relative to `studyStart` – Empfehlung: vor Semesterbeginn. Die verbindliche Frist legt deine Hochschule fest.
- **Depends on:** university_admission, arrange_health_insurance
- **Description (DE):** Schreibe dich an deiner Hochschule ein und zahle den Semesterbeitrag. Die Einschreibefrist steht in deinem Zulassungsbescheid.
- **Steps (DE):** Prüfe die Einschreibefrist in deinem Zulassungsbescheid. → Zahle den Semesterbeitrag. → Reiche den Krankenversicherungsnachweis ein.
- **Documents (DE):** Reisepass oder Personalausweis; Zulassungsbescheid; Nachweis der Krankenversicherung
- **Sources:** daad

- [ ] correct  - [ ] needs change  — comments: ______________________

### Ersten Arbeitstag vorbereiten / Prepare for your first working day  `prepare_work_start` v1

- **Phase:** first_weeks · **Priority:** high · **Authority:** –
- **Applies when:** purpose ∈ {work} (unknown → no)
- **Deadline:** recommended – -3 days relative to `workStart` – Empfehlung: einige Tage vor Arbeitsbeginn.
- **Depends on:** arrange_health_insurance, open_bank_account
- **Description (DE):** Dein Arbeitgeber benötigt für die Lohnabrechnung einige Angaben: Steuer-ID, Sozialversicherungsnummer, Krankenversicherung und Bankverbindung.
- **Steps (DE):** Sende die angeforderten Angaben an die Personalabteilung.
- **Documents (DE):** Steuer-ID; Nachweis der Krankenversicherung; Bankverbindung (IBAN)
- **Sources:** make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Ausbildungsbeginn vorbereiten / Prepare for the start of your apprenticeship  `prepare_training_start` v1

- **Phase:** first_weeks · **Priority:** high · **Authority:** –
- **Applies when:** purpose ∈ {vocational_training} (unknown → no)
- **Deadline:** recommended – -3 days relative to `trainingStart` – Empfehlung: einige Tage vor Ausbildungsbeginn.
- **Depends on:** arrange_health_insurance, open_bank_account
- **Description (DE):** Dein Ausbildungsbetrieb benötigt dieselben Angaben wie jeder Arbeitgeber. Frage, welche Berufsschule du besuchen wirst.
- **Steps (DE):** Sende deine Angaben an den Ausbildungsbetrieb. → Kläre deinen Berufsschulplan.
- **Documents (DE):** Steuer-ID; Nachweis der Krankenversicherung; Bankverbindung (IBAN)
- **Sources:** arbeitsagentur

- [ ] correct  - [ ] needs change  — comments: ______________________

### Kind in der Schule anmelden / Register your child for school  `register_child_school` v1

- **Phase:** first_weeks · **Priority:** critical · **Authority:** schulamt
- **Applies when:** progress.hasChildren ∈ {yes} (unknown → no)
- **Depends on:** register_address
- **Description (DE):** In Deutschland gilt Schulpflicht. Das Verfahren unterscheidet sich je nach Bundesland und Kommune – das Schulamt sagt dir, welche Schule zuständig ist.
- **Steps (DE):** Kontaktiere das Schulamt deiner Stadt. → Frage bei Bedarf nach Sprachförderklassen.
- **Documents (DE):** Pass / Geburtsurkunde des Kindes; Meldebescheinigung; Bisherige Schulzeugnisse
- **Sources:** kmk

- [ ] correct  - [ ] needs change  — comments: ______________________

### Kita-Platz suchen / Look into daycare (Kita)  `look_into_daycare` v1

- **Phase:** first_weeks · **Priority:** medium · **Authority:** jugendamt
- **Applies when:** progress.hasChildren ∈ {yes} (unknown → no)
- **Depends on:** register_address
- **Description (DE):** Wartelisten können lang sein. Das Jugendamt deiner Stadt erklärt, wie die Anmeldung funktioniert.
- **Steps (DE):** Prüfe das Kita-Portal deiner Stadt oder das Jugendamt.
- **Documents (DE):** Meldebescheinigung
- **Sources:** verwaltung_bund

- [ ] correct  - [ ] needs change  — comments: ______________________

### Anspruch auf Kindergeld prüfen / Check eligibility for child benefit  `check_child_benefit` v1

- **Phase:** building_life · **Priority:** medium · **Authority:** familienkasse
- **Applies when:** progress.hasChildren ∈ {yes} (unknown → no)
- **Depends on:** receive_tax_id
- **Description (DE):** Kindergeld zahlt die Familienkasse. Der Anspruch hängt u. a. vom Aufenthaltsstatus ab – prüfe ihn vor der Antragstellung.
- **Steps (DE):** Lies die offiziellen Informationen zum Anspruch. → Beantrage es mit beiden Steuer-IDs (Elternteil und Kind).
- **Documents (DE):** Steuer-IDs von Elternteil und Kind; Meldebescheinigung
- **Sources:** arbeitsagentur

- [ ] correct  - [ ] needs change  — comments: ______________________

### Deutschkurs finden / Find a German course  `find_german_course` v1

- **Phase:** building_life · **Priority:** medium · **Authority:** –
- **Applies when:** everyone
- **Description (DE):** Hochschulen, Volkshochschulen und Integrationskurse des BAMF bieten Deutschkurse an. Ob du einen Integrationskurs besuchen kannst, hängt von deiner Situation ab.
- **Steps (DE):** Lege dein Zielniveau fest (A1–C2). → Vergleiche Kursarten und Kosten.
- **Documents (DE):** –
- **Sources:** bamf

- [ ] correct  - [ ] needs change  — comments: ______________________

### Arbeitsregeln für Studierende verstehen / Understand work rules for students  `student_work_rules` v1

- **Phase:** building_life · **Priority:** medium · **Authority:** –
- **Applies when:** purpose ∈ {study} (unknown → no) AND citizenship ∈ {third_country}
- **Description (DE):** Studierende aus Nicht-EU-Staaten dürfen nur in gesetzlichen Grenzen arbeiten, die von ihrem Aufenthaltstitel abhängen. Prüfe die Nebenbestimmungen deines Titels und die offiziellen Informationen, bevor du einen Job annimmst.
- **Steps (DE):** Lies die Nebenbestimmungen deines Aufenthaltstitels. → Frage im Zweifel die Ausländerbehörde.
- **Documents (DE):** –
- **Sources:** make_it_in_germany, daad

- [ ] correct  - [ ] needs change  — comments: ______________________

### Offizielle Jobportale und Beratung nutzen / Use official job portals and counselling  `search_jobs` v1

- **Phase:** building_life · **Priority:** high · **Authority:** agentur_fuer_arbeit
- **Applies when:** (purpose ∈ {job_seeking} (unknown → no) OR goal = work)
- **Description (DE):** Die Bundesagentur für Arbeit betreibt eine kostenlose Jobbörse und bietet Berufsberatung an.
- **Steps (DE):** Lege ein Profil in der offiziellen Jobbörse an. → Bereite einen Lebenslauf nach deutschem Standard vor.
- **Documents (DE):** Lebenslauf; Zeugnisse
- **Sources:** arbeitsagentur, make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Privathaftpflicht prüfen / Consider personal liability insurance  `consider_liability_insurance` v1

- **Phase:** building_life · **Priority:** low · **Authority:** –
- **Applies when:** everyone
- **Depends on:** open_bank_account
- **Description (DE):** Keine Pflicht, aber weit verbreitet empfohlen: Sie deckt Schäden ab, die du anderen versehentlich zufügst. Verbraucherzentralen informieren neutral.
- **Steps (DE):** Vergleiche Angebote neutral.
- **Documents (DE):** –
- **Sources:** verbraucherzentrale

- [ ] correct  - [ ] needs change  — comments: ______________________

### Menschen in deiner Umgebung kennenlernen / Connect with people around you  `connect_with_people` v1

- **Phase:** building_life · **Priority:** low · **Authority:** –
- **Applies when:** (goal = friends OR goal = everyday_life)
- **Description (DE):** Vereine, Hochschulgruppen, Sprachcafés und Ehrenamt sind gute Wege, Menschen kennenzulernen.
- **Steps (DE):** Besuche diesen Monat eine lokale Veranstaltung.
- **Documents (DE):** –
- **Sources:** –

- [ ] correct  - [ ] needs change  — comments: ______________________

### Aufenthaltstitel rechtzeitig verlängern / Extend your residence permit in time  `extend_residence_permit` v1

- **Phase:** long_term · **Priority:** high · **Authority:** auslaenderbehoerde
- **Applies when:** citizenship ∈ {third_country} AND hasResidencePermit ∈ {yes} (unknown → no)
- **Deadline:** recommended – -56 days relative to `permitExpiry` – Empfehlung: etwa 8 Wochen vor Ablauf des Titels beantragen.
- **Description (DE):** Beantrage die Verlängerung vor Ablauf deines Titels. Trage das Ablaufdatum ein, damit NewHere dich erinnern kann.
- **Steps (DE):** Buche früh einen Termin bei der Ausländerbehörde. → Aktualisiere Finanzierungs- und Zwecknachweise.
- **Documents (DE):** Reisepass oder Personalausweis; Aktueller Aufenthaltstitel; Biometrisches Passfoto; Nachweis der Krankenversicherung
- **Sources:** aufenthg_81

- [ ] correct  - [ ] needs change  — comments: ______________________

### Langfristige Aufenthaltsmöglichkeiten kennenlernen / Learn about long-term residence options  `learn_long_term_options` v1

- **Phase:** long_term · **Priority:** low · **Authority:** –
- **Applies when:** citizenship ∈ {third_country}
- **Description (DE):** Für einen dauerhaften Aufenthalt gelten eigene Voraussetzungen. Lies die offiziellen Informationen und lass dich beraten – NewHere kann deinen Anspruch nicht beurteilen.
- **Steps (DE):** Lies die offizielle Übersicht.
- **Documents (DE):** –
- **Sources:** make_it_in_germany, bamf

- [ ] correct  - [ ] needs change  — comments: ______________________

## 2. Guides and articles (16)

### Bürgeramt / Citizens’ office  `guide-buergeramt`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Die lokale Behörde, bei der du deinen Wohnsitz anmeldest und deine Meldebescheinigung erhältst.
- **whatItDoes:** Zuständig für das Meldewesen (Anmeldung, Ummeldung, Abmeldung) und viele weitere kommunale Dienstleistungen.
- **whenNeeded:** Wenn du in Deutschland eine Wohnung beziehst oder innerhalb Deutschlands umziehst. Die Anmeldefrist beträgt zwei Wochen nach dem Einzug (§ 17 BMG).
- **documents:** Reisepass oder Personalausweis · Wohnungsgeberbestätigung · Ausgefülltes Anmeldeformular · Heirats-/Geburtsurkunden bei Anmeldung von Familienangehörigen
- **howToPrepare:** Buche früh einen Termin – viele Städte verlangen einen. · Lade das Formular vorab herunter und fülle es aus, falls deine Stadt es anbietet.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Die meisten Städte bieten Online-Terminbuchung auf ihrer offiziellen Website an. NewHere verlinkt nur auf offizielle Seiten.
- **questionsToAsk:** Wann erhalte ich meine Meldebescheinigung? · Wird meine Steuer-ID automatisch verschickt?
- **mistakesToAvoid:** Die Wohnungsgeberbestätigung vergessen. · Den Namen nicht an den Briefkasten schreiben – Behördenpost erreicht dich sonst evtl. nicht.
- **Sources:** bmg_17, verwaltung_bund

- [ ] correct  - [ ] needs change  — comments: ______________________

### Ausländerbehörde / Immigration office  `guide-auslaenderbehoerde`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Entscheidet über Aufenthaltstitel und deren Verlängerung für Menschen aus Nicht-EU-Staaten.
- **whatItDoes:** Erteilt und verlängert Aufenthaltstitel und beantwortet aufenthaltsrechtliche Fragen. In manchen Städten heißt sie „Welcome Center“ o. Ä.
- **whenNeeded:** Wenn du keine EU-/EWR-/Schweizer Staatsangehörigkeit hast und einen Aufenthaltstitel oder eine Verlängerung brauchst.
- **documents:** Reisepass · Biometrisches Foto · Meldebescheinigung · Krankenversicherungsnachweis · Nachweise zu Zweck und Finanzierung
- **howToPrepare:** Fordere die Unterlagenliste deiner Behörde an. · Beantrage rechtzeitig vor Ablauf deines aktuellen Visums oder Titels. · Bring Originale und Kopien mit.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Termine sind oft knapp. Kontaktiere die Behörde so früh wie möglich über ihre offiziellen Kanäle und bewahre Nachweise deiner Kontaktversuche auf.
- **questionsToAsk:** Welche Unterlagen brauche ich genau? · Was gilt, während mein Antrag bearbeitet wird?
- **mistakesToAvoid:** Bis kurz vor Ablauf warten. · Sich auf Forenbeiträge statt auf die Informationen der Behörde verlassen.
- **Sources:** aufenthg_81, bamf, make_it_in_germany

- [ ] correct  - [ ] needs change  — comments: ______________________

### Finanzamt / Tax office  `guide-finanzamt`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Zuständig für Einkommensteuer, Steuererklärungen und – bei Selbstständigen – die Steuernummer.
- **whatItDoes:** Erhebt Steuern und bearbeitet Steuererklärungen. Die Steuer-ID vergibt das Bundeszentralamt für Steuern, nicht das örtliche Finanzamt.
- **whenNeeded:** Für Steuererklärungen, Fragen zur Steuerklasse oder bei Aufnahme einer Selbstständigkeit.
- **documents:** Steuer-ID · Einkommensnachweise
- **howToPrepare:** Finde dein zuständiges Finanzamt anhand deiner Adresse. · Viele Vorgänge funktionieren online über das offizielle ELSTER-Portal.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Kontaktiere dein Finanzamt über die offiziellen Kanäle.
- **questionsToAsk:** Welche Steuerklasse gilt für mich?
- **mistakesToAvoid:** Briefe vom Finanzamt ignorieren.
- **Sources:** bzst, verwaltung_bund

- [ ] correct  - [ ] needs change  — comments: ______________________

### Agentur für Arbeit / Federal Employment Agency  `guide-agentur-fuer-arbeit`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Arbeitsvermittlung, Berufsberatung und offizielle Jobbörse.
- **whatItDoes:** Bietet Unterstützung bei der Jobsuche sowie Berufs- und Ausbildungsberatung. Das Jobcenter ist eine eigene Stelle für die Grundsicherung.
- **whenNeeded:** Bei der Suche nach Arbeit oder Ausbildung oder wenn dein Job endet.
- **documents:** Pass / Ausweis · Lebenslauf und Zeugnisse
- **howToPrepare:** Lege ein Konto auf der offiziellen Website an.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Termin über die offizielle Website oder Hotline.
- **questionsToAsk:** Ist mein Abschluss für diesen Job anerkannt?
- **mistakesToAvoid:** Meldepflichten bei Jobende versäumen.
- **Sources:** arbeitsagentur

- [ ] correct  - [ ] needs change  — comments: ______________________

### Familienkasse / Family benefits office  `guide-familienkasse`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Entscheidet über das Kindergeld.
- **whatItDoes:** Bearbeitet Anträge auf Kindergeld und verwandte Leistungen.
- **whenNeeded:** Wenn du Kinder hast und deinen Kindergeldanspruch prüfen möchtest.
- **documents:** Steuer-IDs von Elternteil und Kind · Ggf. Nachweis des Aufenthaltsstatus
- **howToPrepare:** Lies die Anspruchsvoraussetzungen auf der offiziellen Website.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Anträge können meist online gestellt werden.
- **questionsToAsk:** Welche Nachweise belegen meinen Anspruch?
- **mistakesToAvoid:** Änderungen nicht melden (z. B. Wegzug ins Ausland).
- **Sources:** arbeitsagentur

- [ ] correct  - [ ] needs change  — comments: ______________________

### Migrationsberatung / Migration counselling  `guide-migrationsberatung`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Kostenlose, vertrauliche Beratung für erwachsene Zugewanderte – keine Behörde.
- **whatItDoes:** Wohlfahrtsverbände beraten – vom Bund gefördert – zu Aufenthalt, Arbeit, Sprachkursen und Alltagsfragen.
- **whenNeeded:** Immer wenn du dir bei deinem Aufenthaltsstatus oder den nächsten Schritten unsicher bist.
- **documents:** Pass und alle Aufenthaltsdokumente · Erhaltene Briefe
- **howToPrepare:** Schreibe deine Fragen auf.
- **findOffice:** Das BAMF bietet eine offizielle Suche nach Beratungsstellen in deiner Nähe.
- **appointment:** Kontaktiere die Beratungsstelle direkt.
- **questionsToAsk:** Welche aufenthaltsrechtlichen Schritte gelten für mich?
- **mistakesToAvoid:** Für „Visa-Agenten“ zahlen, die garantierte Ergebnisse versprechen.
- **Sources:** bamf

- [ ] correct  - [ ] needs change  — comments: ______________________

### Schulamt / School authority  `guide-schulamt`

- **Kind:** authority_guide · **Category:** authorities · **Legally relevant:** yes
- **Summary (DE):** Hilft Eltern, die zuständige Schule für ihr Kind zu finden.
- **whatItDoes:** Beaufsichtigt Schulen und vermittelt bzw. berät zu Schulplätzen. Schulrecht ist Ländersache.
- **whenNeeded:** Wenn dein schulpflichtiges Kind nach Deutschland kommt.
- **documents:** Pass / Geburtsurkunde des Kindes · Meldebescheinigung · Bisherige Zeugnisse
- **howToPrepare:** Lass bisherige Zeugnisse nach Möglichkeit übersetzen.
- **findOffice:** Nutze das offizielle Verwaltungsportal des Bundes oder die Website deiner Stadt, um die für deine Adresse zuständige Stelle zu finden. NewHere nennt keine Adressen oder Öffnungszeiten, da sie sich häufig ändern.
- **appointment:** Kontaktiere das Schulamt deiner Stadt bzw. deines Kreises.
- **questionsToAsk:** Gibt es eine Sprachförderklasse?
- **mistakesToAvoid:** Mit der Anmeldung warten – es besteht Schulpflicht.
- **Sources:** kmk

- [ ] correct  - [ ] needs change  — comments: ______________________

### Notfälle & wichtige Nummern / Emergencies & important numbers  `article-emergency`

- **Kind:** article · **Category:** emergency · **Legally relevant:** no
- **Summary (DE):** Wen du im Notfall anrufst – kostenlos von jedem Telefon.
- **Lebensgefahr oder Feuer: 112:** Rettungsdienst und Feuerwehr. Funktioniert EU-weit. 
- **Polizei: 110:** Straftaten, Bedrohungen, Unfälle mit Verletzten. 
- **Ärztlicher Bereitschaftsdienst: 116117:** Wenn du dringend ärztliche Hilfe brauchst, es aber nicht lebensbedrohlich ist und Praxen geschlossen sind. 
- **Was du sagen solltest:**  · Wo ist es passiert? · Was ist passiert? · Wie viele Betroffene? · Warte auf Rückfragen.
- **Sources:** nr116117

- [ ] correct  - [ ] needs change  — comments: ______________________

### So funktioniert das deutsche Gesundheitssystem / How the German health system works  `article-health-system`

- **Kind:** article · **Category:** health · **Legally relevant:** yes
- **Summary (DE):** Versicherung, Hausarzt, Facharzt und Apotheke im Überblick.
- **Versicherungspflicht:** Alle, die in Deutschland leben, müssen krankenversichert sein – gesetzlich oder privat. Was für dich gilt, hängt von deiner Situation ab. 
- **Zuerst zum Hausarzt:** Bei den meisten Beschwerden gehst du zuerst zur Hausarztpraxis. Sie überweist dich bei Bedarf an Fachärzte. 
- **Apotheken:** Verschreibungspflichtige Medikamente gibt es nur in der Apotheke. Außerhalb der Öffnungszeiten gibt es Notdienst-Apotheken. 
- **Wichtig:** Diese Informationen dienen der Orientierung und ersetzen keine medizinische Beratung. 
- **Sources:** bmg_health, nr116117

- [ ] correct  - [ ] needs change  — comments: ______________________

### Wohnungssuche & Schutz vor Betrug / Housing search & scam protection  `article-housing-scams`

- **Kind:** article · **Category:** housing · **Legally relevant:** no
- **Summary (DE):** Typische Warnsignale gefälschter Wohnungsangebote.
- **Kaltmiete vs. Warmmiete:** Die Kaltmiete enthält keine Nebenkosten. Die Warmmiete enthält Heizung und Nebenkosten. 
- **Warnsignale:**  · Du sollst vor einer verifizierten Besichtigung zahlen. · Das Angebot ist ungewöhnlich günstig. · Druck, sofort zu zahlen. · Ungewöhnliche Zahlungswege (Gutscheinkarten, Bargeldtransferdienste). · Der „Vermieter“ ist im Ausland und will Schlüssel per Post schicken. · Forderung nach Passkopien vor jedem Kontakt.
- **Keine Garantie:** Diese Merkmale sind Hinweise, kein Beweis. Frage im Zweifel eine Verbraucherzentrale. 
- **Sources:** verbraucherzentrale, studierendenwerke

- [ ] correct  - [ ] needs change  — comments: ______________________

### Bank-Grundlagen: IBAN, SEPA & Lastschrift / Banking basics: IBAN, SEPA & direct debit  `article-banking`

- **Kind:** article · **Category:** finance · **Legally relevant:** no
- **Summary (DE):** Was du über Girokonten in Deutschland wissen solltest.
- **Girokonto:** Für Miete, Gehalt und Verträge. Vergleiche die monatlichen Gebühren. 
- **IBAN und SEPA:** Die IBAN identifiziert dein Konto. SEPA-Überweisungen funktionieren in Euro europaweit. 
- **Lastschrift:** Viele Verträge buchen per Lastschrift ab. Eine nicht autorisierte Lastschrift kannst du in der Regel zurückholen – prüfe die Bedingungen bei deiner Bank. 
- **Keine Finanzberatung:** NewHere empfiehlt keine bestimmten Banken oder Produkte. 
- **Sources:** verbraucherzentrale

- [ ] correct  - [ ] needs change  — comments: ______________________

### Unterwegs mit Bus und Bahn / Getting around: public transport  `article-public-transport`

- **Kind:** article · **Category:** everyday · **Legally relevant:** no
- **Summary (DE):** Tickets, Entwertung und Bußgelder.
- **Erst kaufen, dann fahren:** Meist gibt es keine Schranken – du brauchst vor dem Einsteigen ein gültiges Ticket. Manche Papiertickets müssen entwertet werden. 
- **Fahren ohne Ticket:** Fahren ohne gültiges Ticket kostet ein erhöhtes Beförderungsentgelt und kann weitere Folgen haben. 
- **Abo-Tickets:** Studierende haben oft ein Semesterticket. Das Deutschlandticket ist ein bundesweit gültiges Monatsabo für den Nahverkehr. 
- **Sources:** –

- [ ] correct  - [ ] needs change  — comments: ______________________

### Studienstart in Deutschland / Starting your studies in Germany  `article-study-start`

- **Kind:** article · **Category:** study · **Legally relevant:** no
- **Summary (DE):** Immatrikulation, Semesterbeitrag, ECTS und International Office.
- **Immatrikulation:** Macht dich offiziell zur/zum Studierenden. Die Frist legt deine Hochschule fest. 
- **Semesterbeitrag:** Wird jedes Semester gezahlt und enthält oft ein Nahverkehrsticket. Jedes Semester ist eine Rückmeldung nötig. 
- **ECTS & Prüfungen:** Leistungspunkte messen den Arbeitsaufwand. Für Prüfungen musst du dich meist gesondert anmelden – prüfe deine Prüfungsordnung. 
- **Wer hilft:**  · International Office deiner Hochschule · Studierendenwerk (Wohnen, Mensa, Beratung)
- **Sources:** daad, studierendenwerke

- [ ] correct  - [ ] needs change  — comments: ______________________

### Arbeiten in Deutschland: Grundlagen / Working in Germany: the basics  `article-work-basics`

- **Kind:** article · **Category:** work · **Legally relevant:** yes
- **Summary (DE):** Vertrag, Probezeit, Gehaltsabrechnung und Sozialversicherung.
- **Arbeitsvertrag:** Lies ihn vor der Unterschrift sorgfältig: Arbeitszeit, Gehalt, Urlaub, Probezeit und Kündigungsfristen. 
- **Gehaltsabrechnung:** Zeigt Bruttogehalt, Steuern und Sozialversicherungsbeiträge (Rente, Arbeitslosen-, Kranken- und Pflegeversicherung). 
- **Deine Rechte:** Mindestlohn, bezahlter Urlaub und Schutz vor Diskriminierung gelten für alle. Aktuelle Beträge veröffentlichen offizielle Stellen. 
- **Sources:** make_it_in_germany, arbeitsagentur

- [ ] correct  - [ ] needs change  — comments: ______________________

### Das deutsche Schulsystem / The German school system  `article-school-system`

- **Kind:** article · **Category:** family · **Legally relevant:** yes
- **Summary (DE):** Schulpflicht, Schularten und Unterschiede zwischen Bundesländern.
- **Schulpflicht:** Es besteht Schulpflicht. Details regeln die Bundesländer. 
- **Schularten:** Nach der Grundschule besuchen Kinder verschiedene weiterführende Schulen. Bezeichnungen und Aufbau unterscheiden sich je Bundesland. 
- **Sprachförderung:** Viele Schulen bieten Vorbereitungs- bzw. Willkommensklassen für Kinder, die Deutsch lernen. 
- **Sources:** kmk

- [ ] correct  - [ ] needs change  — comments: ______________________

### Alltag: Mülltrennung, Pfand & Ruhezeiten / Everyday life: recycling, deposits & quiet hours  `article-everyday-rules`

- **Kind:** article · **Category:** everyday · **Legally relevant:** no
- **Summary (DE):** Gesetze, lokale Regeln und Gepflogenheiten unterscheiden.
- **Mülltrennung (lokale Regel):** Deine Kommune legt Tonnen und Farben fest. Prüfe Hausordnung oder Website der Stadt. 
- **Pfand:** Auf viele Flaschen und Dosen gibt es Pfand, das du an Rückgabeautomaten im Supermarkt zurückbekommst. 
- **Sonntage und Ruhezeiten:** Die meisten Geschäfte sind sonn- und feiertags geschlossen. Ruhezeiten ergeben sich aus Landesrecht, kommunalen Regeln und Hausordnungen. 
- **Sources:** –

- [ ] correct  - [ ] needs change  — comments: ______________________

## 3. Letter glossary

- **Frist** – Zeitraum, bis wann etwas erledigt sein muss. Suche das genaue Datum oder den Zeitraum (z. B. „innerhalb von zwei Wochen“). Lege eine Erinnerung an.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Bescheid** – Verbindliche Entscheidung einer Behörde. Lies den Abschnitt „Rechtsbehelfsbelehrung“: Dort steht, wie und bis wann du widersprechen kannst.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Rechtsbehelfsbelehrung** – Hinweis, wie man gegen eine Entscheidung vorgehen kann. Sie nennt Frist und Stelle für einen Widerspruch – oft ein Monat, aber prüfe immer den Brief.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Widerspruch** – Förmlicher Einspruch gegen eine Entscheidung. Muss meist schriftlich und fristgerecht erfolgen. Beratungsstellen können helfen.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Anhörung** – Anhörung – du darfst dich vor einer Entscheidung äußern. Eine Chance, deine Sicht zu erklären. Beachte das Antwortdatum.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Mahnung** – Zahlungserinnerung. Eine Zahlung ist überfällig. Prüfe, ob die Forderung stimmt – und achte auf gefälschte Mahnungen.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Zahlungsaufforderung** – Aufforderung zu zahlen. Prüfe Betrag, Empfänger (IBAN) und Fälligkeit.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Aktenzeichen** – Geschäftszeichen der Behörde. Gib es bei jeder Antwort oder jedem Anruf an.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Unterlagen nachreichen** – Fehlende Unterlagen einreichen. Der Brief nennt, was fehlt und bis wann.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Vorsprache / Termin** – Persönlicher Termin. Notiere Datum, Uhrzeit, Adresse und mitzubringende Unterlagen.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Beitragsnummer** – Beitragsnummer (z. B. Rundfunkbeitrag). Bewahre sie auf – du brauchst sie für alle Rückfragen.  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Steuer-ID / Identifikationsnummer** – Steuerliche Identifikationsnummer. Kommt in der Regel einmalig nach der Anmeldung. Bewahre den Brief gut auf.  - [ ] correct  - [ ] needs change  — comments: ______________________

## 4. Help contacts

- **mbeon – Migrationsberatung online** – online – source: mbeon  - [ ] correct  - [ ] needs change  — comments: ______________________
- **TelefonSeelsorge – jemand zum Reden** – 0800 111 0 111, 0800 111 0 222, 116 123 – source: telefonseelsorge  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Hilfetelefon „Gewalt gegen Frauen“** – 116 016 – source: hilfetelefon  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Nummer gegen Kummer** – 116 111, 0800 111 0 550 – source: nummergegenkummer  - [ ] correct  - [ ] needs change  — comments: ______________________

## 5. Local resources (pilot)

- **Darmstadt: Termin buchen: Melde- und Passwesen** – https://tevis.ekom21.de/stdar/select2?md=4 (Auf der offiziellen Startseite darmstadt.de verlinkt, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: Kita-Portal Darmstadt** – https://kinderbetreuung.darmstadt.de/ (Auf der offiziellen Startseite darmstadt.de verlinkt, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: Schulen in Darmstadt** – https://www.darmstadt.de/leben/bildung/schulen (Offizielle Seite aufgerufen und geprüft, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: Stadt Darmstadt – Service** – https://www.darmstadt.de (Offizielle Seite aufgerufen und geprüft, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: h_da – International** – https://h-da.de/hochschule/international (Offizielle Seite aufgerufen und geprüft, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: h_da – Beratung international** – https://h-da.de/studium/beratung/studienberatung/beratung-international (Offizielle Seite aufgerufen und geprüft, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt: TU Darmstadt – Studieren** – https://www.tu-darmstadt.de/studieren/index.de.jsp (Offizielle Seite aufgerufen und geprüft, 2026-12-02)  - [ ] correct  - [ ] needs change  — comments: ______________________

## 6. Official sources

- **Bundesmeldegesetz, § 17 (BMG)** – https://www.gesetze-im-internet.de/bmg/__17.html – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Aufenthaltsgesetz, § 81 (AufenthG)** – https://www.gesetze-im-internet.de/aufenthg_2004/__81.html – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Auswärtiges Amt – Visainformationen** – https://www.auswaertiges-amt.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Make it in Germany – Portal der Bundesregierung für Fachkräfte** – https://www.make-it-in-germany.com – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Bundesamt für Migration und Flüchtlinge (BAMF)** – https://www.bamf.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **DAAD – Deutscher Akademischer Austauschdienst** – https://www.daad.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Anerkennung in Deutschland – Informationsportal** – https://www.anerkennung-in-deutschland.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Bundesagentur für Arbeit (inkl. Familienkasse)** – https://www.arbeitsagentur.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Verwaltungsportal des Bundes – Leistungen und Behörden finden** – https://verwaltung.bund.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Rundfunkbeitrag – ARD ZDF Deutschlandradio Beitragsservice** – https://www.rundfunkbeitrag.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Verbraucherzentralen** – https://www.verbraucherzentrale.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **116117 – Ärztlicher Bereitschaftsdienst** – https://www.116117.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Bundeszentralamt für Steuern – Steuer-ID** – https://www.bzst.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Deutsches Studierendenwerk** – https://www.studierendenwerke.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Bundesministerium für Gesundheit** – https://www.bundesgesundheitsministerium.de – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Kultusministerkonferenz (KMK)** – https://www.kmk.org – last checked: never  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Wissenschaftsstadt Darmstadt – offizielle Website** – https://www.darmstadt.de – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Darmstadt – Schulen** – https://www.darmstadt.de/leben/bildung/schulen – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Hochschule Darmstadt (h_da) – International** – https://h-da.de/hochschule/international – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **TU Darmstadt – Studieren** – https://www.tu-darmstadt.de/studieren/index.de.jsp – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **mbeon – Migrationsberatung online** – https://www.mbeon.de – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Hilfetelefon „Gewalt gegen Frauen“** – https://www.hilfetelefon.de – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **TelefonSeelsorge** – https://www.telefonseelsorge.de – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
- **Nummer gegen Kummer – Kinder, Jugendliche, Eltern** – https://www.nummergegenkummer.de – last checked: 2026-12-02  - [ ] correct  - [ ] needs change  — comments: ______________________
