import "server-only";
import { randomBytes } from "node:crypto";
import http2 from "node:http2";
import { PKPass } from "passkit-generator";
import { Resvg } from "@resvg/resvg-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createWalletToken } from "@/lib/qr-token";
import { publicEnv, serverEnv } from "@/lib/env";

/**
 * Apple Wallet (PassKit)
 * ----------------------
 * - erzeugt signierte .pkpass-Dateien (storeCard) mit Stempel-Grafik
 * - beantwortet Apples Web-Service (Geräte registrieren, aktuelle Pässe)
 * - benachrichtigt Geräte per APNs, wenn sich der Kartenstand ändert
 *
 * Benötigt ein Apple-Developer-Konto (Pass Type ID + Zertifikat), siehe README.
 */

function b64pem(value: string | undefined) {
  if (!value) return "";
  const v = value.trim();
  return v.startsWith("-----BEGIN") ? v.replace(/\\n/g, "\n") : Buffer.from(v, "base64").toString("utf8");
}

export function appleWalletConfig() {
  const e = process.env;
  return {
    passTypeId: e.APPLE_PASS_TYPE_ID ?? "",
    teamId: e.APPLE_TEAM_ID ?? "",
    signerCert: b64pem(e.APPLE_PASS_CERT),
    signerKey: b64pem(e.APPLE_PASS_KEY),
    signerKeyPassphrase: e.APPLE_PASS_KEY_PASSPHRASE || undefined,
    wwdr: b64pem(e.APPLE_WWDR_CERT),
    apnsHost: e.APPLE_APNS_HOST || "https://api.push.apple.com",
  };
}

export function isAppleWalletConfigured() {
  const c = appleWalletConfig();
  return Boolean(c.passTypeId && c.teamId && c.signerCert && c.signerKey && c.wwdr && serverEnv().qrSigningSecret);
}

/* ---------------------------------------------------------------- Grafiken */

const ESPRESSO = "#2b1d16";
const GOLD = "#d9b57a";
const CREAM = "#f7f1e8";

function png(svg: string, width: number) {
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: false } }).render().asPng());
}

const BEAN = (fill: string, line: string) =>
  `<ellipse cx="16" cy="16" rx="10.5" ry="14" transform="rotate(35 16 16)" fill="${fill}"/>` +
  `<path d="M9.2 24.6c4.2-2.4 4.6-6.2 6.6-9.4 1.9-3 4.6-4.8 7-7.6" stroke="${line}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;

function iconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${ESPRESSO}"/><g transform="translate(4 4) scale(0.75)">${BEAN(GOLD, ESPRESSO)}</g></svg>`;
}

function logoSvg() {
  // Nur die Bildmarke – der Schriftzug kommt als logoText (systemseitig gerendert)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${BEAN(GOLD, ESPRESSO)}</svg>`;
}

const CUP =
  `<path d="M9 14h20v9.5A8.5 8.5 0 0 1 20.5 32h-3A8.5 8.5 0 0 1 9 23.5V14Z"/>` +
  `<path d="M29 17h2.2a3.8 3.8 0 0 1 0 7.6H28.5" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
  `<path d="M6 34.5h26" stroke-width="2.4" stroke-linecap="round"/>`;

/** Streifen-Grafik (375×123 pt) mit gefüllten/leeren Stempeln */
export function stripSvg(stamps: number, required: number) {
  const W = 375;
  const H = 123;
  const total = Math.max(1, Math.min(required, 30));
  const perRow = total <= 10 ? total : Math.ceil(total / Math.ceil(total / 10));
  const rows = Math.ceil(total / perRow);
  const gap = 8;
  const size = Math.min((W - 32 - gap * (perRow - 1)) / perRow, (H - 24 - gap * (rows - 1)) / rows);
  const r = size / 2;
  const offsetX = (W - (perRow * size + (perRow - 1) * gap)) / 2;
  const offsetY = (H - (rows * size + (rows - 1) * gap)) / 2;
  let circles = "";
  for (let i = 0; i < total; i++) {
    const cx = offsetX + (i % perRow) * (size + gap) + r;
    const cy = offsetY + Math.floor(i / perRow) * (size + gap) + r;
    const filled = i < Math.min(stamps, total);
    const s = (size * 0.62) / 40;
    if (filled) {
      circles += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#g)"/>`;
      circles += `<g transform="translate(${cx - 20 * s} ${cy - 21 * s}) scale(${s})" fill="${ESPRESSO}" stroke="${ESPRESSO}">${CUP}</g>`;
    } else {
      circles += `<circle cx="${cx}" cy="${cy}" r="${r - 0.75}" fill="none" stroke="${CREAM}" stroke-opacity="0.28" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
<defs>
  <radialGradient id="bg" cx="10%" cy="0%" r="120%"><stop offset="0" stop-color="#4a3226"/><stop offset=".55" stop-color="${ESPRESSO}"/><stop offset="1" stop-color="#16100c"/></radialGradient>
  <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${GOLD}"/><stop offset="1" stop-color="#b8936a"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#bg)"/>${circles}</svg>`;
}

