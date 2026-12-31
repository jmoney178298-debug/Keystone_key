import { GOJI_VISITOR_SNIPPET } from "./analytics";

/* MEO — Marketing/SEO Engine (Dec 30, 2026).
 * Deterministic core (works with zero AI credits) + optional AI enrichment
 * added by the endpoint. No rankings/traffic promises, ever: this produces
 * a plan and copy, not guaranteed results. */
export interface MeoInput { business: string; site: string; city: string; goal: string; industry?: string; competitors?: string }
const s = (v: unknown, max = 120) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export function cleanMeoInput(b: any): MeoInput | null {
  const business = s(b?.business, 80), city = s(b?.city, 60), goal = s(b?.goal, 160) || "more local customers";
  let site = s(b?.site, 200).replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  if (!business || !city) return null;
  return { business, site, city, goal, industry: s(b?.industry, 60), competitors: s(b?.competitors, 200) };
}
const slugCity = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function buildMeoPlan(i: MeoInput) {
  const biz = i.business, city = i.city, ind = i.industry || biz, site = i.site || "your-site.com";
  const core = [ind.toLowerCase(), `${ind.toLowerCase()} near me`, `best ${ind.toLowerCase()}`, `${ind.toLowerCase()} services`, `${ind.toLowerCase()} company`];
  const local = [`${ind.toLowerCase()} ${city}`, `${ind.toLowerCase()} in ${city}`, `best ${ind.toLowerCase()} in ${city}`, `${ind.toLowerCase()} near ${city}`, `${biz} ${city}`];
  const intent = [`${ind.toLowerCase()} cost ${city}`, `${ind.toLowerCase()} prices`, `hire ${ind.toLowerCase()} ${city}`, `${ind.toLowerCase()} quote ${city}`, `${ind.toLowerCase()} reviews ${city}`, `same day ${ind.toLowerCase()} ${city}`];
  const longtail = [`how to choose a ${ind.toLowerCase()} in ${city}`, `what does ${ind.toLowerCase()} cost in ${city}`, `${ind.toLowerCase()} checklist for ${city} homeowners`, `${ind.toLowerCase()} mistakes to avoid`, `${biz} reviews and pricing`];
  const title = `${biz} | ${ind} in ${city}`.slice(0, 60);
  const meta = `${biz} helps ${city} customers with ${ind.toLowerCase()}. Goal: ${i.goal}. See services, reviews and how to get started at ${site}.`.slice(0, 158);
  const schema = { "@context": "https://schema.org", "@type": "LocalBusiness", name: biz, url: `https://${site}`, areaServed: city, description: meta, sameAs: [] as string[] };
  const gbp = [
    "✓ If eligible physical/service-area business, claim Google Business Profile; online-only: skip verification, use citations/social/Search Console",
    "✓ Business name, address, phone identical everywhere (site footer, GBP, directories) — no keyword stuffing in the name",
    `✓ Service area set to ${city} + real nearby areas you actually serve`,
    "✓ Hours, holiday hours, phone, website link (with UTM: ?utm_source=google&utm_medium=organic&utm_campaign=gbp)",
    "✓ 10+ real photos: team, work, storefront/vehicle, before/after — add new ones weekly",
    "✓ Services list with descriptions + prices where honest; products/offers if you sell them",
    "✓ Ask every happy customer for a review; reply to every review within 48h, good or bad",
    "✓ Post on GBP weekly (offer, job photo, tip) — reuse the 30-day calendar below",
    "✓ Q&A: seed 5 real questions customers ask, answer them yourself",
    "✓ Attributes: payments, accessibility, languages — only what's true",
  ];
  const onpage = [
    `Title tag (≤60 chars): ${title}`,
    `Meta description (≤158 chars): ${meta}`,
    `H1 once per page: "${ind} in ${city}" style — one topic per page, one page per service + city`,
    `URL pattern: /${slugCity(ind)}/${slugCity(city)} and /services/<service> — short, readable, no dates`,
    "Internal links: homepage → service pages → city page → contact/booking; every post links to a service page",
    "Images: descriptive file names + alt text; compress; no stock-photo stuffing",
    "Speed/mobile: test on a real phone; tap-to-call button above the fold; forms ≤4 fields",
    "Schema: LocalBusiness JSON-LD below on homepage; FAQ schema only for real FAQs shown on the page",
    "Trust: real reviews, real photos, license/insurance if applicable — never invented testimonials or stats",
    "Analytics: Search Console + analytics installed; check queries monthly, expand pages that get impressions",
  ];
  const themes = ["Customer win / job story", "How-to tip", "Price/cost explainer", "Before/after", "FAQ answer", "Meet the team / behind the scenes", "Offer / seasonal reminder"];
  const calendar = Array.from({ length: 30 }, (_, d) => {
    const t = themes[d % themes.length], kw = [...local, ...intent, ...longtail][d % 16];
    return { day: d + 1, theme: t, title: `${t}: ${kw}`, channel: d % 3 === 0 ? "Blog + Instagram" : d % 3 === 1 ? "Facebook/Threads" : "TikTok/Reels", cta: `Link to ${site} — goal: ${i.goal}` };
  });
  const social = [
    `Stop scrolling. ${biz} is helping ${city} with ${ind.toLowerCase()} — real work, real reviews. DM us or visit ${site} 👑`,
    `${city}, quick question: what's the #1 thing you wish ${ind.toLowerCase()} companies did better? We read every answer. — ${biz}`,
    `Price check, no games: here's what ${ind.toLowerCase()} actually costs in ${city} and what drives the number. Full breakdown at ${site}.`,
    `Before → after. This is what ${biz} does in ${city}. Want yours next? ${site}`,
    `3 mistakes ${city} customers make with ${ind.toLowerCase()} (and how to avoid all three). Save this. — ${biz}`,
    `Behind the scenes at ${biz}: the work nobody posts. ${city} built, ${city} proud.`,
    `This week only at ${biz}: ask us about current openings/offers for ${city}. No pressure, straight answers. ${site}`,
  ];
  const compNames = (i.competitors || "").split(",").map(x => x.trim()).filter(Boolean).slice(0, 5);
  const competitorGaps = [
    ...(compNames.length ? compNames.map(n => `Check ${n}: which services/cities do they have pages for that you don't? Match the coverage, beat the quality — never copy their copy.`) : ["List your top 3 local competitors: which services/cities do they have pages for that you don't?"]),
    "Review gap: count + recency of their Google reviews vs yours — close it with a steady ask-after-every-job habit, never bought reviews",
    "Content gap: topics they rank for in Search Console-style queries (cost, how-to, comparisons) that you haven't covered",
    "Offer gap: guarantees, financing, same-day, warranties they advertise — only match what you can truly deliver",
    "Speed/UX gap: load their site on your phone; if yours is slower or harder to call from, fix that first",
    "GBP gap: photos, posts, Q&A, categories — the profile that looks alive wins the tap",
  ];
  return {
    business: biz, site, city, goal: i.goal,
    keywordClusters: { core, local, intent, longtail },
    localSeoChecklist: gbp, onPage: onpage,
    titleTag: title, metaDescription: meta, schemaJsonLd: schema,
    contentCalendar30: calendar, socialPosts: social, competitorGaps,
    checklist: [{task:"Finalize 5-10 primary keywords",status:"todo"},{task:"Sitemap submitted Search Console",status:"todo"},{task:"robots/HTTPS/mobile/schema",status:"todo"},{task:"Publish blog days 1,5,8",status:"todo"},{task:"Citations NAP consistency",status:"todo"},{task:"Real reviews only, reply 48h",status:"todo"},{task:"Track rankings weekly day 7+",status:"todo"}],
    metrics: [{metric:"Search impressions/clicks",tool:"Search Console",target:"up WoW"},{metric:"Blog pageviews",tool:"Analytics",target:"500+ month 1"},{metric:"Leads/orders",tool:"CRM/store",target:"track"},{metric:"Real reviews",tool:"post-job ask",target:"5+ real"}],
    honesty: "MEO gives you a plan and copy. It does not guarantee rankings, traffic, calls or sales — nobody honest can. Results depend on competition, reviews, consistency and your offer.",
  };
}
/** Free teaser: first slice of every section + locked counts. Full = everything. */
export function meoPreview(p: ReturnType<typeof buildMeoPlan>) {
  return {
    ...p,
    keywordClusters: { core: p.keywordClusters.core.slice(0, 2), local: p.keywordClusters.local.slice(0, 2), intent: p.keywordClusters.intent.slice(0, 1), longtail: [] as string[] },
    localSeoChecklist: p.localSeoChecklist.slice(0, 3), onPage: p.onPage.slice(0, 2),
    contentCalendar30: p.contentCalendar30.slice(0, 3), socialPosts: p.socialPosts.slice(0, 2),
    competitorGaps: p.competitorGaps.slice(0, 1),
    locked: { keywords: 16, checklistItems: p.localSeoChecklist.length - 3, calendarDays: 27, socialPosts: p.socialPosts.length - 2 },
  };
}
export const escMeo = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
export function renderMeoPage(): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>MEO — Marketing/SEO Engine | Javarez</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="MEO by Javarez: keyword clusters, local SEO/Google Business checklist, title/meta/schema, 30-day content calendar, social posts and competitor gaps for your business and city. Free preview; full plan on trial/paid. No ranking promises — a real plan.">
<link rel="canonical" href="https://www.javarez.com/meo"><link rel="icon" type="image/png" href="/pwa/icon-192.png">
<style>:root{--bg:#0d1114;--panel:#14191d;--soft:#1b2126;--line:#272e35;--txt:#e9edf0;--mut:#8b949e;--teal:#2dd4bf;--blue:#7dd3fc}
*{box-sizing:border-box}body{margin:0;font:500 16px/1.6 system-ui,sans-serif;background:var(--bg);color:var(--txt)}
.wrap{max-width:880px;margin:0 auto;padding:28px 20px 64px}header{display:flex;align-items:center;gap:10px}header img{width:44px;height:44px}
h1{font-size:34px;margin:22px 0 6px}h2{font-size:21px;margin:30px 0 10px}.sub{color:var(--mut);margin:0 0 20px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px;margin:14px 0}
label{display:block;font-size:13px;color:var(--mut);margin:12px 0 4px}input{width:100%;background:var(--soft);border:1px solid var(--line);border-radius:10px;color:var(--txt);padding:11px 12px;font:inherit}
button{background:var(--teal);color:#04211d;border:0;border-radius:10px;padding:12px 18px;font:700 16px system-ui;cursor:pointer;margin-top:16px}
a{color:var(--blue)}:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
ul{margin:6px 0;padding-left:20px}li{margin:4px 0}.mut{color:var(--mut)}pre{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:12px;overflow:auto;font-size:13px}
.pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;margin:2px;font-size:13.5px;background:var(--soft)}
.lock{border:1px solid var(--teal);border-radius:14px;padding:18px;margin:18px 0}.err{color:#FF6B6B}</style>${GOJI_VISITOR_SNIPPET}</head>
<body><div class="wrap">
<header><img src="/pwa/logo.png" alt="Javarez crowned J logo with shadow 3"><b style="font-size:24px">JAVARE<span style="color:var(--teal)">Z</span></b><span class="mut">· <a href="/">javarez.com</a> · <a href="/blog">Blog</a> · <a href="/go/free">Try free</a></span></header>
<h1>📈 MEO — Marketing/SEO Engine</h1>
<p class="sub">Your business + city in. Keyword clusters, local SEO / Google Business checklist, title/meta/schema, a 30-day content calendar, social posts and competitor gaps out. <b>✓ Free preview</b> with your free account · full plan on the $1.99 trial or any paid tier. No ranking or traffic promises — a real plan you can work.</p>
<div class="card"><form id="f">
<label>Business name *</label><input name="business" required placeholder="ALK Customs">
<label>Website</label><input name="site" placeholder="ltronicspowerhouse.com">
<label>City *</label><input name="city" required placeholder="Denver">
<label>Industry / what you sell</label><input name="industry" placeholder="custom apparel and electronics">
<label>Goal</label><input name="goal" placeholder="more local customers">
<label>Competitors (comma-separated, optional)</label><input name="competitors" placeholder="Competitor A, Competitor B">
<button type="submit">Build my MEO plan</button><p id="msg" class="mut"></p></form></div>
<div id="out"></div>
<p class="mut" style="margin-top:36px">Free Javarez: 25 AI messages/day, no card. $1.99 7-day full trial (kept if cancelled, first month day 7), Silver $25/mo. <a href="/go/free">Start free</a></p>
</div><script>
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const list=a=>"<ul>"+a.map(x=>"<li>"+esc(x)+"</li>").join("")+"</ul>";
document.getElementById("f").addEventListener("submit",async e=>{e.preventDefault();
const msg=document.getElementById("msg"),out=document.getElementById("out");msg.textContent="Building…";out.innerHTML="";
const body=Object.fromEntries(new FormData(e.target).entries());
try{const r=await fetch("/api/meo/generate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
const j=await r.json().catch(()=>({}));
if(r.status===401){msg.innerHTML='Sign in first (free, no card): <a href="/#login">javarez.com sign in</a>, then come back.';return}
if(!r.ok){msg.innerHTML='<span class="err">'+esc(j.error||"Could not build the plan. Try again.")+"</span>";return}
msg.textContent="";const p=j.plan;
let h="<h2>"+esc(p.business)+" — "+esc(p.city)+"</h2><p class=mut>Goal: "+esc(p.goal)+(j.provider?" · AI-polished by "+esc(j.provider):"")+"</p>";
h+='<div class="card"><h2>🔑 Keyword clusters</h2>'+Object.entries(p.keywordClusters).map(([k,v])=>v.length?"<p><b>"+esc(k)+":</b> "+v.map(x=>'<span class="pill">'+esc(x)+"</span>").join("")+"</p>":"").join("")+"</div>";
h+='<div class="card"><h2>📍 Local SEO / Google Business checklist</h2>'+list(p.localSeoChecklist)+"</div>";
h+='<div class="card"><h2>🏷️ Title, meta & schema</h2><p><b>Title:</b> '+esc(p.titleTag)+"</p><p><b>Meta:</b> "+esc(p.metaDescription)+"</p>"+list(p.onPage)+"<pre>"+esc(JSON.stringify(p.schemaJsonLd,null,2))+"</pre></div>";
h+='<div class="card"><h2>🗓️ 30-day content calendar</h2>'+list(p.contentCalendar30.map(d=>"Day "+d.day+" · "+d.channel+" — "+d.title))+"</div>";
h+='<div class="card"><h2>📣 Social posts</h2>'+list(p.socialPosts)+"</div>";
h+='<div class="card"><h2>✅ Checklist</h2>'+list((p.checklist||[]).map(x=>(x.status==="done"?"✓ DONE ":"○ TODO ")+x.task))+"</div>";
h+='<div class="card"><h2>📊 Metrics</h2>'+list((p.metrics||[]).map(x=>x.metric+" · "+x.tool+" · "+x.target))+"</div>";
h+='<div class="card"><h2>🥊 Competitor gaps</h2>'+list(p.competitorGaps)+(p.competitorNotes?"<p>"+esc(p.competitorNotes)+"</p>":"")+"</div>";
if(j.preview)h+='<div class="lock"><b>🔒 Free preview.</b> Locked: '+j.plan.locked.keywords+' more keywords, '+j.plan.locked.calendarDays+' calendar days, '+j.plan.locked.socialPosts+' social posts and the full checklists. Unlock with the $1.99 7-day full trial or Silver $25/mo. <a href="/go/free">Start here</a></div>';
h+='<p class="mut">'+esc(p.honesty)+"</p>";out.innerHTML=h;
}catch(err){msg.innerHTML='<span class="err">Network error — try again.</span>'}});
</script></body></html>`;
}
