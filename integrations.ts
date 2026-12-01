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
import { eq } from "drizzle-orm";
import { db } from "./db";
import { integrationKeys } from "./schema";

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
  { id: "anthropic", name: "Anthropic Claude", description: "Claude chat + agent that powers the AIU assistant", tools: ["Assistant chat", "Agent mode", "Highlight analysis"], keyHint: "console.anthropic.com → API keys", keyPrefix: "sk-ant-", builtin: true, envVar: "ANTHROPIC_API_KEY", category: "Chat" },
  { id: "leonardo", name: "Leonardo AI", description: "Image generation + background removal", tools: ["Image gen", "Background removal"], keyHint: "app.leonardo.ai → API access", builtin: true, envVar: "LEONARDO_API_KEY", category: "Image" },
  { id: "heygen", name: "HeyGen", description: "AI spokesperson / talking-head videos", tools: ["Spokesperson video"], keyHint: "app.heygen.ai → API", builtin: true, envVar: "HEYGEN_API_KEY", category: "Video" },
  { id: "elevenlabs", name: "ElevenLabs", description: "Ultra-realistic AI voiceover in 30+ voices", tools: ["Premium TTS"], keyHint: "elevenlabs.io → Profile → API keys", keyPrefix: "sk_", builtin: false, category: "Voice" },
  { id: "gemini", name: "Google Gemini", description: "Google's AI — chat, vision, fast reasoning", tools: ["Chat", "Vision"], keyHint: "aistudio.google.com → Get API key", builtin: false, category: "Chat" },
  { id: "perplexity", name: "Perplexity", description: "AI search with cited sources — research assistant", tools: ["AI search"], keyHint: "console.perplexity.ai → API Keys (needs purchased API credits)", keyPrefix: "pplx-", builtin: false, category: "Search" },
  { id: "tavily", name: "Tavily", description: "AI search with cited answers — free tier, 1,000 searches/month, no card", tools: ["AI search"], keyHint: "app.tavily.com → API keys (free, no card)", keyPrefix: "tvly-", builtin: false, category: "Search" },
  { id: "grok", name: "xAI Grok", description: "Grok chat with real-time X/Twitter knowledge", tools: ["Chat"], keyHint: "console.x.ai → API keys", keyPrefix: "xai-", builtin: false, category: "Chat" },
  { id: "deepseek", name: "DeepSeek", description: "Ultra-cheap, powerful chat — great for bulk reasoning", tools: ["Chat"], keyHint: "platform.deepseek.com → API keys", keyPrefix: "sk-", builtin: false, category: "Chat" },
  { id: "groq", name: "Groq", description: "Blazing-fast Llama, Qwen & Mixtral inference", tools: ["Chat"], keyHint: "console.groq.com → API keys", keyPrefix: "gsk_", builtin: false, category: "Chat" },
  { id: "replicate", name: "Replicate", description: "Run thousands of AI models — Flux images, video, music, upscaling", tools: ["Images", "Video", "Audio", "Upscale"], keyHint: "replicate.com → Account → API tokens", keyPrefix: "r8_", builtin: false, category: "All-in-one" },
];

/* ---------- encrypted key storage ---------- */

