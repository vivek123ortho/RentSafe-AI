import nodemailer from "nodemailer";

/**
 * Creates a reusable transporter using SMTP credentials from .env.
 * For Gmail: enable 2FA and generate an "App Password" — regular passwords won't work.
 */
const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false, // true for port 465, false for 587 (STARTTLS)
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
  });

/**
 * Sends email via Brevo's HTTPS API (works on Render free tier where outbound
 * SMTP ports are blocked, and allows sending to any recipient after verifying
 * a single sender email — no custom domain required).
 */
const sendWithBrevo = async ({ to, subject, html }) => {
  const fromEmail = process.env.BREVO_FROM_EMAIL || process.env.EMAIL_USER;
  const fromName = process.env.BREVO_FROM_NAME || "RentSafe AI";

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo API failed (${res.status}): ${body || res.statusText}`);
  }
};

/**
 * Sends email via Resend's HTTPS API (works on Render free tier where outbound
 * SMTP ports are blocked). Uses Node's built-in fetch — no extra package needed.
 */
const sendWithResend = async ({ to, subject, html }) => {
  const from = process.env.RESEND_FROM || process.env.EMAIL_FROM || "RentSafe AI <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend API failed (${res.status}): ${body || res.statusText}`);
  }
};

/**
 * Generic send function. Priority:
 *   1. Brevo HTTPS API (BREVO_API_KEY) — free, sends to any recipient on Render Free
 *   2. Resend HTTPS API (RESEND_API_KEY)
 *   3. Nodemailer SMTP fallback (local development)
 */
export const sendEmail = async ({ to, subject, html }) => {
  if (process.env.BREVO_API_KEY) {
    await sendWithBrevo({ to, subject, html });
    return;
  }

  if (process.env.RESEND_API_KEY) {
    await sendWithResend({ to, subject, html });
    return;
  }

  const transporter = createTransporter();
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
};

/**
 * Shared branded wrapper for all transactional emails (Phase 8). Uses a
 * solid brand-blue header background (rather than a CSS gradient) since
 * gradient background support is inconsistent across email clients —
 * `background-color` is universally supported as a safe fallback, and a
 * gradient is layered on top for clients that do support it (Apple Mail,
 * most webmail). Local SVG assets can't be referenced from an email (no
 * public URL to point to outside a deployed environment), so the brand
 * mark here is styled text rather than an image.
 */
const emailLayout = ({ preheader, bodyHtml }) => `
  <div style="font-family: -apple-system, Arial, sans-serif; max-width: 480px; margin: auto; border: 1px solid #eef2f7; border-radius: 12px; overflow: hidden;">
    <div style="background-color: #3366ff; background-image: linear-gradient(135deg, #3366ff 0%, #14b8a6 100%); padding: 24px 28px;">
      <span style="color: #ffffff; font-size: 20px; font-weight: 700;">RentSafe <span style="opacity:0.85;">AI</span></span>
    </div>
    <div style="padding: 28px; color: #1f2937;">
      ${bodyHtml}
    </div>
    <div style="padding: 16px 28px; background-color: #f9fafb; border-top: 1px solid #eef2f7;">
      <p style="margin: 0; color: #9ca3af; font-size: 12px;">
        © ${new Date().getFullYear()} RentSafe AI · Find Safe Rentals. Avoid Scams.
      </p>
    </div>
  </div>
  ${preheader ? `<span style="display:none;max-height:0;overflow:hidden;">${preheader}</span>` : ""}
`;

export const sendVerificationEmail = async (to, name, verifyUrl) => {
  await sendEmail({
    to,
    subject: "Verify your RentSafe AI account",
    html: emailLayout({
      preheader: "Verify your email to activate your RentSafe AI account.",
      bodyHtml: `
        <h2 style="margin-top:0;">Hi ${name}, welcome to RentSafe AI 👋</h2>
        <p>Please verify your email address to activate your account.</p>
        <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background-color:#3366ff;background-image:linear-gradient(135deg, #3366ff 0%, #14b8a6 100%);color:#fff;text-decoration:none;border-radius:8px;margin-top:12px;font-weight:600;">
          Verify Email
        </a>
        <p style="margin-top:16px;color:#666;font-size:13px;">This link expires in 24 hours. If you didn't create this account, you can ignore this email.</p>
      `,
    }),
  });
};

export const sendPasswordResetEmail = async (to, name, resetUrl) => {
  await sendEmail({
    to,
    subject: "Reset your RentSafe AI password",
    html: emailLayout({
      preheader: "Reset your RentSafe AI password.",
      bodyHtml: `
        <h2 style="margin-top:0;">Hi ${name},</h2>
        <p>We received a request to reset your password. Click below to set a new one:</p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background-color:#3366ff;background-image:linear-gradient(135deg, #3366ff 0%, #14b8a6 100%);color:#fff;text-decoration:none;border-radius:8px;margin-top:12px;font-weight:600;">
          Reset Password
        </a>
        <p style="margin-top:16px;color:#666;font-size:13px;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
      `,
    }),
  });
};

export const sendBookingRequestEmail = async (to, ownerName, { studentName, propertyTitle, visitDate, visitTime }) => {
  await sendEmail({
    to,
    subject: "New visit request — RentSafe AI",
    html: emailLayout({
      preheader: `${studentName} requested a visit to ${propertyTitle}.`,
      bodyHtml: `
        <h2 style="margin-top:0;">Hi ${ownerName},</h2>
        <p><strong>${studentName}</strong> requested a visit to <strong>${propertyTitle}</strong> on ${new Date(visitDate).toLocaleDateString()} at ${visitTime}.</p>
        <p style="margin-top:16px;color:#666;font-size:13px;">Log in to RentSafe AI to confirm or decline this request.</p>
      `,
    }),
  });
};
