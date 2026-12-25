/** AI media generation: images (OpenAI DALL-E), voiceover (OpenAI TTS), background removal (Leonardo AI). */

/* Accept either env name — Railway has it as OPENAI_APP_KEY. */
const openaiKey = () => process.env.OPENAI_API_KEY || process.env.OPENAI_APP_KEY;
export const openaiConfigured = () => !!openaiKey();
export const leonardoConfigured = () => !!process.env.LEONARDO_API_KEY;

/** Generate an image with DALL-E 3. Returns a public image URL. */
export async function generateImage(prompt: string, opts: { style?: string; size?: string; quality?: string } = {}): Promise<string> {
  const key = openaiKey();
  if (!key) throw new Error("Image generation is not connected yet.");
  const styles: Record<string, string> = {
    photorealistic: "photorealistic, ultra-detailed, professional photography",
    cinematic: "cinematic lighting, dramatic, film still quality",
    cartoon: "vibrant cartoon style, bold colors, animated",
    anime: "anime style, detailed, studio-quality illustration",
    oilpainting: "classical oil painting, rich textures, artistic",
    watercolor: "soft watercolor painting, delicate, artistic",
    cyberpunk: "cyberpunk aesthetic, neon lights, futuristic",
    minimal: "minimalist, clean lines, simple elegant composition",
    threed: "3D render, octane render, high detail",
    comic: "comic book art style, bold outlines, dynamic",
  };
  const styleHint = opts.style && styles[opts.style] ? `, ${styles[opts.style]}` : "";
  const sizeMap: Record<string, string> = { "1024x1024": "1024x1024", "1792x1024": "1536x1024", "1024x1792": "1024x1536" };
  const size = sizeMap[opts.size || ""] || "1024x1024";
  const quality = opts.quality === "hd" ? "high" : "medium";
  const r = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-image-1", prompt: prompt + styleHint, n: 1, size, quality }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.message || `Image generation failed (${r.status}).`);
  const b64 = j?.data?.[0]?.b64_json;
  if (b64) return `data:image/png;base64,${b64}`;
  const url = j?.data?.[0]?.url;
  if (!url) throw new Error("Image generation returned no image.");
  return url;
}

/** Text-to-speech with OpenAI. Returns MP3 bytes. */
export async function textToSpeech(text: string, voice = "alloy", speed = 1.0): Promise<Buffer> {
  const key = openaiKey();
  if (!key) throw new Error("Voiceover is not connected yet.");
  const v = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"].includes(voice) ? voice : "alloy";
  const s = Math.min(4.0, Math.max(0.25, Number(speed) || 1.0));
  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "tts-1", input: text, voice: v, speed: s, response_format: "mp3" }),
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j?.error?.message || `Voiceover failed (${r.status}).`);
  }
  return Buffer.from(await r.arrayBuffer());
}

/** Download a response body with a byte cap (avoids unbounded downloads). */
async function downloadCapped(r: Response, maxBytes: number, what: string): Promise<Buffer> {
  const len = Number(r.headers.get("content-length") || 0);
  if (len > maxBytes) throw new Error(`${what} is too large (over ${Math.round(maxBytes / 1024 / 1024)} MB).`);
  const reader = r.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) { try { await reader.cancel(); } catch { /* ignore */ } throw new Error(`${what} is too large (over ${Math.round(maxBytes / 1024 / 1024)} MB).`); }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

/** Map a Leonardo HTTP failure to an actionable message. */
function leonardoError(status: number, detail: string): Error {
  const d = detail ? ` ${detail}` : "";
  if (status === 401 || status === 403) return new Error("Leonardo key is invalid or expired. Re-enter the key in AI Tools → Integrations.");
  if (status === 402) return new Error("Leonardo is out of credits — add credits on the Leonardo dashboard.");
  if (status === 429) return new Error("Leonardo rate limit hit. Try again in a moment.");
  return new Error(`Leonardo error ${status}.${d}`);
}