/* ---------------------------------------------------------------- Pass */

export interface WalletCardData {
  cardId: string;
  publicId: string;
  shortCode: string;
  walletVersion: number;
  authToken: string;
  name: string;
  stamps: number;
  required: number;
  rewardTitle: string;
  openRewards: string[];
  updatedAt: string;
}

/** Lädt alle Daten für den Pass einer Karte (legt bei Bedarf das Auth-Token an). */
export async function loadWalletCard(where: { customerId: string } | { cardId: string }): Promise<WalletCardData | null> {
  const admin = createAdminClient();
  let q = admin.from("loyalty_cards").select("id, customer_id, public_id, short_code, stamps, wallet_version, wallet_auth_token, updated_at");
  q = "customerId" in where ? q.eq("customer_id", where.customerId) : q.eq("id", where.cardId);
  const { data: card } = await q.maybeSingle();
  if (!card) return null;

  let authToken = card.wallet_auth_token as string | null;
  if (!authToken) {
    authToken = randomBytes(24).toString("base64url");
    await admin.from("loyalty_cards").update({ wallet_auth_token: authToken }).eq("id", card.id).is("wallet_auth_token", null);
    const { data: fresh } = await admin.from("loyalty_cards").select("wallet_auth_token").eq("id", card.id).single();
    authToken = fresh!.wallet_auth_token as string;
  }

  const [{ data: profile }, { data: settings }, { data: rewards }] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", card.customer_id).maybeSingle(),
    admin.from("settings").select("primary_reward_id").maybeSingle(),
    admin
      .from("customer_rewards")
      .select("title, expires_at")
      .eq("customer_id", card.customer_id)
      .eq("status", "available")
      .order("earned_at"),
  ]);
  const { data: reward } = settings?.primary_reward_id
    ? await admin.from("rewards").select("title, stamps_required, active").eq("id", settings.primary_reward_id).maybeSingle()
    : { data: null };
  const now = Date.now();

  return {
    cardId: card.id,
    publicId: card.public_id,
    shortCode: card.short_code,
    walletVersion: card.wallet_version,
    authToken,
    name: profile?.full_name || "Gast",
    stamps: card.stamps,
    required: reward?.active ? reward.stamps_required : 10,
    rewardTitle: reward?.active ? reward.title : "Prämie",
    openRewards: (rewards ?? []).filter((r) => !r.expires_at || new Date(r.expires_at).getTime() > now).map((r) => r.title),
    updatedAt: card.updated_at,
  };
}

export function buildPassJson(d: WalletCardData) {
  const c = appleWalletConfig();
  const remaining = Math.max(0, d.required - d.stamps);
  return {
    formatVersion: 1,
    passTypeIdentifier: c.passTypeId,
    teamIdentifier: c.teamId,
    serialNumber: d.cardId,
    organizationName: "Mokkabaz",
    description: "Mokkabaz Stempelkarte",
    logoText: "MOKKABAZ",
    foregroundColor: "rgb(247, 241, 232)",
    backgroundColor: "rgb(43, 29, 22)",
    labelColor: "rgb(217, 181, 122)",
    sharingProhibited: true,
    webServiceURL: `${publicEnv.siteUrl}/api/wallet/apple`,
    authenticationToken: d.authToken,
    barcodes: [
      {
        format: "PKBarcodeFormatQR",
        message: createWalletToken(d.publicId, d.walletVersion, serverEnv().qrSigningSecret),
        messageEncoding: "iso-8859-1",
        altText: d.shortCode,
      },
    ],
    storeCard: {
      headerFields: [
        { key: "stamps", label: "STEMPEL", value: `${d.stamps}/${d.required}`, changeMessage: "Neuer Stempelstand: %@ ☕" },
      ],
      secondaryFields: [
        {
          key: "progress",
          label: remaining === 0 ? "KARTE VOLL" : `NOCH ${remaining} BIS ZUR PRÄMIE`,
          value: d.rewardTitle,
        },
      ],
      auxiliaryFields: [
        {
          key: "rewards",
          label: "OFFENE PRÄMIEN",
          value: d.openRewards.length,
          changeMessage: "Sie haben jetzt %@ offene Prämie(n)! 🎁",
        },
        { key: "name", label: "KARTENINHABER", value: d.name, textAlignment: "PKTextAlignmentRight" },
      ],
      backFields: [
        {
          key: "open",
          label: "Ihre Prämien",
          value: d.openRewards.length ? d.openRewards.map((t) => `• ${t}`).join("\n") : "Noch keine – sammeln Sie weiter!",
        },
        {
          key: "how",
          label: "So funktioniert's",
          value: "Zeigen Sie diesen Code an der Kasse. Unser Team scannt ihn und vergibt Ihre Stempel. Volle Karte = Prämie.",
        },
        { key: "code", label: "Kartencode", value: d.shortCode },
        { key: "card", label: "Ihre Karte online", value: `${publicEnv.siteUrl}/karte`, attributedValue: `<a href="${publicEnv.siteUrl}/karte">Stempelkarte öffnen</a>` },
        { key: "address", label: "Café Mokkabaz", value: "Darmstädter Str. 12\n64521 Groß-Gerau" },
      ],
    },
  };
}

