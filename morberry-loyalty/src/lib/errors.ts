import { ApiError } from './api';

const MESSAGES: Record<string, string> = {
  network: 'Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung.',
  invalid_credentials: 'Benutzername oder Passwort ist falsch.',
  too_many_requests: 'Zu viele Versuche. Bitte warte einen Moment.',
  login_required: 'Bitte melde dich an.',
  forbidden: 'Dafür fehlen dir die Rechte.',
  csrf_check_failed: 'Sicherheitsprüfung fehlgeschlagen. Bitte lade die Seite neu.',
  qr_invalid: 'Dieser QR-Code ist keine gültige Morberry-Karte.',
  qr_expired: 'Der QR-Code ist abgelaufen. Bitte die Karte neu öffnen lassen und erneut scannen.',
  qr_already_used: 'Dieser QR-Code wurde bereits verwendet. Bitte den aktuellen Code scannen.',
  qr_revoked: 'Diese Karte wurde gesperrt und neu ausgestellt. Bitte die aktuelle Karte scannen.',
  qr_card_mismatch: 'Der QR-Code gehört zu einer anderen Karte.',
  card_not_found: 'Karte nicht gefunden.',
  reward_ready: 'Die Karte ist voll – bitte zuerst die Gratis-Bowl einlösen.',
  reward_not_ready: 'Für diese Karte ist keine Belohnung offen.',
  invalid_quantity: 'Ungültige Anzahl Stempel.',
  not_your_transaction: 'Du kannst nur deine eigenen Buchungen stornieren.',
  void_window_passed: 'Das Storno-Zeitfenster ist abgelaufen. Bitte wende dich an einen Admin.',
  round_closed: 'Diese Runde wurde bereits abgeschlossen und kann nicht mehr storniert werden.',
  already_voided: 'Diese Buchung wurde bereits storniert.',
  not_voidable: 'Diese Buchung kann nicht storniert werden.',
  invalid_setting: 'Bitte prüfe deine Eingaben.',
  user_exists: 'Diesen Benutzernamen gibt es schon.',
  invalid_username: 'Benutzername: 3–32 Zeichen, nur Kleinbuchstaben, Ziffern, Punkt, Bindestrich, Unterstrich.',
  last_admin: 'Es muss mindestens einen aktiven Admin geben.',
  cannot_change_self: 'Du kannst deine eigene Rolle oder deinen eigenen Zugang nicht ändern.',
  wallet_not_configured: 'Apple Wallet ist noch nicht eingerichtet.',
  privacy_not_accepted: 'Bitte bestätige den Datenschutzhinweis.',
  unauthorized: 'Diese Karte ist nicht mehr gültig.',
};

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'invalid_setting' && err.data.field) return `Bitte prüfe das Feld „${FIELD_LABELS[String(err.data.field)] ?? err.data.field}“.`;
    return MESSAGES[err.code] ?? 'Etwas ist schiefgelaufen. Bitte versuche es erneut.';
  }
  return 'Etwas ist schiefgelaufen. Bitte versuche es erneut.';
}

const FIELD_LABELS: Record<string, string> = {
  stampsPerReward: 'Stempel bis zur Belohnung',
  welcomeStamps: 'Willkommensstempel',
  'reward.title': 'Titel der Belohnung',
  'reward.description': 'Beschreibung',
  'reward.imageUrl': 'Bild-URL',
  maxStampsPerVisit: 'Stempel pro Besuch',
  duplicateWindowSeconds: 'Doppel-Scan-Schutz',
  voidWindowMinutes: 'Storno-Fenster',
};