/** Remove the background from an image URL via Leonardo AI. Returns PNG bytes. */
export async function removeBackground(imageUrl: string): Promise<Buffer> {
  const key = process.env.LEONARDO_API_KEY;
  if (!key) throw new Error("Background removal is not connected yet.");
  const auth = { "authorization": `Bearer ${key}`, "Content-Type": "application/json" };
  // 1. Download the source image (capped at 10 MB, 60 s).
  const src = await fetch(imageUrl, { signal: AbortSignal.timeout(60_000) });
  if (!src.ok) throw new Error("Could not download the source image.");
  const bytes = await downloadCapped(src, 10 * 1024 * 1024, "Source image");
  // 2. Get a Leonardo upload slot. The init response status must be checked:
  // a 401/429 used to fall through to the misleading "upload init failed".
  const init = await fetch("https://cloud.leonardo.ai/api/rest/v2/init-image", {
    method: "POST", headers: auth, body: JSON.stringify({ extension: "png" }),
    signal: AbortSignal.timeout(30_000),
  });
  const initJ = await init.json().catch(() => ({}));
  if (!init.ok) throw leonardoError(init.status, String(initJ?.error?.message || initJ?.error || "").slice(0, 200));
  const uploadUrl = initJ?.uploadInitImage?.url;
  const imageId = initJ?.uploadInitImage?.id;
  if (!uploadUrl || !imageId) throw new Error("Leonardo upload init failed.");
  // 3. Upload the image bytes.
  const up = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: bytes, signal: AbortSignal.timeout(60_000) });
  if (!up.ok) throw new Error("Leonardo image upload failed.");
  // 4. Run synchronous background removal.
  const gen = await fetch("https://cloud.leonardo.ai/api/rest/v2/generationssync", {
    method: "POST", headers: auth,
    body: JSON.stringify({
      model: "remove-bg", public: false, ephemeral: true,
      parameters: {
        size: "auto", type: "auto", format: "png",
        guidances: { image_reference: [{ image: { id: imageId, type: "UPLOADED" } }] },
      },
    }),
    signal: AbortSignal.timeout(120_000),
  });
  const genJ = await gen.json().catch(() => ({}));
  const outUrl = genJ?.generations?.[0]?.url || genJ?.url;
  if (!gen.ok) throw leonardoError(gen.status, String(genJ?.error?.message || genJ?.error || "").slice(0, 200));
  if (!outUrl) throw new Error("Leonardo background removal failed.");
  // 5. Download the result.
  const out = await fetch(outUrl, { signal: AbortSignal.timeout(60_000) });
  if (!out.ok) throw new Error("Could not download the result image.");
  return downloadCapped(out, 10 * 1024 * 1024, "Result image");
}

/** Generate an image with Leonardo AI. Returns image URL. */
export async function leonardoGenerateImage(prompt: string): Promise<string> {
  const key = process.env.LEONARDO_API_KEY;
  if (!key) throw new Error("Leonardo not configured.");
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", accept: "application/json" };
  const r = await fetch("https://cloud.leonardo.ai/api/rest/v1/generations", {
    method: "POST", headers,
    body: JSON.stringify({ prompt: prompt.slice(0, 1000), width: 1024, height: 1024, num_images: 1 }),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw leonardoError(r.status, String(j?.error?.message || j?.error || "").slice(0, 200));
  const genId = j?.sdGenerationJob?.generationId;
  if (!genId) throw new Error("Leonardo returned no generation id.");
  const deadline = Date.now() + 3 * 60 * 1000;
  while (Date.now() < deadline) {
    await new Promise((res) => setTimeout(res, 4000));
    const gr = await fetch(`https://cloud.leonardo.ai/api/rest/v1/generations/${genId}`, { headers });
    const gj: any = await gr.json().catch(() => ({}));
    const gen = gj?.generations_by_pk;
    if (gen?.status === "COMPLETE") {
      const url = gen?.generated_images?.[0]?.url;
      if (url) return url;
      throw new Error("Leonardo completed with no image.");
    }
    if (gen?.status === "FAILED") throw new Error("Leonardo generation failed.");
  }
  throw new Error("Leonardo generation timed out.");
}
