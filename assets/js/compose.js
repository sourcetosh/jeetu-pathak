// The booking composer: turns what you fill in into a message, and opens it in WhatsApp or your email, ready to
// send. Nothing is stored or sent from this site. ?r=<reading> on the address picks the reading.
// The last step is the calendar: first a time, then the message with the birth details.
import { waLink, SITE } from './core.js';
import { READINGS } from './data.js';
import { TOPICS } from './finder.js';
import { openCalendar } from './calendar.js';

export function initCompose(scope = document) {
  const f = scope.querySelector('[data-compose]');
  if (!f) return;
  const sel = f.querySelector('select[name=topic]');
  TOPICS.filter(t => t.k !== 'all').forEach(t => sel.add(new Option(t.label, t.label)));
  const want = new URLSearchParams(location.search).get('r');
  if (want && f.querySelector(`input[name=r][value="${want}"]`)) f.querySelector(`input[name=r][value="${want}"]`).checked = true;
  const two = f.querySelector('.compose__two'), sent = f.querySelector('.sent');
  const sync = () => { two.hidden = f.r.value !== 'two'; };
  f.addEventListener('change', sync); sync();

  let booked = false;
  const val = n => (f.elements[n]?.value || '').trim();
  const nice = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  function message() {
    const r = READINGS[f.r.value], L = ['Namaste Dr Pathak,', ''];
    if (booked) L.push(r ? `I have booked a time with you, for ${r.name} (${r.price}).` : 'I have booked a time with you. I am not sure which reading fits.');
    else L.push(r ? `I would like to book ${f.r.value === 'guide' ? 'Spiritual Guidance (four sessions)' : r.name} (${r.price}).` : 'I would like to book a reading, and I am not sure which one fits.');
    if (val('topic')) L.push(`It is about: ${val('topic').toLowerCase()}.`);
    L.push('');
    if (val('name')) L.push(`Name: ${val('name')}`);
    const birth = [nice(val('dob')), f.unsureTime.checked ? 'time not known exactly' : val('tob'), val('pob')].filter(Boolean).join(', ');
    if (birth) L.push(`Born: ${birth}`);
    if (f.r.value === 'two') { const b2 = [val('name2'), val('dt2'), val('pob2')].filter(Boolean).join(', '); if (b2) L.push(`The other person: ${b2}`); }
    if (val('q')) L.push('', val('q'));
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function done() {
    sent.hidden = false;
    sent.querySelector('.sent__t').textContent = booked ? 'Press send, and I will prepare your chart.' : 'Press send, and I will reply personally to agree a time.';
    window.__world?.flare?.();
    if (!steps.length) sent.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // one question a screen (when the form is split into [data-step]s): Next and Back, a dot for each step,
  // and Enter moves on; the last step shows the message itself before it is sent
  const steps = [...f.querySelectorAll('[data-step]')], fwd = f.querySelector('[data-fwd]'), back = f.querySelector('[data-back]');
  const dots = f.querySelector('.wizard__dots'), preview = f.querySelector('[data-preview]');
  let at = 0;
  // a step marked data-only="two" is asked only for that reading
  const live = () => steps.filter(s => !s.dataset.only || s.dataset.only === f.r.value);
  function show(i) {
    const L = live(), last = L.length - 1;
    at = Math.max(0, Math.min(last, i));
    steps.forEach(s => { s.hidden = s !== L[at]; });
    back.hidden = at === 0; fwd.hidden = at === last;
    if (dots) { dots.replaceChildren(...L.map(() => document.createElement('i'))); dots.children[at].classList.add('on'); }
    if (preview && at === last) { preview.textContent = message(); f.querySelector('[data-long]').hidden = ['domain', 'unsure'].includes(f.r.value); }
    const first = L[at].querySelector('input:not([type=radio]):not([type=checkbox]), textarea');
    if (first && matchMedia('(pointer: fine)').matches) first.focus({ preventScroll: true });
  }
  if (steps.length) {
    fwd.addEventListener('click', () => show(at + 1));
    back.addEventListener('click', () => show(at - 1));
    f.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && !e.target.closest('[data-send]') && at < live().length - 1) { e.preventDefault(); show(at + 1); }
    });
    // choosing a reading is the whole of the first question
    f.querySelectorAll('.pickr label').forEach(x => x.addEventListener('pointerup', () => { if (at === 0) setTimeout(() => show(1), 320); }));
    show(want ? 1 : 0);
  }
  f.addEventListener('submit', e => { e.preventDefault(); if (steps.length && at < live().length - 1) { show(at + 1); return; } calendar(); });
  function calendar() {
    openCalendar({ name: val('name'), reading: READINGS[f.r.value]?.name || '', message, onBooked: () => {
      booked = true; f.classList.add('is-booked'); preview.textContent = message();
      f.querySelector('[data-now]').innerHTML = 'Your time <em>is booked.</em>';
    } });
  }
  f.querySelector('[data-send=wa]').addEventListener('click', e => { e.preventDefault(); window.open(waLink(message()), '_blank', 'noopener'); done(); });
  f.querySelector('[data-send=mail]').addEventListener('click', e => {
    e.preventDefault();
    const r = READINGS[f.r.value];
    location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Booking: ' + (r ? r.name : 'a reading'))}&body=${encodeURIComponent(message())}`;
    done();
  });
  f.querySelector('[data-copy]').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(message()); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Select and copy it from WhatsApp'; }
  });
}
