import { logger } from "@/lib/logger";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{ filename: string; content: string }>;
};

export type SendEmailResult =
  | { sent: true; id: string | null }
  | { sent: false; reason: "not_configured" | "disabled" | "error" };

const EMAIL_TIMEOUT_MS = 10_000;

/**
 * Email is optional locally so demo mode and tests keep working without
 * credentials. In production, set RESEND_API_KEY and RESEND_FROM_EMAIL.
 */
export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.RESEND_FROM_EMAIL?.trim(),
  );
}

/**
 * Notification and weekly report emails are opt-in. Setting Resend keys
 * alone does not start sending them; set EMAIL_NOTIFICATIONS_ENABLED=true
 * when the team is ready to receive them.
 */
export function areNotificationEmailsEnabled(): boolean {
  return process.env.EMAIL_NOTIFICATIONS_ENABLED?.trim() === "true";
}

/**
 * Sends one transactional email through Resend's REST API. Uses fetch so the
 * app does not need an extra SDK dependency. Returns a not-configured result
 * instead of throwing when email is not set up, so signup and password reset
 * never fail in local demo mode.
 */
export async function sendEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !from) {
    logger.warn("Email is not configured; skipping send.");
    return { sent: false, reason: "not_configured" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        ...(input.text ? { text: input.text } : {}),
        ...(input.attachments && input.attachments.length > 0
          ? { attachments: input.attachments }
          : {}),
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });

    if (!response.ok) {
      logger.warn("Resend email failed.", { status: response.status });
      return { sent: false, reason: "error" };
    }

    const data = (await response.json().catch(() => ({}))) as { id?: string };
    return { sent: true, id: data.id ?? null };
  } catch (error) {
    logger.warn("Resend email request failed.", {
      error: error instanceof Error ? error.message : String(error),
    });
    return { sent: false, reason: "error" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function emailLayout(input: {
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#eef0f7;font-family:Inter,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3e6eb;border-radius:16px;">
      <tr>
        <td style="padding:32px;">
          <p style="margin:0 0 8px;font-size:13px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#5b6472;">BuildTrail</p>
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827;">${escapeHtml(input.heading)}</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#374151;">${input.body}</p>
          <a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#3347e8;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;">${escapeHtml(input.ctaLabel)}</a>
          <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#5b6472;">If the button does not work, copy this link into your browser:<br /><a href="${escapeHtml(input.ctaUrl)}" style="color:#3347e8;word-break:break-all;">${escapeHtml(input.ctaUrl)}</a></p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function deliverVerificationEmail(input: {
  to: string;
  name: string;
  url: string;
}): Promise<SendEmailResult> {
  const html = emailLayout({
    heading: "Verify your email",
    body: `Hi ${escapeHtml(input.name)}, confirm your email address to finish setting up your BuildTrail account. This link expires in one hour.`,
    ctaLabel: "Verify email",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: "Verify your BuildTrail email",
    html,
    text: `Hi ${input.name}, verify your BuildTrail email: ${input.url}`,
  });
}

export async function deliverPasswordResetEmail(input: {
  to: string;
  name: string;
  url: string;
}): Promise<SendEmailResult> {
  const html = emailLayout({
    heading: "Reset your password",
    body: `Hi ${escapeHtml(input.name)}, we received a request to reset your BuildTrail password. This link expires in one hour. If you did not request it, you can ignore this email.`,
    ctaLabel: "Reset password",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: "Reset your BuildTrail password",
    html,
    text: `Hi ${input.name}, reset your BuildTrail password: ${input.url}`,
  });
}

export async function deliverTeamInviteEmail(input: {
  to: string;
  organisationName: string;
  roleLabel: string;
  inviterName: string;
  url: string;
}): Promise<SendEmailResult> {
  const html = emailLayout({
    heading: `Join ${input.organisationName} on BuildTrail`,
    body: `Hi, ${escapeHtml(input.inviterName)} invited you to join ${escapeHtml(input.organisationName)} as ${escapeHtml(input.roleLabel)}. This link expires in seven days.`,
    ctaLabel: "Accept invitation",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: `You are invited to ${input.organisationName} on BuildTrail`,
    html,
    text: `${input.inviterName} invited you to ${input.organisationName} on BuildTrail as ${input.roleLabel}: ${input.url}`,
  });
}

export async function deliverNotificationEmail(input: {
  to: string;
  name: string;
  title: string;
  body: string;
  url: string;
}): Promise<SendEmailResult> {
  if (!areNotificationEmailsEnabled()) {
    return { sent: false, reason: "disabled" };
  }
  const html = emailLayout({
    heading: input.title,
    body: `Hi ${escapeHtml(input.name)}, ${escapeHtml(input.body)}`,
    ctaLabel: "Open BuildTrail",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: input.title,
    html,
    text: `Hi ${input.name}, ${input.body} ${input.url}`,
  });
}

export type WeeklyReportEmailSummary = {
  totalAmbassadors: number;
  activeAmbassadors: number;
  events: number;
  uniqueRegistrations: number;
  attendance: number;
  attendanceConversionPercent: number | null;
  verifiedApiActivations: number | null;
  projectSubmissions: number;
  verifiedProjects: number;
};

export async function deliverWeeklyReportEmail(input: {
  to: string;
  name: string;
  organisationName: string;
  summary: WeeklyReportEmailSummary;
  url: string;
}): Promise<SendEmailResult> {
  if (!areNotificationEmailsEnabled()) {
    return { sent: false, reason: "disabled" };
  }
  const summary = input.summary;
  const rows: Array<[string, string]> = [
    [
      "Ambassadors",
      `${summary.activeAmbassadors} active of ${summary.totalAmbassadors}`,
    ],
    ["Events", String(summary.events)],
    ["Unique registrations", String(summary.uniqueRegistrations)],
    ["Attendance", String(summary.attendance)],
    [
      "Verified API activations",
      summary.verifiedApiActivations === null
        ? "Not connected"
        : String(summary.verifiedApiActivations),
    ],
    [
      "Projects",
      `${summary.verifiedProjects} verified of ${summary.projectSubmissions}`,
    ],
  ];
  const list = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#5b6472;">${escapeHtml(label)}</td><td style="padding:4px 0;font-weight:600;color:#111827;">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const html = emailLayout({
    heading: `Weekly report for ${input.organisationName}`,
    body: `Hi ${escapeHtml(input.name)}, here is the last 7 days for ${escapeHtml(input.organisationName)}.<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px;font-size:14px;">${list}</table>`,
    ctaLabel: "Open weekly report",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: `Weekly report for ${input.organisationName}`,
    html,
    text: `Hi ${input.name}, the weekly report for ${input.organisationName} is ready: ${rows.map(([label, value]) => `${label}: ${value}`).join(", ")}. ${input.url}`,
  });
}

export async function deliverScheduledExportEmail(input: {
  to: string;
  name: string;
  organisationName: string;
  datasetLabel: string;
  filename: string;
  content: string;
  url: string;
}): Promise<SendEmailResult> {
  if (!areNotificationEmailsEnabled()) {
    return { sent: false, reason: "disabled" };
  }
  const html = emailLayout({
    heading: `Scheduled export for ${input.organisationName}`,
    body: `Hi ${escapeHtml(input.name)}, your scheduled ${escapeHtml(input.datasetLabel)} export is attached. Open BuildTrail to manage scheduled exports.`,
    ctaLabel: "Open BuildTrail",
    ctaUrl: input.url,
  });
  return sendEmail({
    to: input.to,
    subject: `Scheduled export: ${input.datasetLabel} for ${input.organisationName}`,
    html,
    text: `Hi ${input.name}, your scheduled ${input.datasetLabel} export for ${input.organisationName} is attached. ${input.url}`,
    attachments: [
      {
        filename: input.filename,
        content: Buffer.from(input.content, "utf8").toString("base64"),
      },
    ],
  });
}
