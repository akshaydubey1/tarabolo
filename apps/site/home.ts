// Home page, live parts (computed in the browser with the app's own engine, no server needed):
//   today's horoscope for all 12 rashis, today's Panchang for New Delhi, upcoming festivals,
//   the free-Kundli form (opens the app with the details filled in), and the sky Kundli (sky.ts).
import './sky';
import { computePanchang, nakshatraName, pakshaName, rashiReading, signName, tithiName, upcomingObservances } from '@tarabolo/engine';

const DELHI = { latitude: 28.6139, longitude: 77.209, utcOffsetMinutes: 330, timeZone: 'Asia/Kolkata' };
const SYMBOL = ['♈︎', '♉︎', '♊︎', '♋︎', '♌︎', '♍︎', '♎︎', '♏︎', '♐︎', '♑︎', '♒︎', '♓︎'];
const $ = (id: string) => document.getElementById(id);
const hi = () => document.documentElement.lang === 'hi';
const L = () => (hi() ? 'hi' : 'en') as 'hi' | 'en';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const t = (en: string, h: string) => (hi() ? h : en);
const time = (d: Date | null | undefined) => d ? new Intl.DateTimeFormat(hi() ? 'hi-IN' : 'en-IN', { timeZone: DELHI.timeZone, hour: 'numeric', minute: '2-digit' }).format(d) : '—';

// ---- Today's horoscope
let chosen = (() => { try { const v = Number(localStorage.getItem('tb-rashi')); return Number.isInteger(v) && v >= 0 && v < 12 ? v : 0; } catch { return 0; } })();

function meter(score: number) {
  const full = Math.round(score);
  return `<span class="dots" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<i class="${i < full ? 'on' : ''}"></i>`).join('')}</span>`;
}

function renderRashiButtons() {
  const host = $('rashi-list');
  if (!host) return;
  host.innerHTML = SYMBOL.map((sym, i) => {
    const v = signName(i, L(), 'vedic'), w = signName(i, 'en', 'western');
    return `<button type="button" class="rashi" role="radio" aria-checked="${i === chosen}" data-r="${i}">
      <span class="sym" aria-hidden="true">${sym}</span><span class="rn">${esc(v)}</span><span class="rw">${esc(w)}</span></button>`;
  }).join('');
  host.querySelectorAll<HTMLButtonElement>('.rashi').forEach((b) => {
    b.addEventListener('click', () => select(Number(b.dataset.r), true));
    b.addEventListener('keydown', (e) => {
      const k = (e as KeyboardEvent).key;
      const d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      select((chosen + d + 12) % 12, true);
    });
    b.tabIndex = Number(b.dataset.r) === chosen ? 0 : -1;
  });
}

function select(i: number, focus = false) {
  chosen = i;
  try { localStorage.setItem('tb-rashi', String(i)); } catch { /* private mode */ }
  renderRashiButtons();
  renderReading();
  if (focus) (document.querySelector(`.rashi[data-r="${i}"]`) as HTMLElement | null)?.focus();
}

function renderReading() {
  const host = $('rashi-reading');
  if (!host) return;
  const r = rashiReading(chosen, new Date(), L());
  const today = new Intl.DateTimeFormat(hi() ? 'hi-IN' : 'en-IN', { timeZone: DELHI.timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const row = (label: string, k: keyof typeof r.scores) =>
    `<li><span class="lab">${label}</span>${meter(r.scores[k])}<strong>${esc(r.words[k])}</strong></li>`;
  host.innerHTML = `
    <p class="when">${esc(SYMBOL[chosen])} ${esc(signName(chosen, L(), 'vedic'))} · ${esc(today)}</p>
    <h3>${esc(r.headline)}</h3>
    <p class="text">${esc(r.text)}</p>
    <ul class="areas">${row(t('Love', 'प्रेम'), 'love')}${row(t('Career', 'करियर'), 'career')}${row(t('Health', 'स्वास्थ्य'), 'health')}${row(t('Money', 'धन'), 'money')}</ul>
    <div class="doavoid">
      <p><span class="lab">✓ ${t('Do', 'करें')}</span> ${esc(r.doThis)}</p>
      <p><span class="lab">✕ ${t('Avoid', 'बचें')}</span> ${esc(r.avoidThis)}</p>
    </div>
    <p class="lucky">${t('Lucky colour', 'शुभ रंग')}: <strong>${esc(r.luckyColor)}</strong> · ${t('Lucky number', 'शुभ अंक')}: <strong>${r.luckyNumber}</strong></p>
    <p class="more">${t('This is for everyone born under your Moon sign. For a reading from your own birth chart,', 'यह आपकी चंद्र राशि वाले सभी लोगों के लिए है। अपनी जन्म कुंडली से राशिफल के लिए')} <a href="#kundli">${t('make your free Kundli', 'अपनी मुफ़्त कुंडली बनाएँ')}</a>${t('.', '।')}</p>`;
}

// ---- Today's Panchang and festivals
function renderPanchang() {
  const host = $('panchang-today');
  if (!host) return;
  const now = new Date();
  const p = computePanchang(now, DELHI.latitude, DELHI.longitude, DELHI.utcOffsetMinutes);
  const rows: [string, string][] = [
    [t('Tithi', 'तिथि'), `${pakshaName(p.tithi.paksha, L())} · ${tithiName(p.tithi.index, L())}`],
    [t('Nakshatra', 'नक्षत्र'), `${nakshatraName(p.nakshatra.index - 1, L())} · ${t('pada', 'पद')} ${p.nakshatra.pada}`],
    [t('Moon sign', 'चंद्र राशि'), signName(p.moonSign.index, L(), 'vedic')],
    [t('Sunrise', 'सूर्योदय'), time(p.sunrise)],
    [t('Sunset', 'सूर्यास्त'), time(p.sunset)],
    [t('Rahu Kaal (avoid starting new work)', 'राहु काल (नया काम शुरू न करें)'), p.rahuKaal ? `${time(p.rahuKaal.start)} – ${time(p.rahuKaal.end)}` : '—'],
    [t('Abhijit Muhurat (good time)', 'अभिजीत मुहूर्त (शुभ समय)'), p.abhijit ? `${time(p.abhijit.start)} – ${time(p.abhijit.end)}` : '—'],
  ];
  host.innerHTML = `<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

  const fest = $('festivals');
  if (!fest) return;
  const list = upcomingObservances(['hindu-purnimanta', 'gregorian'], now, 45, DELHI, L()).filter((d) => d.items.length).slice(0, 6);
  const fmt = new Intl.DateTimeFormat(hi() ? 'hi-IN' : 'en-IN', { timeZone: DELHI.timeZone, weekday: 'short', day: 'numeric', month: 'long' });
  fest.innerHTML = list.length
    ? list.map((d) => `<li><span class="fd">${esc(fmt.format(d.date))}</span><span class="fn">${esc(d.items.map((x) => x.name).join(', '))}</span></li>`).join('')
    : `<li>${t('No major festivals in the next few weeks.', 'अगले कुछ हफ़्तों में कोई बड़ा त्योहार नहीं।')}</li>`;
}

