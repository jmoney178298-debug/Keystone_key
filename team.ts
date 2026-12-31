import { GOJI_VISITOR_SNIPPET } from "./analytics";

/* Javarez AI Team (Dec 31, 2026) — 7 original AI employees, built free
 * into Javarez instead of a paid add-on. Deterministic template core
 * (works with zero credits) + optional free-router AI polish on full tier.
 * Honest limits: employees draft/plan; you approve and send. No auto-send,
 * no live phone answering, legal = drafts not a lawyer. */
export interface TeamInput { employee: string; business: string; city: string; task: string; industry?: string }
const s = (v: unknown, max = 160) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const TEAM = [
  { id: "nova", name: "Nova", icon: "📥", role: "Inbox & Calendar", does: "Sorts your inbox plan, drafts replies, meeting notes and follow-ups", limit: "Drafts only — you review and send" },
  { id: "blaze", name: "Blaze", icon: "📣", role: "Social Media", does: "Writes posts, hooks and a weekly content plan for FB/IG/Threads/TikTok", limit: "You approve before anything posts" },
  { id: "scout", name: "Scout", icon: "🎯", role: "Leads & Outreach", does: "Finds who to target, writes outreach DMs/emails and follow-up sequences", limit: "No spam, no scraped lists — warm, honest outreach" },
  { id: "sage", name: "Sage", icon: "✍️", role: "Blog & SEO", does: "Blog outlines, articles and keyword angles that pair with MEO", limit: "No ranking promises" },
  { id: "echo", name: "Echo", icon: "📞", role: "Phone Scripts", does: "Call scripts, voicemail greetings, missed-call text-backs and FAQs", limit: "Scripts, not live answering — yet" },
  { id: "shield", name: "Shield", icon: "🛡️", role: "Legal Drafts", does: "Drafts contracts, policies and terms checklists in plain words", limit: "Not a lawyer — have real counsel review before signing" },
  { id: "forge", name: "Forge", icon: "🌐", role: "Website Builder", does: "Homepage copy, sections, offers and funnel angles for your site", limit: "Copy + structure; Builder publishes it" },
] as const;
export function cleanTeamInput(b: any): TeamInput | null {
  const employee = s(b?.employee, 20).toLowerCase(), business = s(b?.business, 80), city = s(b?.city, 60), task = s(b?.task, 300);
  if (!TEAM.some(e => e.id === employee) || !business || !task) return null;
  return { employee, business, city: city || "your city", task, industry: s(b?.industry, 60) };
}
export function buildTeamWork(i: TeamInput) {
  const e = TEAM.find(x => x.id === i.employee)!, biz = i.business, city = i.city, ind = i.industry || biz, t = i.task;
  const drafts: Record<string, string[]> = {
    nova: [`Inbox triage for ${biz}: 1) Money/customers first 2) Leads 3) Bills/alerts 4) Newsletters → archive. Task: ${t}`,
      `Reply draft: "Thanks for reaching out to ${biz} — got it. Here's the straight answer: [answer]. Want me to lock in a time this week?"`,
      `Follow-up (48h): "Quick check-in from ${biz} in ${city} — still want help with ${t}? One word back is enough."`,
      `Meeting notes template: Decisions / Who owns what / Due dates / Next check-in. Send recap same day.`],
    blaze: [`Hook post: "Stop scrolling, ${city}. ${biz} just dropped: ${t}. Real work, real people. Link in bio 👑"`,
      `Story post: "Behind the scenes at ${biz} — the part nobody posts. This is how ${ind} actually gets done."`,
      `Value post: "3 mistakes ${city} customers make with ${ind} (and how to avoid all three). Save this. — ${biz}"`,
      `Week plan: Mon tip · Wed before/after · Fri offer/FAQ · Weekend behind-scenes. Repurpose one idea 4 ways.`],
    scout: [`Target first: ${city} customers already asking about ${ind} — past customers, local groups, neighboring businesses. Task: ${t}`,
      `DM opener: "Hey — I'm with ${biz} here in ${city}. Saw you might need ${ind}. Want a free quick look/demo before you pay anyone anything?"`,
      `Follow-up day 3: "No pressure — want me to send the 2-minute version of how ${biz} helps with ${t}?"`,
      `Follow-up day 7: "Closing the loop. If ${ind} comes up later, ${biz} is one message away." Then stop. No spam.`],
    sage: [`Blog title: "How to Choose ${ind} in ${city}: The Honest Guide" — intro with keyword + city in first 100 words.`,
      `Outline: What it costs · What to ask · Red flags · Checklist · FAQ · CTA to ${biz}. Task angle: ${t}`,
      `Meta (≤158): "${biz} helps ${city} with ${ind}. Costs, checklist and straight answers — no hype."`,
      `Internal links: article → service page → contact. Pair with your MEO plan at /meo for keywords.`],
    echo: [`Greeting: "Thanks for calling ${biz}, ${city}'s ${ind} team. Leave your name, number and what you need — we call back fast."`,
      `Missed-call text: "Sorry we missed you — this is ${biz}. Reply here with what you need (${t}) and we'll help by text."`,
      `Call opener: "Hi, this is ${biz} returning your call about ${t}. Two quick questions so I quote it right…"`,
      `FAQ script: price range, timing, service area (${city}), next step. Never promise what you can't deliver.`],
    shield: [`Draft checklist for ${biz}: parties, scope (${t}), price/payment, timeline, cancellation, liability, signatures, date.`,
      `Plain-words clause starter: "Either side can cancel with written notice. Work done up to that point is paid for."`,
      `Policy starter: "All sales final unless damaged/wrong" style — state it before purchase, not after.`,
      `⚠ Shield drafts, not legal advice. Have a licensed attorney review before you sign or rely on any document.`],
    forge: [`Hero: "${biz} — ${ind} in ${city}. Stop scrolling. Start building." CTA: "Get started free / Book now". Task: ${t}`,
      `Sections: Hero → Proof (real reviews/photos only) → Services → How it works → Pricing → FAQ → CTA.`,
      `Offer block: what they get, what it costs, what happens next — no fake urgency, no invented stats.`,
      `Publish path: paste into Javarez Builder, or hand to MEO for title/meta/schema before launch.`],
  };
  return { employee: e, business: biz, city, task: t, deliverables: drafts[e.id],
    nextSteps: ["Review/edit the drafts — your voice, your call", "Send/post only what you approve", "Track replies; Scout/Nova follow up in 48h"],
    honesty: `${e.name} drafts and plans for you. ${e.limit}. Nothing auto-sends, and no results are guaranteed.` };
}
export const escTeam = (v: string) => v.replace(/[&<>\"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export function renderTeamPage(): string {
  const cards = TEAM.map(e => `<div class="card emp"><div class="ico">${e.icon}</div><h3>${e.name} — ${e.role}</h3><p>${e.does}.</p><p class="mut">✓ ${e.limit}</p></div>`).join("");
  const opts = TEAM.map(e => `<option value="${e.id}">${e.icon} ${e.name} — ${e.role}</option>`).join("");
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>AI Team — 7 AI Employees | Javarez</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Javarez AI Team: 7 AI employees built in free — inbox, social, leads, blog/SEO, phone scripts, legal drafts and website copy. Drafts you approve. Free preview; full AI polish on trial/paid.">
<link rel="canonical" href="https://www.javarez.com/team"><link rel="icon" type="image/png" href="/pwa/icon-192.png">
<style>:root{--bg:#0d1114;--panel:#14191d;--soft:#1b2126;--line:#272e35;--txt:#e9edf0;--mut:#8b949e;--teal:#2dd4bf;--blue:#7dd3fc}
*{box-sizing:border-box}body{margin:0;font:500 16px/1.6 system-ui,sans-serif;background:var(--bg);color:var(--txt)}
.wrap{max-width:980px;margin:0 auto;padding:28px 20px 64px}header{display:flex;align-items:center;gap:10px}header img{width:44px;height:44px}
h1{font-size:34px;margin:22px 0 6px}h2{font-size:21px;margin:30px 0 10px}.sub{color:var(--mut);margin:0 0 20px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px;margin:14px 0}
.grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}.emp{margin:0}.ico{font-size:28px}
label{display:block;font-size:13px;color:var(--mut);margin:12px 0 4px}input,select,textarea{width:100%;background:var(--soft);border:1px solid var(--line);border-radius:10px;color:var(--txt);padding:11px 12px;font:inherit}
button{background:var(--teal);color:#04211d;border:0;border-radius:10px;padding:12px 18px;font:700 16px system-ui;cursor:pointer;margin-top:16px}
a{color:var(--blue)}:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
ul{margin:6px 0;padding-left:20px}li{margin:4px 0}.mut{color:var(--mut)}.err{color:#FF6B6B}
.lock{border:1px solid var(--teal);border-radius:14px;padding:18px;margin:18px 0}</style>${GOJI_VISITOR_SNIPPET}</head>
<body><div class="wrap">
<header><img src="/pwa/logo.png" alt="Javarez crowned J logo with shadow 3"><b style="font-size:24px">JAVARE<span style="color:var(--teal)">Z</span></b><span class="mut">· <a href="/">javarez.com</a> · <a href="/meo">MEO</a> · <a href="/go/free">Try free</a></span></header>
<h1>👑 Your AI Team — 7 employees, built in</h1>
<p class="sub">Inbox, social, leads, blog, phone scripts, legal drafts and website copy — <b>✓ included with Javarez</b>, no separate $44/mo tool. They draft, you approve and send. Free preview with your free account · full AI-polished work on the $1.99 trial or any paid tier.</p>
<div class="grid">${cards}</div>
<div class="card"><form id="f">
<label>Employee</label><select name="employee">${opts}</select>
<label>Business name *</label><input name="business" required placeholder="ALK Customs">
<label>City</label><input name="city" placeholder="Denver">
<label>Industry / what you sell</label><input name="industry" placeholder="custom apparel">
<label>Task *</label><textarea name="task" required rows="3" placeholder="Promote our new hoodie drop this week"></textarea>
<button type="submit">Put them to work</button><p id="msg" class="mut"></p></form></div>
<div id="out"></div>
<p class="mut" style="margin-top:36px">Free Javarez: 25 AI messages/day, no card. $1.99 7-day full trial (kept if cancelled, first month day 7), Silver $25/mo. <a href="/go/free">Start free</a></p>
</div><script>
const esc=v=>String(v??"").replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const list=a=>"<ul>"+a.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>";
document.getElementById("f").addEventListener("submit",async e=>{e.preventDefault();
const msg=document.getElementById("msg"),out=document.getElementById("out");msg.textContent="Working…";out.innerHTML="";
const body=Object.fromEntries(new FormData(e.target).entries());
try{const r=await fetch("/api/team/generate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const j=await r.json().catch(()=>({}));
if(r.status===401){msg.innerHTML='Sign in first (free, no card): <a href="/#login">javarez.com sign in</a>, then come back.';return}
if(!r.ok){msg.innerHTML='<span class="err">'+esc(j.error||"Could not finish. Try again.")+"</span>";return}
msg.textContent="";const w=j.work;
let h='<div class="card"><h2>'+esc(w.employee.icon)+" "+esc(w.employee.name)+" — "+esc(w.employee.role)+"</h2><p class=mut>"+esc(w.business)+" · "+esc(w.city)+(j.provider?" · AI-polished by "+esc(j.provider):"")+"</p>"+list(w.deliverables);
if(w.aiNotes)h+="<h2>✨ AI-polished</h2><p>"+esc(w.aiNotes).replace(/\\n/g,"<br>")+"</p>";
h+="<h2>Next steps</h2>"+list(w.nextSteps)+'<p class="mut">'+esc(w.honesty)+"</p></div>";
if(j.preview)h+='<div class="lock"><b>🔒 Free preview.</b> Unlock AI-polished, task-specific work from all 7 employees with the $1.99 7-day full trial or Silver $25/mo. <a href="/go/free">Start here</a></div>';
out.innerHTML=h;
}catch(err){msg.innerHTML='<span class="err">Network error — try again.</span>'}});
</script></body></html>`;
}
