/** Verständliche deutsche Meldungen zu den Fehlercodes der Datenbankfunktionen. */
export const ERROR_MESSAGES: Record<string, string> = {
  forbidden: "Keine Berechtigung für diese Aktion.",
  invalid_request: "Ungültige Anfrage.",
  malformed: "Das ist kein gültiger Mokkabaz-Code.",
  bad_signature: "Ungültiger oder manipulierter QR-Code.",
  expired: "Der QR-Code ist abgelaufen. Bitte den Kunden, die Karte neu zu öffnen.",
  card_not_found: "Keine Stempelkarte zu diesem Code gefunden.",
  token_used: "Dieser QR-Code wurde bereits verwendet. Bitte einen frischen Code zeigen lassen.",
  invalid_count: "Ungültige Anzahl an Stempeln.",
  session_not_found: "Scan nicht gefunden. Bitte erneut scannen.",
  session_expired: "Der Scan ist abgelaufen. Bitte erneut scannen.",
  already_stamped: "Für diesen Scan wurde bereits gestempelt.",
  customer_blocked: "Dieses Kundenkonto ist gesperrt.",
  cooldown: "Diese Karte wurde gerade erst gestempelt.",
  reward_not_found: "Prämie nicht gefunden.",
  already_redeemed: "Diese Prämie wurde bereits eingelöst.",
  reward_unavailable: "Diese Prämie ist nicht mehr gültig.",
  negative_balance: "Der Stempelstand darf nicht negativ werden.",
  reason_required: "Bitte eine Begründung angeben.",
  cannot_modify_self: "Das eigene Konto kann hier nicht geändert werden.",
  not_found: "Nicht gefunden.",
  wallet_revoked: "Dieser Wallet-Pass wurde widerrufen. Bitte die aktuelle Karte zeigen lassen.",
  not_configured: "Diese Funktion ist noch nicht eingerichtet.",
};

export function errorMessage(code: string | undefined | null) {
  return (code && ERROR_MESSAGES[code]) || "Aktion fehlgeschlagen. Bitte erneut versuchen.";
}

export const STAMP_KIND_LABEL: Record<string, string> = {
  scan: "Einkauf",
  manual_add: "Gutschrift",
  manual_remove: "Korrektur",
  promotion_bonus: "Aktionsbonus",
  referral_bonus: "Empfehlungsbonus",
  welcome_bonus: "Willkommensbonus",
  reward_unlocked: "Prämie freigeschaltet",
};

export const REWARD_SOURCE_LABEL: Record<string, string> = {
  stamps: "Stempelkarte",
  birthday: "Geburtstag",
  referral: "Empfehlung",
  welcome: "Willkommen",
  manual: "Gutschein",
  promotion: "Aktion",
};

export const REWARD_STATUS_LABEL: Record<string, string> = {
  available: "Verfügbar",
  redeemed: "Eingelöst",
  expired: "Abgelaufen",
  cancelled: "Storniert",
};

export const ROLE_LABEL: Record<string, string> = {
  customer: "Kunde",
  staff: "Mitarbeiter",
  admin: "Administrator",
};
