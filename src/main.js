import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { EN } from './i18n.js';
import { computeFeatures, makeRamp } from './features.js';
import { createNetwork, conv2MapX, PROJECT_MAPS } from './network.js';
import { createChat } from './chat.js';

// Set this to the LinkedIn profile URL; until then the page shows a dashed blank.
const LINKEDIN_URL = 'linkedin.com/in/issadmehdi/';

gsap.registerPlugin(ScrollTrigger, SplitText);
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Language ---------- */
let lang = 'fr';
const FR = {};
$$('[data-i18n]').forEach((el) => { FR[el.dataset.i18n] ??= el.textContent; });
$$('[data-i18n-aria]').forEach((el) => { el.dataset.frAria = el.getAttribute('aria-label'); });
$$('[data-i18n-alt]').forEach((el) => { el.dataset.frAlt = el.alt; });

function fmt(el, v) {
  const dec = Number(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  const n = v.toFixed(dec);
  const num = lang === 'fr' ? n.replace('.', ',') : n;
  return pre + num + (suf ? (lang === 'fr' ? ' ' : '') + suf : '');
}

let net = null, chat = null;
function setLang(l) {
  lang = l;
  root.lang = l;
  $$('[data-i18n]').forEach((el) => { el.textContent = l === 'en' ? EN[el.dataset.i18n] ?? FR[el.dataset.i18n] : FR[el.dataset.i18n]; });
  $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', l === 'en' ? EN[el.dataset.i18nAria] : el.dataset.frAria); });
  $$('[data-i18n-alt]').forEach((el) => { el.alt = l === 'en' ? EN[el.dataset.i18nAlt] : el.dataset.frAlt; });
  $$('.fig[data-v]').forEach((el) => { el.textContent = fmt(el, Number(el.dataset.v)); });
  document.title = l === 'en' ? 'Mehdi ISSAD, machine learning' : 'Mehdi ISSAD, apprentissage automatique';
  $(`#lang-${l}`).checked = true;
  try { localStorage.setItem('lang', l); } catch {}
  net?.relabel();
  chat?.setLang(l);
  syncThemeButton();
}
$$('input[name="lang"]').forEach((r) => r.addEventListener('change', () => setLang(r.value)));
chat = createChat({ getLang: () => lang });
try { const saved = localStorage.getItem('lang'); if (saved === 'en') setLang('en'); } catch {}

if (LINKEDIN_URL) {
  const a = $('[data-linkedin]');
  a.href = LINKEDIN_URL; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Mehdi ISSAD';
}

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (!calm) {
  lenis = new Lenis({ autoRaf: false, lerp: 0.09 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (a.hasAttribute('data-linkedin')) { e.preventDefault(); return; }
  const el = id.length > 1 && document.querySelector(id);
  if (!el) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(el, { duration: 1.8, easing: (x) => 1 - Math.pow(1 - x, 4) });
  else el.scrollIntoView();
  history.replaceState(null, '', id);
});

/* ---------- The bar gains a hairline once the page scrolls down ---------- */
const top = $('#top');
let lastY = 0;
function onScrollChrome(y) {
  const down = y > lastY;
  top.classList.toggle('is-tucked', y > 80 && down);
  if (!down && Math.abs(y - lastY) > 2) top.classList.remove('is-tucked');
  lastY = y;
}

/* ---------- Camera path: one keyframe per layer, held while its text is read ---------- */
const KEY = {
  input: { p: [-25.4, 1.2, 6.4], t: [-14, -0.3, 0] },
  conv1: { p: [-15.2, 3, 7.6], t: [-8, 0, 0] },
  pool1: { p: [-9.4, 2.4, 6.6], t: [-3, 0, 0] },
  pool2: { p: [1.4, 2.8, 6.8], t: [7, 0, 0] },
  dense: { p: [6.2, 1.8, 8.8], t: [11.8, 0, 0] },
  output: { p: [10.2, 0.9, 6.2], t: [15.4, 0, 0] },
  foot: { p: [-2, 7.5, 28], t: [1.2, 0, 0] },
};
function keyFor(el) {
  if (el.classList.contains('step')) {
    const f = Number(el.dataset.focus);
    const x = f < 0 ? 2 : conv2MapX(PROJECT_MAPS[f]);
    return { p: [x - 6.4, 2.3, 5.8], t: [x, f < 0 ? 0 : 0.9, 0], fp: 3, focus: f };
  }
  const id = el.tagName === 'FOOTER' ? 'foot' : el.id;
  return { ...KEY[id], fp: Number(el.dataset.fp), focus: -1 };
}

let anchors = [];
function measure() {
  const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
  const els = [$('#input'), $('#conv1'), $('#pool1'), ...$$('#conv2 .step'), $('#pool2'), $('#dense'), $('#output'), $('footer')];
  anchors = els.map((el) => {
    const r = el.getBoundingClientRect();
    const y = Math.min(max, Math.max(0, r.top + scrollY() + r.height / 2 - vh / 2));
    return { y, hold: Math.min(r.height * 0.2, vh * 0.22), k: keyFor(el) };
  });
  for (let i = 1; i < anchors.length; i++) {
    if (anchors[i].y <= anchors[i - 1].y) anchors[i].y = anchors[i - 1].y + 1;
    const gap = anchors[i].y - anchors[i - 1].y;
    anchors[i].hold = Math.min(anchors[i].hold, gap / 3);
    anchors[i - 1].hold = Math.min(anchors[i - 1].hold, gap / 3);
  }
}
const ease = (u) => u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * u;
function sample(y) {
  const A = anchors;
  if (y <= A[0].y + A[0].hold) return A[0].k;
  for (let i = 0; i < A.length - 1; i++) {
    const a = A[i], b = A[i + 1];
    const s = a.y + a.hold, e = b.y - b.hold;
    if (y < s) return a.k;
    if (y <= e) {
      const u = ease((y - s) / Math.max(1, e - s));
      return {
        p: a.k.p.map((v, j) => lerp(v, b.k.p[j], u)),
        t: a.k.t.map((v, j) => lerp(v, b.k.t[j], u)),
        fp: lerp(a.k.fp, b.k.fp, (y - s) / Math.max(1, e - s)),
        focus: a.k.focus >= 0 || b.k.focus >= 0 ? lerp(a.k.focus < 0 ? (b.k.focus - 1) : a.k.focus, b.k.focus < 0 ? a.k.focus + 1 : b.k.focus, u) : -1,
      };
    }
  }
  return A[A.length - 1].k;
}
function framed(k) {
  // Narrow screens: pull back and lift the network above the text.
  if (innerWidth >= 960) return k;
  const hero = k.fp === 0;
  const p = k.p.map((v, j) => k.t[j] + (v - k.t[j]) * (hero ? 1.75 : 1.5));
  return { ...k, p, t: [k.t[0], k.t[1] - (hero ? 3.6 : 2.6), k.t[2]] };
}

/* ---------- The architecture strip ---------- */
const stripLinks = $$('.strip a');
const sections = ['input', 'conv1', 'pool1', 'conv2', 'pool2', 'dense', 'output'].map((id) => $('#' + id));
const pass = $('#pass');
function onScrollStrip() {
  const mid = innerHeight * 0.5;
  let cur = 0;
  sections.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) cur = i; });
  stripLinks.forEach((a, i) => { if (i === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  const cl = stripLinks[cur].parentElement;
  const list = cl.parentElement;
  if (list.scrollWidth > list.clientWidth + 4) list.scrollTo({ left: cl.offsetLeft - 16, behavior: calm ? 'auto' : 'smooth' });
}

/* ---------- Hero entrance and reveals ---------- */
function intro() {
  if (calm) return;
  const split = SplitText.create('.hero__name .line', { type: 'chars', mask: 'chars' });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from(split.chars, { yPercent: 110, duration: 1.2, stagger: 0.035 })
    .from('.hero__lead, .actions, .hero__caption', { opacity: 0, y: 14, duration: 0.9, stagger: 0.08 }, 0.35)
    .from('.top', { opacity: 0, duration: 0.8 }, 0.2)
    .from('.strip', { yPercent: 100, duration: 1 }, 0.5);
}

function reveals() {
  if (calm) return;
  $$('[data-reveal]').forEach((panel) => {
    if (panel.closest('#input')) return;
    gsap.from(panel.children, {
      opacity: 0, y: 26, duration: 1, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: panel, start: 'top 82%', once: true },
    });
  });
  $$('.fig[data-v]').forEach((el) => {
    const o = { v: 0 }, end = Number(el.dataset.v);
    gsap.to(o, {
      v: end, duration: 1.6, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => { el.textContent = fmt(el, o.v); },
      onComplete: () => { el.textContent = fmt(el, end); },
    });
  });
  $$('.cert .meter > span').forEach((el) => {
    gsap.from(el, { scaleX: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
}

/* ---------- Boot ---------- */
function tokenRGB(name) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = getComputedStyle(root).getPropertyValue(name).trim();
  x.fillRect(0, 0, 1, 1);
  const d = x.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// Builds the network in the current theme's colours: the feature maps are recomputed
// with that theme's ramp, so a theme change gives new maps, not a tinted copy.
async function buildNet(state) {
  const colors = Object.fromEntries(['paper', 'paper-2', 'paper-3', 'ink', 'ink-2', 'muted', 'rule', 'rule-2', 'accent', 'accent-2'].map((n) => [n.replace('-', ''), tokenRGB(`--color-${n}`)]));
  const lum = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const ramp = makeRamp([colors.paper, colors.accent2, colors.accent, colors.ink]);
  // The photo stays a positive: dark to light runs from the darker token to the lighter one.
  const duo = makeRamp(lum(colors.paper) < lum(colors.ink2) ? [colors.paper, colors.ink2] : [colors.ink, colors.paper]);
  const feats = await computeFeatures('/mehdi.png', ramp, duo);
  return createNetwork({
    canvas: $('#net'), labels: $('#labels'), feats, colors, getLang: () => lang, state,
    onOutput: (i) => { const a = $(`[data-out="${i}"]`); a.focus(); if (!a.hasAttribute('data-linkedin')) a.click(); },
  });
}

/* ---------- Light and dark ---------- */
const themeBtn = $('#theme');
// A declaration, so setLang can call it before this point runs.
function syncThemeButton() {
  const THEME_LABEL = { fr: { light: 'Mode clair', dark: 'Mode sombre' }, en: { light: 'Light mode', dark: 'Dark mode' } };
  const themeBtn = document.getElementById('theme');
  const light = root.dataset.theme === 'light';
  themeBtn.setAttribute('aria-pressed', String(light));
  themeBtn.setAttribute('aria-label', THEME_LABEL[lang].light);
  themeBtn.title = light ? THEME_LABEL[lang].dark : THEME_LABEL[lang].light;
}
let switching = false;
themeBtn.addEventListener('click', async () => {
  if (switching) return;
  switching = true;
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  syncThemeButton();
  if (net) {
    const state = net.state;
    net.dispose();
    net = null;
    try { net = await buildNet(state); net.invalidate(); } catch (err) { console.warn('Network rebuild failed.', err); root.classList.remove('webgl'); }
  }
  switching = false;
});
syncThemeButton();

async function boot() {
  await document.fonts.ready;
  intro();
  reveals();

  if (webglOK()) {
    try {
      net = await buildNet();
      root.classList.add('webgl');
      startCamera();
    } catch (err) {
      console.warn('Network view unavailable, showing the still page.', err);
    }
  }
  ScrollTrigger.refresh();
}

function startCamera() {
  const st = net.state;
  measure();
  const first = framed(sample(scrollY()));
  Object.assign(st, { px: first.p[0], py: first.p[1], pz: first.p[2], tx: first.t[0], ty: first.t[1], tz: first.t[2], fp: first.fp, focus: first.focus });

  const props = ['px', 'py', 'pz', 'tx', 'ty', 'tz', 'fp', 'focus'];
  // Reduced motion: the camera cuts straight to each layer instead of gliding.
  const to = Object.fromEntries(props.map((k) => [k, calm
    ? (v) => { st[k] = v; net?.invalidate(); }
    : gsap.quickTo(st, k, { duration: 1.1, ease: 'power3.out', onUpdate: () => net?.invalidate() })]));
  let live = calm;

  const update = () => {
    const y = scrollY();
    onScrollChrome(y);
    onScrollStrip();
    pass.style.transform = `scaleX(${Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4)})`;
    if (!live) return;
    const k = framed(sample(y));
    to.px(k.p[0]); to.py(k.p[1]); to.pz(k.p[2]);
    to.tx(k.t[0]); to.ty(k.t[1]); to.tz(k.t[2]);
    to.fp(k.fp); to.focus(k.focus);
  };
  if (lenis) lenis.on('scroll', update); else addEventListener('scroll', update, { passive: true });
  addEventListener('resize', () => { measure(); update(); });
  ScrollTrigger.addEventListener('refresh', () => { measure(); update(); });

  gsap.ticker.add(() => net?.tick());

  if (calm) { net.tick(true); update(); return; }
  // The network assembles itself, then hands the camera to the scroll.
  st.build = 0.001;
  gsap.timeline({ onUpdate: () => net?.invalidate(), onComplete: () => { live = true; update(); } })
    .to(st, { build: 1, duration: 1.8, ease: 'expo.out' }, 0.15)
    .from(st, { px: st.px - 9, py: st.py + 5, pz: st.pz + 12, duration: 2.4, ease: 'expo.out' }, 0);
}

// Non-WebGL path still tracks the strip and the bar.
if (!webglOK()) {
  const upd = () => { const y = scrollY(); onScrollChrome(y); onScrollStrip(); };
  if (lenis) lenis.on('scroll', upd); else addEventListener('scroll', upd, { passive: true });
}

boot();