export function buildPass(d: WalletCardData): Buffer {
  const c = appleWalletConfig();
  const icon = iconSvg();
  const logo = logoSvg();
  const strip = stripSvg(d.stamps, d.required);
  const pass = new PKPass(
    {
      "pass.json": Buffer.from(JSON.stringify(buildPassJson(d))),
      "icon.png": png(icon, 29),
      "icon@2x.png": png(icon, 58),
      "icon@3x.png": png(icon, 87),
      "logo.png": png(logo, 50),
      "logo@2x.png": png(logo, 100),
      "logo@3x.png": png(logo, 150),
      "strip.png": png(strip, 375),
      "strip@2x.png": png(strip, 750),
      "strip@3x.png": png(strip, 1125),
    },
    { wwdr: c.wwdr, signerCert: c.signerCert, signerKey: c.signerKey, signerKeyPassphrase: c.signerKeyPassphrase },
  );
  return pass.getAsBuffer();
}

/* ---------------------------------------------------------------- Web-Service */

/** Prüft "Authorization: ApplePass <token>" gegen die Karte. */
export async function authorizeDevice(request: Request, cardId: string) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("ApplePass ") ? header.slice(10).trim() : "";
  if (!token || !/^[0-9a-f-]{36}$/i.test(cardId)) return false;
  const { data } = await createAdminClient().from("loyalty_cards").select("wallet_auth_token").eq("id", cardId).maybeSingle();
  return Boolean(data?.wallet_auth_token && data.wallet_auth_token === token);
}

/* ---------------------------------------------------------------- Push (APNs) */

function apnsPush(pushTokens: string[]): Promise<string[]> {
  const c = appleWalletConfig();
  return new Promise((resolve) => {
    const gone: string[] = [];
    if (pushTokens.length === 0) return resolve(gone);
    let client: http2.ClientHttp2Session;
    try {
      client = http2.connect(c.apnsHost, { cert: c.signerCert, key: c.signerKey, passphrase: c.signerKeyPassphrase });
    } catch {
      return resolve(gone);
    }
    client.on("error", () => resolve(gone));
    let pending = pushTokens.length;
    const done = () => {
      if (--pending === 0) {
        client.close();
        resolve(gone);
      }
    };
    for (const token of pushTokens) {
      const req = client.request({
        ":method": "POST",
        ":path": `/3/device/${token}`,
        "apns-topic": c.passTypeId,
        "apns-push-type": "background",
        "apns-priority": "5",
      });
      req.setTimeout(8000, () => req.close());
      req.on("response", (h) => {
        if (h[":status"] === 410) gone.push(token);
      });
      req.on("close", done);
      req.on("error", () => undefined);
      req.end("{}");
    }
  });
}

/**
 * Teilt allen Geräten mit installiertem Pass mit, dass sich die Karte geändert hat.
 * Apple fragt daraufhin den aktuellen Pass über den Web-Service ab.
 */
export async function notifyWalletUpdate(where: { customerId: string } | { cardId: string }) {
  if (!isAppleWalletConfigured()) return;
  try {
    const admin = createAdminClient();
    let cardId = "cardId" in where ? where.cardId : null;
    if (!cardId) {
      const { data } = await admin.from("loyalty_cards").select("id").eq("customer_id", (where as { customerId: string }).customerId).maybeSingle();
      cardId = data?.id ?? null;
    }
    if (!cardId) return;
    // Änderungszeitpunkt setzen (auch bei Prämienänderungen ohne Kartenupdate)
    await admin.from("loyalty_cards").update({ updated_at: new Date().toISOString() }).eq("id", cardId);
    const { data: regs } = await admin.from("wallet_registrations").select("push_token").eq("card_id", cardId);
    const tokens = [...new Set((regs ?? []).map((r) => r.push_token))];
    const gone = await apnsPush(tokens);
    if (gone.length) await admin.from("wallet_registrations").delete().in("push_token", gone);
  } catch (err) {
    console.error("[wallet] push failed", err);
  }
}
