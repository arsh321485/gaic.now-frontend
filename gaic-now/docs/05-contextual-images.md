# 05 · Contextual images (information as an image, input as a card)

## The principle

Anything gaic.now sends that **needs no input from the person** is delivered as a designed image:
scores, reports, briefings, assessments, alerts, digests, people lists, task lists. Slack Block Kit,
Teams Adaptive Cards and Google Chat cardsV2 each limit layout, colour and typography, so an image
lets every platform show the same branded, structured view.

Cards keep only what needs input: **buttons and forms**. A message therefore arrives as:

1. one image (all the information), with full alt text for screen readers and notifications, then
2. the button rows from the original card, as native buttons.

Forms are never turned into images. A short acknowledgement (one line, up to 140 characters, no
header, for example "✅ Evidence saved.") stays as plain text because an image would add nothing.

When a card has one button row per item (for example **My tasks**), the items are numbered in the
image and each button label carries the same number ("1 · Record evidence"), so people can match them.

## How it works

```
cards.js / commands.js   neutral response {text, blocks, visual?}
        │
core/visuals.js          imageFirst(res): blocks -> [ {type:'image', visual, alt}, ...action rows ]
        │                present(res, ctx): adds the image URL from the publisher
        ▼
visuals/service.js       register(visual) -> https://PUBLIC_URL/v/<id>.png  (sync, deterministic)
        │                PNG rendered in the background (or on first GET) with headless Chromium
        ▼
visuals/templates.js     visualMarkup(visual): the HTML/CSS layouts (pure, also used by the gallery)
        │
slack|teams|gchat/render.js   image block + buttons; text card if images are off or publishing fails
```

- `visual` is a small JSON spec. Purpose-built kinds: `report`, `assessment`, `iso`, `digest`,
  `alert`, `regions`, `briefing`, `policy`, `panel`. Everything else uses the generic `card` layout,
  built automatically from the card's header, sections, fields and facts.
- Builders live in `src/core/visuals.js` (`reportVisual`, `assessmentVisual`, …). To give a new card a
  purpose-built layout, attach `visual: someVisual(...)` to its response and add a layout function in
  `src/visuals/templates.js`.
- Platform blocks: Slack `{type:'image', image_url, alt_text}`, Teams `{type:'Image', url, altText,
  size:'Stretch'}`, Google Chat `{image:{imageUrl, altText}}`.
- Canvas: 1000 CSS px wide, rendered at 2x (2000 px PNG). Fonts (Outfit, Inter) are inlined from
  `@fontsource`, so no network access is needed while rendering.
- With no publisher (unit tests, `GAIC_IMAGES=off`) the renderers send the classic text cards, so
  everything still works without Chromium.

## Route and settings

| Item | Value |
| --- | --- |
| Route | `GET /v/:id.png`: 404 unknown, 410 expired, otherwise the PNG (`Cache-Control: immutable`) |
| Storage | `GAIC_DATA_DIR/visuals/<id>.json` and `.png` (move to object storage with the database) |
| `GAIC_IMAGES` | `off` sends text cards only (default on) |
| `GAIC_IMAGE_TTL_DAYS` | Image lifetime, default 30 |
| `GAIC_CHROMIUM_PATH` | Optional path to a Chromium binary if Playwright's bundled one is not used |

## Production notes

- **Chromium:** install `playwright-core` (listed as an optional dependency) and a Chromium build. In
  Docker, the simplest is the `mcr.microsoft.com/playwright` base image, or `npx playwright install
  --with-deps chromium`. Also install `fonts-noto-color-emoji` so emoji in titles render in colour.
- **Scale:** one browser is shared per process; rendering takes roughly 100–300 ms per image. For high
  volume, move rendering to a worker or queue and put the PNGs behind a CDN.
- **Privacy:** chat platforms fetch images from a public URL, so image URLs are unguessable (HMAC of
  the content, 32 characters), not listed anywhere, and expire. They contain the same information as
  the card did. For customers that need it, add signed short-lived URLs or upload the PNG to the
  platform instead (Slack `files.uploadV2`, Teams inline attachment); the renderer hook is the same.
- **Slack App Home** also accepts image blocks, so the role-aware home shows the same image.

## Where to see it

- `public/cards.html` (card gallery): every card in every region, image plus buttons.
- `public/prototype.html`: the clickable prototype shows the images the bot would send.
- `samples/images/*.png`: 12 rendered examples; `samples/cards/*-with-image.json`: the platform JSON.
