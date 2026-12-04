// Builds the Tara Bolo website into apps/site/dist:
//   /                landing page (English / हिंदी)
//   /privacy /terms /refunds /disclaimer   legal pages, generated from packages/core/src/legal.ts
//   /delete-account  how to delete an account (required by Google Play)
//   /app             the full web app (with --with-app; release mode, talks to the same server)
// Serve dist with the API (SITE_DIR=apps/site/dist) or any static host with an SPA fallback for /app/*.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { EXTRA_LANGS, LEGAL_DOCS, LEGAL_ENTITY, LEGAL_VERSION, LegalDocId } from '@tarabolo/core';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const out = join(here, 'dist');
const withApp = process.argv.includes('--with-app');
const SITE_URL = process.env.SITE_URL ?? 'https://tarabolo.com';
const IOS_URL = process.env.IOS_URL ?? '';       // TestFlight public link or App Store link, when you have it
const ANDROID_URL = process.env.ANDROID_URL ?? '';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** Text in both languages; CSS shows the one matching <html lang>. */
const t = (en: string, hi: string) => `<span lang="en">${en}</span><span lang="hi">${hi}</span>`;

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets', 'fonts'), { recursive: true });
cpSync(join(here, 'assets'), join(out, 'assets'), { recursive: true });
cpSync(join(here, 'assets', 'favicon.ico'), join(out, 'favicon.ico'));
// Self-hosted fonts (both families cover Latin and Devanagari)
const fontSrc = (pkg: string) => join(root, 'node_modules', '@fontsource', pkg, 'files');
const fonts: [string, string][] = [
  ['tiro-devanagari-hindi', 'tiro-devanagari-hindi-latin-400-normal.woff2'], ['tiro-devanagari-hindi', 'tiro-devanagari-hindi-devanagari-400-normal.woff2'],
  ['tiro-devanagari-hindi', 'tiro-devanagari-hindi-latin-400-italic.woff2'],
  ['mukta', 'mukta-latin-400-normal.woff2'], ['mukta', 'mukta-devanagari-400-normal.woff2'], ['mukta', 'mukta-latin-600-normal.woff2'], ['mukta', 'mukta-devanagari-600-normal.woff2'],
];
for (const [pkg, f] of fonts) cpSync(join(fontSrc(pkg), f), join(out, 'assets', 'fonts', f));

await build({
  entryPoints: [join(here, 'sky.ts')], bundle: true, minify: true, format: 'esm', target: 'es2020',
  outfile: join(out, 'assets', 'sky.js'), logLevel: 'warning',
});

