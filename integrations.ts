/**
 * integrations.ts — AI service hub for AIU.
 *
 * Central registry of every AI service the app can talk to, with
 * encrypted API-key storage and ready-to-use clients for services
 * beyond the built-in ones (OpenAI, Anthropic, Leonardo, HeyGen).
 *
 * Supported services:
 *   Built-in (env keys): openai, anthropic, leonardo, heygen
 *   Pluggable (keys stored here): elevenlabs, gemini, perplexity, grok, deepseek, groq, replicate
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "./db";
import { integrationKeys, providerControls, providerUsage } from "./schema";

export interface AiService {
  id: string;
  name: string;
  description: string;
  tools: string[];
  keyHint: string; // where to get the key
  keyPrefix?: string; // expected prefix, for validation display
  builtin: boolean; // true = read from env, false = stored in integration_keys
  envVar?: string;
  category: string; // Chat | Image | Video | Voice | Search | All-in-one
}

/** Every AI the app knows about. Add new ones here — the UI renders from this list. */
export const AI_SERVICES: AiService[] = [
  { id: "openai", name: "OpenAI", description: "GPT chat, DALL-E images, Whisper transcription, TTS voices", tools: ["Chat", "Images", "Voiceover", "Transcription"], keyHint: "platform.openai.com → API keys", keyPrefix: "sk-", builtin: true, envVar: "OPENAI_APP_KEY", category: "Chat" },
  { id: "anthropic", name: "Anthropic Claude", description: "Claude chat + agent that powers the Javarez assistant", tools: ["Assistant chat", "Agent mode", "Highlight analysis"], keyHint: "console.anthropic.com → API keys", keyPrefix: "sk-ant-", builtin: true, envVar: "ANTHROPIC_API_KEY", category: "Chat" },
  { id: "leonardo", name: "Leonardo AI", description: "Image generation + background removal", tools: ["Image gen", "Background removal"], keyHint: "app.leonardo.ai → API access", builtin: true, envVar: "LEONARDO_API_KEY", category: "Image" },
  { id: "heygen", name: "HeyGen", description: "AI spokesperson / talking-head videos", tools: ["Spokesperson video"], keyHint: "app.heygen.ai → API", builtin: true, envVar: "HEYGEN_API_KEY", category: "Video" },
  { id: "elevenlabs", name: "ElevenLabs", description: "Ultra-realistic AI voiceover in 30+ voices", tools: ["Premium TTS"], keyHint: "elevenlabs.io → Profile → API keys", keyPrefix: "sk_", builtin: false, category: "Voice" },
  { id: "gemini", name: "Google Gemini", description: "Google's AI — chat, vision, fast reasoning", tools: ["Chat", "Vision"], keyHint: "aistudio.google.com → Get API key", builtin: false, category: "Chat" },
  { id: "perplexity", name: "Perplexity", description: "AI search with cited sources — research assistant", tools: ["AI search"], keyHint: "console.perplexity.ai → API Keys (needs purchased API credits)", keyPrefix: "pplx-", builtin: false, category: "Search" },
  { id: "tavily", name: "Tavily", description: "AI search with cited answers — free tier, 1,000 searches/month, no card", tools: ["AI search"], keyHint: "app.tavily.com → API keys (free, no card)", keyPrefix: "tvly-", builtin: false, category: "Search" },
  { id: "grok", name: "xAI Grok", description: "Grok chat with real-time X/Twitter knowledge", tools: ["Chat"], keyHint: "console.x.ai → API keys", keyPrefix: "xai-", builtin: false, category: "Chat" },
  { id: "deepseek", name: "DeepSeek", description: "Ultra-cheap, powerful chat — great for bulk reasoning", tools: ["Chat"], keyHint: "platform.deepseek.com → API keys", keyPrefix: "sk-", builtin: false, category: "Chat" },
  { id: "groq", name: "Groq", description: "Blazing-fast Llama, Qwen & Mixtral inference", tools: ["Chat"], keyHint: "console.groq.com → API keys", keyPrefix: "gsk_", builtin: false, category: "Chat" },
  { id: "mistral", name: "Mistral AI", description: "Free-tier chat — part of the free-forever brain stack", tools: ["Chat"], keyHint: "console.mistral.ai → API keys (free Experiment plan)", builtin: false, category: "Chat" },
  { id: "openrouter", name: "OpenRouter", description: "Free models router — part of the free-forever brain stack", tools: ["Chat"], keyHint: "openrouter.ai → Keys (free models, no card)", keyPrefix: "sk-or-", builtin: false, category: "Chat" },
  { id: "replicate", name: "Replicate", description: "Run thousands of AI models — Flux images, video, music, upscaling", tools: ["Images", "Video", "Audio", "Upscale"], keyHint: "replicate.com → Account → API tokens", keyPrefix: "r8_", builtin: false, category: "All-in-one" },
];

/* ---------- encrypted key storage ---------- */

