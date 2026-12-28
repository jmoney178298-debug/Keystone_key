import assert from "node:assert"; import fs from "node:fs";
const k=fs.readFileSync(new URL("../keystone.ts",import.meta.url),"utf8");
const i=fs.readFileSync(new URL("../integrations.ts",import.meta.url),"utf8");
assert.match(k,/free: 10, basic: 50/); // free 10, Silver paid 50 not 0
assert.match(k,/mode === "builder".*402/s);
assert.match(i,/FREE_IDS.*groq.*mistral.*openrouter.*gemini/s);
assert.ok(!/assistant\/chat", requireUser, requireSub/.test(k));
console.log("PASS router/free-tier");
