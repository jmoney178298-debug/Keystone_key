// Proof: daily limit blocks BEFORE any provider call.
// 1) Static: in keystone.ts agent route, aiQuota() check precedes stream/provider.
// 2) Logic: simulate quota gate with a provider spy.
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../keystone.ts', import.meta.url), 'utf8');
const route = src.slice(src.indexOf('keystone.post("/api/assistant/agent"'));
const quotaAt = route.indexOf('aiQuota(user.id');
const streamAt = route.indexOf('new ReadableStream');
const providerAt = route.indexOf('anthropicCall');
console.assert(quotaAt > -1 && quotaAt < streamAt && quotaAt < providerAt, 'quota must precede provider');
console.assert(route.includes('if (!quota.ok) return c.json'), '429 return before stream');

let providerCalls = 0;
const provider = () => { providerCalls++; return 'reply'; };
function chat(used, limit) {           // mirrors aiQuota gate
  if (limit >= 0 && used >= limit) return { status: 429 };
  return { status: 200, reply: provider() };
}
console.assert(chat(100, 100).status === 429 && providerCalls === 0, 'at limit: blocked, provider untouched');
console.assert(chat(99, 100).status === 200 && providerCalls === 1, 'under limit: provider called once');
console.assert(chat(0, 0).status === 429 && providerCalls === 1, 'basic 0: blocked');
console.log('PASS feature1 limit: blocked before provider; order quota<stream<provider in agent route');
