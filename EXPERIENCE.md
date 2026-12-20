# Dr Jeetu Pathak: the experience

This file decides how the site feels, reads and sells. Every page, element and line of copy answers to it.

## Who arrives, and in what state

- **Most visitors are on a phone.** They come from Instagram, YouTube, a WhatsApp forward, or a book's back page. They are Indian, 25 to 60, and read in English, with Hindi close to the heart.
- **They come carrying something heavy:**
  - a decision (career, marriage, a move);
  - a fear someone planted ("Saturn is punishing you", "manglik", "sade sati", "this dasha will be bad");
  - a loss;
  - a sense that life is asking something they can't hear.
- **Many have been burned before.** Astrologers who frightened them, then sold the cure: stones, pujas, remedies.
- **Some are seekers.** They want meditation, the Yoga Vasishtha, or her books.

They decide in seconds whether this is "another astrologer" or someone different. Our job is to make them feel, before they read a word, that this place is calm, serious, beautiful and safe. Then we prove it.

## Her positioning, in one line

**A scientist who set out to prove Jyotish wrong, and found a language of timing and lessons, not of fear.** Perspective, not prediction. No bad planets. No stones to buy. She has also walked through fire (Manikarnika), and she writes.

## The one metaphor: a single night, and a lamp

- **The night is the visitor's uncertainty.**
- **The stars are their chart:** the map that was always there, waiting to be read.
- **The lamp is clarity.** Before a reading in India a diya is lit. Here, the visitor lights it themselves, by holding. That act is a small commitment and a ritual.
- **Fire is transformation.** Manikarnika; *Until the Fire*. Ember orange appears only where something burns.
- **Her mark is the gold JP monogram.** The feather-quill on the J and the pen-nib of the P: the writer and the guide. It is always the real file, never redrawn.

**The whole site is one night.** There is no daylight anywhere, no cream panels and no light sections. Warmth comes only from lamplight: gold glows, ember, the halo round a flame. Reading areas are night too: generous type on deep ink, with soft gold hairlines. Every page is a different place in the same sky.

**Moving between pages never cuts to black.**
- The header and the sky are shared elements.
- The sky resumes where the last page left it, and its stars flow into the next page's picture (cross-document View Transitions, plus the formation saved in sessionStorage).
- Where a browser has no View Transitions, the sky still resumes from the saved formation, so it still feels continuous.

## Design system

| Token | Value | Use |
|---|---|---|
| night | `#05070c` to `#0a0e18` | the one background, with vignette and gas |
| ink-glass | `rgba(255,255,255,.035)` + blur | panels, cards (never opaque, never light) |
| hairline | `rgba(214,178,107,.2)` | borders, dividers, chart lines |
| gold | `#d6b26b` (logo mid-tone); `#f1d896` light; `#9a7328` deep | accents, emphasis words, icons |
| ivory | `#efe8da` / 74% / 52% | text: primary, body, quiet |
| ember | `#ff9a4a` / `#ffcf8a` | only fire: the flame, burning words, sparks |
| emerald | `#3fae86` (rare) | the Journey's science scenes only |

- **Type:**
  - Display is **Cormorant Garamond** (300/400, italic for the one emotional word, gold).
  - UI and body are **Jost** (400 body at 17px/1.72; 500 for small capitals labels at .26em tracking).
  - Hindi is **Tiro Devanagari Hindi**.
  - Display sizes run from clamp 44px to 112px; measure is 34 to 40em; ledes are Cormorant italic at 22 to 26px.
- **Motion:**
  - Everything eases on `cubic-bezier(.2,.7,.1,1)`.
  - Text rises 18px and un-blurs (8px to 0) as it enters.
  - Nothing bounces; nothing moves for its own sake.
  - `prefers-reduced-motion` gives still pictures and instant text.
- **Touch:**
  - Every target is at least 44px.
  - The booking dock on phones sits in the thumb zone.
  - Hold gestures always have a tap fallback ("Hold, don't tap" teaches it once).

## The 3D and interactive pieces (each built once, used everywhere)

1. **The sky.** The Journey's WebGL star engine: about 2,400 points that re-form into pictures. Every page uses it, with page-specific formations.
2. **JP in stars.** The real logo file is sampled into a star formation. On first arrival the stars gather into her monogram, hold one breath, then flow into the home sky.
3. **The gold mark.** The real JP file rendered as relief metal in WebGL. Its normals come from the logo's own alpha, it is lit by the lamp, and it tilts with pointer or phone. It is used in the menu, the footer and the closing scene.
4. **The flame.** The tapas fire shader, real-time. It is lit by holding, carried from page to page, and lives on the Book buttons once lit.
5. **The star diya.** A clay lamp drawn in starlight, floating over water that catches the flame.
6. **Burning words.** The fears ("Saturn is punishing you") are written in ash. Hold one and it burns away in ember to reveal what the planet actually teaches.
7. **The chart of light.** A North Indian chart in stars. Choosing a reading lights exactly the houses that reading covers: one house, one area, all twelve, or two charts side by side.
8. **3D books.** Real covers, extracted flat from her mockups, on real 3D book bodies (cover, spine, page block). Drag to turn; tap to open the blurb.
9. **Her portrait in lamplight.** Cut out from the park photograph and relit warm from below, set in the night with parallax depth.
10. **Tonight's tithi.** Computed live from the Sun and Moon. A quiet line in the footer shows a Jyotishi's site knows what night it is.

