/* ==========================================================================
   STORY STUDIO — PDF writer (no dependencies)
   Produces a PDF 1.4 with an embedded, subsetted, renumbered TrueType font
   (CIDFontType2 / Identity-H — CID = GID). Composite glyphs (accents such as
   ą ę ć ł ń ó ś ź ż) are kept working by remapping their component indices and
   pulling the components into the subset. Polish text therefore renders
   correctly in every PDF viewer.
   ========================================================================== */

const FONT_FILES = {
  serif: 'DejaVuSerif.ttf',
  serifBold: 'DejaVuSerif-Bold.ttf',
  mono: 'DejaVuSansMono.ttf',
  monoBold: 'DejaVuSansMono-Bold.ttf',
};
const FONT_URL = (f) => new URL(`https://adrianmikigo-cloud.github.io/04/assets/fonts/${f}`, import.meta.url).href;

/* ============================== TTF parsing ============================== */
export function parseTTF(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const numTables = dv.getUint16(4);
  const tables = {};
  for (let i = 0; i < numTables; i++) {
    const off = 12 + i * 16;
    const tag = String.fromCharCode(buf[off], buf[off + 1], buf[off + 2], buf[off + 3]);
    tables[tag] = { offset: dv.getUint32(off + 8), length: dv.getUint32(off + 12) };
  }
  const headOff = tables.head.offset;
  const unitsPerEm = dv.getUint16(headOff + 18);
  const indexToLoc = dv.getInt16(headOff + 50);
  const numHMetrics = dv.getUint16(tables.hhea.offset + 34);
  const hmtxOff = tables.hmtx.offset;

  // cmap: prefer format 12, fall back to format 4
  const cmapOff = tables.cmap.offset;
  const nCmap = dv.getUint16(cmapOff + 2);
  let f4 = null;
  let f12 = null;
  for (let i = 0; i < nCmap; i++) {
    const rec = cmapOff + 4 + i * 8;
    const platform = dv.getUint16(rec);
    const encoding = dv.getUint16(rec + 2);
    const sub = cmapOff + dv.getUint32(rec + 4);
    const format = dv.getUint16(sub);
    if (format === 12 && platform === 3 && encoding === 10) f12 = sub;
    if (format === 4 && (platform === 3 && encoding === 1)) f4 = sub;
  }
  if (!f4 && !f12) throw new Error('Font nie ma cmap format 4/12');

  function lookup(cp) {
    if (f12) {
      const nGroups = dv.getUint32(f12 + 12);
      let lo = 0;
      let hi = nGroups - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const g = f12 + 16 + mid * 12;
        const start = dv.getUint32(g);
        const end = dv.getUint32(g + 4);
        if (cp < start) hi = mid - 1;
        else if (cp > end) lo = mid + 1;
        else return dv.getUint32(g + 8) + (cp - start);
      }
    }
    if (f4 && cp <= 0xffff) {
      const segX2 = dv.getUint16(f4 + 6);
      const segCount = segX2 / 2;
      const endOff = f4 + 14;
      const startOff = endOff + segX2 + 2;
      const deltaOff = startOff + segX2;
      const rangeOff = deltaOff + segX2;
      for (let s = 0; s < segCount; s++) {
        const end = dv.getUint16(endOff + s * 2);
        if (cp > end) continue;
        const start = dv.getUint16(startOff + s * 2);
        if (cp < start) return 0;
        const delta = dv.getInt16(deltaOff + s * 2);
        const ro = dv.getUint16(rangeOff + s * 2);
        if (ro === 0) return (cp + delta) & 0xffff;
        const addr = rangeOff + s * 2 + ro + (cp - start) * 2;
        const g = dv.getUint16(addr);
        return g === 0 ? 0 : (g + delta) & 0xffff;
      }
    }
    return 0;
  }

  function hMetric(gid) {
    const idx = gid < numHMetrics ? gid : numHMetrics - 1;
    return {
      advance: dv.getUint16(hmtxOff + idx * 4),
      lsb: dv.getInt16(hmtxOff + idx * 4 + 2),
    };
  }

  const locaOff = tables.loca.offset;
  function glyphRange(gid) {
    let start;
    let end;
    if (indexToLoc === 0) {
      start = dv.getUint16(locaOff + gid * 2) * 2;
      end = dv.getUint16(locaOff + gid * 2 + 2) * 2;
    } else {
      start = dv.getUint32(locaOff + gid * 4);
      end = dv.getUint32(locaOff + gid * 4 + 4);
    }
    return { start, end };
  }

  const numGlyphs = dv.getUint16(tables.maxp.offset + 4);
  const metricCache = new Map();
  function metricsFor(cp) {
    if (metricCache.has(cp)) return metricCache.get(cp);
    const gid = lookup(cp);
    const out = { gid, advance: hMetric(gid).advance / unitsPerEm };
    metricCache.set(cp, out);
    return out;
  }

  return {
    buf,
    tables,
    unitsPerEm,
    numGlyphs,
    lookup,
    hMetric,
    glyphRange,
    metricsFor,
    ascent: dv.getInt16(tables.hhea.offset + 4) / unitsPerEm,
    descent: dv.getInt16(tables.hhea.offset + 6) / unitsPerEm,
    capHeight: (tables['OS/2'] ? dv.getInt16(tables['OS/2'].offset + 88) : 1434) / unitsPerEm,
    bbox: [dv.getInt16(headOff + 36), dv.getInt16(headOff + 38), dv.getInt16(headOff + 40), dv.getInt16(headOff + 42)],
  };
}

