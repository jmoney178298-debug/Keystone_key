import assert from "node:assert"; import fs from "node:fs";
const read=f=>fs.readFileSync(new URL("../"+f,import.meta.url),"utf8");
const idx=read("index.html"), app=read("app.html"), llms=read("llms.txt"), k=read("keystone.ts");
const all=idx+app+llms+k;
// Dec 28 decision must be stated on every surface that shows pricing
for(const [name,s] of [["index",idx],["app",app],["llms",llms]]){
  assert.match(s,/10 (AI )?messages\/day|10 AI messages a day/,name+" free 10/day");
  assert.match(s,/no card/i,name+" no card");
  assert.match(s,/\$1\.99/,name+" 1.99 trial");
  assert.match(s,/50 (AI )?messages\/day|50\/day/,name+" Silver 50/day");
  assert.match(s,/100 (AI )?messages\/day|100\/day/,name+" Gold 100/day");
  assert.match(s,/unlimited/i,name+" Platinum/Lifetime unlimited");
  assert.match(s,/1,999/,name+" Lifetime 1999");
}
// Contradictions from the Dec 29 mismatch must never return
assert.ok(!/assistant not included|No AI assistant/i.test(all),"Silver must include assistant");
assert.ok(!/Card required\. Cancel|card is required upfront|require a card upfront/i.test(all),"card only for trial/paid, qualified");
// Backend limits match the copy
assert.match(k,/free: 10, basic: 50, pro: 100, proplus: -1, lifetime: -1/);
console.log("PASS pricing-copy");