## The story, page by page

The visitor is the hero; she is the guide (StoryBrand). Every page ends in one clear next step.

### Home: "The lamp"
1. **Arrival** (first visit per session, about 2.4 s, tap to skip). Stars gather into JP, then flow into the sky.
2. **Hero, with the reframe that stops the scroll.** H1: *Your stars were never against you.* One line of who she is and what you leave with. Primary CTA plus a softer "ask a question first". The unlit star-diya sits beside it with "Light a lamp before we begin. Press and hold."
3. **The fear, burned.** "Maybe you were told…": the common fears, each burnable. Then: *Fear is not guidance.* Her stance: no bad planets, no stones to buy, no verdicts.
4. **Who is reading your chart.** Portrait in lamplight. Scientist to seeker, in four beats; numbers that prove it. Link: "Walk my whole journey" goes to /journey/.
5. **What a reading gives you.** Specific outcomes: when to act, when to wait, when to let go; what this season is for; the pattern you keep repeating. The chart of light: choose your question and see how much light it needs, with the price.
6. **Three steps.** Write to me, meet unhurried online, leave with clarity (and notes). Then the objections, answered.
7. **Her books, in 3D.** Authority and warmth ("written in the long nights after the fire").
8. **Bring your lamp.** The lit flame descends onto the road of lamps under the hills. Final CTA: Book on WhatsApp, with the message already written.

### Journey (/journey/): "My Journey"
The existing 12-scene constellation film is kept: it is the strongest thing we have. It gets the shared header, fonts and booking dock, and ends on an invitation to book.

### Readings (/readings/): "How much light do you need?"
- **Opening:** a finder for "What is on your mind?" Choose a topic (career, love and marriage, family, health and energy, purpose, a decision, grief). The chart lights the relevant houses, a one-line reflection appears, then the recommended reading.
- **The four readings in depth.** For each: what you receive, who it's for, duration, price and a Book button.
- **The rest:** meditation and workshops; how it works; what to prepare; policies; the full FAQ.

### Book (/book/): "Light a lamp for your question"
- **A booking composer:** pick a reading, then give your name, birth date, time and place, and your question. Send on WhatsApp (pre-written), or by email.
- **The close of the ritual:** sending flares the lamp.
- **Fallbacks:** contact details and response expectations. `/contact/` redirects here.

### Books (/books/): "Lamps for the road"
The 3D books, large. Each opens with its line, blurb, language and buy links (with the confirm card).

### Reflections (/reflections/ and /reflections/<slug>/)
Her essays, hosted here in a long-form night reading layout. Each ends with a gentle bridge: "If this spoke to you, a reading can take it further."

## Copy rules (how every line is written)

- **Speak to one person, about their life.** "You" before "I". Her voice is first person, warm and exact. A scientist's precision; a guide's tenderness.
- **Lead with the reframe** (pattern interrupt), then empathy, authority, the plan, the action and the stakes.
- **Contrast, not attack.** Name the fear-based way ("verdicts, stones, rituals for sale") and show hers.
- **Be specific.** Durations, prices, what you receive, what happens next, how fast she replies.
- **Reverse the risk.** Confidential. Unhurried. Nothing to buy afterwards. Reschedule terms stated plainly.
- **Use micro-commitments:** light the lamp, pick a topic, see the reading, send a pre-written message.
- **Write CTAs in first person:** "Book my reading", "Ask my question first".
- **Proof is real or absent.** Testimonials only verbatim from her site. No invented numbers, scarcity or urgency.
- **Hindi appears where it carries feeling:** a line, a word, a book title. It never replaces clarity.

## Quality bar (tested before anyone sees it)

- **Viewports:** 390 x 844 (phone) first, then 768, 1280 and 1600. No overflow, no overlaps, no text over busy stars without a scrim.
- **Speed:**
  - First paint under 1.5 s on a fast connection.
  - The sky starts after the text is readable.
  - Images are local, resized and in WebP.
- **Interactions:** every hold, tap, drag and the keyboard path work; console clean.
- **Every page is judged by screenshot**, side by side, as one site: does it feel like the same night?
