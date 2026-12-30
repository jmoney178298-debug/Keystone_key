import assert from "node:assert"; import fs from "node:fs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const meo=read("meo.ts"),k=read("keystone.ts"),idx=read("index.ts"),land=read("index.html"),app=read("app.html"),hf=read("house-funnels.ts"),llms=read("llms.txt");
// Routes + tier gate + quota before provider
assert.match(k,/keystone\.get\("\/meo"/); assert.match(k,/keystone\.post\("\/api\/meo\/generate", requireUser/);
assert.match(k,/accessTier\(user\.id/); assert.match(k,/meoPreview\(plan\)/);
assert.ok(k.indexOf("aiQuota(user.id, isAdmin);\n  if (!quota.ok) return c.json({ error: quota.error, limitHit: (quota as any).limitHit, upgrade: \"/go/free\" }")<k.indexOf("freeFirstChat(\n      `Business:"),"quota checked before AI provider");
assert.match(k,/freeFirstChat/); assert.match(k,/webSearch\(`best /);
// Engine sections
for(const s of ["keywordClusters","localSeoChecklist","contentCalendar30","socialPosts","competitorGaps","schemaJsonLd","LocalBusiness","Google Business"])
  assert.ok(meo.includes(s),"meo "+s);
assert.match(meo,/Array\.from\(\{ length: 30 \}/,"30-day calendar");
assert.match(meo,/does not guarantee rankings, traffic/,"honesty line");
assert.ok(!/guaranteed (rank|traffic|sales)|#1 on Google|rank #1/i.test(meo+land),"no ranking promises");
// Deep Teal + logo + free25/$1.99 terms on page
for(const t of ["#0d1114","#14191d","#2dd4bf","#04211d","/pwa/logo.png","shadow 3","25 AI messages/day","$1.99",":focus-visible"])
  assert.ok(meo.includes(t),"token "+t);
// All surfaces
assert.ok(idx.includes("/meo"),"sitemap"); assert.ok(land.includes('href="/meo"'),"landing");
assert.ok(app.includes("MEO SEO Engine"),"app nav"); assert.ok(hf.includes('href="/meo"'),"funnels footer");
assert.ok(llms.includes("/meo"),"llms"); assert.ok(k.includes('href="/meo"'),"blog link");
console.log("PASS meo");
