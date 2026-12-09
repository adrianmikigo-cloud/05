/* ==========================================================================
   STORY STUDIO — DOCX writer
   Builds a valid WordprocessingML .docx (ZIP) from scratch: no dependencies.
   Supports headings, body paragraphs, bold/italic runs, screenplay-style
   indentation, page breaks and simple tables (for shot / asset lists).
   ========================================================================== */

/* ---------------------------- CRC32 + ZIP -------------------------------- */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const enc = new TextEncoder();

/** Minimal ZIP (store method 0, no compression) — valid & dependency-free. */
export function zipStore(files) {
  // files: [{name, data: Uint8Array|string}]
  const entries = files.map((f) => {
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const nameBytes = enc.encode(f.name);
    return { nameBytes, data, crc: crc32(data) };
  });
  let size = 0;
  for (const e of entries) size += 30 + e.nameBytes.length + e.data.length + 46 + e.nameBytes.length;
  const out = new Uint8Array(size + 22);
  const view = new DataView(out.buffer);
  let off = 0;
  const dosTime = 0;
  const dosDate = (0 << 9) | (1 << 5) | 1; // 1980-01-01
  const central = [];

  for (const e of entries) {
    const localStart = off;
    view.setUint32(off, 0x04034b50, true);
    view.setUint16(off + 4, 20, true); // version needed
    view.setUint16(off + 6, 0x0800, true); // UTF-8 flag
    view.setUint16(off + 8, 0, true); // store
    view.setUint16(off + 10, dosTime, true);
    view.setUint16(off + 12, dosDate, true);
    view.setUint32(off + 14, e.crc, true);
    view.setUint32(off + 18, e.data.length, true);
    view.setUint32(off + 22, e.data.length, true);
    view.setUint16(off + 26, e.nameBytes.length, true);
    view.setUint16(off + 28, 0, true);
    off += 30;
    out.set(e.nameBytes, off);
    off += e.nameBytes.length;
    out.set(e.data, off);
    off += e.data.length;
    central.push({ ...e, localStart });
  }
  const centralStart = off;
  for (const e of central) {
    view.setUint32(off, 0x02014b50, true);
    view.setUint16(off + 4, 20, true);
    view.setUint16(off + 6, 20, true);
    view.setUint16(off + 8, 0x0800, true);
    view.setUint16(off + 10, 0, true);
    view.setUint16(off + 12, dosTime, true);
    view.setUint16(off + 14, dosDate, true);
    view.setUint32(off + 16, e.crc, true);
    view.setUint32(off + 20, e.data.length, true);
    view.setUint32(off + 24, e.data.length, true);
    view.setUint16(off + 28, e.nameBytes.length, true);
    view.setUint16(off + 30, 0, true);
    view.setUint16(off + 32, 0, true);
    view.setUint16(off + 34, 0, true);
    view.setUint16(off + 36, 0, true);
    view.setUint32(off + 38, 0, true);
    view.setUint32(off + 42, e.localStart, true);
    off += 46;
    out.set(e.nameBytes, off);
    off += e.nameBytes.length;
  }
  view.setUint32(off, 0x06054b50, true);
  view.setUint16(off + 4, 0, true);
  view.setUint16(off + 6, 0, true);
  view.setUint16(off + 8, entries.length, true);
  view.setUint16(off + 10, entries.length, true);
  view.setUint32(off + 12, off - centralStart, true);
  view.setUint32(off + 16, centralStart, true);
  view.setUint16(off + 20, 0, true);
  return out;
}

/* ------------------------------ XML helpers ------------------------------- */
const escXml = (s) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** A run with basic markdown-ish inline styling: **bold**, *italic*, _underline_ */
function runs(text, baseProps = '') {
  const parts = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g;
  let last = 0;
  let m;
  const src = String(text ?? '');
  while ((m = re.exec(src))) {
    if (m.index > last) parts.push({ text: src.slice(last, m.index), props: baseProps });
    const token = m[0];
    if (token.startsWith('**')) parts.push({ text: token.slice(2, -2), props: `${baseProps}<w:b/>` });
    else if (token.startsWith('_')) parts.push({ text: token.slice(1, -1), props: `${baseProps}<w:u w:val="single"/>` });
    else parts.push({ text: token.slice(1, -1), props: `${baseProps}<w:i/>` });
    last = m.index + token.length;
  }
  if (last < src.length) parts.push({ text: src.slice(last), props: baseProps });
  return parts
    .filter((p) => p.text !== '')
    .map(
      (p) =>
        `<w:r><w:rPr>${p.props}</w:rPr><w:t xml:space="preserve">${escXml(p.text)}</w:t></w:r>`
    )
    .join('');
}

