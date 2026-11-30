/**
 * Minimal, dependency-free Word (.docx) writer for gaic.now documents.
 *
 * Takes the structured policy from policy.js (sections with blocks: p, h, ul, ol, table, diagram)
 * and returns the bytes of a .docx file (Office Open XML in a store-only ZIP). Pure JavaScript, so
 * it runs on the server and in the browser prototype alike.
 */

const enc = new TextEncoder();
const x = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ───────────── ZIP (store only) ───────────── */

const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes) { let c = 0xffffffff; for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

function zip(files) {
  const parts = []; const central = []; let offset = 0;
  const u16 = (v) => [v & 0xff, (v >>> 8) & 0xff];
  const u32 = (v) => [v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff];
  for (const [name, content] of files) {
    const nameB = enc.encode(name); const data = typeof content === 'string' ? enc.encode(content) : content; const crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0)];
    parts.push(Uint8Array.from(head), nameB, data);
    central.push(Uint8Array.from([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nameB.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), nameB);
    offset += head.length + nameB.length + data.length;
  }
  const cdSize = central.reduce((a, b) => a + b.length, 0);
  const end = Uint8Array.from([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]);
  const all = [...parts, ...central, end]; const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}

/* ───────────── WordprocessingML ───────────── */

const INK = '0D1433'; const COBALT = '2140FF'; const MUTE = '4B557A';

/** Runs for one line of text: **bold** and the gaic.now brand chip. */
function runs(text, { bold = false, color, size, italic = false } = {}) {
  const out = [];
  const rpr = (b, extra = '') => `<w:rPr>${b ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}${color ? `<w:color w:val="${color}"/>` : ''}${size ? `<w:sz w:val="${size}"/>` : ''}${extra}</w:rPr>`;
  const plain = (t, b) => { if (t) out.push(`<w:r>${rpr(b)}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`); };
  const brand = () => {
    const sh = '<w:shd w:val="clear" w:color="auto" w:fill="04261B"/>';
    out.push(`<w:r>${rpr(true, `<w:color w:val="FFFFFF"/>${sh}`)}<w:t xml:space="preserve"> g</w:t></w:r>`, `<w:r>${rpr(true, `<w:color w:val="3DFFC0"/>${sh}`)}<w:t>ai</w:t></w:r>`, `<w:r>${rpr(true, `<w:color w:val="FFFFFF"/>${sh}`)}<w:t xml:space="preserve">c.now </w:t></w:r>`);
  };
  String(text ?? '').split(/\*\*(.+?)\*\*/).forEach((seg, i) => {
    const b = bold || i % 2 === 1;
    seg.split(/(gaic\.now)/i).forEach((t) => (/^gaic\.now$/i.test(t) ? brand() : plain(t, b)));
  });
  return out.join('');
}

const para = (text, { style, bold, color, size, align, num, spacing, shade, ind, keep, italic } = {}) =>
  `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${keep ? '<w:keepNext/>' : ''}${num ? `<w:numPr><w:ilvl w:val="${num.lvl || 0}"/><w:numId w:val="${num.id}"/></w:numPr>` : ''}${shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>` : ''}${spacing ? `<w:spacing ${spacing}/>` : ''}${ind ? `<w:ind ${ind}/>` : ''}${align ? `<w:jc w:val="${align}"/>` : ''}</w:pPr>${runs(text, { bold, color, size, italic })}</w:p>`;

function table(head, rows) {
  // Column widths follow the amount of text in each column, so short columns (tier, field) stay narrow.
  const TOTAL = 9638;
  const weight = head.map((h, c) => Math.max(13, Math.min(60, [h, ...rows.map((r) => r[c])].reduce((m, t) => Math.max(m, Math.sqrt(String(t ?? '').length) * 4), 0))));
  const sum = weight.reduce((a, b) => a + b, 0);
  const widths = weight.map((v) => Math.round((v / sum) * TOTAL));
  let col = 0;
  const cell = (t, hdr, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[col++ % widths.length]}" w:type="dxa"/>${hdr ? `<w:shd w:val="clear" w:color="auto" w:fill="${INK}"/>` : i % 2 ? '<w:shd w:val="clear" w:color="auto" w:fill="F7F8FE"/>' : ''}</w:tcPr>${String(t ?? '').split('\n').map((l) => para(l, { bold: hdr, color: hdr ? 'FFFFFF' : undefined, size: 18, spacing: 'w:before="40" w:after="40"' })).join('')}</w:tc>`;
  const border = (s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="E3E7F6"/>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(border).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((v) => `<w:gridCol w:w="${v}"/>`).join('')}</w:tblGrid>
<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${head.map((h) => cell(h, true, 0)).join('')}</w:tr>${rows.map((r, i) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((c) => cell(c, false, i)).join('')}</w:tr>`).join('')}</w:tbl>${para('', { spacing: 'w:after="60"' })}`;
}

