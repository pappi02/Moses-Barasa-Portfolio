# Moses Barasa — Portfolio

Single-page editorial portfolio for Moses Barasa, a Nairobi-based model and athlete.
Live: https://moses-barasa.vercel.app

Static HTML, CSS and vanilla JS. No build step.

**Vercel's Root Directory is set to `moses-barasa/`.** The site lives there; don't add a second copy at the repo root.

## Structure

```
moses-barasa/
  index.html
  vercel.json          security and cache headers
  css/style.css        design system and layout
  css/sign-off.css     developer sign-off in the footer
  js/main.js           nav, scroll progress, active section, reveal, lightbox
  fonts/               Cormorant Garamond 400/500, Manrope 400/500/700 (Latin subset, WOFF2)
  images/photos/       each photo as <name>-320/640/1200.{avif,webp} and <name>.jpg fallback
  images/og.jpg        1200x630 social preview
```

## Design system

All colours, radii, shadows and easing live as custom properties at the top of
`css/style.css`:

- `--bg`, `--surface`, `--ink`, `--muted`, `--line` for the light paper base.
- `--accent` (tangerine), `--accent-blue`, `--accent-violet`, `--accent-amber`.
- `--grad` and `--grad-cool` for the bright gradients used on buttons and panels.
- `--radius*`, `--shadow*`, `--ease`.

Change a token once and the whole page follows.

## Interaction

- Header turns into a blurred bar after scroll; a gradient bar shows reading progress.
- The nav highlights the section in view.
- A fixed dock on small screens offers booking, WhatsApp and call.
- Sections fade up on scroll, with a short stagger.
- Every gallery image opens a lightbox with keyboard, swipe and focus trap support.
- All motion respects `prefers-reduced-motion`.

## Security

- A Content-Security-Policy meta tag allows only same-origin assets. The two inline
  scripts (the `js` class flag and the Person JSON-LD) are allowed by SHA-256 hash.
  **If you edit either inline script, recompute its hash.**
- `vercel.json` sends HSTS, `nosniff`, `DENY` framing, a strict referrer policy and a
  restrictive permissions policy.
- All external links use `rel="noopener noreferrer"`. The site has one form (mailto-based, no backend)
  and no cookies. The only script is Vercel's first-party Web Analytics (see below).

## Adding or replacing a photo

1. Export the photo at its full size.
2. Produce `<name>-320/640/1200.{avif,webp}` and `<name>.jpg` (max 1200px wide) in
   `moses-barasa/images/photos/`. A small script can resize the original JPG and write
   both formats (AVIF quality ~55, WebP quality ~80).
3. Add an `<avif>` source before the `<webp>` source in the `<picture>`, listing the
   320/640/1200 widths, and set `width`/`height` on the `<img>` to the largest file's
   real size. Write alt text that describes the actual photo.
3. Add a `<figure class="gallery-item reveal" data-caption="…">` with a `<picture>` in `moses-barasa/index.html`, matching the existing blocks. Set `width`/`height` on the `<img>` to the 1200 file's real size, and write alt text that describes the actual photo.

Every `.gallery-item` opens in the lightbox automatically.

## Newsletter

A "New work" signup uses Buttondown (`https://buttondown.email/mosesbarasa`).
Subscribers get one short email when a new shoot is published.

To make it live:

1. Create a free account at https://buttondown.email and choose the username `mosesbarasa`
   (or change the form action in `moses-barasa/index.html`).
2. Replace `mosesbarasa` in the form action and popup URL with your username.

No code beyond the form is needed; Buttondown handles the emails.

## Booking calendar

The "Book" buttons open a Cal.com page (`https://cal.com/moses-barasa`).

To make it live:

1. Create a free account at https://cal.com and choose the username `moses-barasa`
   (or change the URL in `moses-barasa/index.html` to your username).
2. Create at least one event type (for example "30 min shoot enquiry").
3. Replace every `https://cal.com/moses-barasa` in `moses-barasa/index.html` with your
   real link (hero, header, dock, contact section).

No code beyond the link is needed; the calendar runs on Cal.com.

## Analytics

Page views are tracked with Vercel Web Analytics (`/_vercel/insights/script.js`, first-party,
cookieless). Custom events are sent from `js/main.js` for: `book_click`, `view_work_click`,
`contact_email_click`, `contact_whatsapp_click`, `contact_call_click`, `lightbox_open`,
`form_start`, `form_submit`, `newsletter_subscribe`.

To see data, enable Web Analytics in the Vercel project dashboard. No code change needed.

## Local preview

```
cd moses-barasa && python3 -m http.server 8000
```

Then open http://127.0.0.1:8000.

© Moses Barasa. Site by David Baraka Nyongesa. All rights reserved — see LICENSE.
