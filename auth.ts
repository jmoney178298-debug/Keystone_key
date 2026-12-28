import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { google, apple, facebook } from "better-auth/social-providers";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { db } from "./db";
import { dbPath } from "./db";
import { account, session, user, verification } from "./schema";

function authSecret() {
  if (process.env.BETTER_AUTH_SECRET) return process.env.BETTER_AUTH_SECRET;
  // On Render the filesystem is ephemeral: a generated secret written to
  // disk vanishes on redeploy, invalidating every session AND making all
  // stored integration keys undecryptable. Fail fast in production
  // instead of silently generating one. (Local dev still gets a file
  // secret so the app runs without env setup.)
  if (process.env.NODE_ENV === "production") {
    throw new Error("BETTER_AUTH_SECRET is not set. Set it in Render env — sessions and stored integration keys depend on it staying stable across deploys.");
  }
  const file = path.join(path.dirname(dbPath), ".auth-secret");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  const s = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(file, s, { mode: 0o600 });
  return s;
}

const APP_URL = (process.env.APP_URL || "https://www.getaiu.online").replace(/\/$/, "");

/** Every origin the app can be reached on. Better Auth rejects sign-in/sign-up
 *  from any origin not listed here ("Invalid origin"), so this must include the
 *  canonical domain, the root domain, and the Render URL — not just APP_URL. */
const TRUSTED_ORIGINS = Array.from(new Set([
  APP_URL,
  "https://www.getaiu.online",
  "https://getaiu.online",
  "https://www.javarez.com",
  "https://javarez.com",
  "https://keystone-key.onrender.com",
]));

/** Password-reset email via Resend (same infra as lead notifications). */
async function sendResetPasswordEmail(to: string, token: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("[auth] RESEND_API_KEY not set — password reset email not sent to", to);
    return;
  }
  const from = process.env.NOTIFY_FROM || "Javarez <notifications@getaiu.online>";
  const resetUrl = `${APP_URL}/#reset?token=${encodeURIComponent(token)}`;
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: "Reset your Javarez password",
        text: `You asked to reset your Javarez password. Click the link below (valid for 1 hour):\n\n${resetUrl}\n\nIf you didn't ask for this, ignore this email — your password stays the same.`,
      }),
    });
  } catch (e: any) {
    console.error("[auth] password-reset email network error for", to, String(e?.message || ""));
    return;
  }
  if (!res.ok) {
    // A failed send used to be silent — the user just never got the email
    // and had no way to know why. Log it loudly (status + reason); the
    // usual cause is an unverified sender domain in Resend.
    const body = await res.text().catch(() => "");
    console.error("[auth] password-reset email FAILED for", to, "status", res.status, body.slice(0, 300));
  }
}

/** Social providers are env-gated: a button only appears when its credentials are set.
 *  GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET — Google Cloud Console → APIs & Services → Credentials (OAuth client, Web)
 *  APPLE_CLIENT_ID / APPLE_CLIENT_SECRET — Apple Developer → Identifiers (Services ID) + key for client-secret JWT
 *  FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET — Meta for Developers → your app → Facebook Login
 *  NOTE: Instagram has no standalone third-party login — Meta folded it into Facebook Login.
 *  The Instagram button reuses the Facebook/Meta OAuth app, which is the official path. */
const socialProviders: Record<string, any> = {};
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = google({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  });
}
if (process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET) {
  const appleCfg: Record<string, any> = {
    clientId: process.env.APPLE_CLIENT_ID,
    clientSecret: process.env.APPLE_CLIENT_SECRET,
  };
  if (process.env.APPLE_TEAM_ID) appleCfg.teamId = process.env.APPLE_TEAM_ID;
  if (process.env.APPLE_KEY_ID) appleCfg.keyId = process.env.APPLE_KEY_ID;
  if (process.env.APPLE_PRIVATE_KEY) appleCfg.privateKey = process.env.APPLE_PRIVATE_KEY.replace(/\\n/g, "\n");
  socialProviders.apple = apple(appleCfg);
}
if (process.env.FACEBOOK_CLIENT_ID && process.env.FACEBOOK_CLIENT_SECRET) {
  socialProviders.facebook = facebook({
    clientId: process.env.FACEBOOK_CLIENT_ID,
    clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
  });
}

/** Which social buttons the login page should render (mirrors the env-gated providers above). */
export function enabledSocialProviders(): string[] {
  const out: string[] = [];
  if (socialProviders.google) out.push("google");
  if (socialProviders.apple) out.push("apple");
  if (socialProviders.facebook) { out.push("facebook"); out.push("instagram"); } // Instagram runs through the Meta/Facebook OAuth app
  return out;
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: { user, session, account, verification },
  }),
  baseURL: process.env.APP_URL || "https://www.getaiu.online",
  secret: authSecret(),
  trustedOrigins: TRUSTED_ORIGINS,
  advanced: { ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    sendResetPassword: async ({ user, token }) => {
      await sendResetPasswordEmail(user.email, token);
    },
    resetPasswordTokenExpiresIn: 3600, // 1 hour
  },
  ...(Object.keys(socialProviders).length ? { socialProviders } : {}),
});
