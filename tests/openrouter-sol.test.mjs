import assert from "node:assert"; import fs from "node:fs";
const i=fs.readFileSync(new URL("../integrations.ts",import.meta.url),"utf8");
const k=fs.readFileSync(new URL("../keystone.ts",import.meta.url),"utf8");
assert.match(i,/OPENROUTER_SOL_MODEL = "~openai\/gpt-sol-latest"/);
assert.match(i,/api\/v1\/responses/); assert.match(i,/HTTP-Referer.*javarez\.com/); assert.match(i,/X-OpenRouter-Title.*Javarez/);
assert.match(i,/mode === "deep" && !opts\?\.freeOnly/); // paid model never in free chain
assert.match(i,/empty reply/); assert.match(i,/status !== "completed"/);
assert.match(k,/openrouter-sol/); assert.ok(!/@openrouter\/sdk/.test(i+k));
console.log("PASS openrouter-sol");
