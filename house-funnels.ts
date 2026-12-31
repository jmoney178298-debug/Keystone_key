import { GOJI_VISITOR_SNIPPET } from "./analytics";

/* House funnels: Javarez-owned acquisition pages (Dec 29, 2026).
   Rendered by keystone at /go/:slug. Lead capture reuses POST /api/leads
   (interest = "funnel:<slug>", UTMs + phone packed into message).
   Deep Teal Minimal tokens; shadow-3 crowned-J logo at /pwa/logo.png. */

export interface HouseFunnel {
  slug: string;
  title: string;
  meta: string;
  kicker: string;
  headline: string;
  subhead: string;
  cta: string;
  ctaHref: string;
  bullets: string[];
  sections: { h: string; p: string }[];
  formTitle: string;
  formNote: string;
  finePrint: string;
}

export const HOUSE_FUNNELS: Record<string, HouseFunnel> = {
  free: {
    slug: "free",
    title: "Javarez — Free 25 messages a day, no card",
    meta: "Stop scrolling. Start building. Javarez AI assistant: 25 free messages a day, no card. $1.99 unlocks a 7-day full-site trial.",
    kicker: "⚡ FREE 25 MESSAGES TODAY — NO CARD TO START",
    headline: "Stop scrolling. Start building.",
    subhead: "Javarez is the AI assistant that learns you — answers, research with sources, websites, funnels and content. Start free today, no card.",
    cta: "Start free — 25 messages a day",
    ctaHref: "/#login",
    bullets: [
      "✓ 25 AI messages/day free — chat + web research, no card",
      "✓ Research answers with numbered Sources",
      "✓ $1.99 = 7-day full-site trial (Builder, Projects, voice, images)",
      "✓ Silver $25/mo · 200/day · Gold $50 · 500/day · Platinum $75 · unlimited",
    ],
    sections: [
      { h: "Free means free", p: "The free tier needs no card and no trial. You get 25 AI messages a day for chat and web research. When you want the full site — Builder & Projects, Developer mode, voice and images — the $1.99 7-day trial unlocks everything." },
      { h: "Honest trial terms", p: "The $1.99 is kept if you cancel, your first monthly charge lands on day 7, and an expired trial simply drops back to the free tier. No surprises, no lock-in." },
      { h: "Built by a hustler, for hustlers", p: "Javarez is Javier + Alvarez — built in Denver by the founder of ALK Customs. Turn an idea into money, build your website in minutes, find customers near you." },
    ],
    formTitle: "Get the free start link",
    formNote: "Drop your details and we'll send your start link + founding-tester updates.",
    finePrint: "Free tier: 25 AI messages/day, chat + web research only. $1.99 7-day trial: full site, kept if cancelled, first month charged day 7. Silver $25/mo (200/day), Gold $50/mo (500/day), Platinum $75/mo (unlimited), Lifetime $1,999 (unlimited).",
  },
  vanta: {
    slug: "vanta",
    title: "Vanta Black by Javarez — Waitlist",
    meta: "Vanta Black: the most prestigious Javarez metal card. Invite/waitlist only. Join the list — perks and access are being built with partners.",
    kicker: "👑 VANTA BLACK — MOST PRESTIGIOUS · WAITLIST OPEN",
    headline: "Silver. Gold. Platinum. Vanta Black.",
    subhead: "The top of the Javarez metal-card ladder: matte black, numbered, invite-only. Lifetime and Partner members receive it free. Join the waitlist to be considered.",
    cta: "Join the Vanta waitlist",
    ctaHref: "#leadform",
    bullets: [
      "✓ All-metal, customizable, numbered edition",
      "✓ Free for Lifetime, Partner — and the founder, card 001",
      "✓ Every Javarez tier can qualify for a metal card",
      "✓ Concierge + perks network being built in phases",
      "⚠ Not a payment card today — waitlist/prestige only until sponsor bank signs",
    ],
    sections: [
      { h: "Prestige first, perks as partners sign", p: "Vanta Black is modeled on the great invite-only black cards: status, concierge, access. We are signing lounge, hotel, travel and local partners in phases — benefits are announced only when a partner is signed, never promised early." },
      { h: "How you get one", p: "Lifetime ($1,999) and Partner ($4,999/yr) members receive Vanta Black free. Top Platinum members and affiliates may earn an invite as cohorts open. Everyone else: this waitlist is the door." },
      { h: "Straight talk", p: "Vanta Black is not a payment card today. The money card program (spend, payouts to card, retail cash-load) launches only with our sponsor-bank partner. Until then Vanta is a waitlist and prestige program — no cash-load, hotel, jet or discount access is promised today." },
    ],
    formTitle: "Request your Vanta invitation",
    formNote: "Tell us who you are. Invites go out in capped cohorts as the program opens.",
    finePrint: "Vanta Black is invite/waitlist only and is not a payment card today. Card, payout and cash-load features require a sponsor-bank/BaaS partner and KYC. Perks/access depend on signed partners and may change. Lifetime: card free forever, recurring perks year 1 included, then Vanta Annual $299–499/yr.",
  },
  affiliate: {
    slug: "affiliate",
    title: "Earn with Javarez — 15% to 50% affiliate commissions",
    meta: "Share Javarez, earn 15% rising to 50% at $50k referred. First 15 to 50% lock it for life. Free to join.",
    kicker: "💰 EARN 15% → 50% SHARING JAVAREZ",
    headline: "Get paid for putting people on.",
    subhead: "Share your Javarez link. Earn 15% on every sale you refer, climbing to 50% as your referred revenue grows. The first 15 to reach 50% lock it for life.",
    cta: "Become an affiliate — free",
    ctaHref: "/#login",
    bullets: [
      "✓ 15% starter commission on referred sales",
      "✓ 25% at $5k referred · 35% at $15k · 50% at $50k",
      "✓ First 15 to 50% lock it for life",
      "✓ Partner tier earns 40% from day one",
    ],
    sections: [
      { h: "How it works", p: "Create your free Javarez account, grab your referral link, share it anywhere — live, DMs, posts, shipments. Sales through your link are tracked to you and paid at your tier rate." },
      { h: "The ladder is real", p: "15% to start, 25% once you've referred $5,000, 35% at $15,000, 50% at $50,000. Refer $25,000 in your first 90 days and you can fast-track the lifetime 50% lock (first 5 only)." },
      { h: "Your people, your money", p: "Affiliate money stays between Javarez and the affiliate who sent the link. We never sell users' private conversations, business data or leads." },
    ],
    formTitle: "Get affiliate launch updates",
    formNote: "Drop your details for your link, launch assets and founding-affiliate news.",
    finePrint: "Commissions are on referred sales per the affiliate terms; rates: 15% starter, 25% at $5k referred, 35% at $15k, 50% at $50k. Lifetime-50% lock: first 15 via ladder, first 5 via $25k/90-day fast track; may be revoked for inactivity. Partner ($4,999/yr) earns 40%. Earnings are not guaranteed.",
  },
  alk: {
    slug: "alk",
    title: "ALK Customs × Javarez — Wear it. Build with it.",
    meta: "ALK Customs (Alvarez Ltronics Kingz Customs) gear plus Javarez AI. Shop the store, start free with 25 AI messages a day.",
    kicker: "👑 ALK CUSTOMS × JAVAREZ",
    headline: "Wear the crown. Build the empire.",
    subhead: "ALK Customs is Alvarez Ltronics Kingz Customs — apparel, electronics and custom gear from Denver. Every order carries Javarez: your AI assistant, free to start.",
    cta: "Shop ALK Customs",
    ctaHref: "https://www.ltronicspowerhouse.com",
    bullets: [
      "✓ ALK Customs gear — apparel, electronics, customs",
      "✓ Javarez link in every shipment",
      "✓ Free 25 AI messages/day, no card",
      "✓ $1.99 7-day full-site Javarez trial",
    ],
    sections: [
      { h: "One family, two weapons", p: "The store puts the crown on your back. Javarez puts an AI team in your pocket — research, content, websites and funnels for your own hustle." },
      { h: "Start free, upgrade when it pays", p: "Javarez free tier is 25 messages a day with no card. The $1.99 trial opens the full site for 7 days; Silver is $25/mo for 200 messages a day with the full assistant included." },
      { h: "All sales final, unless we messed up", p: "ALK Customs returns: all sales final unless your item arrives damaged or wrong — then we make it right. Support: ltronicspowerhouse@currently.com." },
    ],
    formTitle: "Join the ALK × Javarez list",
    formNote: "Drops, discounts and your free Javarez start link — straight to your inbox.",
    finePrint: "Store: www.ltronicspowerhouse.com. Javarez free tier 25 messages/day no card; $1.99 7-day full trial kept if cancelled, first month day 7. ALK Customs returns: all sales final unless damaged/wrong.",
  },
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export function renderHouseFunnel(f: HouseFunnel): string {
  const bullets = f.bullets.map((b) => `<li>${esc(b)}</li>`).join("");
  const sections = f.sections.map((s) => `<section class="w"><h2>${esc(s.h)}</h2><p>${esc(s.p)}</p></section>`).join("");
  const canonical = `https://www.javarez.com/go/${f.slug}`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(f.title)}</title>
<meta name="description" content="${esc(f.meta)}">
<link rel="canonical" href="${canonical}">
<meta property="og:title" content="${esc(f.title)}"><meta property="og:description" content="${esc(f.meta)}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="https://www.javarez.com/pwa/icon-512.png">
<link rel="icon" type="image/png" href="/pwa/icon-192.png">
<style>
*{box-sizing:border-box}body{margin:0;font:17px/1.6 system-ui,sans-serif;color:#e9edf0;background:#0d1114;padding-bottom:84px}
a{color:#7dd3fc}:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
.top{display:flex;align-items:center;gap:10px;padding:16px 5vw;background:#0a0e11;border-bottom:1px solid #272e35}
.top img{width:40px;height:40px}.top b{font-size:22px;letter-spacing:.04em}.top b span{color:#2dd4bf}
.top a{margin-left:auto;color:#8b949e;text-decoration:none;font-size:15px}
.h{padding:9vh 5vw 5vh;background:radial-gradient(700px 400px at 85% 0,rgba(45,212,191,.30),transparent),#0a0e11;text-align:center}
.kicker{color:#2dd4bf;font-weight:800;font-size:14px;letter-spacing:.08em}
.h h1{font-size:clamp(34px,7vw,64px);line-height:1.05;margin:14px 0;letter-spacing:-.03em}
.h p{font-size:19px;max-width:680px;margin:0 auto 22px;color:#c8d0d8}
.b{display:inline-block;background:#2dd4bf;color:#04211d;padding:15px 34px;border-radius:999px;text-decoration:none;font-weight:800;font-size:17px}
ul.ben{list-style:none;padding:4vh 5vw 1vh;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;max-width:1040px;margin:0 auto}
ul.ben li{background:#14191d;border:1px solid #272e35;border-radius:14px;padding:16px;font-weight:600}
.w{padding:4vh 5vw;max-width:860px;margin:0 auto}.w h2{font-size:27px;margin:0 0 10px;letter-spacing:-.02em}.w p{color:#8b949e;max-width:700px;margin:0}
#leadform{padding:7vh 5vw;background:#0a0e11;border-top:1px solid #272e35;text-align:center}
#leadform h2{font-size:31px;margin:0 0 8px}#leadform p{color:#8b949e;margin:0 auto 18px;max-width:560px}
#leadform form{display:grid;gap:10px;max-width:480px;margin:0 auto;text-align:left}
#leadform label{font-size:14px;color:#8b949e;font-weight:600}
#leadform input{width:100%;padding:13px;border-radius:10px;border:1px solid #272e35;background:#14191d;color:#e9edf0;font-size:16px}
#leadform button{padding:15px;border-radius:999px;border:0;background:#2dd4bf;color:#04211d;font-weight:800;font-size:17px;cursor:pointer}
#leadform .ok{display:none;background:rgba(45,212,191,.08);border:1px solid #2dd4bf;border-radius:12px;padding:16px;max-width:480px;margin:0 auto}
#leadform .err{display:none;color:#FF6B6B;font-weight:600}
footer{padding:24px 5vw;font-size:13px;color:#8b949e;text-align:center}
footer .fine{max-width:760px;margin:10px auto 0}
.sticky{position:fixed;bottom:0;left:0;right:0;background:rgba(10,14,17,.96);border-top:1px solid #272e35;padding:12px 5vw;display:flex;align-items:center;justify-content:space-between;gap:12px;z-index:50}
.sticky span{font-weight:700;font-size:15px}.sticky a{background:#2dd4bf;color:#04211d;padding:11px 24px;border-radius:999px;text-decoration:none;font-weight:800;font-size:15px;white-space:nowrap}
@media(max-width:560px){.sticky span{display:none}.sticky a{flex:1;text-align:center}}
</style>${GOJI_VISITOR_SNIPPET}</head><body>
<header class="top"><img src="/pwa/logo.png" alt="Javarez crowned J logo with shadow 3"><b>JAVARE<span>Z</span></b><a href="/" data-keep-utm>javarez.com</a></header>
<div class="h"><div class="kicker">${esc(f.kicker)}</div><h1>${esc(f.headline)}</h1><p>${esc(f.subhead)}</p>
<a class="b" href="${esc(f.ctaHref)}" data-keep-utm>${esc(f.cta)}</a></div>
<ul class="ben">${bullets}</ul>${sections}
<section id="leadform"><h2>${esc(f.formTitle)}</h2><p>${esc(f.formNote)}</p>
<form id="lf">
<label>Full name<input name="name" required autocomplete="name" placeholder="Full name"></label>
<label>Email<input name="email" required type="email" autocomplete="email" placeholder="Email"></label>
<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" placeholder="Phone (optional)"></label>
<button type="submit">${esc(f.cta)}</button>
<div class="err" id="lerr" role="alert"></div></form>
<div class="ok" id="lok">✓ You're in. Watch your inbox — we'll be in touch shortly.</div></section>
<footer><img src="/pwa/logo.png" alt="" width="22" height="22" style="vertical-align:-6px"> <b>JAVARE<span style="color:#2dd4bf">Z</span></b> ⚡ Stop scrolling. Start building. · <a href="/go/free" data-keep-utm>Try free — 25 messages a day, no card</a> · <a href="/meo">📈 MEO SEO Engine (free preview)</a> · <a href="/team">👑 AI Team</a>
<p class="fine">${esc(f.finePrint)}</p></footer>
<div class="sticky"><span>${esc(f.headline)}</span><a href="${esc(f.ctaHref)}" data-keep-utm>${esc(f.cta)}</a></div>
<script>
(function(){
  var q=new URLSearchParams(location.search);
  var utm={};["utm_source","utm_medium","utm_campaign","utm_term","utm_content","ref"].forEach(function(k){if(q.get(k))utm[k]=q.get(k);});
  if(!utm.utm_source)utm.utm_source="javarez-funnel";
  if(!utm.utm_medium)utm.utm_medium="organic";
  if(!utm.utm_campaign)utm.utm_campaign="go-${f.slug}";
  document.querySelectorAll("[data-keep-utm]").forEach(function(a){
    try{var u=new URL(a.getAttribute("href"),location.origin);
      Object.keys(utm).forEach(function(k){if(!u.searchParams.get(k))u.searchParams.set(k,utm[k]);});
      a.setAttribute("href",u.pathname+u.search+u.hash);}catch(e){}
  });
  document.getElementById("lf").addEventListener("submit",async function(e){
    e.preventDefault();var form=e.target,d={};new FormData(form).forEach(function(v,k){d[k]=v;});
    var err=document.getElementById("lerr");err.style.display="none";
    var msg="funnel:${f.slug}"+(d.phone?" phone:"+d.phone:"")+" "+Object.keys(utm).map(function(k){return k+"="+utm[k];}).join(" ");
    var r=await fetch("/api/leads",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({name:d.name,email:d.email,interest:"funnel:${f.slug}",message:msg})});
    if(r.ok){form.style.display="none";document.getElementById("lok").style.display="block";}
    else{var j=await r.json().catch(function(){return{};});err.textContent="✕ "+(j.error||"Something went wrong. Try again.");err.style.display="block";}
  });
})();
</script>
</body></html>`;
}
