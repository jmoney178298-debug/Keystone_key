/**
 * HeyGen API client (server-side only) — API v3.
 * Auth: X-Api-Key header from HEYGEN_API_KEY env var.
 * The key never leaves the server — never expose it to client-side code.
 *
 * Flow: create video → video id → poll status until completed → video_url.
 *
 * Migrated to v3 on 2026-10-19: HeyGen retires the v1/v2 endpoints on
 * Oct 31, 2026. v3 equivalents (per developers.heygen.com/endpoint-version-comparison):
 *   POST /v2/video/generate        → POST /v3/videos
 *   GET  /v1/video_status.get      → GET  /v3/videos/{video_id}
 *   GET  /v2/avatars               → GET  /v3/avatars (avatar groups with looks)
 *   GET  /v2/voices                → GET  /v3/voices
 * v3 responses are normalized below into the shapes the rest of the app
 * already consumes (avatar_id / avatar_name / voice_id / video_id / status).
 */
const HEYGEN_BASE = "https://api.heygen.com";

export function heygenConfigured(): boolean {
  return !!process.env.HEYGEN_API_KEY;
}

function heygenHeaders(): Record<string, string> {
  const key = process.env.HEYGEN_API_KEY;
  if (!key) throw new Error("HeyGen is not connected yet (API key not configured).");
  return { "X-Api-Key": key, "Content-Type": "application/json" };
}

