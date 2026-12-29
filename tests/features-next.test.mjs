import assert from "node:assert"; import fs from "node:fs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const k=read("keystone.ts"), i=read("integrations.ts"), a=read("app.html"), d=read("db.ts"), sc=read("schema.ts");
// 2 research citations + can't-verify
assert.match(k,/sources: fb\.sources, verified: fb\.verified/);
assert.match(k,/could not verify this with live sources/);
assert.match(a,/Sources:/); assert.match(a,/Could not verify with live sources/);
// 4 builder max2 + preview/edit/library/export
assert.match(k,/builderQuestions/); assert.match(k,/slice\(0, 2\)/);
for(const r of ["/api/builder","/api/projects","/api/projects/:id/edit","/api/projects/:id/export"]) assert.ok(k.includes(r),r);
assert.match(a,/Builder & Projects/); assert.match(a,/Plain-words change/);
// 5 developer + snippets
assert.match(k,/"developer"/); assert.match(k,/\/api\/snippets/);
assert.match(a,/Developer snippets/); assert.match(a,/Save snippet/);
// 6 memory page + delete-my-data
for(const r of ["/api/memory","/api/memory/:index","/api/memory/delete-my-data"]) assert.ok(k.includes(r),r);
assert.match(a,/What Javarez <i>remembers<\/i>/); assert.match(a,/Delete my data/);
// 8 dashboard + provider switch/cap gate before call
assert.match(k,/\/dashboard/); assert.match(k,/\/providers\/:id/);
assert.match(i,/providerGate/); assert.match(i,/monthly cap reached/);
assert.ok(i.indexOf("providerGate(step.id)") < i.indexOf("step.run()"), "gate before provider call");
assert.match(a,/Providers — spend, cap/);
// tables + hooks + pricing preserved
for(const t of ["projects","snippets","provider_usage","provider_controls"]) { assert.ok(d.includes(t),t); assert.ok(sc.includes(t),t); }
assert.match(a,/Turn my idea into money/); assert.match(a,/chip hook/); assert.match(a,/HOOKS\[routerMode\]/);
assert.match(k,/free: 25, basic: 200/);
console.log("PASS features-next");
