// Sends email through a provider's web API (HTTPS). Render's free plan blocks normal SMTP ports, so SMTP is not used.
// Brevo:  BREVO_API_KEY   Resend: RESEND_API_KEY   Development: EMAIL_DEBUG_LOG=1 prints the email in the server console.
export function mailMode() {
  const forced = (process.env.EMAIL_PROVIDER || '').toLowerCase();
  if (forced === 'brevo' && process.env.BREVO_API_KEY) return 'brevo';
  if (forced === 'resend' && process.env.RESEND_API_KEY) return 'resend';
  if (process.env.BREVO_API_KEY) return 'brevo';
  if (process.env.RESEND_API_KEY) return 'resend';
  if (process.env.EMAIL_DEBUG_LOG === '1') return 'console';
  return 'off';
}
export const mailReady = () => mailMode() !== 'off';

export function parseFrom(value) {
  const m = /^(.*)<([^>]+)>\s*$/.exec(value || '');
  if (m) return { name: m[1].trim().replace(/^"|"$/g, '') || 'Tiv Assistant - Wasem', email: m[2].trim() };
  return { name: 'Tiv Assistant - Wasem', email: String(value || '').trim() };
}

export async function sendMail({ to, subject, text, html }) {
  const mode = mailMode();
  if (mode === 'off') return { sent: false, mode };
  if (mode === 'console') {
    console.log(`\n[email to ${to}] ${subject}\n${text}\n`);
    return { sent: true, mode };
  }
  const from = parseFrom(process.env.EMAIL_FROM || 'Tiv Assistant - Wasem <no-reply@frankiecode.org.ng>');
  const replyTo = process.env.EMAIL_REPLY_TO || 'info@frankiecode.org.ng';
  let res;
  if (mode === 'resend') {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `${from.name} <${from.email}>`, to: [to], subject, text, html, reply_to: replyTo }),
      signal: AbortSignal.timeout(20000),
    });
  } else {
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: from, to: [{ email: to }], replyTo: { email: replyTo }, subject, textContent: text, htmlContent: html }),
      signal: AbortSignal.timeout(20000),
    });
  }
  if (!res.ok) throw new Error(`Email provider error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return { sent: true, mode };
}
