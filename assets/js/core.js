/* What every page shares: the header, the menu, text rising into the light, the card before you leave the site,
   WhatsApp messages written for you, the booking dock on phones, and tonight's tithi in the footer. */
export const SITE = {
  wa: '917022467381',
  phone: '+91 70224 67381',
  email: 'connect@drjeetupathak.com',
};
import { initMusic } from './music.js';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
root.classList.remove('no-js'); root.classList.add('js');
if (sessionStorage.getItem('jp:lamp') === '1') root.classList.add('is-lit');

// ---- WhatsApp, with the first message already written
export const waLink = text => `https://wa.me/${SITE.wa}?text=${encodeURIComponent(text)}`;
export const DEFAULT_MSG = 'Namaste Dr Pathak, I would like to book a reading.';
$$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa || DEFAULT_MSG); a.target = '_blank'; a.rel = 'noopener'; });

// ---- the header darkens once you scroll
const onScroll = () => root.classList.toggle('scrolled', scrollY > 8);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// ---- the menu
const menuBtn = $('.menu-btn'), menu = $('#menu');
function setMenu(open) {
  root.classList.toggle('menu-open', open);
  if (menuBtn) { menuBtn.setAttribute('aria-expanded', open); $('em', menuBtn).textContent = open ? 'Close' : 'Menu'; }
  if (menu) menu.inert = !open;
  document.body.style.overflow = open ? 'hidden' : '';
}
if (menu) menu.inert = true;
menuBtn?.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
menu?.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); leave(false); } });

// ---- words rise into the light as you reach them
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
// what is already on the first screen rises at once, so nothing you can see waits on a scroll
$$('[data-rise]').forEach(el => { if (el.getBoundingClientRect().top < innerHeight && scrollY < 10 && el.closest('.hero')) el.classList.add('is-in'); else io.observe(el); });

// ---- before leaving for another site, a card says where you are going (calls and messages go straight through)
const card = $('.leave');
let pending = null;
function leave(on, a) {
  if (!card) return;
  card.classList.toggle('is-on', !!on);
  card.inert = !on;
  if (on && a) {
    pending = a;
    const host = new URL(a.href).hostname.replace(/^www\./, '');
    $('[data-leave-to]', card).textContent = a.dataset.leaveName || host;
    $('[data-leave-host]', card).textContent = host;
    $('[data-leave-go]', card).href = a.href;
    setTimeout(() => $('[data-leave-go]', card).focus(), 50);
  }
  if (!on && pending) { pending.focus?.(); pending = null; }
}
if (card) card.inert = true;
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || !card || a.closest('.leave')) return;
  let u; try { u = new URL(a.href); } catch { return; }
  if (u.origin === location.origin || /^(mailto|tel|sms):/.test(u.protocol) || /(^|\.)wa\.me$|whatsapp\.com$/.test(u.hostname)) return;
  e.preventDefault(); leave(true, a);
});
card?.addEventListener('click', e => { if (e.target === card || e.target.closest('[data-leave-stay]')) leave(false); if (e.target.closest('[data-leave-go]')) setTimeout(() => leave(false), 100); });

// ---- on a phone, a way to book is always under your thumb (except where booking already is)
const dock = $('.dock');
if (dock) {
  const hide = $$('[data-nodock]');
  const vis = new Set();
  const dio = new IntersectionObserver(es => { es.forEach(e => (e.isIntersecting ? vis.add(e.target) : vis.delete(e.target))); upd(); });
  hide.forEach(el => dio.observe(el));
  const upd = () => dock.classList.toggle('is-on', scrollY > innerHeight * 0.7 && vis.size === 0 && !root.classList.contains('menu-open'));
  addEventListener('scroll', upd, { passive: true }); upd();
}

// ---- tonight's tithi, from the Sun and the Moon (low-precision Meeus terms; good to well under a tithi)
const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
export function moonNow(date = new Date()) {
  const d = date.getTime() / 864e5 + 2440587.5 - 2451545.0, rad = Math.PI / 180, n = v => ((v % 360) + 360) % 360;
  const g = n(357.528 + 0.9856003 * d), sun = n(280.46 + 0.9856474 * d + 1.915 * Math.sin(g * rad) + 0.02 * Math.sin(2 * g * rad));
  const Lm = 218.316 + 13.176396 * d, Mm = n(134.963 + 13.064993 * d), D = n(297.85 + 12.190749 * d), F = n(93.272 + 13.22935 * d);
  const moon = n(Lm + 6.289 * Math.sin(Mm * rad) + 1.274 * Math.sin((2 * D - Mm) * rad) + 0.658 * Math.sin(2 * D * rad) + 0.214 * Math.sin(2 * Mm * rad) - 0.186 * Math.sin(g * rad) - 0.114 * Math.sin(2 * F * rad));
  const el = n(moon - sun), t = Math.floor(el / 12);
  const name = t === 14 ? 'Purnima' : t === 29 ? 'Amavasya' : `${t < 15 ? 'Shukla' : 'Krishna'} ${TITHI[t % 15]}`;
  return { elong: el, tithi: t + 1, name };
}
const tn = $('.tonight');
if (tn) {
  const m = moonNow(), c = $('canvas', tn), lb = $('span', tn);
  if (lb) lb.textContent = `The moon tonight: ${m.name}`;
  if (c) {
    const dpr = Math.min(2, devicePixelRatio || 1), s = 18; c.width = c.height = s * dpr;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const r = 7.5, cx = 9, cy = 9, ph = m.elong * Math.PI / 180, k = Math.cos(ph);
    g.fillStyle = 'rgba(239,232,218,.12)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#f1d896'; g.beginPath();
    const waxing = m.elong < 180;
    g.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !waxing);
    g.ellipse(cx, cy, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, waxing ? k > 0 : k < 0);
    g.fill();
  }
}
$$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

// ---- her music, from the first touch
initMusic();
