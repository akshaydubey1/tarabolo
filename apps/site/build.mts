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
  entryPoints: [join(here, 'home.ts')], bundle: true, minify: true, format: 'esm', target: 'es2020',
  outfile: join(out, 'assets', 'home.js'), logLevel: 'warning',
});

// ---------------------------------------------------------------------------------------------
// Styles. Built for reading comfort first: large type that scales (A / A+ / A++), contrast of at
// least 7:1 for body text in every theme, visible labels, thick focus rings, 48 px targets.
// Colours follow the visitor's clock: day (5–17 h) sunlit, evening (17–20 h) light blue, night navy.
const CSS = `
@font-face{font-family:Tiro;src:url(/assets/fonts/tiro-devanagari-hindi-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+2215;font-display:swap}
@font-face{font-family:Tiro;src:url(/assets/fonts/tiro-devanagari-hindi-devanagari-400-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF;font-display:swap}
@font-face{font-family:Tiro;font-style:italic;src:url(/assets/fonts/tiro-devanagari-hindi-latin-400-italic.woff2) format('woff2');font-display:swap}
@font-face{font-family:Mukta;src:url(/assets/fonts/mukta-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+20AC,U+2122;font-display:swap}
@font-face{font-family:Mukta;src:url(/assets/fonts/mukta-devanagari-400-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+200C-200D,U+20B9,U+25CC,U+A8E0-A8FF;font-display:swap}
@font-face{font-family:Mukta;font-weight:600;src:url(/assets/fonts/mukta-latin-600-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+2000-206F;font-display:swap}
@font-face{font-family:Mukta;font-weight:600;src:url(/assets/fonts/mukta-devanagari-600-normal.woff2) format('woff2');unicode-range:U+0900-097F,U+200C-200D;font-display:swap}

/* night (default) */
:root{--bg:#06143a;--bg2:#0b1d4d;--card:#102457;--ink:#f6f1e6;--ink2:#ddd6c6;--muted:#bcc4dc;--accent:#f0c977;
  --btn:#f0c977;--btn-ink:#1a1300;--btn-hi:#ffdf9a;--line:rgba(240,201,119,.38);--edge:#2c3f7a;--focus:#ffe08a;
  --good:#8cc8ff;--warn:#ffb27a;color-scheme:dark;--hero1:#0d2663;--hero2:#0a1c4a;--glass:rgba(6,20,58,.9);--stars:1;--shadow:0 18px 50px rgba(0,0,0,.4)}
/* day, 5 am to 5 pm: sunlit yellow */
html[data-time=day]{color-scheme:light;--bg:#fffaf3;--bg2:#fff1e2;--card:#ffffff;--ink:#1a1238;--ink2:#2e2650;--muted:#4a4266;--accent:#8c2e0f;
  --btn:#ffb21e;--btn-ink:#1a1238;--btn-hi:#ffc54d;--line:#f0d9bc;--edge:#efd3b0;--focus:#3b2bb8;
  --good:#0b4785;--warn:#8a3300;--hero1:#ffcf9e;--hero2:#ffd9e8;--glass:rgba(255,250,243,.9);--stars:0;--shadow:0 16px 44px rgba(140,46,15,.12)}
/* evening, 5 pm to 8 pm: light-blue sky */
html[data-time=evening]{color-scheme:light;--bg:#e1eefb;--bg2:#cfe2f6;--card:#ffffff;--ink:#0b1e3a;--ink2:#1e3456;--muted:#2f4a72;--accent:#7a250a;
  --btn:#ffb21e;--btn-ink:#0b1e3a;--btn-hi:#ffc54d;--line:#9fbbe0;--edge:#bcd2ec;--focus:#3b2bb8;
  --good:#08407a;--warn:#7f2f00;--hero1:#c3dbf5;--hero2:#f3dccb;--glass:rgba(225,238,251,.94);--stars:.4;--shadow:0 14px 40px rgba(11,30,58,.14)}

/* text size: A / A+ / A++ */
html{font-size:112.5%}
html[data-size="2"]{font-size:125%}
html[data-size="3"]{font-size:143.75%}
*{box-sizing:border-box}
html{background:var(--bg);color:var(--ink);font-family:Mukta,system-ui,sans-serif;line-height:1.65;-webkit-text-size-adjust:100%;scroll-padding-top:6rem}
body{margin:0;font-size:1.06rem}
html[lang=en] [lang=hi],html[lang=hi] [lang=en]{display:none}
a{color:var(--accent);text-decoration:underline;text-underline-offset:.2em;text-decoration-thickness:.08em}
a:hover{text-decoration-thickness:.14em}
:focus-visible{outline:3px solid var(--focus);outline-offset:3px;border-radius:6px}
.skip{position:absolute;left:1rem;top:-10rem;background:var(--btn);color:var(--btn-ink);padding:.7rem 1.1rem;border-radius:10px;font-weight:600;z-index:100}
.skip:focus{top:1rem}
.wrap{max-width:1180px;margin:0 auto;padding:0 1.5rem}
h1,h2,h3{font-family:Tiro,Georgia,serif;font-weight:400;color:var(--ink);line-height:1.2;margin:0;text-wrap:balance}
h2{font-size:clamp(1.9rem,3.4vw,2.6rem)}
h3{font-size:1.45rem}
p{margin:0 0 1em;max-width:68ch}
.lead{font-size:1.18rem;color:var(--ink2)}
.muted{color:var(--muted)}
section{padding:4.5rem 0;border-top:1px solid var(--line)}
.sec-intro{margin:.8rem 0 2.2rem;color:var(--ink2);font-size:1.12rem}

/* header */
.top-wrap{position:sticky;top:0;z-index:30;background:var(--glass);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.top{display:flex;align-items:center;gap:1rem;padding:.65rem 0;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:.6rem;text-decoration:none;color:var(--ink);font-family:Tiro,serif;font-size:1.45rem;margin-right:auto}
.brand img{width:2.4rem;height:2.4rem}
.mainnav{display:flex;gap:1.3rem}
.mainnav a{color:var(--ink);text-decoration:none;font-weight:600;padding:.5rem 0}
.mainnav a:hover{color:var(--accent);text-decoration:underline}
.tools{display:flex;align-items:center;gap:.6rem}
.size{display:flex;border:2px solid var(--edge);border-radius:999px;overflow:hidden}
.size button{background:none;border:0;color:var(--ink);font:inherit;font-weight:600;min-width:2.8rem;min-height:2.6rem;cursor:pointer;line-height:1}
.size button+button{border-left:2px solid var(--edge)}
.size button[aria-pressed=true]{background:var(--btn);color:var(--btn-ink);text-decoration:underline;text-underline-offset:.25em}
.size .s1{font-size:.85rem}.size .s2{font-size:1rem}.size .s3{font-size:1.18rem}
.lang{background:none;border:2px solid var(--edge);color:var(--ink);border-radius:999px;padding:.35rem 1rem;min-height:2.6rem;font:inherit;font-weight:600;cursor:pointer}

/* buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:3.1rem;padding:.75rem 1.5rem;border-radius:12px;text-decoration:none;font-weight:600;font-size:1.06rem;line-height:1.2;border:2px solid transparent;cursor:pointer;font-family:inherit}
.btn.primary{background:var(--btn);color:var(--btn-ink)}
.btn.primary:hover{background:var(--btn-hi)}
.btn.ghost{border-color:var(--accent);color:var(--ink);background:transparent}
.btn.ghost:hover{background:var(--bg2)}
.btn[aria-disabled=true]{opacity:.7;cursor:default}
.btn.wide{width:100%}

/* hero */
.hero-band{position:relative;overflow:hidden;background:radial-gradient(110% 80% at 85% 0%,var(--hero1) 0%,transparent 60%),radial-gradient(70% 60% at 0% 100%,var(--hero2) 0%,transparent 70%)}
.stars{position:absolute;inset:0;pointer-events:none;opacity:var(--stars)}
.stars i{position:absolute;border-radius:50%;background:#f2e3bc}
.sun{display:none}
html[data-time=day] .sun{display:block;position:absolute;top:-9rem;right:4%;width:26rem;height:26rem;border-radius:50%;pointer-events:none;background:radial-gradient(circle,#fff8e6 0%,#ffd36b 26%,rgba(255,163,92,.45) 48%,rgba(255,140,120,0) 70%)}
html[data-time=day] .hero-band{background:linear-gradient(160deg,#ffe0c2 0%,#ffeede 38%,#fff6ef 62%,#ffe6f0 100%)}
html[data-time=day] .hero h1{color:#24124f}
.hero{position:relative;display:grid;grid-template-columns:1.05fr .95fr;gap:3rem;align-items:start;padding:3.2rem 0 4rem}
.hero h1{font-size:clamp(2.6rem,5.4vw,4.3rem);line-height:1.12}
.hero .roman{display:block;font-style:italic;font-size:.42em;color:var(--accent);margin-top:.9rem}
.hero .lead{margin:1.4rem 0 1.6rem}
.checks{list-style:none;padding:0;margin:0 0 1.8rem;display:grid;gap:.55rem}
.checks li{display:flex;gap:.6rem;align-items:flex-start;font-size:1.08rem}
.checks li::before{content:'✓';color:var(--good);font-weight:600}
.hero .cta{display:flex;gap:.8rem;flex-wrap:wrap}

/* forms */
.card{background:var(--card);border:2px solid var(--edge);border-radius:20px;padding:1.6rem;box-shadow:var(--shadow)}
.formcard h2{font-size:1.75rem;margin-bottom:.3rem}
.formcard .sub{color:var(--muted);margin-bottom:1.2rem}
.field{margin-bottom:1.05rem}
.field label{display:block;font-weight:600;margin-bottom:.35rem;font-size:1.02rem}
.field .hint{display:block;color:var(--muted);font-size:.95rem;margin-top:.3rem}
.field input[type=text],.field input[type=date],.field input[type=time]{width:100%;min-height:3.1rem;font:inherit;font-size:1.08rem;color:var(--ink);background:var(--bg);border:2px solid var(--edge);border-radius:12px;padding:.6rem .9rem}
.field input:focus{border-color:var(--accent)}
.field input:disabled{opacity:.55}
.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
.check{display:flex;gap:.6rem;align-items:center;margin-top:.5rem;font-size:1rem;cursor:pointer}
.check input{width:1.4rem;height:1.4rem;accent-color:var(--btn)}
.form-error{color:var(--warn);font-weight:600;margin:.4rem 0 .8rem;padding:.6rem .8rem;border:2px solid var(--warn);border-radius:10px}
.form-error::before{content:'⚠ '}
.form-error[hidden]{display:none}
.privacy-note{color:var(--muted);font-size:.95rem;margin:.9rem 0 0}

/* services */
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1.1rem}
.tile{display:flex;flex-direction:column;gap:.55rem;padding:1.35rem 1.25rem;background:var(--card);border:2px solid var(--edge);border-radius:18px;text-decoration:none;color:var(--ink);min-height:10rem;transition:border-color .15s,transform .15s}
.tile:hover{border-color:var(--accent);transform:translateY(-2px)}
.tile svg{width:2.6rem;height:2.6rem;color:var(--accent)}
.tile strong{font-size:1.22rem;line-height:1.3}
.tile span{color:var(--ink2);font-size:1rem;line-height:1.45}

/* horoscope */
.rashis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:.7rem;margin-bottom:1.6rem}
.rashi{display:flex;flex-direction:column;align-items:center;gap:.1rem;padding:.8rem .3rem;min-height:6.4rem;background:var(--card);border:2px solid var(--edge);border-radius:16px;color:var(--ink);font:inherit;cursor:pointer}
.rashi:hover{border-color:var(--accent)}
.rashi{position:relative}
.rashi[aria-checked=true]{background:var(--btn);border-color:var(--btn);color:var(--btn-ink);box-shadow:0 0 0 3px var(--bg),0 0 0 6px var(--btn)}
.rashi[aria-checked=true]::after{content:'✓';position:absolute;top:.3rem;right:.55rem;font-weight:700;font-size:1.05rem}
.rashi .sym{font-size:1.9rem;line-height:1.1;font-family:'Segoe UI Symbol','Noto Sans Symbols 2','Apple Symbols',sans-serif}
.rashi .rn{font-weight:600;font-size:1.06rem}
.rashi .rw{font-size:.9rem;opacity:.9}
.reading{padding:2rem}
.reading .when{color:var(--accent);font-weight:600;margin-bottom:.4rem}
.reading h3{font-size:1.8rem;margin-bottom:.8rem}
.reading .text{font-size:1.12rem;color:var(--ink2)}
.areas{list-style:none;padding:0;margin:1.3rem 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem 2rem}
.areas li{display:flex;align-items:center;gap:.8rem;padding:.7rem 0;border-bottom:1px solid var(--line)}
.areas .lab{font-weight:600;min-width:5.5rem}
.areas strong{margin-left:auto;font-weight:600}
.dots{display:inline-flex;gap:.3rem}
.dots i{width:.8rem;height:.8rem;border-radius:50%;border:2px solid var(--accent)}
.dots i.on{background:var(--accent)}
.doavoid{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin:.4rem 0 1rem}
.doavoid p{margin:0;padding:.9rem 1rem;background:var(--bg);border-radius:12px;border:1px solid var(--line)}
.doavoid .lab{display:block;font-weight:600;color:var(--accent);margin-bottom:.15rem}
.lucky{font-size:1.04rem}
.reading .more{margin:1rem 0 0;color:var(--muted)}

/* panchang */
.pgrid{display:grid;grid-template-columns:1.1fr 1fr 1fr;gap:1.2rem;align-items:start}
.pgrid h3{margin-bottom:.9rem}
dl{margin:0}
dl div{display:flex;justify-content:space-between;gap:1rem;padding:.65rem 0;border-bottom:1px solid var(--line)}
dl div:last-child{border-bottom:0}
dt{color:var(--ink2)}
dd{margin:0;font-weight:600;text-align:right;white-space:nowrap}
.fest{list-style:none;padding:0;margin:0}
.fest li{padding:.65rem 0;border-bottom:1px solid var(--line);display:grid;gap:.1rem}
.fest li:last-child{border-bottom:0}
.fest .fd{color:var(--accent);font-weight:600;font-size:.98rem}
.fest .fn{font-size:1.06rem}
.sky{color:var(--accent)}
.sky svg{width:100%;display:block}
.sky-num{fill:var(--muted);font:600 17px Mukta,sans-serif}
.sky-pl{fill:var(--ink);font:600 23px Mukta,sans-serif}
.sky-moon{fill:var(--warn);font:600 23px Mukta,sans-serif}
.sky-asc{fill:var(--accent);font:italic 19px Tiro,serif}
#sky-caption{font-size:.98rem;color:var(--ink2);margin:.9rem 0 0}
.note{color:var(--muted);font-size:.98rem;margin-top:1rem}

/* how it works */
.steps{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.3rem}
.steps li{padding:1.6rem;background:var(--card);border:2px solid var(--edge);border-radius:18px}
.steps .n{display:inline-flex;align-items:center;justify-content:center;width:2.6rem;height:2.6rem;border-radius:50%;background:var(--btn);color:var(--btn-ink);font-weight:600;font-size:1.2rem;margin-bottom:.9rem}
.steps h3{margin-bottom:.4rem}
.steps p{margin:0;color:var(--ink2)}

/* showcase */
.browser{margin:0 0 2.5rem;border-radius:14px;overflow:hidden;border:2px solid var(--edge);box-shadow:var(--shadow)}
.browser .bar{display:flex;align-items:center;gap:.5rem;padding:.6rem .9rem;background:var(--bg2);border-bottom:2px solid var(--edge)}
.browser .bar span{width:.7rem;height:.7rem;border-radius:50%;background:var(--edge)}
.browser .bar em{margin-left:.8rem;font-style:normal;font-size:.9rem;color:var(--ink2)}
.browser img{display:block;width:100%;height:auto}
.shots{display:flex;gap:1.2rem;overflow-x:auto;padding:.4rem .1rem 1rem;scroll-snap-type:x mandatory}
.shots figure{margin:0;flex:0 0 15rem;scroll-snap-align:start}
.shots img{width:100%;height:auto;border-radius:26px;border:5px solid var(--edge);display:block}
.shots figcaption{font-size:1rem;color:var(--ink2);margin-top:.6rem}

/* languages, privacy, faq */
.split{display:grid;grid-template-columns:1fr 1fr;gap:3rem}
.langs{font-size:1.2rem;line-height:2;color:var(--ink)}
.langs .ln{white-space:nowrap}
.langs .sep{color:var(--accent);padding:0 .3em}
.langs .built{font-weight:600;color:var(--accent)}
.trust{padding-left:1.2rem;margin:0}
.trust li{margin-bottom:.7rem;font-size:1.08rem}
details{border-bottom:1px solid var(--line)}
summary{cursor:pointer;font-weight:600;font-size:1.18rem;padding:1.1rem 2.5rem 1.1rem 0;position:relative;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:'+';position:absolute;right:.4rem;top:.9rem;font-size:1.5rem;color:var(--accent)}
details[open] summary::after{content:'−'}
details p{color:var(--ink2);margin:0 0 1.2rem}
.cta-band{text-align:center;background:radial-gradient(60% 120% at 50% 0%,var(--bg2),transparent 70%)}
.cta-band p{margin:.8rem auto 1.8rem;color:var(--ink2);font-size:1.12rem}

/* footer and legal pages */
footer{border-top:1px solid var(--line);padding:2.8rem 0 3.5rem;color:var(--ink2)}
footer .row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:1.5rem}
footer nav{display:flex;flex-wrap:wrap;gap:1.2rem}
footer a{color:var(--ink)}
.doc{max-width:48rem;padding:2rem 0 5rem}
.doc h1{font-size:2.6rem;margin:1rem 0 .8rem}
.doc h2{font-size:1.6rem;margin:2.2rem 0 .6rem}
.doc .summary{border-left:4px solid var(--accent);padding:.9rem 1.2rem;background:var(--bg2);margin:1.4rem 0;border-radius:0 12px 12px 0}
.doc li{margin-bottom:.5rem}

@media (max-width:1000px){
  .hero{grid-template-columns:1fr;gap:2rem;padding-top:2rem}
  .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
  .pgrid{grid-template-columns:1fr 1fr}
  .pgrid .skycard{grid-column:1/-1;max-width:30rem}
  .mainnav{display:none}
}
@media (max-width:640px){
  .wrap{padding:0 1.1rem}
  section{padding:3.2rem 0}
  .rashis{grid-template-columns:repeat(3,minmax(0,1fr))}
  .areas,.doavoid,.two,.split,.steps,.pgrid{grid-template-columns:1fr}
  .tiles{grid-template-columns:1fr}
  .tile{min-height:0}
  .brand span.bt{display:none}
  .top{flex-wrap:nowrap;gap:.5rem}
  .openapp{display:none!important}
  .size button{min-width:2.5rem}
  .lang{padding:.3rem .7rem}
  .reading{padding:1.3rem}
}
@media (prefers-reduced-motion:no-preference){
  .stars i{animation:tw var(--d,5s) ease-in-out infinite;animation-delay:var(--w,0s)}
  @keyframes tw{0%,100%{opacity:var(--o,.6)}50%{opacity:.15}}
}
@media (prefers-contrast:more){
  .stars,.sun{display:none!important}
  .card,.tile,.rashi,.steps li{border-width:3px}
}
`;

