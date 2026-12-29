import assert from "node:assert"; import fs from "node:fs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const idx=read("index.html"), app=read("app.html"), llms=read("llms.txt"), k=read("keystone.ts");
const all=idx+app+llms+k;
// Dec 29 raised limits: Free 25, Silver 200, Gold 500, Platinum/Lifetime unlimited must be stated on every surface that shows pricing
for(const [name,s] of [["index",idx],["app",app],["llms",llms]]){
  assert.match(s,/25 (AI )?messages\/day|25 AI messages a day/,name+" free 25/day");
  assert.match(s,/no card/i,name+" no card");
  assert.match(s,/\$1\.99/,name+" 1.99 trial");
  assert.match(s,/200 (AI )?messages\/day|200\/day/,name+" Silver 200/day");
  assert.match(s,/500 (AI )?messages\/day|500\/day/,name+" Gold 500/day");
  assert.match(s,/unlimited/i,name+" Platinum/Lifetime unlimited");
  assert.match(s,/1,999/,name+" Lifetime 1999");
}
// Contradictions from the Dec 29 mismatch must never return
assert.ok(!/assistant not included|No AI assistant/i.test(all),"Silver must include assistant");
assert.ok(!/Card required\. Cancel|card is required upfront|require a card upfront/i.test(all),"card only for trial/paid, qualified");
// Backend limits match the copy
assert.match(k,/free: 25, basic: 200, pro: 500, proplus: -1, lifetime: -1/);
console.log("PASS pricing-copy");
