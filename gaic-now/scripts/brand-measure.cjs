// Measures Outfit ExtraBold advances for the wordmark (needs network for Google Fonts).
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@800&display=swap" rel="stylesheet"><canvas id=c></canvas><span style="font:800 58px Outfit">x</span>');
  await p.waitForTimeout(1500);
  console.log(await p.evaluate(async () => { await document.fonts.ready; const x = document.getElementById('c').getContext('2d'); x.font = '800 58px Outfit'; return Object.fromEntries(['g', 'ai', 'c', '.now', 'gaic'].map((t) => [t, x.measureText(t).width.toFixed(1)])); }));
  await b.close(); })();
