import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/server/env";
import { logger } from "@/server/logger";

export type EmailResult = { sent: true; id: string } | { sent: false; reason: "not_configured" | "error" };

export function isEmailConfigured(): boolean {
  const env = serverEnv();
  return Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Einfaches, barrierearmes E-Mail-Layout (alle Inhalte werden escaped). */
export function renderEmail(opts: { title: string; paragraphs: string[]; cta?: { label: string; url: string } }) {
  const ps = opts.paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.5">${escapeHtml(p)}</p>`).join("");
  const cta = opts.cta
    ? `<p style="margin:20px 0"><a href="${escapeHtml(opts.cta.url)}" style="background:#13254a;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">${escapeHtml(opts.cta.label)}</a></p>`
    : "";
  const html = `<!doctype html><html lang="de"><body style="font-family:Arial,Helvetica,sans-serif;color:#1a2238;background:#f5f7fa;padding:24px">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e3e7ee;border-radius:10px;padding:24px">
<p style="font-weight:bold;color:#13254a;margin:0 0 16px">AuftragPilot AI</p>
<h1 style="font-size:18px;margin:0 0 12px">${escapeHtml(opts.title)}</h1>${ps}${cta}
<p style="font-size:12px;color:#6b7280;margin-top:24px">Sie erhalten diese E-Mail, weil Sie E-Mail-Benachrichtigungen aktiviert haben oder eingeladen wurden. Einstellungen ändern: Einstellungen → Benachrichtigungen.</p>
</div></body></html>`;
  const text = [opts.title, "", ...opts.paragraphs, ...(opts.cta ? ["", `${opts.cta.label}: ${opts.cta.url}`] : [])].join("\n");
  return { html, text };
}

export async function sendEmail(to: string, subject: string, content: { html: string; text: string }): Promise<EmailResult> {
  const env = serverEnv();
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { sent: false, reason: "not_configured" };
  try {
    const resend = new Resend(env.RESEND_API_KEY);
    const { data, error } = await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html: content.html, text: content.text });
    if (error || !data) {
      logger.warn("email_send_failed", { code: error?.name ?? "unknown" });
      return { sent: false, reason: "error" };
    }
    return { sent: true, id: data.id };
  } catch {
    logger.warn("email_send_exception");
    return { sent: false, reason: "error" };
  }
}