const ICON = {
  kundli: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="26" height="26"/><path d="M3 3l26 26M29 3L3 29M16 3l13 13-13 13L3 16z"/></svg>',
  match: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="16" r="8"/><circle cx="20" cy="16" r="8"/></svg>',
  horoscope: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="16" cy="16" r="6"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8"/></svg>',
  ask: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 6h22v15H14l-6 5v-5H5z"/><path d="M16 9l1.2 2.8L20 13l-2.8 1.2L16 17l-1.2-2.8L12 13l2.8-1.2z"/></svg>',
  panchang: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 4a12 12 0 1 0 7 21A10 10 0 0 1 21 4z"/></svg>',
  vastu: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 15L16 5l12 10v13H4z"/><path d="M4 21h24M16 15v13"/></svg>',
  calendar: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="6" width="24" height="22"/><path d="M4 12h24M10 3v6M22 3v6"/><circle cx="16" cy="20" r="3"/></svg>',
  pdf: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 3h11l6 6v20H8z"/><path d="M19 3v6h6M12 18h9M12 23h6"/></svg>',
};

const head = (title: string, desc: string, path: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE_URL}${path}"><meta name="theme-color" content="#06143a">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE_URL}/assets/og.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/mukta-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
<script>(function(){var d=document.documentElement;try{var l=localStorage.getItem('tb-lang');if(l==='hi'||(!l&&/^hi\\b/.test(navigator.language)))d.lang='hi';var s=localStorage.getItem('tb-size');if(s==='2'||s==='3')d.setAttribute('data-size',s)}catch(e){}
var h=new Date().getHours(),p=h>=5&&h<17?'day':h>=17&&h<20?'evening':'night';d.setAttribute('data-time',p);
var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',{day:'#fffaf3',evening:'#e1eefb',night:'#06143a'}[p])})();</script>
</head><body><a class="skip" href="#main">${t('Skip to content', 'मुख्य सामग्री पर जाएँ')}</a>`;

const header = `<div class="top-wrap"><div class="wrap"><header class="top">
<a class="brand" href="/"><img src="/assets/emblem.png" alt="" width="40" height="40"><span class="bt">Tara Bolo</span><span class="sr" style="position:absolute;left:-9999px">Tara Bolo</span></a>
<nav class="mainnav" aria-label="${'Main'}"><a href="/#horoscope">${t('Horoscope', 'राशिफल')}</a><a href="/#kundli">${t('Kundli', 'कुंडली')}</a><a href="/#panchang">${t('Panchang', 'पंचांग')}</a><a href="/#services">${t('Services', 'सेवाएँ')}</a></nav>
<div class="tools">
  <div class="size" role="group" aria-label="Text size / अक्षर का आकार">
    <button type="button" class="s1" data-size="1" aria-pressed="true" aria-label="Normal text size">A</button><button type="button" class="s2" data-size="2" aria-pressed="false" aria-label="Larger text">A+</button><button type="button" class="s3" data-size="3" aria-pressed="false" aria-label="Largest text">A++</button>
  </div>
  <button class="lang" type="button" id="lang-toggle" aria-label="Switch language / भाषा बदलें">${t('हिंदी', 'English')}</button>
  <a class="btn primary openapp" href="/app/" style="min-height:2.6rem;padding:.45rem 1.1rem">${t('Open app', 'ऐप खोलें')}</a>
</div>
</header></div></div>`;

// A fixed starfield (same every build), only visible at night and faintly in the evening.
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const stars = Array.from({ length: 70 }, () => {
  const size = rnd() < 0.85 ? 1.5 : 2.5;
  return `<i style="left:${(rnd() * 100).toFixed(2)}%;top:${(rnd() * 100).toFixed(2)}%;width:${size}px;height:${size}px;opacity:${(0.25 + rnd() * 0.5).toFixed(2)};--o:${(0.3 + rnd() * 0.5).toFixed(2)};--d:${(3 + rnd() * 5).toFixed(1)}s;--w:${(rnd() * 6).toFixed(1)}s"></i>`;
}).join('');

const footer = `<footer><div class="wrap"><div class="row">
<div><a class="brand" href="/" style="margin:0"><img src="/assets/emblem.png" alt="" width="32" height="32">Tara Bolo</a>
<p style="margin-top:.6rem">${t('Sitaron Ki Suno, Apni Raah Chuno', 'सितारों की सुनो, अपनी राह चुनो')}</p></div>
<nav aria-label="Legal"><a href="/privacy">${t('Privacy', 'गोपनीयता')}</a><a href="/terms">${t('Terms', 'शर्तें')}</a><a href="/refunds">${t('Refunds', 'रिफ़ंड')}</a>
<a href="/disclaimer">${t('Disclaimer', 'अस्वीकरण')}</a><a href="/delete-account">${t('Delete account', 'खाता हटाएँ')}</a></nav></div>
<p style="margin-top:1.6rem">${t('Astrology and Vastu are traditional guidance for reflection, not medical, legal or financial advice.', 'ज्योतिष और वास्तु पारंपरिक मार्गदर्शन हैं, चिकित्सा, कानूनी या वित्तीय सलाह नहीं।')}
© ${new Date().getFullYear()} ${esc(LEGAL_ENTITY.company)}</p></div></footer>
<script>(function(){var d=document.documentElement;
var b=document.getElementById('lang-toggle');b&&b.addEventListener('click',function(){d.lang=d.lang==='hi'?'en':'hi';try{localStorage.setItem('tb-lang',d.lang)}catch(e){}document.dispatchEvent(new Event('tarabolo:lang'))});
function setSize(s){if(s==='1')d.removeAttribute('data-size');else d.setAttribute('data-size',s);try{localStorage.setItem('tb-size',s)}catch(e){}
document.querySelectorAll('.size button').forEach(function(x){x.setAttribute('aria-pressed',String(x.getAttribute('data-size')===s))})}
document.querySelectorAll('.size button').forEach(function(x){x.addEventListener('click',function(){setSize(x.getAttribute('data-size'))})});
setSize(d.getAttribute('data-size')||'1')})();</script>
</body></html>`;

const iosBtn = IOS_URL
  ? `<a class="btn ghost" href="${esc(IOS_URL)}">${t('Get it on iPhone', 'iPhone पर पाएँ')}</a>`
  : '';
const androidBtn = ANDROID_URL ? `<a class="btn ghost" href="${esc(ANDROID_URL)}">${t('Get it on Android', 'Android पर पाएँ')}</a>` : '';

const tile = (href: string, icon: string, h: [string, string], p: [string, string]) =>
  `<a class="tile" href="${href}">${icon}<strong>${t(...h)}</strong><span>${t(...p)}</span></a>`;
const shot = (f: string, cap: [string, string]) => `<figure><img src="/assets/screens/${f}.jpg" alt="" loading="lazy" width="240" height="519"><figcaption>${t(...cap)}</figcaption></figure>`;
const langLine = [
  '<span class="built">English</span>', '<span class="built">हिंदी</span>', '<span class="built">Hinglish</span>',
  ...EXTRA_LANGS.map((l) => esc(l.native)),
].map((n) => `<span class="ln">${n}</span>`).join(' <span class="sep" aria-hidden="true">·</span> ');

const faq: [[string, string], [string, string]][] = [
  [['Is it free?', 'क्या यह मुफ़्त है?'],
    ['Yes. Your Kundli, daily horoscope, Panchang, festival calendars, Vastu check and a few AI questions every day are free. Premium adds unlimited questions and detailed reports.', 'हाँ। कुंडली, दैनिक राशिफल, पंचांग, त्योहार कैलेंडर, वास्तु जाँच और रोज़ कुछ AI सवाल मुफ़्त हैं। प्रीमियम में असीमित सवाल और विस्तृत रिपोर्ट मिलती हैं।']],
  [["I don't know my exact birth time. Can I still use it?", 'मुझे जन्म का सही समय नहीं पता। क्या फिर भी उपयोग कर सकता हूँ?'],
    ['Yes. Tick "I don\'t know the exact time". Your Moon sign, nakshatra, planets and matching still work; only the Lagna (rising sign) and houses need the exact time.', 'हाँ। "मुझे सही समय नहीं पता" चुनें। चंद्र राशि, नक्षत्र, ग्रह और मिलान फिर भी काम करेंगे; केवल लग्न और भावों के लिए सही समय चाहिए।']],
  [['Is it Vedic or Western astrology?', 'यह वैदिक ज्योतिष है या पश्चिमी?'],
    ['Both. Choose Vedic (Lahiri ayanamsa, Kundli, dasha, Panchang), Western (tropical, Placidus houses) or see them side by side.', 'दोनों। वैदिक (लाहिड़ी अयनांश, कुंडली, दशा, पंचांग), पश्चिमी (सायन, प्लेसिडस भाव) चुनें, या दोनों साथ-साथ देखें।']],
  [['Who answers my questions?', 'मेरे सवालों के जवाब कौन देता है?'],
    ['An AI astrologer that reads your actual chart and the coming months. It starts with the key points in simple words, then explains, and it never promises outcomes.', 'एक AI ज्योतिषी, जो आपकी असली कुंडली और आने वाले समय को पढ़ता है। पहले आसान शब्दों में मुख्य बातें, फिर विस्तार, और कभी परिणाम का वादा नहीं।']],
  [['Is my birth data safe?', 'क्या मेरा जन्म विवरण सुरक्षित है?'],
    ['Your details are encrypted when stored, never sold, and you can download or delete everything from Settings at any time.', 'आपकी जानकारी एन्क्रिप्ट करके रखी जाती है, कभी बेची नहीं जाती, और आप सेटिंग्स से कभी भी सब कुछ डाउनलोड या हटा सकते हैं।']],
  [['Can I make the text bigger?', 'क्या मैं अक्षर बड़े कर सकता हूँ?'],
    ['Yes. Use the A, A+ and A++ buttons at the top of every page. Your choice is remembered on this device.', 'हाँ। हर पेज के ऊपर A, A+ और A++ बटन दबाएँ। आपकी पसंद इस डिवाइस पर याद रखी जाती है।']],
];

const landing = `${head('Tara Bolo · Free Kundli, Daily Horoscope and Panchang', 'Make your free Kundli, read today\'s horoscope for your rashi, check today\'s Panchang and festivals, match Kundlis and ask questions, in English, Hindi and 25 more languages.', '/')}
${header}
<main id="main">
<div class="hero-band" id="kundli"><div class="sun" aria-hidden="true"></div><div class="stars" aria-hidden="true">${stars}</div>
<div class="wrap"><div class="hero">
  <div>
    <h1>सितारों की सुनो,<br>अपनी राह चुनो<span class="roman">Sitaron ki suno, apni raah chuno</span></h1>
    <p class="lead">${t('Your Kundli, explained in plain words. See what lies ahead, what to do now and how to move forward, in your own language.', 'आपकी कुंडली, आसान शब्दों में। जानिए आगे क्या है, अभी क्या करें और आगे कैसे बढ़ें, अपनी भाषा में।')}</p>
    <ul class="checks">
      <li>${t('Free Kundli in a minute, Vedic and Western', 'एक मिनट में मुफ़्त कुंडली, वैदिक और पश्चिमी')}</li>
      <li>${t('Today\'s horoscope and Panchang, every day', 'हर दिन आज का राशिफल और पंचांग')}</li>
      <li>${t('Private: your details are encrypted and never sold', 'निजी: आपकी जानकारी एन्क्रिप्ट रहती है, कभी बेची नहीं जाती')}</li>
    </ul>
    <div class="cta"><a class="btn ghost" href="#horoscope">${t('Read today\'s horoscope', 'आज का राशिफल पढ़ें')}</a>${iosBtn}${androidBtn}</div>
  </div>
  <form class="card formcard" id="kundli-form" novalidate>
    <h2>${t('Make your free Kundli', 'अपनी मुफ़्त कुंडली बनाएँ')}</h2>
    <p class="sub">${t('Enter your birth details. It takes about a minute.', 'अपना जन्म विवरण भरें। लगभग एक मिनट लगेगा।')}</p>
    <div class="field"><label for="k-name">${t('Your name', 'आपका नाम')}</label><input id="k-name" name="name" type="text" autocomplete="name" required></div>
    <div class="two">
      <div class="field"><label for="k-date">${t('Date of birth', 'जन्म तिथि')}</label><input id="k-date" name="date" type="date" min="1900-01-01" required></div>
      <div class="field"><label for="k-time">${t('Time of birth', 'जन्म का समय')}</label><input id="k-time" name="time" type="time"></div>
    </div>
    <label class="check"><input id="k-unknown" type="checkbox"> ${t('I don\'t know the exact time', 'मुझे सही समय नहीं पता')}</label>
    <div class="field" style="margin-top:1rem"><label for="k-place">${t('Place of birth', 'जन्म स्थान')}</label><input id="k-place" name="place" type="text" autocomplete="off" aria-describedby="k-place-hint" required>
      <span class="hint" id="k-place-hint">${t('City, town or village. You can pick the exact place on the next screen.', 'शहर, कस्बा या गाँव। अगली स्क्रीन पर सही जगह चुन सकते हैं।')}</span></div>
    <p class="form-error" role="alert" hidden></p>
    <button class="btn primary wide" type="submit">${t('Make my Kundli', 'मेरी कुंडली बनाएँ')}</button>
    <p class="privacy-note">${t('Free to start. Your details stay private.', 'मुफ़्त शुरुआत। आपकी जानकारी निजी रहती है।')} <a href="/privacy">${t('Privacy policy', 'गोपनीयता नीति')}</a></p>
  </form>
</div></div></div>

<section id="services"><div class="wrap">
  <h2>${t('What would you like to do?', 'आप क्या करना चाहेंगे?')}</h2>
  <p class="sec-intro">${t('Everything here is free to start. Tap a card to begin.', 'यहाँ सब कुछ मुफ़्त शुरू होता है। शुरू करने के लिए किसी कार्ड पर टैप करें।')}</p>
  <div class="tiles">
    ${tile('#kundli', ICON.kundli, ['Free Kundli', 'मुफ़्त कुंडली'], ['Your birth chart with planets, nakshatra and dasha, explained simply.', 'ग्रह, नक्षत्र और दशा के साथ आपकी जन्म कुंडली, आसान भाषा में।'])}
    ${tile('/app/match', ICON.match, ['Kundli matching', 'कुंडली मिलान'], ['Guna milan and Manglik check: what is strong and what can help.', 'गुण मिलान और मांगलिक जाँच: क्या मज़बूत है और क्या मदद कर सकता है।'])}
    ${tile('#horoscope', ICON.horoscope, ['Today\'s horoscope', 'आज का राशिफल'], ['Love, career, health and money for all 12 rashis.', 'सभी 12 राशियों के लिए प्रेम, करियर, स्वास्थ्य और धन।'])}
    ${tile('/app/ask', ICON.ask, ['Ask a question', 'सवाल पूछें'], ['Career, marriage, timing: calm answers from your own chart.', 'करियर, शादी, सही समय: आपकी कुंडली से शांत जवाब।'])}
    ${tile('#panchang', ICON.panchang, ['Today\'s Panchang', 'आज का पंचांग'], ['Tithi, nakshatra, Rahu Kaal and good timings.', 'तिथि, नक्षत्र, राहु काल और शुभ समय।'])}
    ${tile('/app/vastu', ICON.vastu, ['Vastu for your home', 'घर का वास्तु'], ['Check each room and get remedies that need no demolition.', 'हर कमरे की जाँच और बिना तोड़-फोड़ के उपाय।'])}
    ${tile('/app/calendars', ICON.calendar, ['Festivals and calendars', 'त्योहार और कैलेंडर'], ['Hindu, Islamic, Sikh, Chinese and more, with reminders.', 'हिंदू, इस्लामी, सिख, चीनी और अन्य, याद दिलाने के साथ।'])}
    ${tile('/app/chart', ICON.pdf, ['Kundli PDF', 'कुंडली PDF'], ['Download your Kundli to print or share with family.', 'कुंडली डाउनलोड करें, प्रिंट करें या परिवार से साझा करें।'])}
  </div>
</div></section>

<section id="horoscope" aria-labelledby="h-horo"><div class="wrap">
  <h2 id="h-horo">${t('Today\'s horoscope', 'आज का राशिफल')}</h2>
  <p class="sec-intro">${t('Choose your rashi (Moon sign). Not sure which it is? Make your free Kundli above and we will tell you.', 'अपनी राशि (चंद्र राशि) चुनें। पता नहीं? ऊपर मुफ़्त कुंडली बनाइए, हम बता देंगे।')}</p>
  <div class="rashis" id="rashi-list" role="radiogroup" aria-label="${'Rashi'}"></div>
  <div class="card reading" id="rashi-reading" aria-live="polite"><p>${t('Loading today\'s horoscope…', 'आज का राशिफल लोड हो रहा है…')}</p></div>
</div></section>

<section id="panchang" aria-labelledby="h-pan"><div class="wrap">
  <h2 id="h-pan">${t('Today\'s Panchang', 'आज का पंचांग')}</h2>
  <p class="sec-intro">${t('For New Delhi. Make your Kundli to see it for your own city.', 'नई दिल्ली के लिए। अपने शहर का पंचांग देखने के लिए कुंडली बनाइए।')}</p>
  <div class="pgrid">
    <div class="card"><h3>${t('Today', 'आज')}</h3><div id="panchang-today"></div></div>
    <div class="card"><h3>${t('Coming festivals', 'आने वाले त्योहार')}</h3><ul class="fest" id="festivals"></ul></div>
    <div class="card skycard"><h3>${t('The sky right now', 'अभी का आकाश')}</h3><div class="sky" id="sky"></div><p id="sky-caption"></p></div>
  </div>
</div></section>

<section aria-labelledby="h-how"><div class="wrap">
  <h2 id="h-how">${t('How it works', 'यह कैसे काम करता है')}</h2>
  <p class="sec-intro">${t('Three simple steps.', 'तीन आसान कदम।')}</p>
  <ol class="steps">
    <li><span class="n" aria-hidden="true">1</span><h3>${t('Share your birth details', 'जन्म विवरण दें')}</h3><p>${t('Date, time and place of birth. Not sure of the time? You still get a useful reading.', 'जन्म की तारीख, समय और जगह। समय नहीं पता? फिर भी काम का राशिफल मिलेगा।')}</p></li>
    <li><span class="n" aria-hidden="true">2</span><h3>${t('See your Kundli and roadmap', 'कुंडली और मार्गदर्शन देखें')}</h3><p>${t('Your chart is calculated instantly, with a personal letter on what lies ahead and what to do now.', 'आपकी कुंडली तुरंत बनती है, साथ में आगे क्या है और अभी क्या करें, इस पर एक निजी पत्र।')}</p></li>
    <li><span class="n" aria-hidden="true">3</span><h3>${t('Ask anything', 'कुछ भी पूछें')}</h3><p>${t('Career, marriage, money, timing. Calm answers from your own chart, in your language.', 'करियर, शादी, पैसा, सही समय। आपकी अपनी कुंडली से, आपकी भाषा में, शांत जवाब।')}</p></li>
  </ol>
</div></section>

<section aria-labelledby="h-shots"><div class="wrap">
  <h2 id="h-shots">${t('On your computer and your phone', 'कंप्यूटर और फ़ोन, दोनों पर')}</h2>
  <p class="sec-intro">${t('Sample profile shown. Your own screens use your birth details.', 'नमूना प्रोफ़ाइल दिखाई गई है। आपकी स्क्रीन आपके जन्म विवरण से बनेगी।')}</p>
  <figure class="browser"><div class="bar" aria-hidden="true"><span></span><span></span><span></span><em>tarabolo.com/app</em></div>
    <img src="/assets/screens/desktop.jpg" alt="${esc('Tara Bolo on a computer: today\'s reading, Jyotish and Panchang side by side')}" loading="lazy" width="1440" height="900"></figure>
  <div class="shots" tabindex="0" aria-label="Phone screens">
    ${shot('today', ['Today: your reading', 'आज: आपका राशिफल'])}
    ${shot('letter', ['Your roadmap, as a letter', 'पत्र के रूप में मार्गदर्शन'])}
    ${shot('chart', ['Kundli, North Indian style', 'कुंडली, उत्तर भारतीय शैली'])}
    ${shot('ask', ['Answers with clear next steps', 'साफ़ अगले कदमों वाले जवाब'])}
    ${shot('match', ['Kundli matching', 'कुंडली मिलान'])}
    ${shot('vastu', ['Vastu and remedies', 'वास्तु और उपाय'])}
    ${shot('calendars', ['Festivals in your calendars', 'आपके कैलेंडरों के त्योहार'])}
  </div>
</div></section>

<section aria-label="Languages and privacy"><div class="wrap split">
  <div><h2>${t('Read it in your language', 'अपनी भाषा में पढ़ें')}</h2>
    <p class="sec-intro">${t('English, Hindi and Hinglish are written by hand. 24 more languages are translated for you.', 'अंग्रेज़ी, हिंदी और हिंग्लिश हाथ से लिखी गई हैं। 24 और भाषाओं का अनुवाद आपके लिए होता है।')}</p>
    <p class="langs">${langLine}</p></div>
  <div><h2>${t('Your details stay yours', 'आपकी जानकारी आपकी है')}</h2>
    <ul class="trust" style="margin-top:1.4rem">
      <li>${t('Encrypted when stored, sent only over secure connections.', 'रखते समय एन्क्रिप्ट, केवल सुरक्षित कनेक्शन से भेजी जाती है।')}</li>
      <li>${t('Never sold, never used for ads.', 'कभी बेची नहीं जाती, विज्ञापनों में उपयोग नहीं।')}</li>
      <li>${t('Download everything or delete your account from Settings, any time.', 'सेटिंग्स से कभी भी सब कुछ डाउनलोड करें या खाता हटाएँ।')}</li>
      <li>${t('Readings are guidance, never fear or guarantees.', 'राशिफल मार्गदर्शन है, कभी डर या गारंटी नहीं।')}</li>
    </ul><p><a href="/privacy">${t('Read the privacy policy', 'गोपनीयता नीति पढ़ें')}</a></p></div>
</div></section>

<section id="faq" aria-labelledby="h-faq"><div class="wrap">
  <h2 id="h-faq">${t('Questions people ask', 'लोग जो पूछते हैं')}</h2>
  <div style="max-width:52rem;margin-top:1.4rem">
    ${faq.map(([q, a]) => `<details><summary>${t(...q)}</summary><p>${t(...a)}</p></details>`).join('\n')}
  </div>
</div></section>

<section class="cta-band"><div class="wrap">
  <h2>${t('Your stars are already speaking', 'आपके सितारे बोल रहे हैं')}</h2>
  <p>${t('Make your Kundli in a minute. Free to start, private by design.', 'एक मिनट में कुंडली बनाएँ। मुफ़्त शुरुआत, पूरी निजता के साथ।')}</p>
  <a class="btn primary" href="#kundli">${t('Make my free Kundli', 'मेरी मुफ़्त कुंडली बनाएँ')}</a>
</div></section>
</main>
<script type="module" src="/assets/home.js"></script>
${footer}`;
writeFileSync(join(out, 'index.html'), landing);

// ---- legal pages
const docPage = (id: LegalDocId, path: string) => {
  const d = LEGAL_DOCS[id];
  return `${head(`${d.title[0]} · Tara Bolo`, `${d.title[0]} for Tara Bolo.`, path)}${header}
<main class="wrap" id="main"><article class="doc">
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
<main class="wrap" id="main"><article class="doc">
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
<main class="wrap" id="main"><article class="doc"><h1>${t('This page is not here', 'यह पेज नहीं मिला')}</h1>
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