let paraId = 0;
function para(text, { style = '', align = '', ind = null, spacing = null, runsXml = null, bold = false, size = null, caps = false, color = null, pageBreakBefore = false, keepNext = false } = {}) {
  const pPr = [`<w:pStyle w:val="${style || 'Normal'}"/>`];
  if (align) pPr.push(`<w:jc w:val="${align}"/>`);
  if (ind) pPr.push(`<w:ind ${ind}/>`);
  if (spacing) pPr.push(`<w:spacing ${spacing}/>`);
  if (pageBreakBefore) pPr.push('<w:pageBreakBefore/>');
  if (keepNext) pPr.push('<w:keepNext/>');
  const rPr = [];
  if (bold) rPr.push('<w:b/>');
  if (caps) rPr.push('<w:caps/>');
  if (size) rPr.push(`<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`);
  if (color) rPr.push(`<w:color w:val="${color}"/>`);
  const content = runsXml != null ? runsXml : runs(text, rPr.join(''));
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${content}</w:p>`;
}

/* ------------------------------ styles.xml ------------------------------- */
function stylesXml() {
  const paraStyle = (id, name, { basedOn = 'Normal', size = 22, bold = false, align = '', before = 0, after = 120, ind = '', caps = false, font = null, italic = false, color = null } = {}) => `
    <w:style w:type="paragraph" w:styleId="${id}">
      <w:name w:val="${name}"/>
      <w:basedOn w:val="${basedOn}"/>
      <w:qFormat/>
      <w:pPr>
        <w:spacing w:before="${before}" w:after="${after}" w:line="276" w:lineRule="auto"/>
        ${align ? `<w:jc w:val="${align}"/>` : ''}
        ${ind ? `<w:ind ${ind}/>` : ''}
      </w:pPr>
      <w:rPr>
        <w:rFonts w:ascii="${font || 'Aptos'}" w:hAnsi="${font || 'Aptos'}" w:cs="${font || 'Aptos'}"/>
        <w:sz w:val="${size}"/><w:szCs w:val="${size}"/>
        ${bold ? '<w:b/>' : ''}${italic ? '<w:i/>' : ''}${caps ? '<w:caps/>' : ''}
        ${color ? `<w:color w:val="${color}"/>` : ''}
      </w:rPr>
    </w:style>`;

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr>
      <w:rFonts w:ascii="Aptos" w:hAnsi="Aptos" w:eastAsia="Aptos" w:cs="Aptos"/>
      <w:sz w:val="22"/><w:szCs w:val="22"/>
      <w:lang w:val="pl-PL"/>
    </w:rPr></w:rPrDefault>
    <w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/><w:qFormat/>
    <w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr>
    <w:rPr><w:rFonts w:ascii="Aptos" w:hAnsi="Aptos"/><w:sz w:val="22"/></w:rPr>
  </w:style>
  ${paraStyle('Title', 'Title', { size: 48, bold: true, align: 'center', after: 120, font: 'Georgia' })}
  ${paraStyle('Subtitle', 'Subtitle', { size: 24, align: 'center', after: 240, italic: true })}
  ${paraStyle('Heading1', 'heading 1', { size: 34, bold: true, before: 320, after: 160, font: 'Georgia' })}
  ${paraStyle('Heading2', 'heading 2', { size: 26, bold: true, before: 240, after: 120 })}
  ${paraStyle('Act', 'Act', { size: 26, bold: true, align: 'center', caps: true, before: 360, after: 200 })}
  ${paraStyle('SceneHeading', 'Scene Heading', { size: 22, bold: true, caps: true, before: 240, after: 80, font: 'Courier New' })}
  ${paraStyle('Action', 'Action', { size: 22, after: 120, font: 'Courier New' })}
  ${paraStyle('Character', 'Character', { size: 22, bold: true, before: 120, after: 0, ind: 'w:left="2450"', font: 'Courier New' })}
  ${paraStyle('Parenthetical', 'Parenthetical', { size: 22, italic: true, after: 0, ind: 'w:left="2200"', font: 'Courier New' })}
  ${paraStyle('Dialogue', 'Dialogue', { size: 22, after: 120, ind: 'w:left="1500" w:right="800"', font: 'Courier New' })}
  ${paraStyle('Transition', 'Transition', { size: 22, bold: true, caps: true, align: 'right', before: 160, after: 80, font: 'Courier New' })}
  ${paraStyle('Note', 'Note', { size: 20, italic: true, ind: 'w:left="600"', color: '665544' })}
  ${paraStyle('Caption', 'Caption', { size: 18, italic: true, color: '666666', after: 200 })}
  ${paraStyle('TableCell', 'Table Cell', { size: 18, after: 0 })}
  <w:style w:type="table" w:styleId="GridTable">
    <w:name w:val="Grid Table"/>
    <w:tblPr>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:color="BBBBBB"/>
        <w:left w:val="single" w:sz="4" w:color="BBBBBB"/>
        <w:bottom w:val="single" w:sz="4" w:color="BBBBBB"/>
        <w:right w:val="single" w:sz="4" w:color="BBBBBB"/>
        <w:insideH w:val="single" w:sz="4" w:color="BBBBBB"/>
        <w:insideV w:val="single" w:sz="4" w:color="BBBBBB"/>
      </w:tblBorders>
    </w:tblPr>
  </w:style>
  <w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/></w:style>
</w:styles>`;
}