const CSS = `
@font-face{font-family:Tiro;src:url(/assets/fonts/tiro-devanagari-hindi-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+2215;font-display:swap}
@font-face{font-family:Tiro;src:url(/assets/fonts/tiro-devanagari-hindi-devanagari-400-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF;font-display:swap}
@font-face{font-family:Tiro;font-style:italic;src:url(/assets/fonts/tiro-devanagari-hindi-latin-400-italic.woff2) format('woff2');font-display:swap}
@font-face{font-family:Mukta;src:url(/assets/fonts/mukta-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122;font-display:swap}
@font-face{font-family:Mukta;src:url(/assets/fonts/mukta-devanagari-400-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF;font-display:swap}
@font-face{font-family:Mukta;font-weight:600;src:url(/assets/fonts/mukta-latin-600-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F;font-display:swap}
@font-face{font-family:Mukta;font-weight:600;src:url(/assets/fonts/mukta-devanagari-600-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+200C-200D;font-display:swap}
:root{--night:#041236;--deep:#020a24;--gold:#d8b26a;--gold-hi:#f2e3bc;--pale:#f2e3bc;--ivory:#efe9dc;--muted:#8f98b8;--sindoor:#c2452d;--line:rgba(216,178,106,.28);
  --text2:#d6d0c2;--glass:rgba(4,18,54,.78);--card:#121a3d;--edge:#2a3566;--hero1:#0b2256;--hero2:#0a1c4a;--on-gold:#020a24;--stars:1}
/* Daytime (5 am to 5 pm on the visitor's clock): sunlit yellow, deep amber, dark ink */
html[data-time=day]{--night:#fff3cf;--deep:#2a1f07;--gold:#a8680f;--gold-hi:#8a520a;--pale:#2a1f07;--ivory:#3a2c0c;--muted:#7a6838;--sindoor:#b8372f;--line:rgba(168,104,15,.24);
  --text2:#5f4f26;--glass:rgba(255,243,207,.86);--card:#fffcf0;--edge:#ebd7a1;--hero1:#ffe08a;--hero2:#ffeebc;--on-gold:#fffbef;--stars:0}
/* Evening (5 pm to 8 pm): light-blue sky, navy ink */
html[data-time=evening]{--night:#dceaf8;--deep:#0e2442;--gold:#9c5f12;--gold-hi:#7e4a0c;--pale:#0e2442;--ivory:#1b3354;--muted:#5d7594;--sindoor:#b5352e;--line:rgba(14,36,66,.16);
  --text2:#3c5474;--glass:rgba(220,234,248,.86);--card:#f4f8fd;--edge:#b6cce6;--hero1:#bcd8f5;--hero2:#f4d6c4;--on-gold:#fffbef;--stars:.45}
.stars{opacity:var(--stars)}
.sun{display:none}
html[data-time=day] .sun{display:block;position:absolute;top:-140px;right:6%;width:420px;height:420px;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle,#fff6c9 0%,#ffe27a 28%,rgba(255,214,90,.45) 48%,rgba(255,214,90,0) 70%)}
*{box-sizing:border-box}
html{background:var(--night);color:var(--ivory);font-family:Mukta,system-ui,sans-serif;font-size:18px;line-height:1.6;-webkit-text-size-adjust:100%}
body{margin:0}
html[lang=en] [lang=hi],html[lang=hi] [lang=en]{display:none}
a{color:var(--pale);text-underline-offset:3px}
a:focus-visible,button:focus-visible,summary:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:4px}
.wrap{max-width:1120px;margin:0 auto;padding:0 28px}
h1,h2,h3{font-family:Tiro,Georgia,serif;font-weight:400;color:var(--pale);line-height:1.15;margin:0}
p{margin:0 0 1em}
.muted{color:var(--muted)}
/* header */
.top{display:flex;align-items:center;justify-content:space-between;padding:22px 0}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--pale);font-family:Tiro,serif;font-size:24px}
.brand img{width:40px;height:40px}
.top nav{display:flex;align-items:center;gap:22px;font-size:16px}
.top nav a{text-decoration:none;color:var(--ivory)}
.top nav a:hover{color:var(--gold)}
.lang{background:none;border:1px solid var(--line);color:var(--pale);border-radius:999px;padding:5px 14px;font:inherit;font-size:15px;cursor:pointer}
/* hero */
.hero{display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center;padding:48px 0 72px}
.hero h1{font-size:clamp(44px,6.2vw,78px);letter-spacing:-.01em}
.hero h1 .roman{display:block;font-style:italic;font-size:.42em;color:var(--gold);margin-top:18px;letter-spacing:0}
.lede{font-size:21px;max-width:34em;margin:26px 0 34px;color:var(--ivory)}
.cta{display:flex;flex-wrap:wrap;gap:14px}
.btn{display:inline-block;padding:14px 24px;border-radius:999px;text-decoration:none;font-weight:600;font-size:17px;line-height:1.2}
.btn.primary{background:var(--gold);color:var(--on-gold)}
.btn.primary:hover{background:var(--gold-hi)}
.btn.ghost{border:1px solid var(--gold);color:var(--pale)}
.btn.ghost:hover{background:rgba(216,178,106,.1)}
.btn[aria-disabled=true]{opacity:.55;pointer-events:none}
.note{font-size:14px;color:var(--muted);margin-top:14px}
.sky{color:var(--gold)}
.sky svg{width:100%;max-width:460px;display:block;margin-left:auto;overflow:visible}
.sky-lines{opacity:.85}
.sky-num{fill:var(--muted);font:12px Mukta,sans-serif}
.sky-pl{fill:var(--pale);font:600 15px Mukta,sans-serif}
.sky-moon{fill:var(--sindoor);font:600 15px Mukta,sans-serif}
.sky-asc{fill:var(--gold);font:italic 13px Tiro,serif;opacity:.8}
#sky-caption{font-size:15px;color:var(--muted);text-align:right;max-width:460px;margin:14px 0 0 auto}
/* sections */
section{padding:84px 0;border-top:1px solid var(--line)}
section h2{font-size:clamp(32px,4vw,48px);max-width:18em}
.intro{max-width:36em;margin:18px 0 44px;color:var(--ivory);font-size:19px}
.features{display:grid;grid-template-columns:1fr 1fr;gap:38px 64px}
.feature{display:grid;grid-template-columns:44px 1fr;gap:16px}
.feature svg{width:34px;height:34px;color:var(--gold);margin-top:4px}
.feature h3{font-size:26px;margin-bottom:6px}
.feature p{color:var(--text2);margin:0}
.shots{display:flex;gap:22px;overflow-x:auto;padding:8px 2px 18px;scroll-snap-type:x mandatory;scrollbar-color:var(--gold) transparent}
.shots figure{margin:0;flex:0 0 240px;scroll-snap-align:start}
.shots img{width:240px;height:auto;border-radius:30px;border:6px solid var(--edge);display:block;background:var(--card)}
.shots figcaption{font-size:15px;color:var(--muted);margin-top:10px}
.langs{font-family:Tiro,serif;font-size:clamp(24px,3vw,34px);line-height:1.7;color:var(--pale);max-width:30em}
.langs span.sep{color:var(--gold);padding:0 .35em;font-size:.7em;vertical-align:.12em}
.langs .built{color:var(--gold)}
.langs .ln{white-space:nowrap}
.two{display:grid;grid-template-columns:1fr 1fr;gap:64px}
.trust li{margin-bottom:12px}
.trust ul{padding-left:20px;margin:0}
details{border-bottom:1px solid var(--line);padding:16px 0}
summary{cursor:pointer;font-family:Tiro,serif;font-size:22px;color:var(--pale);list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:'+';float:right;color:var(--gold)}
details[open] summary::after{content:'–'}
details p{margin:12px 0 0;color:var(--text2)}
footer{border-top:1px solid var(--line);padding:44px 0 60px;font-size:15px;color:var(--muted)}
footer .row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:24px}
footer nav{display:flex;flex-wrap:wrap;gap:18px}
footer a{color:var(--ivory);text-decoration:none}
footer a:hover{color:var(--gold)}
/* legal pages */
.doc{max-width:46em;padding:30px 0 80px}
.doc h1{font-size:48px;margin:20px 0 12px}
.doc h2{font-size:26px;margin:38px 0 10px}
.doc .summary{border-left:3px solid var(--gold);padding:12px 18px;background:rgba(216,178,106,.07);margin:22px 0}
/* sticky header */
.top-wrap{position:sticky;top:0;z-index:30;background:var(--glass);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid rgba(216,178,106,.14)}
.top-wrap .top{padding:14px 0}
/* night sky behind the hero */
.hero-band{position:relative;overflow:hidden;background:radial-gradient(120% 80% at 75% 10%,var(--hero1) 0%,transparent 60%),radial-gradient(80% 60% at 0% 100%,var(--hero2) 0%,transparent 70%)}
.stars{position:absolute;inset:0;pointer-events:none}
.stars i{position:absolute;border-radius:50%;background:var(--pale)}
.hero-band .wrap{position:relative}
.sky{position:relative;isolation:isolate}
.sky::before{content:'';position:absolute;z-index:-1;inset:6% 2% 14% 18%;background:radial-gradient(closest-side,rgba(216,178,106,.22),rgba(216,178,106,0));filter:blur(8px)}
/* how it works */
.steps{list-style:none;padding:0;margin:40px 0 0;display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
.steps li{position:relative;padding:26px 24px 24px;border:1px solid var(--line);border-radius:18px;background:linear-gradient(180deg,rgba(216,178,106,.07),rgba(216,178,106,0))}
.steps .n{font-family:Tiro,serif;font-size:44px;line-height:1;color:var(--gold);display:block;margin-bottom:14px}
.steps h3{font-size:24px;margin-bottom:8px}
.steps p{margin:0;color:var(--text2)}
/* features: gentle hover */
.feature{padding:18px;margin:-18px;border-radius:16px;border:1px solid transparent;transition:background .2s,border-color .2s}
.feature:hover{background:rgba(216,178,106,.05);border-color:var(--line)}
/* desktop showcase */
.browser{margin:36px 0 44px;border-radius:14px;overflow:hidden;border:1px solid var(--edge);box-shadow:0 30px 80px rgba(0,0,0,.45),0 0 0 1px rgba(216,178,106,.08)}
.browser .bar{display:flex;align-items:center;gap:8px;padding:10px 14px;background:var(--card);border-bottom:1px solid var(--edge)}
.browser .bar span{width:11px;height:11px;border-radius:50%;background:var(--edge)}
.browser .bar em{margin-left:14px;font-style:normal;font-size:13px;color:var(--muted);background:var(--night);padding:3px 14px;border-radius:999px}
.browser img{display:block;width:100%;height:auto}
.sub-h{font-family:Tiro,serif;font-size:26px;color:var(--pale);margin:0 0 6px}
/* closing call to action */
.cta-band{padding:88px 0;text-align:center;background:radial-gradient(60% 120% at 50% 0%,rgba(216,178,106,.16),transparent 70%);border-top:1px solid var(--line)}
.cta-band h2{margin:0 auto 14px}
.cta-band p{color:var(--text2);margin:0 auto 30px;max-width:32em}
.cta-band .cta{justify-content:center}
@media (max-width:860px){
  .steps{grid-template-columns:1fr}
  .hero{grid-template-columns:1fr;gap:40px;padding-top:24px}
  .sky svg,#sky-caption{margin:0 auto;text-align:left}
  .features,.two{grid-template-columns:1fr;gap:34px}
  .top nav a.hide-sm{display:none}
  section{padding:64px 0}
}
@media (prefers-reduced-motion:no-preference){
  .stars i{animation:twinkle var(--d,5s) ease-in-out infinite;animation-delay:var(--w,0s)}
  @keyframes twinkle{0%,100%{opacity:var(--o,.6)}50%{opacity:.12}}
  .sky svg{animation:rise 1.6s ease-out both}
  @keyframes rise{from{opacity:0;transform:rotate(-4deg) scale(.97)}to{opacity:1;transform:none}}
}
`;