// ---- Free Kundli form: opens the app's setup with the details already filled in
function wireForm() {
  const form = $('kundli-form') as HTMLFormElement | null;
  if (!form) return;
  const unknown = form.querySelector<HTMLInputElement>('#k-unknown');
  const timeIn = form.querySelector<HTMLInputElement>('#k-time');
  unknown?.addEventListener('change', () => { if (timeIn) { timeIn.disabled = unknown.checked; if (unknown.checked) timeIn.value = ''; } });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const err = form.querySelector<HTMLElement>('.form-error');
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const date = String(data.get('date') ?? '');
    const place = String(data.get('place') ?? '').trim();
    const missing = [!name && t('your name', 'आपका नाम'), !date && t('date of birth', 'जन्म तिथि'), !place && t('place of birth', 'जन्म स्थान')].filter(Boolean);
    if (missing.length) {
      if (err) { err.textContent = t(`Please add ${missing.join(', ')}.`, `कृपया ${missing.join(', ')} भरें।`); err.hidden = false; }
      form.querySelector<HTMLInputElement>(!name ? '#k-name' : !date ? '#k-date' : '#k-place')?.focus();
      return;
    }
    const q = new URLSearchParams({ name, date, place });
    const tm = String(data.get('time') ?? '');
    if (tm && !unknown?.checked) q.set('time', tm); else q.set('timeUnknown', '1');
    try { localStorage.setItem('tb-birth-draft', JSON.stringify({ name, date, place, time: q.get('time') ?? '', timeUnknown: q.get('timeUnknown') === '1' })); } catch { /* private mode: the URL still carries it */ }
    location.href = `/app/onboarding?${q.toString()}`;
  });
}

function renderAll() { renderRashiButtons(); renderReading(); renderPanchang(); }
renderAll();
wireForm();
document.addEventListener('tarabolo:lang', renderAll);
setInterval(renderPanchang, 10 * 60 * 1000);