/* ------------------------------ document.xml ----------------------------- */
/**
 * blocks: [{type:'title'|'subtitle'|'heading1'|'heading2'|'act'|'scene'|'action'
 *           |'character'|'parenthetical'|'dialogue'|'transition'|'note'|'caption'
 *           |'pagebreak'|'table'|'list', text, rows?}]
 */
export function buildDocumentXml(blocks, { title = '', footer = '' } = {}) {
  const body = blocks
    .map((b) => {
      switch (b.type) {
        case 'title': return para(b.text, { style: 'Title' });
        case 'subtitle': return para(b.text, { style: 'Subtitle' });
        case 'heading1': return para(b.text, { style: 'Heading1' });
        case 'heading2': return para(b.text, { style: 'Heading2' });
        case 'act': return para(b.text, { style: 'Act' });
        case 'scene': return para(b.text, { style: 'SceneHeading' });
        case 'action': return para(b.text, { style: 'Action' });
        case 'character': return para(b.text, { style: 'Character' });
        case 'parenthetical': return para(b.text, { style: 'Parenthetical' });
        case 'dialogue': return para(b.text, { style: 'Dialogue' });
        case 'transition': return para(b.text, { style: 'Transition' });
        case 'note': return para(`[NOTATKA] ${b.text}`, { style: 'Note' });
        case 'caption': return para(b.text, { style: 'Caption' });
        case 'pagebreak': return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
        case 'list':
          return (b.items || []).map((it) => para(`• ${it}`, { style: 'Action', ind: 'w:left="500"' })).join('');
        case 'table': {
          if (!b.rows || !b.rows.length) return '';
          const widths = b.widths || b.rows[0].map(() => 2400);
          const grid = widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
          const rows = b.rows
            .map((row, ri) => {
              const cells = row
                .map(
                  (cell, ci) =>
                    `<w:tc><w:tcPr><w:tcW w:w="${widths[ci] || 2400}" w:type="dxa"/></w:tcPr>${para(String(cell), {
                      style: 'TableCell',
                      bold: ri === 0,
                    })}</w:tc>`
                )
                .join('');
              return `<w:tr>${ri === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${cells}</w:tr>`;
            })
            .join('');
          return `<w:tbl><w:tblPr><w:tblStyle w:val="GridTable"/><w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows}</w:tbl><w:p/>`;
        }
        default:
          return para(b.text || '');
      }
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${title && blocks[0]?.type !== 'title' ? para(title, { style: 'Title' }) : ''}
    ${body}
    <w:sectPr>
      <w:footerReference w:type="default" r:id="rIdFooter"/>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

function footerXml(text) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p><w:pPr><w:jc w:val="center"/></w:pPr>
  <w:r><w:rPr><w:sz w:val="16"/><w:color w:val="888888"/></w:rPr><w:t xml:space="preserve">${escXml(text)} · strona </w:t></w:r>
  <w:r><w:rPr><w:sz w:val="16"/><w:color w:val="888888"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r>
  <w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
  <w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>
  </w:p>
</w:ftr>`;
}

/* -------------------------------- package -------------------------------- */
export function makeDocx(blocks, { title = 'STORY STUDIO', footer = 'STORY STUDIO', coreTitle = '' } = {}) {
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const files = [
    {
      name: '[Content_Types].xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`,
    },
    {
      name: '_rels/.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`,
    },
    {
      name: 'word/_rels/document.xml.rels',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`,
    },
    { name: 'word/document.xml', data: buildDocumentXml(blocks, { title }) },
    { name: 'word/styles.xml', data: stylesXml() },
    { name: 'word/footer1.xml', data: footerXml(footer) },
    {
      name: 'docProps/core.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escXml(coreTitle || title)}</dc:title>
  <dc:creator>STORY STUDIO</dc:creator>
  <cp:lastModifiedBy>STORY STUDIO</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified>
</cp:coreProperties>`,
    },
    {
      name: 'docProps/app.xml',
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>STORY STUDIO</Application>
</Properties>`,
    },
  ];
  return zipStore(files);
}
