import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";

/** Better Auth tables (user/session/account/verification). These are the
 *  tables better-auth manages via drizzleAdapter; the matching CREATE TABLE
 *  statements live in db.ts and create them on first boot. Column names
 *  must match better-auth's model fields exactly. */
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});
export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
});
export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});
export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }),
  updatedAt: integer("updatedAt", { mode: "timestamp" }),
});

const createdAt = () => integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date());
const updatedAt = () => integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date());

export const subscriptions = sqliteTable("subscriptions", {
  userId: text("user_id").primaryKey(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  plan: text("plan").notNull().default("basic"),
  status: text("status").notNull().default("incomplete"),
  currentPeriodEnd: integer("current_period_end", { mode: "timestamp" }),
  // Lifetime total actually collected from this subscriber's invoices
  // (incremented on invoice.paid, decremented on refund). This is real
  // money in, not the plan price — a canceled sub with failed payments is $0.
  totalPaidCents: integer("total_paid_cents").notNull().default(0),
  updatedAt: updatedAt(),
});

export const stripeEvents = sqliteTable("stripe_events", {
  id: text("id").primaryKey(),
  createdAt: createdAt(),
});

export const prospects = sqliteTable("prospects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  businessName: text("business_name").notNull(),
  contactName: text("contact_name"),
  email: text("email"),
  phone: text("phone"),
  website: text("website"),
  industry: text("industry"),
  city: text("city"),
  stage: text("stage").notNull().default("new"),
  dealValue: integer("deal_value"),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const leads = sqliteTable("leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  interest: text("interest").notNull(),
  message: text("message"),
  status: text("status").notNull().default("new"),
  createdAt: createdAt(),
});

/** Daily AI request counter per user (cost control). */
export const aiUsage = sqliteTable("ai_usage", {
  userId: text("user_id").notNull(),
  day: text("day").notNull(),
  n: integer("n").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

/** AI-generated lead capture funnels. One row per funnel. */
export const funnels = sqliteTable("funnels", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  /** public URL slug, unique */
  slug: text("slug").notNull().unique(),
  industry: text("industry").notNull(),
  title: text("title").notNull(),
  /** full generated landing page HTML */
  html: text("html").notNull(),
  /** JSON: { google: { headlines[], descriptions[] }, facebook: string } */
  adAngles: text("ad_angles", { mode: "json" }).$type<Record<string, any>>().notNull().default({}),
  /** draft | live */
  status: text("status").notNull().default("draft"),
  /** public page views (incremented on each /f/:slug load) */
  views: integer("views").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Leads captured through a funnel's public opt-in form. Real opt-ins only. */
export const funnelLeads = sqliteTable("funnel_leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  funnelId: integer("funnel_id").notNull(),
  /** funnel owner */
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  city: text("city"),
  state: text("state"),
  ip: text("ip"),
  /** new | claimed */
  status: text("status").notNull().default("new"),
  createdAt: createdAt(),
});

/** Lifetime (one-time purchase) access. Stripe is the source of truth. */
export const lifetimeAccess = sqliteTable("lifetime_access", {
  userId: text("user_id").primaryKey(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  createdAt: createdAt(),
});

/** Partner (yearly subscription) access. Stripe is the source of truth. */
export const partnerAccess = sqliteTable("partner_access", {
  userId: text("user_id").primaryKey(),
  stripeCustomerId: text("stripe_customer_id").notNull(),
  stripeSubscriptionId: text("stripe_subscription_id"),
  createdAt: createdAt(),
});

/** Affiliates: users who refer buyers. Partners are affiliates with tier='partner' (40%). */
export const affiliates = sqliteTable("affiliates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  /** unique referral code, e.g. "KX7Q2M9P" */
  code: text("code").notNull().unique(),
  /** affiliate | partner */
  tier: text("tier").notNull().default("affiliate"),
  /** active | paused */
  status: text("status").notNull().default("active"),
  /** 1 = locked 50% for life (first 15 ladder / first 5 fast-track, or owner grant) */
  elite: integer("elite").notNull().default(0),
  /** ladder | fast | manual (how the lifetime lock was earned) */
  eliteKind: text("elite_kind"),
  /** contact info for payouts/refunds (collected at signup) */
  phone: text("phone"),
  address: text("address"),
  createdAt: createdAt(),
});

/** Partner-submitted product ideas. Ideas become the property of the business; submitting conveys no ownership. */
export const ideas = sqliteTable("ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  /** new | reviewing | shipped | declined */
  status: text("status").notNull().default("new"),
  createdAt: createdAt(),
});

/** Referral attributions + commissions owed. */
export const referrals = sqliteTable("referrals", {  id: integer("id").primaryKey({ autoIncrement: true }),
  affiliateId: integer("affiliate_id").notNull(),
  /** buyer */
  userId: text("user_id").notNull(),
  /** subscription | lifetime | partner */
  kind: text("kind").notNull(),
  /** gross sale amount in cents */
  amountCents: integer("amount_cents").notNull(),
  /** commission earned in cents */
  commissionCents: integer("commission_cents").notNull(),
  /** pending | paid | voided (voided = refunded/never payable) */
  payoutStatus: text("payout_status").notNull().default("pending"),
  stripeEventId: text("stripe_event_id").unique(),
  /** Which subscription this commission belongs to (trial markers and
   * trial conversions). Gates conversion on (user, subscription, kind)
   * instead of a per-buyer flag, so a second trial can't be suppressed
   * by an earlier purchase and out-of-order webhooks can't lose it. */
  stripeSubscriptionId: text("stripe_subscription_id"),
  /** Checkout session id for one-time sales — lets refunds void the
   * matching commission rows. */
  stripeSessionId: text("stripe_session_id"),
  createdAt: createdAt(),
});

/** Assistant chat conversations — one row per chat thread. */
export const assistantConversations = sqliteTable("assistant_conversations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  /** auto-titled from the first message */
  title: text("title").notNull().default("New chat"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Messages inside an assistant conversation. */
export const assistantMessages = sqliteTable("assistant_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  conversationId: integer("conversation_id").notNull(),
  /** user | assistant */
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: createdAt(),
});

/** Times a user hit their daily AI limit (upgrade-signal for the owner). */
export const limitHits = sqliteTable("limit_hits", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  /** plan the user was on when they hit the wall */
  plan: text("plan").notNull(),
  createdAt: createdAt(),
});

/** IPs that have already used a free trial. Blocks trial abuse via new emails. One trial per IP. */
export const trialIps = sqliteTable("trial_ips", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  ip: text("ip").notNull().unique(),
  userId: text("user_id").notNull(),
  createdAt: createdAt(),
});

/** One-time $1.99 setup fee payments (monthly signups only, once per account). */
export const setupFees = sqliteTable("setup_fees", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull().unique(),
  stripeSessionId: text("stripe_session_id").notNull().unique(),
  amountCents: integer("amount_cents").notNull(),
  createdAt: createdAt(),
});

