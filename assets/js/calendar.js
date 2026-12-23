// Dr Pathak's calendar (Calendly), opened inside the site. Nothing of Calendly's is loaded until someone asks to see
// it, and it is only ever told a name and the reading chosen: birth details go by WhatsApp or email, never to it.
import { waLink, SITE } from './core.js';
import { SITE as DATA } from './data.js';
const FROM = 'https://calendly.com';
const DETAILS = 'Namaste Dr Pathak, I have booked a call with you on your calendar.\n\nName: \nDate of birth: \nTime of birth: \nPlace of birth: \n\nWhat I would like to understand: ';
let box = null, frame, wait, done, now = {}, slow = 0;

function build() {
  box = document.createElement('dialog');
  box.className = 'cal'; box.setAttribute('aria-label', 'Choose a time'); box.tabIndex = -1;
  box.innerHTML = `<div class="cal__bar"><p><b>Choose a time</b><span>30 minutes, on Google Meet</span></p><a class="cal__out" target="_blank" rel="noopener">Open in a new tab</a><button class="cal__x" type="button" aria-label="Close the calendar"></button></div>
  <div class="cal__body"><p class="cal__wait" role="status"><i aria-hidden="true"></i><span></span></p><iframe title="Dr Pathak’s calendar"></iframe></div>
  <div class="cal__done" hidden role="status"><p><b>Your time is booked.</b> Now send me your birth details, so I can prepare your chart.</p><div><a class="btn btn--gold btn--sm" data-cal-wa target="_blank" rel="noopener">Send on WhatsApp</a><a class="link" data-cal-mail>Or by email</a></div></div>`;
  document.body.append(box);
  frame = box.querySelector('iframe'); wait = box.querySelector('.cal__wait'); done = box.querySelector('.cal__done');
  box.querySelector('.cal__x').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { e.stopPropagation(); if (e.target === box) box.close(); }); // the "you are leaving" card stays out of this
  box.addEventListener('close', () => { clearTimeout(slow); document.documentElement.classList.remove('cal-open'); dispatchEvent(new CustomEvent('jp:rest', { detail: false })); if (!done.hidden) frame.src = 'about:blank'; now.back?.focus?.({ preventScroll: true }); });
  addEventListener('message', e => {
    if (e.origin !== FROM || e.source !== frame.contentWindow) return;
    if (e.data?.event === 'calendly.event_type_viewed') { clearTimeout(slow); wait.hidden = true; }
    if (e.data?.event === 'calendly.event_scheduled') booked();
  });
}

function booked() {
  done.hidden = false;
  now.onBooked?.();
  const text = now.message ? now.message() : DETAILS;
  done.querySelector('[data-cal-wa]').href = waLink(text);
  done.querySelector('[data-cal-mail]').href = `mailto:${SITE.email}?subject=${encodeURIComponent('My birth details, for our call')}&body=${encodeURIComponent(text)}`;
}

// name and reading are filled in for the visitor; message() is what they send afterwards; onBooked runs once a time is taken
export function openCalendar({ name = '', reading = '', message, onBooked } = {}) {
  if (!DATA.calendar) return;
  if (!box) build();
  now = { message, onBooked, back: document.activeElement };
  const q = new URLSearchParams({ embed_domain: location.hostname, embed_type: 'Inline', background_color: '0b0e16', text_color: 'efe8da', primary_color: 'd6b26b', hide_event_type_details: '1' });
  if (name) q.set('name', name);
  if (reading) q.set('a1', reading);
  const src = `${DATA.calendar}?${q.toString().replace(/\+/g, '%20')}`;
  box.querySelector('.cal__out').href = DATA.calendar;
  if (frame.getAttribute('src') !== src || !done.hidden) {
    frame.src = src; wait.hidden = false; wait.lastChild.textContent = 'Opening my calendar';
    clearTimeout(slow); slow = setTimeout(() => { wait.lastChild.textContent = 'Still opening. You can also open it in a new tab, above.'; }, 12000);
  }
  done.hidden = true;
  document.documentElement.classList.add('cal-open'); dispatchEvent(new CustomEvent('jp:rest', { detail: true }));
  if (!box.open) { box.showModal(); box.focus(); }
}

export function initCalendar(scope = document) {
  scope.querySelectorAll('[data-cal]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openCalendar(); }));
}
