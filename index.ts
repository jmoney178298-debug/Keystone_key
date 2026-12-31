import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { eq } from "drizzle-orm";
import fs from "node:fs";
import { auth } from "./auth";
import { db, dbReady } from "./db";
import { keystone } from "./keystone";
import { lifetimeAccess, partnerAccess, setupFees, subscriptions } from "./schema";

const OWNER = (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
const app = new Hono();

/** Loud startup warning for missing env vars. A missing price or webhook
 * secret used to fail silently — free trials with no $1.99 fee, webhooks
 * 400ing, house commissions stopping — with nothing in the logs. This
 * doesn't refuse to start (some vars are legitimately optional), but a
 * deploy with these lines in the log needs a Render env fix, not a shrug. */
const REQUIRED_ENV = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_BASIC", "STRIPE_PRICE_PRO", "STRIPE_PRICE_PROPLUS", "STRIPE_PRICE_SETUP_FEE", "STRIPE_PRICE_LIFETIME", "STRIPE_PRICE_PARTNER_YEARLY", "OWNER_EMAIL", "BETTER_AUTH_SECRET", "APP_URL"];
for (const v of REQUIRED_ENV) {
  if (!process.env[v]) console.error(`[env] WARNING: ${v} is not set — ${v === "STRIPE_PRICE_SETUP_FEE" ? "the $1.99 setup-fee gate is OFF (free trials)" : v === "STRIPE_WEBHOOK_SECRET" ? "Stripe webhooks will fail signature checks" : v === "OWNER_EMAIL" ? "no owner account (admin + house commissions disabled)" : v === "BETTER_AUTH_SECRET" ? "sessions may reset on every deploy and stored integration keys may become undecryptable" : "this feature is disabled"}. Set it in Render env.`);
}

app.get("/health", (c) => c.text("ok"));
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.route("/", keystone);

// The Keystone app itself: owner or active subscribers only. Served from /private, never from /public.
// Stripe sends buyers here after checkout. Redirect into the app (preserving the result) instead of 404ing.
app.get("/app/billing", (c) => {
  const status = c.req.query("status");
  return c.redirect(`/app${status ? `?billing=${encodeURIComponent(status)}` : ""}`);
});

app.get("/app", async (c) => {  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session?.user) return c.redirect("/#login");
  const isOwner = OWNER !== "" && (session.user.email ?? "").toLowerCase() === OWNER;
  if (!isOwner) {
    const [part] = await db.select().from(partnerAccess).where(eq(partnerAccess.userId, session.user.id));
    const [life] = await db.select().from(lifetimeAccess).where(eq(lifetimeAccess.userId, session.user.id));
    if (!part && !life) {
      const [s] = await db.select().from(subscriptions).where(eq(subscriptions.userId, session.user.id));
      if (!s || !["active", "trialing"].includes(s.status)) {
        // New signups must reach Billing to pay the one-time setup fee before a
        // trial can start. Let fee-owers into the app; the billing view collects
        // the fee and the API still enforces an active subscription.
        if (process.env.STRIPE_PRICE_SETUP_FEE) {
          const [fee] = await db.select().from(setupFees).where(eq(setupFees.userId, session.user.id));
          if (!fee) {
            c.header("Cache-Control", "no-store");
            return c.html(fs.readFileSync("app.html", "utf8"));
          }
        }
        return c.redirect("/#account");
      }
    }
  }
  c.header("Cache-Control", "no-store");
  return c.html(fs.readFileSync("app.html", "utf8"));
});

app.get("/pwa/:name", (c) => {
  const name = c.req.param("name");
  if (!/^[\w.-]+\.(png|json|js)$/.test(name)) return c.text("Not found", 404);
  const p = `pwa/${name}`;
  if (!fs.existsSync(p)) return c.text("Not found", 404);
  const type = name.endsWith(".json") ? "application/manifest+json" : name.endsWith(".js") ? "application/javascript" : "image/png";
  return c.body(fs.readFileSync(p), 200, { "Content-Type": type, "Cache-Control": "public, max-age=86400" });
});

app.get("/shots/:name", (c) => {
  const name = c.req.param("name");
  if (!/^[\w-]+\.png$/.test(name)) return c.text("Not found", 404);
  const p = `shots/${name}`;
  if (!fs.existsSync(p)) return c.text("Not found", 404);
  return c.body(fs.readFileSync(p), 200, { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" });
});

app.get("/", (c) => c.html(fs.readFileSync("index.html", "utf8")));

// SEO/GEO discoverability files
app.get("/robots.txt", (c) => c.body(fs.readFileSync("robots.txt", "utf8"), 200, { "Content-Type": "text/plain", "Cache-Control": "public, max-age=86400" }));
app.get("/ads.txt", (c) => c.body(fs.readFileSync("ads.txt", "utf8"), 200, { "Content-Type": "text/plain", "Cache-Control": "public, max-age=86400" }));
app.get("/founder.jpg", (c) => {
  const fp = "founder.jpg";
  if (!fs.existsSync(fp)) return c.notFound();
  return new Response(fs.readFileSync(fp), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400" } });
});
app.get("/sitemap.xml", async (c) => {
  // Dynamic sitemap: homepage + every synced blog post.
  let urls = `  <url><loc>https://www.javarez.com/</loc><lastmod>2026-12-08</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n`;
  urls += `  <url><loc>https://www.javarez.com/blog</loc><changefreq>daily</changefreq><priority>0.8</priority></url>\n`;
  urls += `  <url><loc>https://www.javarez.com/team</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
  urls += `  <url><loc>https://www.javarez.com/meo</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
  for (const slug of ["free", "vanta", "affiliate", "alk"]) urls += `  <url><loc>https://www.javarez.com/go/${slug}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
  try {
    const { db } = await import("./db");
    const { blgPosts } = await import("./schema");
    const posts = await db.select({ slug: blgPosts.slug, updatedAt: blgPosts.updatedAt }).from(blgPosts);
    for (const p of posts) {
      const lastmod = p.updatedAt ? new Date(p.updatedAt).toISOString().slice(0, 10) : "2026-12-08";
      urls += `  <url><loc>https://www.javarez.com/blog/${p.slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>\n`;
    }
  } catch { /* sitemap still serves the homepage */ }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>`;
  return c.body(xml, 200, { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" });
});
app.get("/llms.txt", (c) => c.body(fs.readFileSync("llms.txt", "utf8"), 200, { "Content-Type": "text/plain", "Cache-Control": "public, max-age=86400" }));

const port = Number(process.env.PORT ?? 3000);
// Create the tables before accepting requests (Turso is async now).
await dbReady;
serve({ fetch: app.fetch, port, hostname: "0.0.0.0" });
console.log(`Keystone listening on ${port}`);