const ICON = {
  kundli: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="26" height="26"/><path d="M3 3l26 26M29 3L3 29M16 3l13 13-13 13L3 16z"/></svg>',
  letter: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 4h20v24H6z"/><path d="M10 10h12M10 15h12M10 20h7"/></svg>',
  ask: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 6h22v15H14l-6 5v-5H5z"/><path d="M16 9l1.2 2.8L20 13l-2.8 1.2L16 17l-1.2-2.8L12 13l2.8-1.2z"/></svg>',
  match: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="16" r="8"/><circle cx="20" cy="16" r="8"/></svg>',
  vastu: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 15L16 5l12 10v13H4z"/><path d="M4 21h24M16 15v13"/></svg>',
  calendar: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="6" width="24" height="22"/><path d="M4 12h24M10 3v6M22 3v6"/><circle cx="16" cy="20" r="3"/></svg>',
  pdf: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 3h11l6 6v20H8z"/><path d="M19 3v6h6M12 18h9M12 23h6"/></svg>',
  lang: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c4 4 4 20 0 24M16 4c-4 4-4 20 0 24"/></svg>',
};

const head = (title: string, desc: string, path: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_URL}${path}"><meta name="theme-color" content="#041236">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE_URL}/assets/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/tiro-devanagari-hindi-devanagari-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script>try{var l=localStorage.getItem('tb-lang');if(l==='hi'||(!l&&/^hi\\b/.test(navigator.language)))document.documentElement.lang='hi'}catch(e){}</script>
<script>(function(){var h=new Date().getHours(),p=h>=5&&h<17?'day':h>=17&&h<20?'evening':'night';document.documentElement.setAttribute('data-time',p);
var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',{day:'#fff3cf',evening:'#dceaf8',night:'#041236'}[p])})();</script>
</head><body>`;

const header = `<div class="top-wrap"><div class="wrap"><header class="top">
<a class="brand" href="/"><img src="/assets/emblem.png" alt="" width="40" height="40">Tara Bolo</a>
<nav><a class="hide-sm" href="/#features">${t('Features', 'सुविधाएँ')}</a><a class="hide-sm" href="/#faq">${t('Questions', 'सवाल')}</a>
<a href="/app/">${t('Open the app', 'ऐप खोलें')}</a>
<button class="lang" type="button" id="lang-toggle" aria-label="Switch language / भाषा बदलें">${t('हिंदी', 'English')}</button></nav>
</header></div></div>`;

// A fixed starfield (same every build): small soft dots with staggered twinkle.
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const stars = Array.from({ length: 90 }, () => {
  const size = rnd() < 0.85 ? 1.5 : 2.5;
  return `<i style="left:${(rnd() * 100).toFixed(2)}%;top:${(rnd() * 100).toFixed(2)}%;width:${size}px;height:${size}px;opacity:${(0.25 + rnd() * 0.6).toFixed(2)};--o:${(0.3 + rnd() * 0.6).toFixed(2)};--d:${(3 + rnd() * 5).toFixed(1)}s;--w:${(rnd() * 6).toFixed(1)}s"></i>`;
}).join('');

const footer = `<footer><div class="wrap"><div class="row">
<div><a class="brand" href="/"><img src="/assets/emblem.png" alt="" width="32" height="32">Tara Bolo</a>
<p style="margin-top:10px">${t('Sitaron Ki Suno, Apni Raah Chuno', 'सितारों की सुनो, अपनी राह चुनो')}</p></div>
<nav aria-label="Legal"><a href="/privacy">${t('Privacy', 'गोपनीयता')}</a><a href="/terms">${t('Terms', 'शर्तें')}</a><a href="/refunds">${t('Refunds', 'रिफ़ंड')}</a>
<a href="/disclaimer">${t('Disclaimer', 'अस्वीकरण')}</a><a href="/delete-account">${t('Delete account', 'खाता हटाएँ')}</a></nav></div>
<p style="margin-top:28px">${t('Astrology and Vastu are traditional guidance for reflection, not medical, legal or financial advice.', 'ज्योतिष और वास्तु पारंपरिक मार्गदर्शन हैं, चिकित्सा, कानूनी या वित्तीय सलाह नहीं।')}
© ${new Date().getFullYear()} ${esc(LEGAL_ENTITY.company)}</p></div></footer>
<script>(function(){var b=document.getElementById('lang-toggle');b&&b.addEventListener('click',function(){var h=document.documentElement;h.lang=h.lang==='hi'?'en':'hi';try{localStorage.setItem('tb-lang',h.lang)}catch(e){}document.dispatchEvent(new Event('tarabolo:lang'))})})();</script>
</body></html>`;

const iosBtn = IOS_URL
  ? `<a class="btn ghost" href="${esc(IOS_URL)}">${t('Get it on iPhone', 'iPhone पर पाएँ')}</a>`
  : `<a class="btn ghost" aria-disabled="true">${t('iPhone app coming soon', 'iPhone ऐप जल्द')}</a>`;
const androidBtn = ANDROID_URL ? `<a class="btn ghost" href="${esc(ANDROID_URL)}">${t('Get it on Android', 'Android पर पाएँ')}</a>` : '';

const feature = (icon: string, h: [string, string], p: [string, string]) =>
  `<div class="feature">${icon}<div><h3>${t(...h)}</h3><p>${t(...p)}</p></div></div>`;

const shot = (f: string, cap: [string, string]) => `<figure><img src="/assets/screens/${f}.jpg" alt="" loading="lazy" width="240" height="519"><figcaption>${t(...cap)}</figcaption></figure>`;

const langLine = [
  '<span class="built">English</span>', '<span class="built">हिंदी</span>', '<span class="built">Hinglish</span>',
  ...EXTRA_LANGS.map((l) => esc(l.native)),
].map((n) => `<span class="ln">${n}</span>`).join(' <span class="sep" aria-hidden="true">✦</span> ');

const faq: [[string, string], [string, string]][] = [
  [['Is it Vedic or Western astrology?', 'यह वैदिक ज्योतिष है या पश्चिमी?'],
    ['Both. Choose Vedic (Lahiri ayanamsa, Kundli, dasha, Panchang), Western (tropical, Placidus houses) or see them side by side.', 'दोनों। वैदिक (लाहिड़ी अयनांश, कुंडली, दशा, पंचांग), पश्चिमी (सायन, प्लेसिडस भाव) चुनें, या दोनों साथ-साथ देखें।']],
  [['How accurate are the calculations?', 'गणना कितनी सटीक है?'],
    ['Planet positions come from a professional astronomy library, and festival dates follow the traditional time of day for each tithi. If you know your birth time to the minute, your Lagna and houses will be exact.', 'ग्रहों की स्थिति पेशेवर खगोल गणना से आती है, और त्योहार हर तिथि के पारंपरिक समय से तय होते हैं। अगर आपको जन्म का समय मिनट तक पता है, तो लग्न और भाव सटीक होंगे।']],
  [['Who answers my questions?', 'मेरे सवालों के जवाब कौन देता है?'],
    ['An AI astrologer that reads your actual chart and forecast. It starts with key points in simple words, then explains, and it never promises outcomes.', 'एक AI ज्योतिषी, जो आपकी असली कुंडली और आने वाले समय को पढ़ता है। पहले आसान शब्दों में मुख्य बातें, फिर विस्तार, और कभी परिणाम का वादा नहीं।']],
  [['Is my birth data safe?', 'क्या मेरा जन्म विवरण सुरक्षित है?'],
    ['Your details are encrypted when stored, never sold, and you can download or delete everything from Settings at any time.', 'आपकी जानकारी एन्क्रिप्ट करके रखी जाती है, कभी बेची नहीं जाती, और आप सेटिंग्स से कभी भी सब कुछ डाउनलोड या हटा सकते हैं।']],
  [['Does it cost anything?', 'क्या इसके पैसे लगते हैं?'],
    ['Your Kundli, daily reading, Panchang, calendars, Vastu check and a few AI questions every day are free. Premium adds unlimited questions and detailed reports.', 'कुंडली, दैनिक राशिफल, पंचांग, कैलेंडर, वास्तु जाँच और रोज़ कुछ AI सवाल मुफ़्त हैं। प्रीमियम में असीमित सवाल और विस्तृत रिपोर्ट मिलती हैं।']],
];

const landing = `${head('Tara Bolo · Sitaron Ki Suno, Apni Raah Chuno', 'Vedic and Western astrology in one calm app: your Kundli, a roadmap written for you, AI answers from your real chart, matchmaking, Vastu, Panchang and world calendars, in 27 languages.', '/')}
${header}
<main>
<div class="hero-band"><div class="sun" aria-hidden="true"></div><div class="stars" aria-hidden="true">${stars}</div>
<div class="wrap"><div class="hero">
  <div>
    <h1>सितारों की सुनो,<br>अपनी राह चुनो<span class="roman">Sitaron ki suno, apni raah chuno</span></h1>
    <p class="lede">${t('Your Kundli, read with care. Tara Bolo calculates your chart precisely, then tells you, in your own language, what lies ahead, what to do now and how to proceed.',
      'आपकी कुंडली, ध्यान से पढ़ी हुई। तारा बोलो आपकी कुंडली की सटीक गणना करता है और फिर आपकी अपनी भाषा में बताता है कि आगे क्या है, अभी क्या करें और आगे कैसे बढ़ें।')}</p>
    <div class="cta"><a class="btn primary" href="/app/">${t('Open the web app', 'वेब ऐप खोलें')}</a>${iosBtn}${androidBtn}</div>
    <p class="note">${t('Free to start. Works in your browser on any phone or computer.', 'मुफ़्त शुरुआत। किसी भी फ़ोन या कंप्यूटर के ब्राउज़र में चलता है।')}</p>
  </div>
  <div class="sky" aria-live="polite"><div id="sky"></div><p id="sky-caption"></p></div>
</div></div></div>

<section id="how"><div class="wrap">
  <h2>${t('Your reading in three steps', 'तीन कदमों में आपका राशिफल')}</h2>
  <ol class="steps">
    <li><span class="n">1</span><h3>${t('Share your birth details', 'जन्म विवरण दें')}</h3><p>${t('Date, time and place of birth. Not sure of the exact time? You still get a useful reading.', 'जन्म की तारीख, समय और जगह। सही समय नहीं पता? फिर भी काम का राशिफल मिलेगा।')}</p></li>
    <li><span class="n">2</span><h3>${t('See your Kundli and roadmap', 'कुंडली और मार्गदर्शन देखें')}</h3><p>${t('Your chart is calculated instantly, with a personal letter on what lies ahead and what to do now.', 'आपकी कुंडली तुरंत बनती है, साथ में आगे क्या है और अभी क्या करें, इस पर एक निजी पत्र।')}</p></li>
    <li><span class="n">3</span><h3>${t('Ask anything', 'कुछ भी पूछें')}</h3><p>${t('Career, marriage, money, timing. Calm answers from your own chart, in your language.', 'करियर, शादी, पैसा, सही समय। आपकी अपनी कुंडली से, आपकी भाषा में, शांत जवाब।')}</p></li>
  </ol>
</div></section>

<section id="features"><div class="wrap">
  <h2>${t('Everything a good jyotishi would tell you, and the tools to act on it', 'एक अच्छा ज्योतिषी जो कुछ बताता, और उस पर चलने के साधन भी')}</h2>
  <p class="intro">${t('Vedic and Western astrology side by side, explained in plain words. No fear, no guarantees, just clear direction.', 'वैदिक और पश्चिमी ज्योतिष साथ-साथ, आसान शब्दों में। न डर, न गारंटी, सिर्फ़ साफ़ दिशा।')}</p>
  <div class="features">
    ${feature(ICON.kundli, ['Your Kundli', 'आपकी कुंडली'], ['Lagna and Navamsa charts in North or South Indian style, planets, nakshatra and Vimshottari dasha, with a short note that explains your chart.', 'उत्तर या दक्षिण भारतीय शैली में लग्न और नवांश कुंडली, ग्रह, नक्षत्र और विंशोत्तरी दशा, साथ में कुंडली समझाने वाला छोटा नोट।'])}
    ${feature(ICON.letter, ['A roadmap written as a letter', 'पत्र के रूप में मार्गदर्शन'], ['What lies ahead, what to do now and how to proceed, with real dates from your dasha and transits, in a warm hand.', 'आगे क्या है, अभी क्या करें, आगे कैसे बढ़ें, आपकी दशा और गोचर की असली तारीखों के साथ, अपनेपन से लिखा हुआ।'])}
    ${feature(ICON.ask, ['Ask about anything', 'कुछ भी पूछें'], ['Career, marriage, money, timing. Answers start with key points in simple words, then explain like an astrologer, calmly.', 'करियर, शादी, पैसा, सही समय। जवाब पहले आसान शब्दों में मुख्य बातें देते हैं, फिर शांति से ज्योतिषी की तरह समझाते हैं।'])}
    ${feature(ICON.match, ['Matchmaking', 'कुंडली मिलान'], ['Guna Milan, Manglik check and Western synastry side by side: what is strong, what to keep in mind, and what can help.', 'गुण मिलान, मांगलिक जाँच और पश्चिमी तुलना साथ-साथ: क्या मज़बूत है, किन बातों का ध्यान रखें, और क्या मदद कर सकता है।'])}
    ${feature(ICON.vastu, ['Vastu for your home', 'आपके घर का वास्तु'], ['Type the rooms, draw the plan or upload a photo of the map. See each dosh and remedies that need no demolition.', 'कमरे लिखें, नक्शा बनाएँ या नक्शे की फ़ोटो अपलोड करें। हर दोष और बिना तोड़-फोड़ वाले उपाय देखें।'])}
    ${feature(ICON.calendar, ['Panchang and world calendars', 'पंचांग और विश्व कैलेंडर'], ['Tithi, Rahu Kaal and muhurat for your city. Today and the coming festivals in 18 calendars, with a morning reminder.', 'आपके शहर के लिए तिथि, राहु काल और मुहूर्त। 18 कैलेंडरों में आज की तिथि और आने वाले त्योहार, सुबह की याद के साथ।'])}
    ${feature(ICON.pdf, ['Reports to keep', 'रखने लायक रिपोर्ट'], ['Download your Kundli, match report or Vastu report as a PDF, ready to print or share with family.', 'कुंडली, मिलान रिपोर्ट या वास्तु रिपोर्ट PDF में डाउनलोड करें, प्रिंट करने या परिवार से साझा करने के लिए तैयार।'])}
    ${feature(ICON.lang, ['In your language', 'आपकी भाषा में'], ['English, Hindi and Hinglish built in, with one-tap switching, plus 24 more languages from Bengali to Swahili.', 'अंग्रेज़ी, हिंदी और हिंग्लिश, एक टैप में बदलें, साथ में बंगाली से स्वाहिली तक 24 और भाषाएँ।'])}
  </div>
</div></section>

<section aria-label="Screens"><div class="wrap">
  <h2>${t('On your computer and your phone', 'कंप्यूटर और फ़ोन, दोनों पर')}</h2>
  <p class="intro">${t('Sample profile shown. Your own screens use your birth details.', 'नमूना प्रोफ़ाइल दिखाई गई है। आपकी स्क्रीन आपके जन्म विवरण से बनेगी।')}</p>
  <figure class="browser"><div class="bar" aria-hidden="true"><span></span><span></span><span></span><em>tarabolo.com/app</em></div>
    <img src="/assets/screens/desktop.jpg" alt="${esc('Tara Bolo on a computer: today\'s reading, Jyotish and Panchang side by side')}" loading="lazy" width="1440" height="900"></figure>
  <p class="sub-h">${t('And in your pocket', 'और आपकी जेब में')}</p>
  <div class="shots" tabindex="0">
    ${shot('today', ['Today: your reading and the Moon', 'आज: आपका राशिफल और चंद्रमा'])}
    ${shot('letter', ['Your roadmap, as a letter', 'पत्र के रूप में आपका मार्गदर्शन'])}
    ${shot('chart', ['Kundli, North Indian style', 'कुंडली, उत्तर भारतीय शैली'])}
    ${shot('ask', ['Answers with clear next steps', 'साफ़ अगले कदमों वाले जवाब'])}
    ${shot('match', ['Matchmaking, side by side', 'आमने-सामने कुंडली मिलान'])}
    ${shot('vastu', ['Vastu score and remedies', 'वास्तु स्कोर और उपाय'])}
    ${shot('calendars', ['Festivals in your calendars', 'आपके कैलेंडरों के त्योहार'])}
  </div>
</div></section>

<section aria-label="Languages"><div class="wrap">
  <h2>${t('Read it the way you speak', 'जैसे आप बोलते हैं, वैसे पढ़ें')}</h2>
  <p class="intro">${t('Three languages are written by hand and work offline. The rest are translated for you and keep improving.', 'तीन भाषाएँ हाथ से लिखी गई हैं और बिना इंटरनेट चलती हैं। बाकी भाषाओं का अनुवाद आपके लिए होता है और बेहतर होता रहता है।')}</p>
  <p class="langs">${langLine}</p>
</div></section>

<section aria-label="Privacy"><div class="wrap two">
  <div><h2>${t('Your chart is yours', 'आपकी कुंडली आपकी है')}</h2>
  <p class="intro">${t('Birth details are personal. Tara Bolo treats them that way.', 'जन्म विवरण निजी होता है। तारा बोलो उसे वैसे ही रखता है।')}</p></div>
  <div class="trust"><ul>
    <li>${t('Encrypted when stored, and sent only over secure connections.', 'रखते समय एन्क्रिप्ट, और केवल सुरक्षित कनेक्शन से भेजा जाता है।')}</li>
    <li>${t('Never sold, never used for ads.', 'कभी बेचा नहीं जाता, विज्ञापनों में उपयोग नहीं।')}</li>
    <li>${t('Download everything or delete your account from Settings, any time.', 'सेटिंग्स से कभी भी सब कुछ डाउनलोड करें या खाता हटाएँ।')}</li>
    <li>${t('Readings are guidance for reflection, never fear or guarantees.', 'राशिफल सोचने के लिए मार्गदर्शन हैं, कभी डर या गारंटी नहीं।')}</li>
  </ul><p><a href="/privacy">${t('Read the privacy policy', 'गोपनीयता नीति पढ़ें')}</a></p></div>
</div></section>

<section id="faq"><div class="wrap">
  <h2>${t('Questions people ask', 'लोग जो पूछते हैं')}</h2>
  <div style="max-width:46em;margin-top:24px">
    ${faq.map(([q, a]) => `<details><summary>${t(...q)}</summary><p>${t(...a)}</p></details>`).join('\n')}
  </div>
</div></section>
<section class="cta-band"><div class="wrap">
  <h2>${t('Your stars are already speaking', 'आपके सितारे बोल रहे हैं')}</h2>
  <p>${t('Make your Kundli in a minute. Free to start, private by design.', 'एक मिनट में कुंडली बनाएँ। मुफ़्त शुरुआत, पूरी निजता के साथ।')}</p>
  <div class="cta"><a class="btn primary" href="/app/">${t('Make my Kundli', 'मेरी कुंडली बनाएँ')}</a></div>
</div></section>
</main>
<script type="module" src="/assets/sky.js"></script>
${footer}`;
writeFileSync(join(out, 'index.html'), landing);

// ---- legal pages
const docPage = (id: LegalDocId, path: string) => {
  const d = LEGAL_DOCS[id];
  return `${head(`${d.title[0]} · Tara Bolo`, `${d.title[0]} for Tara Bolo.`, path)}${header}
<main class="wrap"><article class="doc">
<h1>${t(esc(d.title[0]), esc(d.title[1]))}</h1>
<p class="muted">Version ${LEGAL_VERSION}</p>
${d.summary[1] ? `<div class="summary" lang="hi">${esc(d.summary[1])}<br><span class="muted">नीचे दिया अंग्रेज़ी पाठ मान्य संस्करण है।</span></div>` : ''}
${d.sections.map((s) => `<h2>${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join('')}`).join('\n')}
</article></main>${footer}`;
};
const pages: [LegalDocId, string][] = [['privacy', '/privacy'], ['terms', '/terms'], ['refunds', '/refunds'], ['disclaimer', '/disclaimer']];
for (const [id, path] of pages) { mkdirSync(join(out, path.slice(1)), { recursive: true }); writeFileSync(join(out, path.slice(1), 'index.html'), docPage(id, path)); }

mkdirSync(join(out, 'delete-account'), { recursive: true });
writeFileSync(join(out, 'delete-account', 'index.html'), `${head('Delete your Tara Bolo account', 'How to delete your Tara Bolo account and data.', '/delete-account')}${header}
<main class="wrap"><article class="doc">
<h1>${t('Delete your account', 'अपना खाता हटाएँ')}</h1>
<p>${t('You can delete your account and all its data yourself, at any time:', 'आप कभी भी खुद अपना खाता और उसका सारा डेटा हटा सकते हैं:')}</p>
<ol><li>${t('Open Tara Bolo (app or <a href="/app/">web app</a>) and sign in.', 'तारा बोलो (ऐप या <a href="/app/">वेब ऐप</a>) खोलें और साइन इन करें।')}</li>
<li>${t('Go to Settings, then Your data.', 'सेटिंग्स में, "आपका डेटा" पर जाएँ।')}</li>
<li>${t('Tap "Withdraw consent and delete my account", then tap again to confirm.', '"सहमति वापस लें और खाता हटाएँ" पर टैप करें, फिर पुष्टि के लिए दोबारा टैप करें।')}</li></ol>
<h2>${t('What is deleted', 'क्या हटाया जाता है')}</h2>
<p>${t('Your sign-in details, profiles and birth details, saved chats, Vastu plans, consents and settings are deleted at once from our servers and backups within 30 days. Invoices we must keep by law are kept for the legal period.', 'आपके साइन-इन विवरण, प्रोफ़ाइल और जन्म विवरण, सहेजी बातचीत, वास्तु नक्शे, सहमतियाँ और सेटिंग्स तुरंत हमारे सर्वर से, और 30 दिनों में बैकअप से हटा दी जाती हैं। कानून के अनुसार ज़रूरी बिल तय समय तक रखे जाते हैं।')}</p>
<h2>${t('Cannot sign in?', 'साइन इन नहीं हो पा रहा?')}</h2>
<p>${t(`Email ${esc(LEGAL_ENTITY.email)} from the address or with the phone number on your account, with the subject "Delete my account". We confirm by replying and delete within 7 days.`, `अपने खाते वाले ईमेल या फ़ोन नंबर के साथ ${esc(LEGAL_ENTITY.email)} पर "Delete my account" विषय से लिखें। हम जवाब देकर पुष्टि करेंगे और 7 दिनों में हटा देंगे।`)}</p>
</article></main>${footer}`);

writeFileSync(join(out, '404.html'), `${head('Page not found · Tara Bolo', 'This page does not exist.', '/404')}${header}
<main class="wrap"><article class="doc"><h1>${t('This page is not here', 'यह पेज नहीं मिला')}</h1>
<p>${t('The link may be old or mistyped.', 'लिंक पुराना या गलत हो सकता है।')}</p>
<div class="cta"><a class="btn primary" href="/">${t('Go to the home page', 'होम पेज पर जाएँ')}</a><a class="btn ghost" href="/app/">${t('Open the web app', 'वेब ऐप खोलें')}</a></div>
</article></main>${footer}`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /app/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/privacy', '/terms', '/refunds', '/disclaimer', '/delete-account'].map((p) => `<url><loc>${SITE_URL}${p}</loc></url>`).join('')}</urlset>\n`);

// ---- the full web app under /app
if (withApp) {
  const mobile = join(root, 'apps', 'mobile');
  const appOut = join(out, 'app');
  execFileSync('npm', ['run', 'places:sync'], { cwd: mobile, stdio: 'inherit' });
  execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', appOut], {
    cwd: mobile, stdio: 'inherit',
    env: { ...process.env, EXPO_BASE_URL: '/app', EXPO_PUBLIC_RELEASE: '1', EXPO_PUBLIC_API_URL: 'same-origin', CI: '1', EXPO_NO_TELEMETRY: '1' },
  });
  // fonts, logo and place data are fetched from the app's base folder
  const idx = join(appOut, 'index.html');
  writeFileSync(idx, readFileSync(idx, 'utf8').replace("window.__AV_BASE__ = new URL('.', window.location.href).href;", "window.__AV_BASE__ = window.location.origin + '/app/';"));
  if (!existsSync(join(appOut, 'places', 'meta.json'))) throw new Error('place data missing from the app build');
}
console.log(`site built → ${out}${withApp ? ' (with /app)' : ''}`);