export async function loadTTF(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Nie można wczytać fontu: ${url}`);
  return parseTTF(new Uint8Array(await res.arrayBuffer()));
}

/* ============================ font subsetting ============================ */
const NEWLINE = 10;

/**
 * Build a subset font whose glyph IDs are renumbered 0..n-1 (CID = GID).
 * Returns { tables, cidOf: Map<origGid, cid>, cidToCp: Map<cid, cp>, n }
 */
export function subsetFont(ttf, usedCodepoints) {
  const dv = new DataView(ttf.buf.buffer, ttf.buf.byteOffset, ttf.buf.byteLength);
  const glyfOff = ttf.tables.glyf.offset;

  const cpByGid = new Map();
  const gids = new Set([0]);
  for (const cp of usedCodepoints) {
    const gid = ttf.lookup(cp);
    if (!gid) continue;
    gids.add(gid);
    if (!cpByGid.has(gid)) cpByGid.set(gid, cp);
  }

  // close over composite components
  const queue = Array.from(gids);
  while (queue.length) {
    const gid = queue.pop();
    const { start, end } = ttf.glyphRange(gid);
    if (end - start < 10) continue;
    const nContours = dv.getInt16(glyfOff + start);
    if (nContours >= 0) continue;
    let p = glyfOff + start + 10;
    for (;;) {
      if (p + 4 > glyfOff + end) break;
      const flags = dv.getUint16(p);
      const child = dv.getUint16(p + 2);
      if (!gids.has(child)) {
        gids.add(child);
        queue.push(child);
      }
      let len = 4;
      len += flags & 0x0001 ? 4 : 2; // ARG_1_AND_2_ARE_WORDS
      if (flags & 0x0008) len += 2;
      else if (flags & 0x0040) len += 4;
      else if (flags & 0x0080) len += 8;
      p += len;
      if (!(flags & 0x0020)) break; // MORE_COMPONENTS
    }
  }

  const sorted = Array.from(gids).sort((a, b) => a - b);
  const cidOf = new Map();
  sorted.forEach((gid, i) => cidOf.set(gid, i)); // gid 0 is always first → cid 0
  const cidToCp = new Map();
  for (const [gid, cp] of cpByGid) cidToCp.set(cidOf.get(gid), cp);

  // ---- glyf + loca (long format), composite indices remapped
  const glyphChunks = [];
  const loca = [];
  let glyfLen = 0;
  for (const gid of sorted) {
    const { start } = ttf.glyphRange(gid);
    const { end } = ttf.glyphRange(gid);
    const len = end - start;
    let data = ttf.buf.slice(glyfOff + start, glyfOff + end);
    if (len >= 10 && dv.getInt16(glyfOff + start) < 0) {
      const gdv = new DataView(data.buffer, data.byteOffset, data.byteLength);
      let p = 10;
      for (;;) {
        if (p + 4 > data.length) break;
        const flags = gdv.getUint16(p);
        const child = gdv.getUint16(p + 2);
        const newCid = cidOf.get(child);
        if (newCid != null) gdv.setUint16(p + 2, newCid);
        let step = 4;
        step += flags & 0x0001 ? 4 : 2;
        if (flags & 0x0008) step += 2;
        else if (flags & 0x0040) step += 4;
        else if (flags & 0x0080) step += 8;
        p += step;
        if (!(flags & 0x0020)) break;
      }
    }
    const padded = new Uint8Array(Math.ceil(len / 4) * 4);
    padded.set(data, 0);
    loca.push(glyfLen);
    glyphChunks.push(padded);
    glyfLen += padded.length;
  }
  loca.push(glyfLen);
  const glyfOut = new Uint8Array(glyfLen);
  {
    let o = 0;
    for (const c of glyphChunks) {
      glyfOut.set(c, o);
      o += c.length;
    }
  }
  const locaOut = new Uint8Array(loca.length * 4);
  const locaDv = new DataView(locaOut.buffer);
  loca.forEach((v, i) => locaDv.setUint32(i * 4, v));

  // ---- hmtx
  const hmtxOut = new Uint8Array(sorted.length * 4);
  const hmDv = new DataView(hmtxOut.buffer);
  sorted.forEach((gid, i) => {
    const m = ttf.hMetric(gid);
    hmDv.setUint16(i * 4, m.advance);
    hmDv.setInt16(i * 4 + 2, m.lsb);
  });

  const copyTable = (tag) => {
    const t = ttf.tables[tag];
    if (!t) return null;
    const out = new Uint8Array(t.length);
    out.set(ttf.buf.subarray(t.offset, t.offset + t.length));
    return out;
  };

  // head
  const head = copyTable('head');
  {
    const hdv = new DataView(head.buffer);
    hdv.setUint32(8, 0); // checksum adjustment
    hdv.setInt16(50, 1); // indexToLocFormat = long
  }
  // hhea
  const hhea = copyTable('hhea');
  new DataView(hhea.buffer).setUint16(34, sorted.length);
  // maxp
  const maxp = copyTable('maxp');
  new DataView(maxp.buffer).setUint16(4, sorted.length);

  // post v3.0 (no glyph names)
  const post = new Uint8Array(32);
  {
    const pdv = new DataView(post.buffer);
    pdv.setUint32(0, 0x00030000);
    pdv.setInt32(4, 0); // italicAngle 0
    pdv.setInt16(8, -100); // underlinePosition
    pdv.setInt16(10, 50); // underlineThickness
    pdv.setUint32(12, 0); // isFixedPitch
  }

  // cmap format 12, platform 3 encoding 10 — maps cp → cid
  const entries = Array.from(cidToCp.entries())
    .filter(([, cp]) => cp <= 0x10ffff)
    .sort((a, b) => a[1] - b[1]);
  const groups = [];
  for (const [cid, cp] of entries) {
    const last = groups[groups.length - 1];
    if (last && cp === last.end + 1 && cid === last.startCid + (cp - last.start)) {
      last.end = cp;
    } else {
      groups.push({ start: cp, end: cp, startCid: cid });
    }
  }
  const nGroups = Math.max(1, groups.length);
  const cmapSubLen = 16 + nGroups * 12;
  const cmap = new Uint8Array(12 + cmapSubLen);
  {
    const cdv = new DataView(cmap.buffer);
    cdv.setUint16(0, 0); // version
    cdv.setUint16(2, 1); // numTables
    cdv.setUint16(4, 3); // platform: Windows
    cdv.setUint16(6, 10); // encoding: UCS-4
    cdv.setUint32(8, 12); // offset
    cdv.setUint16(12, 12); // format
    cdv.setUint16(14, 0); // reserved
    cdv.setUint32(16, cmapSubLen); // length
    cdv.setUint32(20, 0); // language
    cdv.setUint32(24, nGroups);
    groups.forEach((g, i) => {
      const o = 28 + i * 12;
      cdv.setUint32(o, g.start);
      cdv.setUint32(o + 4, g.end);
      cdv.setUint32(o + 8, g.startCid);
    });
  }

  const tables = [
    { tag: 'cmap', data: cmap },
    { tag: 'glyf', data: glyfOut },
    { tag: 'head', data: head },
    { tag: 'hhea', data: hhea },
    { tag: 'hmtx', data: hmtxOut },
    { tag: 'loca', data: locaOut },
    { tag: 'maxp', data: maxp },
    { tag: 'name', data: copyTable('name') },
    { tag: 'post', data: post },
    { tag: 'OS/2', data: copyTable('OS/2') },
    { tag: 'cvt ', data: copyTable('cvt ') },
    { tag: 'fpgm', data: copyTable('fpgm') },
    { tag: 'prep', data: copyTable('prep') },
    { tag: 'gasp', data: copyTable('gasp') },
  ].filter((t) => t.data && t.data.length);

  return { tables, cidOf, cidToCp, n: sorted.length, sorted };
}

function checksum(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let sum = 0;
  for (let i = 0; i < bytes.length; i += 4) {
    sum = (sum + (i + 4 <= bytes.length ? dv.getUint32(i) : 0)) >>> 0;
  }
  return sum;
}

export function assembleSFNT(tables) {
  const n = tables.length;
  let pow = 1;
  while (pow * 2 <= n) pow *= 2;
  const headerSize = 12 + n * 16;
  const offsets = [];
  let pos = headerSize + 4;
  for (const t of tables) {
    offsets.push(pos);
    pos += Math.ceil(t.data.length / 4) * 4;
  }
  const out = new Uint8Array(pos);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x00010000);
  dv.setUint16(4, n);
  dv.setUint16(6, pow * 16);
  dv.setUint16(8, Math.log2(pow) | 0);
  dv.setUint16(10, n * 16 - pow * 16);
  tables.forEach((t, i) => {
    const off = 12 + i * 16;
    for (let k = 0; k < 4; k++) out[off + k] = t.tag.charCodeAt(k) || 32;
    dv.setUint32(off + 4, checksum(t.data));
    dv.setUint32(off + 8, offsets[i]);
    dv.setUint32(off + 12, t.data.length);
  });
  tables.forEach((t, i) => out.set(t.data, offsets[i]));
  const headIdx = tables.findIndex((t) => t.tag === 'head');
  if (headIdx >= 0) {
    const adj = (0xb1b0afba - checksum(out)) >>> 0;
    new DataView(out.buffer, offsets[headIdx]).setUint32(8, adj);
  }
  return out;
}

/* ================================ layout ================================= */
const PAGE_W = 595.28;
const PAGE_H = 841.89;

export const PDF_STYLES = {
  title: { font: 'serifBold', size: 22, align: 'center', before: 4, after: 8, color: [0.1, 0.09, 0.07], line: 1.25 },
  subtitle: { font: 'serif', size: 11.5, align: 'center', before: 0, after: 14, color: [0.38, 0.33, 0.26], line: 1.35 },
  heading1: { font: 'serifBold', size: 15, align: 'left', before: 16, after: 6, color: [0.1, 0.09, 0.07], line: 1.3 },
  heading2: { font: 'serifBold', size: 12.5, align: 'left', before: 12, after: 4, color: [0.16, 0.14, 0.1], line: 1.3 },
  act: { font: 'serifBold', size: 11.5, align: 'center', before: 20, after: 12, color: [0.55, 0.36, 0.12], caps: true, spaced: 1.4, line: 1.3 },
  scene: { font: 'monoBold', size: 10.5, align: 'left', before: 12, after: 4, color: [0.09, 0.08, 0.06], caps: true, line: 1.3 },
  action: { font: 'mono', size: 10.5, align: 'left', before: 0, after: 7, color: [0.13, 0.12, 0.1], line: 1.45 },
  character: { font: 'monoBold', size: 10.5, align: 'left', before: 9, after: 0, indent: [148, 0], color: [0.09, 0.08, 0.06], caps: true, line: 1.35 },
  parenthetical: { font: 'mono', size: 10.5, align: 'left', before: 0, after: 0, indent: [118, 0], color: [0.38, 0.34, 0.28], line: 1.35 },
  dialogue: { font: 'mono', size: 10.5, align: 'left', before: 0, after: 7, indent: [92, 52], color: [0.13, 0.12, 0.1], line: 1.45 },
  transition: { font: 'monoBold', size: 10, align: 'right', before: 9, after: 6, color: [0.32, 0.28, 0.22], caps: true, line: 1.35 },
  note: { font: 'serif', size: 9, align: 'left', before: 6, after: 8, indent: [10, 10], color: [0.4, 0.3, 0.18], bg: [0.99, 0.96, 0.9], line: 1.4 },
  caption: { font: 'serif', size: 8.5, align: 'left', before: 0, after: 5, color: [0.46, 0.46, 0.46], line: 1.35 },
  kv: { font: 'serif', size: 9.5, align: 'left', before: 0, after: 3, color: [0.2, 0.19, 0.17], line: 1.4 },
  table: { font: 'serif', size: 8.5, align: 'left', before: 0, after: 0, color: [0.16, 0.15, 0.13], line: 1.3 },
};

export async function makePDF(blocks, opts = {}) {
  const { title = 'STORY STUDIO', meta = '', footer = 'STORY STUDIO', margin = 54, footerNote = '' } = opts;

  /* fonts */
  const ttfCache = new Map();
  async function ttfFor(kind) {
    const file = FONT_FILES[kind] || FONT_FILES.mono;
    if (!ttfCache.has(file)) ttfCache.set(file, await loadTTF(FONT_URL(file)));
    return ttfCache.get(file);
  }
  const kinds = ['serif', 'serifBold', 'mono', 'monoBold'];
  const fonts = {};
  for (const k of kinds) fonts[k] = await ttfFor(k);

  /* characters actually used */
  const used = new Set();
  const addChars = (s) => {
    for (const ch of String(s ?? '')) used.add(ch.codePointAt(0));
  };
  for (const b of blocks) {
    addChars(b.text);
    if (b.rows) for (const row of b.rows) for (const cell of row) addChars(cell);
  }
  addChars(`${title} ${meta} ${footer} ${footerNote} 0123456789/–—·„”…•©®`);
  used.add(32);

  const subsets = {};
  for (const k of kinds) subsets[k] = subsetFont(fonts[k], used);

  /* object table */
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length; // 1-based object number
  };
  const setObj = (num, body) => {
    objects[num - 1] = body;
  };

  /* font objects */
  const fontRes = {};
  for (const k of kinds) {
    const ttf = fonts[k];
    const sub = subsets[k];
    const sfnt = assembleSFNT(sub.tables);
    const fileNum = addObj({ dict: { Length: sfnt.length, Length1: sfnt.length }, stream: sfnt });
    const bbox = ttf.bbox.map((v) => Math.round((v / ttf.unitsPerEm) * 1000));
    const descNum = addObj({
      dict: {
        Type: '/FontDescriptor',
        FontName: `/SS${k}`,
        Flags: 4,
        FontBBox: `[${bbox[0]} ${bbox[1]} ${bbox[2]} ${bbox[3]}]`,
        ItalicAngle: 0,
        Ascent: Math.round(ttf.ascent * 1000),
        Descent: Math.round(ttf.descent * 1000),
        CapHeight: Math.round(ttf.capHeight * 1000),
        StemV: 80,
        FontFile2: `${fileNum} 0 R`,
      },
    });
    // widths per CID (1000-unit em)
    const wArr = [];
    sub.sorted.forEach((gid) => {
      wArr.push(Math.round((ttf.hMetric(gid).advance / ttf.unitsPerEm) * 1000));
    });
    const toUni = buildToUnicode(sub.cidToCp);
    const toUniNum = addObj({ dict: { Length: toUni.length }, stream: toUni });
    const cidNum = addObj({
      dict: {
        Type: '/Font',
        Subtype: '/CIDFontType2',
        BaseFont: `/SS${k}`,
        CIDSystemInfo: { Registry: `(Adobe)`, Ordering: `(Identity)`, Supplement: 0 },
        FontDescriptor: `${descNum} 0 R`,
        DW: 600,
        W: widthArray(wArr),
        CIDToGIDMap: '/Identity',
      },
    });
    fontRes[k] = addObj({
      dict: {
        Type: '/Font',
        Subtype: '/Type0',
        BaseFont: `/SS${k}`,
        Encoding: '/Identity-H',
        DescendantFonts: `[${cidNum} 0 R]`,
        ToUnicode: `${toUniNum} 0 R`,
      },
    });
  }

  const encodeStr = (kind, text) => {
    const ttf = fonts[kind];
    const cidOf = subsets[kind].cidOf;
    let hex = '';
    for (const ch of text) {
      const gid = ttf.lookup(ch.codePointAt(0));
      const cid = (gid && cidOf.get(gid)) || 0;
      hex += cid.toString(16).padStart(4, '0');
    }
    return hex;
  };
  const measure = (kind, text, size) => {
    const ttf = fonts[kind];
    let w = 0;
    for (const ch of text) w += ttf.metricsFor(ch.codePointAt(0)).advance * size;
    return w;
  };

  /* pages */
  const pagesData = [];
  let page = null;
  const pageTop = PAGE_H - margin;
  const pageBottom = margin + 30;

  const startPage = () => {
    page = { ops: [], y: pageTop };
    pagesData.push(page);
  };
  startPage();

  const wrap = (text, maxW, kind, size) => {
    const out = [];
    for (const rawLine of String(text ?? '').split('\n')) {
      if (!rawLine.trim()) {
        out.push('');
        continue;
      }
      const words = rawLine.split(/\s+/);
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (measure(kind, test, size) <= maxW || !line) line = test;
        else {
          out.push(line);
          line = w;
        }
      }
      if (line) out.push(line);
    }
    return out;
  };

  const drawText = (kind, size, text, x, y, color = [0, 0, 0], spacing = 0) => {
    const hex = encodeStr(kind, text);
    page.ops.push(
      `BT /${kind} ${size} Tf ${color[0]} ${color[1]} ${color[2]} rg ${spacing} Tc 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm <${hex}> Tj ET`
    );
  };

  const ensure = (h) => {
    if (page.y - h < pageBottom) startPage();
  };

  const drawBlock = (type, text, override = {}) => {
    const st = { ...(PDF_STYLES[type] || PDF_STYLES.action), ...override };
    const indent = st.indent || [0, 0];
    const avail = PAGE_W - margin * 2 - indent[0] - indent[1];
    const str = st.caps ? String(text ?? '').toUpperCase() : String(text ?? '');
    const lines = wrap(str, avail, st.font, st.size);
    const lineH = st.size * (st.line || 1.45);
    const blockH = (st.before || 0) + lines.length * lineH + (st.after || 0);
    ensure(blockH + 4);
    page.y -= st.before || 0;
    if (st.bg) {
      page.ops.push(
        `${st.bg[0]} ${st.bg[1]} ${st.bg[2]} rg ${(margin + indent[0] - 5).toFixed(2)} ${(page.y - lines.length * lineH + st.size * 0.3 - 4).toFixed(2)} ${(avail + 10).toFixed(2)} ${(lines.length * lineH + 8).toFixed(2)} re f`
      );
      page.ops.push(`0.85 0.72 0.5 RG 1 w 4 0 0 4 ${(margin + indent[0] - 5).toFixed(2)} ${(page.y - lines.length * lineH + st.size * 0.3 - 4).toFixed(2)} cm 0 0 0 ${(lines.length * lineH + 8).toFixed(2)} re S`);
    }
    for (const line of lines) {
      let x = margin + indent[0];
      const w = measure(st.font, line, st.size);
      if (st.align === 'center') x = margin + indent[0] + Math.max(0, (avail - w) / 2);
      else if (st.align === 'right') x = PAGE_W - margin - indent[1] - w;
      drawText(st.font, st.size, line, x, page.y, st.color, st.spaced || 0);
      page.y -= lineH;
    }
    page.y -= st.after || 0;
  };

  for (const b of blocks) {
    switch (b.type) {
      case 'title':
        drawBlock('title', b.text);
        break;
      case 'subtitle':
        drawBlock('subtitle', b.text);
        break;
      case 'heading1':
        drawBlock('heading1', b.text);
        break;
      case 'heading2':
        drawBlock('heading2', b.text);
        break;
      case 'act':
        drawBlock('act', b.text);
        break;
      case 'scene':
        drawBlock('scene', b.text);
        break;
      case 'action':
        drawBlock('action', b.text);
        break;
      case 'character':
        drawBlock('character', b.text);
        break;
      case 'parenthetical':
        drawBlock('parenthetical', b.text);
        break;
      case 'dialogue':
        drawBlock('dialogue', b.text);
        break;
      case 'transition':
        drawBlock('transition', b.text);
        break;
      case 'note':
        drawBlock('note', `NOTATKA · ${b.text}`);
        break;
      case 'caption':
        drawBlock('caption', b.text);
        break;
      case 'kv':
        drawBlock('kv', b.text);
        break;
      case 'pagebreak':
        startPage();
        break;
      case 'rule':
        ensure(16);
        page.ops.push(`0.82 0.8 0.76 RG 0.7 w ${margin} ${(page.y - 6).toFixed(2)} m ${(PAGE_W - margin).toFixed(2)} ${(page.y - 6).toFixed(2)} l S`);
        page.y -= 14;
        break;
      case 'list':
        for (const it of b.items || []) drawBlock('action', `•  ${it}`, { indent: [10, 0] });
        break;
      case 'table': {
        if (!b.rows || !b.rows.length) break;
        const st = PDF_STYLES.table;
        const availW = PAGE_W - margin * 2;
        const rawW = b.widths || b.rows[0].map(() => 1);
        const sum = rawW.reduce((a, c) => a + c, 0);
        const widths = rawW.map((w) => (w / sum) * availW);
        for (let ri = 0; ri < b.rows.length; ri++) {
          const cells = b.rows[ri].map((c, ci) => wrap(String(c ?? ''), widths[ci] - 8, st.font, st.size));
          const rowH = Math.max(...cells.map((c) => c.length)) * st.size * 1.32 + 7;
          ensure(rowH + 2);
          if (ri === 0) {
            page.ops.push(`0.93 0.91 0.87 rg ${margin} ${(page.y - rowH + 5).toFixed(2)} ${availW.toFixed(2)} ${rowH.toFixed(2)} re f`);
          }
          page.ops.push(`0.8 0.78 0.74 RG 0.4 w ${margin} ${(page.y - rowH + 5).toFixed(2)} m ${(PAGE_W - margin).toFixed(2)} ${(page.y - rowH + 5).toFixed(2)} l S`);
          let x = margin + 4;
          cells.forEach((lines, ci) => {
            let y = page.y - st.size;
            for (const line of lines) {
              drawText(st.font, st.size, line, x, y, ri === 0 ? [0.09, 0.09, 0.09] : st.color);
              y -= st.size * 1.32;
            }
            x += widths[ci];
          });
          page.y -= rowH;
        }
        page.y -= 8;
        break;
      }
      default:
        drawBlock('action', b.text || '');
    }
  }

  /* page objects + running chrome */
  const pagesNum = addObj(null);
  const catalogNum = addObj({ dict: { Type: '/Catalog', Pages: `${pagesNum} 0 R` } });
  const infoNum = addObj({
    dict: {
      Title: `(${pdfStr(title)})`,
      Author: '(STORY STUDIO)',
      Subject: `(${pdfStr(meta)})`,
      Creator: '(STORY STUDIO)',
      Producer: '(STORY STUDIO — eksport lokalny)',
      CreationDate: `(D:${new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)})`,
    },
  });

  const pageNums = [];
  const totalPages = pagesData.length;
  pagesData.forEach((p, i) => {
    // header rule + meta
    if (i > 0 && meta) {
      drawOnPage(p, 'serif', 7, meta, margin, PAGE_H - margin + 20, [0.58, 0.58, 0.58]);
      p.ops.push(`0.87 0.86 0.83 RG 0.5 w ${margin} ${(PAGE_H - margin + 12).toFixed(2)} m ${(PAGE_W - margin).toFixed(2)} ${(PAGE_H - margin + 12).toFixed(2)} l S`);
    }
    drawOnPage(p, 'serif', 7.5, footer, margin, margin - 12, [0.55, 0.55, 0.55]);
    const label = `${i + 1} / ${totalPages}`;
    const w = measure('serif', label, 7.5);
    drawOnPage(p, 'serif', 7.5, label, PAGE_W - margin - w, margin - 12, [0.55, 0.55, 0.55]);
    if (footerNote) {
      drawOnPage(p, 'serif', 6.5, footerNote, margin, margin - 23, [0.65, 0.65, 0.65]);
    }
    const stream = p.ops.join('\n');
    const bytes = new TextEncoder().encode(stream);
    const contentNum = addObj({ dict: { Length: bytes.length }, stream: bytes });
    pageNums.push(
      addObj({
        dict: {
          Type: '/Page',
          Parent: `${pagesNum} 0 R`,
          MediaBox: `[0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}]`,
          Resources: {
            Font: Object.fromEntries(kinds.map((k) => [`/${k}`, `${fontRes[k]} 0 R`])),
          },
          Contents: `${contentNum} 0 R`,
        },
      })
    );
  });

  function drawOnPage(p, kind, size, text, x, y, color) {
    if (!text) return;
    p.ops.push(
      `BT /${kind} ${size} Tf ${color[0]} ${color[1]} ${color[2]} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm <${encodeStr(kind, text)}> Tj ET`
    );
  }

  setObj(pagesNum, {
    dict: { Type: '/Pages', Kids: pageNums.map((n) => `${n} 0 R`).join(' '), Count: pageNums.length },
  });

  return serialize(objects, catalogNum, infoNum);
}

function pdfStr(s) {
  return String(s ?? '')
    .replace(/[\\()]/g, (c) => `\\${c}`)
    .replace(/[\r\n\t]/g, ' ')
    .replace(/[^\x20-\x7e]/g, '?');
}

function widthArray(widths) {
  let out = '[ ';
  let i = 0;
  while (i < widths.length) {
    let j = i;
    while (j + 1 < widths.length && widths[j + 1] === widths[i]) j++;
    if (j > i) out += `${i} [${widths[i]}] `;
    else out += `${i} ${widths[i]} `;
    i = j + 1;
  }
  return `${out}]`;
}

function buildToUnicode(cidToCp) {
  const map = Array.from(cidToCp.entries()).sort((a, b) => a[0] - b[0]);
  const parts = [];
  for (let i = 0; i < map.length; i += 100) {
    const slice = map.slice(i, i + 100);
    parts.push(`${slice.length} beginbfchar`);
    for (const [cid, cp] of slice) {
      const hex = String.fromCodePoint(cp)
        .split('')
        .map((ch) => ch.charCodeAt(0).toString(16).padStart(4, '0'))
        .join('');
      parts.push(`<${cid.toString(16).padStart(4, '0')}> <${hex}>`);
    }
    parts.push('endbfchar');
  }
  const body = parts.join('\n');
  return new TextEncoder().encode(`/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <ffff>
