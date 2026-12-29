import assert from "node:assert"; import fs from "node:fs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const hf=read("house-funnels.ts"), k=read("keystone.ts"), idx=read("index.ts");
// All four house funnels exist and are routed
for(const slug of ["free","vanta","affiliate","alk"]){
  assert.match(hf,new RegExp(`slug: "${slug}"`),slug+" funnel defined");
  assert.ok(idx.includes(`"${slug}"`),slug+" in sitemap");
}
assert.match(k,/keystone\.get\("\/go\/:slug"/,"/go/:slug route");
assert.match(k,/from "\.\/house-funnels"/,"house-funnels imported");
// Lead capture reuses existing /api/leads with funnel interest + UTM packing
assert.match(hf,/fetch\("\/api\/leads"/,"posts to existing /api/leads");
assert.match(hf,/interest:"funnel:/,"interest tagged per funnel");
assert.match(hf,/utm_source/,"UTM captured");
assert.match(hf,/data-keep-utm/,"UTM preserved on CTA links");
// Deep Teal + shadow-3J logo + mobile
for(const token of ["#0d1114","#14191d","#2dd4bf","#04211d","/pwa/logo.png","shadow 3","width=device-width",":focus-visible"])
  assert.ok(hf.includes(token),"token "+token);
// Funnel 1: free10 / $1.99 honest terms
assert.match(hf,/10 AI messages\/day free/); assert.match(hf,/\$1\.99/);
assert.match(hf,/kept if you cancel/i); assert.match(hf,/Silver \$25/);
// Funnel 2: Vanta waitlist, NO unsigned perk/cash-load promises
assert.match(hf,/Vanta Black/); assert.match(hf,/waitlist/i);
assert.match(hf,/not a payment card today/i);
assert.match(hf,/no cash-load, hotel, jet or discount access is promised/i);
assert.ok(!/guaranteed (access|discount|upgrade)|free private jet|Trump Tower access/i.test(hf),"no unsigned Vanta promises");
// Funnel 3: affiliate ladder matches backend tiers
for(const s of ["15%","25% at $5k","35% at $15k","50% at $50k","lock it for life"]) assert.ok(hf.includes(s),"affiliate "+s);
assert.match(k,/atCents: 5000000, rate: 0\.50/,"backend 50%@50k matches copy");
// Funnel 4: ALK cross-sell
assert.match(hf,/ALK Customs/); assert.match(hf,/Alvarez Ltronics Kingz Customs/);
assert.match(hf,/ltronicspowerhouse\.com/); assert.match(hf,/all sales final unless damaged\/wrong/i);
console.log("PASS house-funnels");
