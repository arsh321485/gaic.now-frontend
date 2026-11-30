# Brand guidelines (short version)

## Name
- Always **gaic.now**, all lowercase, including at the start of a sentence. Tagline: **Get AI Compliant Now**.
- Never "GAIC", "GAIC.now", "Gaic" or the old name "AIGO / AI Governance Office".

## Logo
| File (`public/brand/`) | Use |
| --- | --- |
| `gaic-logo.svg` / `.png` | Main logo on light backgrounds: the word "gaic" inside a rounded frame (open at the top right where a spark sits, "ai" in the accent colour), then ".now", with the tagline |
| `gaic-logo-dark.svg` / `.png` | Same logo for dark backgrounds (mint accent) |
| `gaic-mark.svg` / `.png` | App icon and favicon: the framed "Ai" symbol on a cobalt tile. Also the bot avatar on every platform |
| `gaic-mark-mono.svg` | One-colour symbol (for example the Teams outline icon) |

Platform icon sizes are ready in `manifests/icons/` (Teams color 192 px and outline 32 px, Slack 512 px,
Google Chat avatar 256 px, Marketplace 128 px). Regenerate the SVGs with `node scripts/brand-assets.js`.

Do not show the framed symbol and the word "ai" side by side ("double AI"). The symbol replaces "ai"
in the icon; the frame goes round "gaic" in the wordmark.

## Colours
| Name | Hex | Use |
| --- | --- | --- |
| Cobalt | `#2140ff` | Primary brand colour, header, app tile |
| Ink | `#0d1433` | Text |
| Mint | `#3dffc0` | Reserved for the brand mark: the "ai" accent and the frame on dark backgrounds |
| Mint ink | `#04261b` | Background of the inline brand chip |
| Sun | `#ffc531` | Calls to action (for example the Sign up button) |

## The inline highlight
Wherever "gaic.now" appears in running text on the website or in generated documents, it is shown
as a dark chip (`#04261b`) with white "g", "c.now" and a mint "ai". No frame or spark inline: those are
only for the logo. The website does this automatically (a small script wraps every mention), and generated
HTML documents use `brandHtml()` from `src/core/brand.js`. Chat cards in Slack, Teams and Google Chat
cannot be styled, so there it is plain text, but the contextual images (doc 05) carry the chip, the
logo and the brand colours, so read-only messages are fully on brand.

## Third-party logos
`src/web/platform-logos.js` holds the Slack, Microsoft Teams, Google Workspace and Google Chat logos
(from the CC0 `@iconify-json/logos` and `simple-icons` packages). They are trademarks of their owners.
Use them only to say gaic.now works with those products, never altered or recoloured, with clear space,
and only after checking each vendor's current brand rules for partners and Marketplace apps.