function encKey(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET || "aiu-integration-fallback";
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

/** Get a service's API key: env var first, then encrypted DB row for pluggable. */
export async function getServiceKey(serviceId: string): Promise<string | null> {
  const svc = AI_SERVICES.find((s) => s.id === serviceId);
  if (!svc) return null;
  // Env var always wins when present (Railway variables).
  const envMap: Record<string, string[]> = {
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
  };
  for (const v of envMap[serviceId] || []) {
    if (process.env[v]) return process.env[v]!;
  }
  if (svc.builtin) return null;
  const [row] = await db.select().from(integrationKeys).where(eq(integrationKeys.service, serviceId));
  if (!row) return null;
  try { return decryptApiKey(row.apiKeyEnc, row.iv); } catch { return null; }
}

export async function setServiceKey(serviceId: string, apiKey: string): Promise<void> {
  const svc = AI_SERVICES.find((s) => s.id === serviceId && !s.builtin);
  if (!svc) throw new Error("Unknown or built-in service");
  const { enc, iv } = encryptApiKey(apiKey.trim());
  await db.insert(integrationKeys).values({ service: serviceId, apiKeyEnc: enc, iv, updatedAt: Date.now() })
    .onConflictDoUpdate({ target: integrationKeys.service, set: { apiKeyEnc: enc, iv, updatedAt: Date.now() } });
}

export async function deleteServiceKey(serviceId: string): Promise<void> {
  await db.delete(integrationKeys).where(eq(integrationKeys.service, serviceId));
}

/** Status list for the UI — never includes key values. */
export async function serviceStatuses(): Promise<Array<AiService & { connected: boolean }>> {
  const out: Array<AiService & { connected: boolean }> = [];
  for (const svc of AI_SERVICES) {
    out.push({ ...svc, connected: !!(await getServiceKey(svc.id)) });
  }
  return out;
}

/* ---------- pluggable service clients ---------- */

/** ElevenLabs text-to-speech. Returns MP3 bytes. */
export async function elevenlabsTts(text: string, voiceId = "21m00Tcm4TlvDq8ikWAM"): Promise<Buffer> {
  const key = await getServiceKey("elevenlabs");
  if (!key) throw new Error("ElevenLabs API key not configured. Add it in AI Tools → Integrations.");
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text: text.slice(0, 5000), model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
  });
  if (!r.ok) throw new Error(`ElevenLabs error ${r.status}`);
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
  const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
  if (!r.ok) throw new Error(`ElevenLabs error ${r.status}`);
  const j: any = await r.json();
  return (j.voices || []).map((v: any) => ({ id: v.voice_id, name: v.name }));
}

/** Google Gemini chat. */
export async function geminiChat(prompt: string, system?: string): Promise<string> {
  const key = await getServiceKey("gemini");
  if (!key) throw new Error("Gemini API key not configured. Add it in AI Tools → Integrations.");
  const body: any = { contents: [{ parts: [{ text: (system ? system + "\n\n" : "") + prompt }] }] };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-goog-api-key": key },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Gemini error ${r.status}`);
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
export async function perplexitySearch(query: string): Promise<{ answer: string; citations: string[] }> {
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
  return parseAgentResponse(j);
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
export async function tavilySearch(query: string, timeRange?: string): Promise<{ answer: string; citations: string[] }> {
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
  return { answer: finalAnswer, citations: [...new Set(citations)] };
}

/** xAI Grok chat. */
export async function grokChat(prompt: string, system?: string): Promise<string> {
  const key = await getServiceKey("grok");
  if (!key) throw new Error("Grok API key not configured. Add it in AI Tools → Integrations.");
  const r = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "grok-4.7",
      messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }],
    }),
  });
  if (!r.ok) throw new Error(`Grok error ${r.status}`);
  const j: any = await r.json();
  return j.choices?.[0]?.message?.content ?? "";
}

/* ---------- OpenAI-compatible chat providers (DeepSeek, Groq) ---------- */

const OAI_COMPAT: Record<string, { base: string; model: string; label: string }> = {
  deepseek: { base: "https://api.deepseek.com/v1", model: "deepseek-chat", label: "DeepSeek" },
  groq: { base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", label: "Groq" },
};

/** Chat via any OpenAI-compatible provider. serviceId must be a key of OAI_COMPAT. */
export async function oaiCompatChat(serviceId: string, prompt: string, system?: string): Promise<string> {
  const cfg = OAI_COMPAT[serviceId];
  if (!cfg) throw new Error("Unknown service.");
  const key = await getServiceKey(serviceId);
  if (!key) throw new Error(`${cfg.label} API key not configured. Add it in AI Tools → Integrations.`);
  const r = await fetch(`${cfg.base}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: cfg.model,
      messages: [...(system ? [{ role: "system", content: system }] : []), { role: "user", content: prompt }],
    }),
  });
  if (!r.ok) throw new Error(`${cfg.label} error ${r.status}`);
  const j: any = await r.json();
  return j.choices?.[0]?.message?.content ?? "";
}

/** Friendly names of the chat providers the assistant can route to. */
export function chatProviderIds(): string[] {
  return ["gemini", "grok", ...Object.keys(OAI_COMPAT)];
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
  let r = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST", headers,
    body: JSON.stringify({ model, input }),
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