endcodespacerange
${body}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`);
}

function formatDict(dict) {
  const entries = Object.entries(dict).map(([k, v]) => {
    let val;
    if (typeof v === 'string' || typeof v === 'number') val = String(v);
    else if (Array.isArray(v)) val = `[${v.map(String).join(' ')}]`;
    else if (v && typeof v === 'object') val = formatDict(v);
    else val = String(v);
    return `/${k} ${val}`;
  });
  return `<< ${entries.join(' ')} >>`;
}

function serialize(objects, rootNum, infoNum) {
  const enc = new TextEncoder();
  const chunks = [enc.encode('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')];
  let offset = chunks[0].length;
  const offsets = new Array(objects.length + 1).fill(0);

  objects.forEach((obj, i) => {
    const num = i + 1;
    offsets[num] = offset;
    let head;
    if (obj.stream) {
      head = enc.encode(`${num} 0 obj\n${formatDict(obj.dict)}\nstream\n`);
      const tail = enc.encode('\nendstream\nendobj\n');
      const whole = new Uint8Array(head.length + obj.stream.length + tail.length);
      whole.set(head, 0);
      whole.set(obj.stream, head.length);
      whole.set(tail, head.length + obj.stream.length);
      chunks.push(whole);
      offset += whole.length;
    } else {
      head = enc.encode(`${num} 0 obj\n${formatDict(obj.dict)}\nendobj\n`);
      chunks.push(head);
      offset += head.length;
    }
  });

  const xrefStart = offset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${rootNum} 0 R /Info ${infoNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(enc.encode(xref));

  const total = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}
