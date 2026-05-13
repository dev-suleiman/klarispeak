import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM_EMAIL || "noreply@speakup.app";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export async function sendVerificationEmail(email: string, name: string, token: string) {
  const url = `${APP_URL}/api/auth/verify-email?token=${token}`;
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: "Verify your KlariSpeak account",
    html: `
      <div style="font-family:'Plus Jakarta Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <div style="background:linear-gradient(135deg,#d93025,#b52a21);padding:32px;border-radius:12px;text-align:center;margin-bottom:32px">
          <h1 style="color:white;margin:0;font-size:28px;font-weight:800">KlariSpeak 🎤</h1>
          <p style="color:rgba(255,255,255,0.85);margin:8px 0 0">Practice Out Loud. Grow with Every Word.</p>
        </div>
        <h2 style="font-size:22px;color:#141414">Welcome, ${name}!</h2>
        <p style="color:#666;line-height:1.6">You're one step away from joining thousands of speakers improving their craft. Click the button below to verify your email and get your 75 welcome points.</p>
        <a href="${url}" style="display:inline-block;background:linear-gradient(135deg,#d93025,#b52a21);color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;margin:24px 0">Verify My Email →</a>
        <p style="color:#999;font-size:14px">This link expires in 24 hours. If you didn't create a KlariSpeak account, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(email: string, name: string, token: string) {
  const url = `${APP_URL}/reset-password?token=${token}`;
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: "Reset your KlariSpeak password",
    html: `
      <div style="font-family:'Plus Jakarta Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <h2>Reset your password</h2>
        <p>Hi ${name}, click the link below to reset your password. It expires in 1 hour.</p>
        <a href="${url}" style="display:inline-block;background:#d93025;color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700">Reset Password</a>
        <p style="color:#999;font-size:14px">If you didn't request this, ignore this email. Your password won't change.</p>
      </div>
    `,
  });
}

export async function sendSessionReminderEmail(
  email: string,
  name: string,
  sessionTitle: string,
  sessionId: string,
  scheduledAt: Date
) {
  const url = `${APP_URL}/sessions/${sessionId}`;
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `Reminder: "${sessionTitle}" starts soon`,
    html: `
      <div style="font-family:'Plus Jakarta Sans',sans-serif;max-width:600px;margin:0 auto;padding:40px 20px">
        <h2>Your session starts soon 🎤</h2>
        <p>Hi ${name}, just a reminder that <strong>${sessionTitle}</strong> starts at ${scheduledAt.toLocaleTimeString()}.</p>
        <a href="${url}" style="display:inline-block;background:#d93025;color:white;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700">Join Session</a>
      </div>
    `,
  });
}