/** Returns the full parsed response body; callers pick `.data`. */
async function heygenFetch(path: string, init?: RequestInit): Promise<any> {
  const res = await fetch(`${HEYGEN_BASE}${path}`, { ...init, headers: heygenHeaders() });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HeyGen API error ${res.status}: ${JSON.stringify(j).slice(0, 200)}`);
  if (j.error) throw new Error(`HeyGen error: ${typeof j.error === "string" ? j.error : JSON.stringify(j.error).slice(0, 200)}`);
  return j;
}

/** Pull a list out of a v3 list response, tolerating envelope variations. */
function listFrom(j: any): any[] {
  const d = j?.data ?? j;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.avatars)) return d.avatars;
  if (Array.isArray(d?.voices)) return d.voices;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.data)) return d.data;
  return [];
}

export type VideoFormat = "landscape" | "portrait" | "square";

const ASPECT_RATIO: Record<VideoFormat, string> = {
  landscape: "16:9",
  portrait: "9:16",
  square: "1:1",
};

/**
 * List available stock avatars, normalized to
 * { avatar_id, avatar_name, gender, preview_image_url, preview_video_url }.
 * In v3, /v3/avatars returns avatar groups; the id used to generate a video
 * is a look id, so groups are flattened to their looks.
 */
export async function heygenListAvatars(): Promise<any[]> {
  // /v3/avatars returns avatar GROUPS; group ids are NOT renderable and
  // POST /v3/videos rejects them with avatar_not_found. The renderable
  // avatar_id is a LOOK id from /v3/avatars/looks. Private (owner's own)
  // looks first, then public presets.
  const [priv, pub] = await Promise.all([
    heygenFetch("/v3/avatars/looks?ownership=private&limit=50").catch(() => null),
    heygenFetch("/v3/avatars/looks?ownership=public&limit=50").catch(() => null),
  ]);
  const raw = [...listFrom(priv), ...listFrom(pub)];
  if (raw.length) {
    return raw
      .filter((look: any) => look?.id && (!look?.status || look.status === "completed"))
      .map((look: any) => ({
        avatar_id: look.id,
        avatar_name: look?.name ?? look?.avatar_name ?? "Avatar",
        gender: look?.gender ?? null,
        preview_image_url: look?.preview_image_url ?? look?.image_url ?? null,
        preview_video_url: look?.preview_video_url ?? null,
        language: look?.language,
        default_voice_id: look?.default_voice_id ?? null,
        supported_api_engines: look?.supported_api_engines ?? null,
      }));
  }
  const j = await heygenFetch("/v3/avatars?limit=50");
  const rawGroups = listFrom(j);
  const out: any[] = [];
  for (const item of rawGroups) {
    const looks = item?.looks ?? item?.avatar_looks ?? [];
    if (Array.isArray(looks) && looks.length) {
      for (const look of looks) {
        const avatarId = look?.id ?? look?.avatar_id ?? look?.look_id;
        if (!avatarId) continue;
        out.push({
          avatar_id: avatarId,
          avatar_name: look?.name ?? look?.avatar_name ?? item?.name ?? item?.avatar_name ?? "Avatar",
          gender: look?.gender ?? item?.gender ?? null,
          preview_image_url: look?.preview_image_url ?? look?.image_url ?? item?.preview_image_url ?? null,
          preview_video_url: look?.preview_video_url ?? item?.preview_video_url ?? null,
          language: item?.language ?? look?.language,
        });
      }
    } else {
      const avatarId = item?.id ?? item?.avatar_id;
      if (!avatarId) continue;
      out.push({
        avatar_id: avatarId,
        avatar_name: item?.name ?? item?.avatar_name ?? "Avatar",
        gender: item?.gender ?? null,
        preview_image_url: item?.preview_image_url ?? item?.image_url ?? null,
        preview_video_url: item?.preview_video_url ?? null,
        language: item?.language,
      });
    }
  }
  return out;
}

/** List available voices, normalized to { voice_id, name, language, gender }. */
export async function heygenListVoices(): Promise<any[]> {
  const j = await heygenFetch("/v3/voices?limit=100");
  return listFrom(j)
    .map((v: any) => ({
      voice_id: v?.voice_id ?? v?.id,
      name: v?.name ?? v?.voice_name ?? null,
      language: v?.language ?? v?.locale ?? "",
      gender: v?.gender ?? null,
    }))
    .filter((v: any) => v.voice_id);
}

export interface GenerateVideoOpts {
  script: string;
  avatarId?: string;
  voiceId?: string;
  format?: VideoFormat;
  title?: string;
  backgroundColor?: string;
}

/**
 * Generate a talking-head spokesperson video. Returns the HeyGen video id.
 * If avatarId/voiceId are omitted, the first available English avatar/voice
 * is used; if no voice is resolved, HeyGen falls back to the avatar's
 * default voice (v3 behavior).
 *
 * 2026-11-22: stock avatar IDs returned by /v3/avatars are rejected by
 * HeyGen on this account ("Avatar not found" — e.g. Clement, Fares),
 * while the owner's custom avatar renders fine. So the default now
 * prefers a custom avatar (name contains "Javier"), and if a chosen
 * avatar fails with "Avatar not found" we retry once with the custom one.
 */
export async function heygenGenerateVideo(opts: GenerateVideoOpts): Promise<{ video_id: string }> {
  const format: VideoFormat = opts.format ?? "landscape";
  let { avatarId, voiceId } = opts;
  let avatars: any[] = [];
  if (!avatarId || !voiceId) {
    const [a, v] = await Promise.all([heygenListAvatars(), heygenListVoices()]);
    avatars = a;
    if (!avatarId) {
      const custom = avatars.find((x: any) => /javier/i.test(x.avatar_name ?? ""));
      const a2 = custom ?? avatars.find((x: any) => /en/i.test(x.language ?? "") || !x.language) ?? avatars[0];
      if (!a2) throw new Error("No HeyGen avatars available on this account.");
      avatarId = a2.avatar_id;
    }
    if (!voiceId) {
      const vv = v.find((x: any) => /^(en|english)/i.test(x.language ?? "") || /en[-_]/i.test(x.voice_id ?? "")) ?? v[0];
      if (vv) voiceId = vv.voice_id;
    }
  }
  const body: Record<string, any> = {
    type: "avatar",
    avatar_id: avatarId,
    script: opts.script,
    title: opts.title ?? "Javarez video",
    aspect_ratio: ASPECT_RATIO[format],
    resolution: "720p",
  };
  if (voiceId) body.voice_id = voiceId;
  let j: any;
  try {
    j = await heygenFetch("/v3/videos", { method: "POST", body: JSON.stringify(body) });
  } catch (e: any) {
    // Stock avatar rejected ("Avatar not found") — retry once with the
    // owner's custom avatar, which HeyGen accepts on this account.
    if (!/avatar.not.found/i.test(e?.message ?? "")) throw e;
    if (!avatars.length) avatars = await heygenListAvatars();
    const custom = avatars.find((x: any) => /javier/i.test(x.avatar_name ?? ""));
    if (!custom || custom.avatar_id === avatarId) throw e;
    body.avatar_id = custom.avatar_id;
    j = await heygenFetch("/v3/videos", { method: "POST", body: JSON.stringify(body) });
  }
  const videoId = j?.data?.id ?? j?.data?.video_id;
  if (!videoId) throw new Error(`HeyGen did not return a video id: ${JSON.stringify(j).slice(0, 200)}`);
  return { video_id: videoId };
}

/** Check a video's render status. Returns { status, video_url?, error? }. */
export async function heygenVideoStatus(videoId: string): Promise<{ status: string; video_url?: string; error?: string }> {
  const j = await heygenFetch(`/v3/videos/${encodeURIComponent(videoId)}`);
  const data = j?.data ?? {};
  const failed = !!data.failure_code || !!data.failure_message;
  return {
    status: failed && data.status !== "completed" ? "failed" : data.status,
    video_url: data.video_url,
    error: data.failure_message ?? (typeof data.error === "string" ? data.error : undefined),
  };
}