/** Blog posts synced from the BabyLoveGrowth API. Upserted idempotently by slug. */
export const blgPosts = sqliteTable("blg_posts", {  id: integer("id").primaryKey({ autoIncrement: true }),
  /** BLG article id */
  blgId: integer("blg_id"),
  /** URL slug — the idempotency key */
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  contentHtml: text("content_html"),
  contentMarkdown: text("content_markdown"),
  metaDescription: text("meta_description"),
  heroImageUrl: text("hero_image_url"),
  jsonLd: text("json_ld"),
  faqJsonLd: text("faq_json_ld"),
  languageCode: text("language_code").notNull().default("en"),
  publishedAt: integer("published_at", { mode: "timestamp" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** HeyGen spokesperson video jobs. Status: queued → processing → completed | failed. */
export const videoJobs = sqliteTable("video_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  heygenVideoId: text("heygen_video_id").notNull().unique(),
  title: text("title").notNull(),
  script: text("script").notNull(),
  format: text("format").notNull().default("landscape"),
  status: text("status").notNull().default("queued"),
  videoUrl: text("video_url"),
  error: text("error"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Generic media jobs: AI images, TTS voiceovers, background removal. */
export const mediaJobs = sqliteTable("media_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  kind: text("kind").notNull(), // 'image' | 'tts' | 'bgremove'
  prompt: text("prompt"),
  status: text("status").notNull().default("done"), // 'done' | 'failed'
  resultUrl: text("result_url"),
  error: text("error"),
  createdAt: createdAt(),
});

/** Content clipper jobs: upload → transcribe → highlights → clips. */
export const contentJobs = sqliteTable("content_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  sourceFile: text("source_file").notNull(),
  isVideo: integer("is_video").notNull().default(0),
  durationSec: integer("duration_sec").notNull().default(0),
  transcript: text("transcript"),
  highlights: text("highlights"), // JSON array of {start, end, title, summary, topics}
  clips: text("clips"), // JSON array of {title, file, start, end}
  status: text("status").notNull().default("uploaded"), // uploaded | transcribing | analyzing | clipping | done | failed
  error: text("error"),
  createdAt: createdAt(),
});

/** Per-user settings: assistant name, preferences. */
export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id").notNull(),
  key: text("key").notNull(),
  value: text("value").notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.key] })]);

