/**
 * Brand mark: "gaic.now" is always lowercase and, on web pages and documents, shown in its
 * own highlight colour (dark ink chip; "gaic" sits in a mint frame with a spark, "ai" in mint), used for nothing else in the palette.
 */
export const BRAND = 'gaic.now';
export const BRAND_CSS = '.gbx{position:relative;display:inline-block;padding:.06em .2em .12em;margin-right:.1em;line-height:1}.gbx::before{content:"";position:absolute;inset:0;border:.085em solid var(--gf,#3dffc0);border-radius:.32em;-webkit-mask:radial-gradient(circle at 100% 0,transparent .4em,#000 .41em);mask:radial-gradient(circle at 100% 0,transparent .4em,#000 .41em);pointer-events:none}.gai{color:var(--gf,#3dffc0)}svg.gsp{position:absolute;right:-.28em;top:-.3em;width:.56em!important;height:.56em!important;min-width:0!important;border:0!important;border-radius:0!important;color:var(--gf,#3dffc0);overflow:visible}.gn .gbx{padding:0;margin:0}.gn .gbx::before,.gn svg.gsp{display:none!important}svg.aig{display:inline-block;height:1.16em!important;width:1.16em!important;min-width:0!important;border:0!important;border-radius:0!important;cursor:inherit!important;vertical-align:-.24em;color:#3dffc0;margin:0 -.1em 0 .02em;overflow:visible}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.gn{display:inline-block!important;gap:0!important;font-weight:800;color:#fff;background:#04261b;border-radius:.34em;padding:0 .28em;line-height:1.3;white-space:nowrap;letter-spacing:-.005em}';
/** "gaic" framed like the Ai symbol (spark at the open corner, "ai" in mint), then ".now". */
export const INNER = '<span class="gbx">g<span class="gai">ai</span>c<svg class="gsp" viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true" focusable="false"><path d="M0 -1C0.09 -0.36 0.36 -0.09 1 0C0.36 0.09 0.09 0.36 0 1C-0.09 0.36 -0.36 0.09 -1 0C-0.36 -0.09 -0.09 -0.36 0 -1Z" fill="currentColor"/></svg></span>.now';
const RX = /gaic\.now(?![\w/-])/gi;

/** Wrap every brand mention in the body text of a generated HTML document. */
export function brandHtml(html) {
  const i = html.indexOf('<body');
  if (i < 0) return html;
  const head = html.slice(0, i).replace('</style>', `${BRAND_CSS}</style>`);
  const body = html.slice(i).replace(/>([^<]+)</g, (m, t) => `>${t.replace(RX, `<span class="gn">${INNER}</span>`)}<`);
  return head + body;
}