/** Build the .docx bytes for a policy document (policyDocument()). */
export function policyDocx(d) {
  const nums = []; // one numbering instance per ordered list so each restarts at 1
  const body = [];
  body.push(para(`Policy ${d.policyId} · Draft for approval by the ${d.governingBody}`, { color: COBALT, bold: true, size: 18 }));
  body.push(para('AI Governance Policy', { style: 'Title' }));
  body.push(para(d.org, { bold: true, size: 30 }));
  body.push(para(`Covers ${d.regionNames.join(', ')} · aligned to ISO/IEC 42001 · prepared with gaic.now on ${d.date}`, { color: MUTE, size: 18, spacing: 'w:after="240"' }));
  const all = [...d.sections.map((s, i) => ({ ...s, label: `${i + 1}. ${s.title}` })), ...d.annexes.map((a) => ({ ...a, label: a.title }))];
  body.push(para('Contents', { style: 'Heading1' }));
  for (const s of all) body.push(para(s.label, { spacing: 'w:after="20"' }));
  for (const s of all) {
    body.push(para(s.label, { style: 'Heading1' }));
    body.push(para(`ISO/IEC 42001: ${s.iso}`, { color: COBALT, size: 16, italic: true, spacing: 'w:after="120"' }));
    for (const b of s.blocks) {
      if (b.p) body.push(para(b.p));
      else if (b.h) body.push(para(b.h, { style: 'Heading2' }));
      else if (b.ul) b.ul.forEach((t) => body.push(para(t, { num: { id: 1 } })));
      else if (b.ol) {
        const id = 10 + nums.length; nums.push(id);
        b.ol.forEach((it) => { body.push(para(`**${it.lead}** ${it.text}`, { num: { id } })); (it.ul || []).forEach((t) => body.push(para(t, { num: { id: 1, lvl: 1 } }))); });
      } else if (b.table) { body.push(table(b.table.head, b.table.rows)); if (b.table.note) body.push(para(b.table.note, { color: MUTE, size: 18 })); }
      else if (b.diagram === 'governance') {
        const fills = [INK, '1A2A99', COBALT, '4D66FF', '7F93FF', 'B8C4FF'];
        const n = b.levels.length;
        b.levels.forEach((l, i) => {
          const side = Math.round(((n - 1 - i) / Math.max(1, n - 1)) * 2400);
          body.push(para(`${i + 1}  ${l}`, { align: 'center', bold: true, color: i < 4 ? 'FFFFFF' : INK, shade: fills[i] || 'B8C4FF', ind: `w:left="${side}" w:right="${side}"`, spacing: 'w:before="20" w:after="20"', keep: i < n - 1 }));
        });
        body.push(para(`AI governance structure · ${n} levels`, { align: 'center', color: MUTE, size: 16, spacing: 'w:before="80" w:after="160"' }));
      }
    }
  }
  body.push(para(`A draft prepared with gaic.now from the details ${d.org} gave. Adapt it to your organisation and have it reviewed by your legal team before approval. gaic.now is not legal advice.`, { color: MUTE, size: 16, spacing: 'w:before="360"' }));

  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body.join('')}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="${INK}"/><w:sz w:val="21"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr><w:rPr><w:b/><w:color w:val="${COBALT}"/><w:sz w:val="56"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="40"/><w:pBdr><w:top w:val="single" w:sz="8" w:space="6" w:color="E3E7F6"/></w:pBdr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="${MUTE}"/><w:sz w:val="16"/></w:rPr></w:style></w:styles>`;
  const lvl = (i, fmt, text) => `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="${fmt}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${360 + i * 360}" w:hanging="300"/></w:pPr></w:lvl>`;
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${W}><w:abstractNum w:abstractNumId="0">${lvl(0, 'bullet', '•')}${lvl(1, 'bullet', '◦')}</w:abstractNum><w:abstractNum w:abstractNumId="1">${lvl(0, 'decimal', '%1.')}${lvl(1, 'bullet', '◦')}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>${nums.map((id) => `<w:num w:numId="${id}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`).join('')}</w:numbering>`;
  const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W}>${para(`${d.org} · AI Governance Policy ${d.policyId} · prepared with gaic.now · Get AI Compliant Now · Not legal advice`, { style: 'Footer', align: 'center' })}</w:ftr>`;
  const rel = (id, type, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`;
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rel('rId1', 'officeDocument', 'word/document.xml')}<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`],
    ['docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>AI Governance Policy · ${x(d.org)}</dc:title><dc:creator>gaic.now</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${d.date}T00:00:00Z</dcterms:created></cp:coreProperties>`],
    ['word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rel('rId1', 'styles', 'styles.xml')}${rel('rId2', 'numbering', 'numbering.xml')}${rel('rId3', 'footer', 'footer1.xml')}</Relationships>`],
    ['word/document.xml', document], ['word/styles.xml', styles], ['word/numbering.xml', numbering], ['word/footer1.xml', footer],
  ]);
}