/**
 * Encryption key for stored API keys. There is deliberately NO built-in
 * fallback secret: a key encrypted under a default anyone can read from
 * source would be as good as plaintext. BETTER_AUTH_SECRET must be set on
 * the server (Render env) — if it is missing, saving keys fails loudly
 * instead of silently storing them under a public default. Note the same
 * secret must stay stable across deploys: rotating it makes previously
 * stored keys undecryptable (services report "Not connected" until the
 * key is re-entered).
 */
function encKey(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) throw new Error("Integration key encryption needs BETTER_AUTH_SECRET set on the server. Set it in Render env, then re-enter the key.");
  return scryptSync(secret, "aiu-integrations", 32);
}

export function encryptApiKey(plain: string): { enc: string; iv: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return { enc: Buffer.concat([enc, tag]).toString("base64"), iv: iv.toString("base64") };
}

export function decryptApiKey(encB64: string, ivB64: string): string {
  const data = Buffer.from(encB64, "base64");
  const enc = data.subarray(0, data.length - 16);
  const tag = data.subarray(data.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", encKey(), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
}

/** Env vars that can carry each service's key. Env always wins over a
 * UI-saved key — see getServiceKeySource. Keep in sync with AI_SERVICES. */
const ENV_MAP: Record<string, string[]> = {
  openai: ["OPENAI_APP_KEY", "OPENAI_API_KEY"],
  anthropic: ["ANTHROPIC_API_KEY"],
  leonardo: ["LEONARDO_API_KEY"],
  heygen: ["HEYGEN_API_KEY"],
  elevenlabs: ["ELEVENLABS_API_KEY"],
  gemini: ["GEMINI_API_KEY"],
  perplexity: ["PERPLEXITY_API_KEY"],
  tavily: ["TAVILY_API_KEY"],
  grok: ["GROK_API_KEY", "XAI_API_KEY"],
  deepseek: ["DEEPSEEK_API_KEY"],
  groq: ["GROQ_API_KEY"],
  replicate: ["REPLICATE_API_TOKEN", "REPLICATE_API_KEY"],
  mistral: ["MISTRAL_API_KEY"],
  openrouter: ["OPENROUTER_API_KEY"],
};

/** Where a service's key comes from, if anywhere. */
export async function getServiceKeySource(serviceId: string): Promise<{ key: string | null; source: "env" | "db" | "none"; envVar?: string }> {
  const svc = AI_SERVICES.find((s) => s.id === serviceId);
  if (!svc) return { key: null, source: "none" };
  for (const v of ENV_MAP[serviceId] || []) {
    if (process.env[v]) return { key: process.env[v]!, source: "env", envVar: v };
  }
  if (svc.builtin) return { key: null, source: "none" };
  const [row] = await db.select().from(integrationKeys).where(eq(integrationKeys.service, serviceId));
  if (!row) return { key: null, source: "none" };
  try { return { key: decryptApiKey(row.apiKeyEnc, row.iv), source: "db" }; } catch { return { key: null, source: "none" }; }
}

/** Get a service's API key: env var first, then encrypted DB row for pluggable. */
export async function getServiceKey(serviceId: string): Promise<string | null> {
  return (await getServiceKeySource(serviceId)).key;
}

export async function setServiceKey(serviceId: string, apiKey: string): Promise<void> {
  const svc = AI_SERVICES.find((s) => s.id === serviceId && !s.builtin);
  if (!svc) throw new Error("Unknown or built-in service");
  // A key in the server env always wins over a UI-saved key, so saving one
  // here would look successful and change nothing. Refuse with a clear reason.
  const src = await getServiceKeySource(serviceId);
  if (src.source === "env") throw new Error(`This key is managed by the server environment (${src.envVar}). Update it in Render env, not here.`);
  // Validate the expected key prefix when the registry defines one — a
  // pasted key for the wrong service is the most common save mistake.
  if (svc.keyPrefix && !apiKey.trim().startsWith(svc.keyPrefix)) {
    throw new Error(`That key doesn't look like a ${svc.name} key (expected to start with "${svc.keyPrefix}"). Check you pasted the right one.`);
  }
  const { enc, iv } = encryptApiKey(apiKey.trim());
  await db.insert(integrationKeys).values({ service: serviceId, apiKeyEnc: enc, iv, updatedAt: Date.now() })
    .onConflictDoUpdate({ target: integrationKeys.service, set: { apiKeyEnc: enc, iv, updatedAt: Date.now() } });
}

export async function deleteServiceKey(serviceId: string): Promise<void> {
  const src = await getServiceKeySource(serviceId);
  if (src.source === "env") throw new Error(`This key is managed by the server environment (${src.envVar}) — there is no saved key here to remove.`);
  await db.delete(integrationKeys).where(eq(integrationKeys.service, serviceId));
}

/** Status list for the UI — never includes key values. `connected` means a
 * key string exists (env or saved); it does NOT mean the key works — use
 * testService() for a live check. `source` tells the UI whether the key is
 * server-managed ("env") or was saved here ("db"). */
export async function serviceStatuses(): Promise<Array<AiService & { connected: boolean; source: "env" | "db" | "none" }>> {
  const out: Array<AiService & { connected: boolean; source: "env" | "db" | "none" }> = [];
  for (const svc of AI_SERVICES) {
    const src = await getServiceKeySource(svc.id);
    // Surface the actual env var name when the key is server-managed, so
    // the UI can say which var manages it (pluggable services have no
    // envVar in the registry — it comes from ENV_MAP here).
    out.push({ ...svc, connected: !!src.key, source: src.source, ...(src.envVar ? { envVar: src.envVar } : {}) });
  }
  return out;
}


/* ---------- owner provider controls: on/off + hard monthly cap ---------- */
/** Estimated cost (cents) — honest estimate for caps/dashboard, not billing.
 * Free-tier providers cost 0; paid chat estimated per 1k chars in+out. */
const COST_PER_1K_CENTS: Record<string, number> = { anthropic: 1.5, openai: 1, deepseek: 0.05, grok: 0.5, perplexity: 0.5, tavily: 0, groq: 0, mistral: 0, openrouter: 0, "openrouter-sol": 0.2, gemini: 0 };
export function estimateCostCents(provider: string, inChars: number, outChars: number): number {
  return Math.round(((inChars + outChars) / 1000) * (COST_PER_1K_CENTS[provider] ?? 0));
}
export async function logProviderUsage(userId: string | null, provider: string, mode: string | null, kind: string, inChars: number, outChars: number): Promise<void> {
  try { await db.insert(providerUsage).values({ userId, provider, mode, kind, inputChars: inChars, outputChars: outChars, costCents: estimateCostCents(provider, inChars, outChars) }); } catch {}
}
export async function providerMonthSpendCents(provider: string): Promise<number> {
  const d = new Date(); const start = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  try {
    const [r] = await db.select({ total: sql<number>`coalesce(sum(${providerUsage.costCents}),0)` })
      .from(providerUsage).where(and(eq(providerUsage.provider, provider), gte(providerUsage.createdAt, new Date(start))));
    return r?.total ?? 0;
  } catch { return 0; }
}
/** Gate checked BEFORE calling a provider: owner switch off, or estimated
 * month spend at/over the owner's hard cap, means skip to free providers. */
export async function providerGate(provider: string): Promise<{ ok: boolean; reason?: string }> {
  try {
    const [ctl] = await db.select().from(providerControls).where(eq(providerControls.provider, provider));
    if (ctl && ctl.enabled === 0) return { ok: false, reason: "switched off by owner" };
    if (ctl && ctl.monthlyCapCents > 0) {
      const spent = await providerMonthSpendCents(provider);
      if (spent >= ctl.monthlyCapCents) return { ok: false, reason: `monthly cap reached (est. $${(spent/100).toFixed(2)} of $${(ctl.monthlyCapCents/100).toFixed(2)})` };
    }
  } catch {}
  return { ok: true };
}
export async function setProviderControl(provider: string, enabled: boolean, monthlyCapCents: number): Promise<void> {
  await db.insert(providerControls).values({ provider, enabled: enabled ? 1 : 0, monthlyCapCents: Math.max(0, Math.round(monthlyCapCents)), updatedAt: Date.now() })
    .onConflictDoUpdate({ target: providerControls.provider, set: { enabled: enabled ? 1 : 0, monthlyCapCents: Math.max(0, Math.round(monthlyCapCents)), updatedAt: Date.now() } });
}
export async function listProviderControls(): Promise<Array<{ provider: string; enabled: boolean; monthlyCapCents: number; monthSpendCents: number }>> {
  const rows = await db.select().from(providerControls).catch(() => [] as any[]);
  const byId = new Map(rows.map((r: any) => [r.provider, r]));
  const out = [];
  for (const svc of AI_SERVICES) {
    const ctl: any = byId.get(svc.id);
    out.push({ provider: svc.id, enabled: !ctl || ctl.enabled !== 0, monthlyCapCents: ctl?.monthlyCapCents ?? 0, monthSpendCents: await providerMonthSpendCents(svc.id) });
  }
  return out;
}

/* ---------- pluggable service clients ---------- */

/** Map an ElevenLabs HTTP failure to an actionable message. A bare
 * "ElevenLabs error 401" tells the user nothing — 401 is almost always an
 * invalid/expired key, 402 is billing/credits. */
function elevenlabsError(status: number, detail: string): Error {
  const d = detail ? ` ${detail}` : "";
  if (status === 401) return new Error("ElevenLabs key is invalid or expired. Re-enter the key in AI Tools → Integrations.");
  if (status === 402) return new Error("ElevenLabs is out of credits or the plan is past due — check billing at elevenlabs.io." + d);
  if (status === 422) return new Error("ElevenLabs could not find that voice. Pick another voice in Assistant setup.");
  if (status === 429) return new Error("ElevenLabs rate limit hit. Try again in a moment.");
  return new Error(`ElevenLabs error ${status}.${d}`);
}

/** ElevenLabs text-to-speech. Returns MP3 bytes. voiceId is required —
 * callers must pass the user's saved voice; there is deliberately no
 * stock-voice default (silently speaking as a stranger's voice is worse
 * than failing with "pick a voice"). */
export async function elevenlabsTts(text: string, voiceId: string): Promise<Buffer> {
  const key = await getServiceKey("elevenlabs");
  if (!key) throw new Error("ElevenLabs API key not configured. Add it in AI Tools → Integrations.");
  let r: Response;
  try {
    r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text: text.slice(0, 5000), model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (e: any) {
    throw new Error(`ElevenLabs request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    let detail = "";
    try { const j: any = JSON.parse(t); detail = j?.detail?.message || j?.detail || j?.message || ""; } catch { detail = t; }
    throw elevenlabsError(r.status, String(detail).slice(0, 200));
  }
  return Buffer.from(await r.arrayBuffer());
}

/** ElevenLabs instant voice cloning. files: array of {buffer, filename, type}. Returns the new voice_id. */
export async function elevenlabsAddVoice(name: string, files: Array<{ buffer: Buffer; filename: string; type?: string }>): Promise<string> {
  const key = await getServiceKey("elevenlabs");
  if (!key) throw new Error("ElevenLabs API key not configured. Add it in AI Tools → Integrations.");
  const form = new FormData();
  form.append("name", name.slice(0, 60));
  for (const f of files) {
    form.append("files", new Blob([f.buffer as any], { type: f.type || "audio/mpeg" }), f.filename);
  }
  const r = await fetch("https://api.elevenlabs.io/v1/voices/add", {
    method: "POST",
    headers: { "xi-api-key": key },
    body: form as any,
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    let detail = "";
    try {
      const j: any = JSON.parse(t);
      detail = typeof j?.detail === "string" ? j.detail : j?.detail?.message || j?.message || "";
    } catch { /* non-JSON error body */ }
    if (/verif/i.test(t + detail)) throw new Error("ElevenLabs needs voice verification for this sample. Try a different recording.");
    throw new Error(detail ? `ElevenLabs: ${detail}` : `ElevenLabs error ${r.status}`);
  }
  const j: any = await r.json();
  if (!j.voice_id) throw new Error("Voice cloning failed — no voice ID returned.");
  return j.voice_id;
}

/** List the user's ElevenLabs voices (cloned + premade). */
export async function elevenlabsListVoices(): Promise<Array<{ id: string; name: string }>> {
  const key = await getServiceKey("elevenlabs");
  if (!key) throw new Error("ElevenLabs API key not configured. Add it in AI Tools → Integrations.");
  let r: Response;
  try {
    r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(30_000) });
  } catch (e: any) {
    throw new Error(`ElevenLabs request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    throw elevenlabsError(r.status, t.slice(0, 200));
  }
  const j: any = await r.json();
  return (j.voices || []).map((v: any) => ({ id: v.voice_id, name: v.name }));
}

/** Shared error mapping for chat providers: turn a bare HTTP status into
 * something the user can act on. */
function chatProviderError(label: string, status: number, detail: string): Error {
  const d = detail ? ` ${detail}` : "";
  if (status === 401 || status === 403) return new Error(`${label} key is invalid or expired. Re-enter the key in AI Tools → Integrations.`);
  if (status === 402) return new Error(`${label} is out of credits — add credits on the provider's dashboard.`);
  if (status === 404) return new Error(`${label} could not find that model. The model ID may be retired — check the provider's model list.`);
  if (status === 429) return new Error(`${label} rate limit hit. Try again in a moment.`);
  return new Error(`${label} error ${status}.${d}`);
}

/** Google Gemini chat. */
export async function geminiChat(prompt: string, system?: string): Promise<string> {
  const key = await getServiceKey("gemini");
  if (!key) throw new Error("Gemini API key not configured. Add it in AI Tools → Integrations.");
  const body: any = { contents: [{ parts: [{ text: (system ? system + "\n\n" : "") + prompt }] }] };
  let r: Response;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-goog-api-key": key },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e: any) {
    throw new Error(`Gemini request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    let detail = "";
    try { const j: any = JSON.parse(t); detail = j?.error?.message || ""; } catch { detail = t; }
    throw chatProviderError("Gemini", r.status, String(detail).slice(0, 200));
  }
  const j: any = await r.json();
  return j.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

/**
 * Perplexity AI search with citations — via the Agent API.
 *
 * NOTE (2026-11-29): Perplexity ended support for Sonar Chat Completions
 * (POST /chat/completions, model "sonar") on 2026-09-27. That endpoint is
 * being wound down and now 403s for accounts without Agent API access /
 * purchased API credits. The supported replacement is POST /v1/agent with
 * an effort level ("fast" replaces "sonar"). See
 * https://docs.perplexity.ai/docs/agent-api/migrate-from-sonar/how-to
 *
 * The API is prepaid-credits-only: a Perplexity Pro subscription does NOT
 * include API credits. A 402/403 here almost always means the account at
 * console.perplexity.ai has no purchased API credits (or the key was
 * revoked / lacks access) — not a bug in this code.
 */
export async function perplexitySearch(query: string, userId?: string): Promise<{ answer: string; citations: string[] }> {
  const gate = await providerGate("perplexity"); if (!gate.ok) throw new Error(`Perplexity ${gate.reason}.`);
  const key = await getServiceKey("perplexity");
  if (!key) throw new Error("Perplexity API key not configured. Add it in AI Tools → Integrations.");
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const started = Date.now();
  const budgetMs = 120_000;

  const parseAgentResponse = (j: any): { answer: string; citations: string[] } => {
    let answer = "";
    if (typeof j?.output_text === "string") answer = j.output_text;
    else if (Array.isArray(j?.output)) {
      answer = j.output
        .filter((it: any) => it?.type === "message" && Array.isArray(it?.content))
        .flatMap((it: any) => it.content.filter((p: any) => p?.type === "output_text").map((p: any) => p.text || ""))
        .join("");
    }
    const citations: string[] = [];
    for (const it of Array.isArray(j?.output) ? j.output : []) {
      if (it?.type === "search_results" && Array.isArray(it.results)) {
        for (const res of it.results) if (res?.url) citations.push(String(res.url));
      }
    }
    return { answer, citations: [...new Set(citations)] };
  };

  const throwDetailed = async (r: Response): Promise<never> => {
    const raw = await r.text().catch(() => "");
    let detail = "";
    try { const ej: any = JSON.parse(raw); detail = ej?.error?.message || ej?.message || ""; } catch { detail = raw; }
    detail = String(detail).slice(0, 300).trim();
    if (r.status === 401) throw new Error("Perplexity API key is invalid. Re-enter the key in AI Tools → Integrations.");
    if (r.status === 402) throw new Error("Perplexity account is out of API credits. Add credits at console.perplexity.ai (a Pro subscription does not include API credits).");
    if (r.status === 403) throw new Error("Perplexity refused the request (403): this account/key has no Agent API access — usually no purchased API credits, or the key was revoked. Check credits and the key at console.perplexity.ai." + (detail ? ` Perplexity says: ${detail}` : ""));
    throw new Error(detail ? `Perplexity error ${r.status}: ${detail}` : `Perplexity error ${r.status}`);
  };

  let r: Response;
  try {
    r = await fetch("https://api.perplexity.ai/v1/agent", {
      method: "POST",
      headers,
      body: JSON.stringify({
        input: query,
        effort: "fast",
        instructions: "Answer concisely using the live web search results. Cite every factual claim inline with numbered markers like [1], [2] that match the search results.",
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e: any) {
    throw new Error(`Perplexity request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) await throwDetailed(r);
  let j: any = await r.json();
  // Defensive: if the run comes back queued instead of completed, poll until it finishes.
  while ((j?.status === "queued" || j?.status === "in_progress") && j?.id && Date.now() - started < budgetMs) {
    await new Promise((res) => setTimeout(res, 3000));
    const pr = await fetch(`https://api.perplexity.ai/v1/responses/${encodeURIComponent(j.id)}`, { headers, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (!pr || !pr.ok) break;
    j = await pr.json();
  }
  if (j?.status && j.status !== "completed" && j.status !== "succeeded") {
    throw new Error(`Perplexity run ended with status "${j.status}". Try again in a moment.`);
  }
  const parsed = parseAgentResponse(j);
  await logProviderUsage(userId ?? null, "perplexity", "research", "search", query.length, parsed.answer.length);
  return parsed;
}

/**
 * Tavily AI search with cited answers — the app's free search provider.
 *
 * Tavily's free Researcher plan gives 1,000 API credits/month with no credit
 * card. A basic search (search_depth "basic") costs 1 credit, and the
 * LLM-generated answer (include_answer "basic") is included at no extra
 * credit — so 1,000 free searches/month. The response shape matches the
 * app's {answer, citations} contract, same as Perplexity's Agent API.
 * Docs: https://docs.tavily.com/documentation/api-reference/endpoint/search
 */
export async function tavilySearch(query: string, timeRange?: string, userId?: string): Promise<{ answer: string; citations: string[] }> {
  const gate = await providerGate("tavily"); if (!gate.ok) throw new Error(`Tavily ${gate.reason}.`);
  const key = await getServiceKey("tavily");
  if (!key) throw new Error("Tavily API key not configured. Add it in AI Tools → Integrations.");
  // timeRange (day/week/month/year) restricts results to that window — use it
  // for anything current (weather, news, prices) so the answer isn't stale.
  const body: Record<string, unknown> = { query, search_depth: "basic", max_results: 5, include_answer: true };
  if (timeRange && ["day", "week", "month", "year"].includes(timeRange)) body.time_range = timeRange;
  let r: Response;
  try {
    r = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (e: any) {
    throw new Error(`Tavily request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const raw = await r.text().catch(() => "");
    let detail = "";
    try { const ej: any = JSON.parse(raw); detail = ej?.detail?.msg || ej?.detail || ej?.message || ""; } catch { detail = raw; }
    detail = String(detail).slice(0, 300).trim();
    if (r.status === 401) throw new Error("Tavily API key is invalid. Re-enter the key in AI Tools → Integrations.");
    if (r.status === 429) throw new Error("Tavily free credits are used up for this month (or the rate limit was hit). They reset on the 1st — check usage at app.tavily.com." + (detail ? ` Tavily says: ${detail}` : ""));
    throw new Error(detail ? `Tavily error ${r.status}: ${detail}` : `Tavily error ${r.status}`);
  }
  const j: any = await r.json();
  const answer = typeof j?.answer === "string" ? j.answer : "";
  const citations: string[] = [];
  for (const res of Array.isArray(j?.results) ? j.results : []) if (res?.url) citations.push(String(res.url));
  // If Tavily didn't generate an answer, compose one from the top snippets so
  // the caller still gets a usable {answer, citations} pair.
  const finalAnswer = answer || (Array.isArray(j?.results) ? j.results.slice(0, 3).map((res: any) => res?.content || "").filter(Boolean).join("\n") : "");
  await logProviderUsage(userId ?? null, "tavily", "research", "search", query.length, finalAnswer.length);
  return { answer: finalAnswer, citations: [...new Set(citations)] };
}

/** xAI Grok chat. */
export async function grokChat(prompt: string, system?: string): Promise<string> {
  const key = await getServiceKey("grok");
  if (!key) throw new Error("Grok API key not configured. Add it in AI Tools → Integrations.");
  let r: Response;
  try {
    r = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "grok-4.7",
        messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e: any) {
    throw new Error(`Grok request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    let detail = "";
    try { const j: any = JSON.parse(t); detail = j?.error?.message || ""; } catch { detail = t; }
    throw chatProviderError("Grok", r.status, String(detail).slice(0, 200));
  }
  const j: any = await r.json();
  return j.choices?.[0]?.message?.content ?? "";
}

/* ---------- OpenAI-compatible chat providers (DeepSeek, Groq) ---------- */

const OAI_COMPAT: Record<string, { base: string; model: string; label: string }> = {
  deepseek: { base: "https://api.deepseek.com/v1", model: "deepseek-chat", label: "DeepSeek" },
  groq: { base: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", label: "Groq" },
  mistral: { base: "https://api.mistral.ai/v1", model: "mistral-small-latest", label: "Mistral" },
  openrouter: { base: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free", label: "OpenRouter" },
};

/** Chat via any OpenAI-compatible provider. serviceId must be a key of OAI_COMPAT. */
export async function oaiCompatChat(serviceId: string, prompt: string, system?: string): Promise<string> {
  const cfg = OAI_COMPAT[serviceId];
  if (!cfg) throw new Error("Unknown service.");
  const key = await getServiceKey(serviceId);
  if (!key) throw new Error(`${cfg.label} API key not configured. Add it in AI Tools → Integrations.`);
  let r: Response;
  try {
    r = await fetch(`${cfg.base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(serviceId === "openrouter" ? { "HTTP-Referer": "https://javarez.com", "X-OpenRouter-Title": "Javarez" } : {}) },
      body: JSON.stringify({
        model: cfg.model,
        messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e: any) {
    throw new Error(`${cfg.label} request failed: ${e?.message || "network error"}`);
  }
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    let detail = "";
    try { const j: any = JSON.parse(t); detail = j?.error?.message || ""; } catch { detail = t; }
    throw chatProviderError(cfg.label, r.status, String(detail).slice(0, 200));
  }
  const j: any = await r.json();
  return j.choices?.[0]?.message?.content ?? "";
}

export const OPENROUTER_FREE_MODEL = "meta-llama/llama-3.3-70b-instruct:free";
/** Paid latest-alias ($2/$10 per 1M tokens at listing) — Deep mode only, never free chain. */
export const OPENROUTER_SOL_MODEL = "~openai/gpt-sol-latest";
export async function openRouterSolChat(prompt: string, system?: string): Promise<string> {
  const key = await getServiceKey("openrouter");
  if (!key) throw new Error("OpenRouter API key not configured. Add it in AI Tools → Integrations.");
  let r: Response;
  try {
    r = await fetch("https://openrouter.ai/api/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": "https://javarez.com", "X-OpenRouter-Title": "Javarez" },
      body: JSON.stringify({ model: OPENROUTER_SOL_MODEL, input: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(90_000),
    });
  } catch (e: any) { throw new Error(`OpenRouter request failed: ${e?.message || "network error"}`); }
  const t = await r.text().catch(() => "");
  let j: any = null; try { j = JSON.parse(t); } catch {}
  if (!r.ok) throw chatProviderError("OpenRouter", r.status, String(j?.error?.message || t).slice(0, 200));
  if (!j || !("output" in j)) throw new Error("OpenRouter returned an unexpected response (no output).");
  if (j.status && j.status !== "completed") throw new Error(`OpenRouter response ${j.status}: ${String(j.error?.message || "not completed").slice(0, 200)}`);
  const text = (j.output ?? []).filter((i: any) => i?.type === "message").flatMap((i: any) => i.content ?? []).filter((c: any) => c?.type === "output_text").map((c: any) => c.text || "").join("").trim();
  if (!text) throw new Error(`OpenRouter returned an empty reply${j.id ? ` (response ${j.id})` : ""}.`);
  return text;
}

/** Friendly names of the chat providers the assistant can route to. */
export function chatProviderIds(): string[] {
  return ["gemini", "grok", ...Object.keys(OAI_COMPAT)];
}

/**
 * Best-effort placeholder detection. Render's "Generate" button produces
 * random strings that look like keys; they cannot be detected reliably in
 * general, but a key that misses its provider's known prefix (Groq gsk_,
 * Grok xai-, DeepSeek sk-) or is implausibly short is certainly not real.
 * Anything passing this check is still proven only by a live call —
 * freeFirstChat treats a live auth/credit failure as "skip to next".
 */
export function isPlaceholderKey(serviceId: string, key: string | null | undefined): boolean {
  const k = (key || "").trim();
  if (!k || k.length < 16 || /\s/.test(k)) return true;
  const svc = AI_SERVICES.find((x) => x.id === serviceId);
  if (svc?.keyPrefix && !k.startsWith(svc.keyPrefix)) return true;
  return false;
}

/**
 * Free-first chat router (Jarvis-clone Phase 1): Gemini (free tier) ->
 * Groq (free tier) -> DeepSeek (cheap) -> Grok. Providers with no key or
 * an obvious placeholder key are skipped without a network call; a live
 * failure (bad key, no credits, rate limit) moves to the next provider
 * instead of killing the request. Returns the first real reply plus which
 * provider produced it; if every provider fails, throws ONE plain summary
 * naming each failure so the user knows exactly what to fix.
 */
export async function freeFirstChat(prompt: string, system?: string, opts?: { freeOnly?: boolean; userId?: string; mode?: string }): Promise<{ reply: string; provider: string; failures: string[] }> {
  const chain: Array<{ id: string; label: string; run: () => Promise<string> }> = [
    ...(opts?.mode === "deep" && !opts?.freeOnly ? [{ id: "openrouter-sol", label: "OpenRouter GPT Sol Latest (paid)", run: () => openRouterSolChat(prompt, system) }] : []),
    { id: "groq", label: "Groq (free)", run: () => oaiCompatChat("groq", prompt, system) },
    { id: "mistral", label: "Mistral (free)", run: () => oaiCompatChat("mistral", prompt, system) },
    { id: "openrouter", label: "OpenRouter (free)", run: () => oaiCompatChat("openrouter", prompt, system) },
    { id: "gemini", label: "Gemini (free)", run: () => geminiChat(prompt, system) },
    { id: "deepseek", label: "DeepSeek", run: () => oaiCompatChat("deepseek", prompt, system) },
    { id: "grok", label: "Grok", run: () => grokChat(prompt, system) },
  ];
  const failures: string[] = [];
  const FREE_IDS = new Set(["groq", "mistral", "openrouter", "gemini"]);
  for (const step of chain.filter((s) => !opts?.freeOnly || FREE_IDS.has(s.id))) {
    const gate = await providerGate(step.id === "openrouter-sol" ? "openrouter" : step.id);
    if (!gate.ok) { failures.push(`${step.label}: ${gate.reason}`); continue; }
    const key = await getServiceKey(step.id === "openrouter-sol" ? "openrouter" : step.id).catch(() => null);
    if (!key) { failures.push(`${step.label}: no API key connected`); continue; }
    if (isPlaceholderKey(step.id === "openrouter-sol" ? "openrouter" : step.id, key)) { failures.push(`${step.label}: saved key looks like a placeholder, not a real key — paste the real key in AI Tools → Integrations`); continue; }
    try {
      const reply = (await step.run() || "").trim();
      if (!reply) { failures.push(`${step.label}: returned an empty reply`); continue; }
      await logProviderUsage(opts?.userId ?? null, step.id, opts?.mode ?? null, "chat", prompt.length, reply.length);
      return { reply, provider: step.id, failures };
    } catch (e: any) {
      failures.push(`${step.label}: ${String(e?.message || "request failed").slice(0, 200)}`);
    }
  }
  throw new Error(`No AI provider could answer. ${failures.join(" | ")}. Add a free Gemini key (aistudio.google.com) or Groq key (console.groq.com) in AI Tools → Integrations and this works at $0.`);
}

/* ---------- Replicate: run any public model (images, video, audio, upscale) ---------- */

/**
 * Run a Replicate model. `model` is "owner/name" (latest version is resolved
 * automatically). Returns the model's output (usually a URL string or array of URLs).
 * Example models: "black-forest-labs/flux-schnell" {prompt}, "nightmareai/real-esrgan" {image}.
 */
export async function replicateRun(model: string, input: Record<string, any>): Promise<any> {
  const key = await getServiceKey("replicate");
  if (!key) throw new Error("Replicate API token not configured. Add it in AI Tools → Integrations.");
  if (!/^[\w-]+\/[\w.-]+$/.test(model)) throw new Error("Model must look like 'owner/name', e.g. 'black-forest-labs/flux-schnell'.");
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "wait" };
  let r = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST", headers,
    body: JSON.stringify({ input }),
  });
  if (!r.ok) { const t = await r.text().catch(() => ""); throw new Error(`Replicate error ${r.status}: ${t.slice(0, 200)}`); }
  let p: any = await r.json();
  const deadline = Date.now() + 4 * 60 * 1000;
  while (p.status !== "succeeded" && p.status !== "failed" && p.status !== "canceled") {
    if (Date.now() > deadline) throw new Error("Replicate run timed out after 4 minutes.");
    await new Promise((res) => setTimeout(res, 4000));
    r = await fetch(`https://api.replicate.com/v1/predictions/${p.id}`, { headers });
    if (!r.ok) throw new Error(`Replicate status error ${r.status}`);
    p = await r.json();
  }
  if (p.status !== "succeeded") throw new Error(`Replicate run ${p.status}: ${String(p.error || "").slice(0, 300)}`);
  return p.output;
}

/* ---------- Live verification ---------- */

/**
 * Make one minimal live call to a provider and report whether the key
 * actually works. This is what "Connected" should mean — a key string
 * existing in env/DB proves nothing (a dead Perplexity key and a 401ing
 * ElevenLabs key both showed "✓ Connected"). Costs one tiny call: a
 * Tavily search (1 credit), a Perplexity search, or a few chat tokens.
 * Returns { ok, detail } instead of throwing on a failed check, so the
 * UI can show the provider's own reason next to the service.
 */
export async function testService(serviceId: string): Promise<{ ok: boolean; detail: string }> {
  const svc = AI_SERVICES.find((s) => s.id === serviceId);
  if (!svc) return { ok: false, detail: "Unknown service." };
  const key = await getServiceKey(serviceId);
  if (!key) return { ok: false, detail: "No key saved for this service." };
  try {
    switch (serviceId) {
      case "elevenlabs": {
        const vs = await elevenlabsListVoices();
        return { ok: true, detail: `Live check passed — ${vs.length} voice(s) found.` };
      }
      case "tavily": {
        await tavilySearch("hello");
        return { ok: true, detail: "Live check passed — search returned results." };
      }
      case "perplexity": {
        await perplexitySearch("hello");
        return { ok: true, detail: "Live check passed — search returned an answer." };
      }
      case "gemini": {
        const r = await geminiChat("Reply with just: ok");
        return { ok: !!r, detail: "Live check passed — Gemini replied." };
      }
      case "grok": {
        const r = await grokChat("Reply with just: ok");
        return { ok: !!r, detail: "Live check passed — Grok replied." };
      }
      case "deepseek":
      case "groq": {
        const r = await oaiCompatChat(serviceId, "Reply with just: ok");
        return { ok: !!r, detail: `Live check passed — ${OAI_COMPAT[serviceId].label} replied.` };
      }
      case "openai": {
        const r = await fetch("https://api.openai.com/v1/models", {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(30_000),
        });
        if (!r.ok) throw new Error(`OpenAI error ${r.status}`);
        return { ok: true, detail: "Live check passed — OpenAI models list loaded." };
      }
      case "anthropic": {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({ model: process.env.AI_MODEL || "claude-sonnet-5-5", max_tokens: 1, messages: [{ role: "user", content: "ok" }] }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!r.ok) {
          const t = await r.text().catch(() => "");
          let d = "";
          try { d = (JSON.parse(t)?.error?.message) || ""; } catch { d = t; }
          throw new Error(d ? `Anthropic error ${r.status}: ${d}` : `Anthropic error ${r.status}`);
        }
        return { ok: true, detail: "Live check passed — Anthropic replied." };
      }
      case "heygen": {
        const r = await fetch("https://api.heygen.com/v3/avatars?limit=1", {
          headers: { "X-Api-Key": key },
          signal: AbortSignal.timeout(30_000),
        });
        if (!r.ok) throw new Error(`HeyGen error ${r.status}`);
        return { ok: true, detail: "Live check passed — HeyGen avatars loaded." };
      }
      case "leonardo": {
        const r = await fetch("https://cloud.leonardo.ai/api/rest/v1/me", {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(30_000),
        });
        if (!r.ok) throw new Error(`Leonardo error ${r.status}`);
        return { ok: true, detail: "Live check passed — Leonardo account loaded." };
      }
      case "replicate": {
        const r = await fetch("https://api.replicate.com/v1/models", {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(30_000),
        });
        if (!r.ok) throw new Error(`Replicate error ${r.status}`);
        return { ok: true, detail: "Live check passed — Replicate models list loaded." };
      }
      default:
        return { ok: false, detail: "No live test for this service yet — key is saved, not verified." };
    }
  } catch (e: any) {
    return { ok: false, detail: e?.message || "Live check failed." };
  }
}