/** API keys for third-party AI services (encrypted at rest, never sent to client). */
export const integrationKeys = sqliteTable("integration_keys", {
  service: text("service").primaryKey(), // elevenlabs | gemini | perplexity | grok | openai | anthropic | leonardo | heygen
  apiKeyEnc: text("api_key_enc").notNull(), // AES-256-GCM encrypted
  iv: text("iv").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

/** AI subscription tracker: every AI tool subscription with renewal dates + cancel links. */
export const aiSubscriptions = sqliteTable("ai_subscriptions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  serviceName: text("service_name").notNull(), // e.g. "OpenGen"
  planName: text("plan_name"), // e.g. "Pro Trial"
  costCents: integer("cost_cents").notNull().default(0), // renewal cost in cents
  currency: text("currency").notNull().default("USD"),
  billingCycle: text("billing_cycle").notNull().default("monthly"), // monthly | yearly | one_time | trial
  renewalDate: integer("renewal_date"), // unix ms of next renewal/charge
  trialEnds: integer("trial_ends"), // unix ms when trial converts
  cancelUrl: text("cancel_url"),
  notes: text("notes"),
  status: text("status").notNull().default("active"), // active | canceled | expired
  createdAt: createdAt(),
});

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  kind: text("kind").notNull().default("website"),
  title: text("title").notNull(),
  prompt: text("prompt").notNull().default(""),
  content: text("content").notNull().default(""),
  status: text("status").notNull().default("draft"),
  createdAt: createdAt(),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});
export const snippets = sqliteTable("snippets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  language: text("language").notNull().default("text"),
  code: text("code").notNull(),
  createdAt: createdAt(),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});
export const providerUsage = sqliteTable("provider_usage", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: text("user_id"),
  provider: text("provider").notNull(),
  mode: text("mode"),
  kind: text("kind").notNull().default("chat"),
  inputChars: integer("input_chars").notNull().default(0),
  outputChars: integer("output_chars").notNull().default(0),
  costCents: integer("cost_cents").notNull().default(0),
  createdAt: createdAt(),
});
export const providerControls = sqliteTable("provider_controls", {
  provider: text("provider").primaryKey(),
  enabled: integer("enabled").notNull().default(1),
  monthlyCapCents: integer("monthly_cap_cents").notNull().default(0),
  updatedAt: integer("updated_at").notNull().$defaultFn(() => Date.now()),
});
