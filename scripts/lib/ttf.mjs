/*
 * Minimal, dependency-free TrueType reader for the brand build scripts.
 *
 * Reads just enough of a static TrueType font (glyf outlines) to turn a line of
 * text into SVG path data: head, maxp, cmap (format 4, format 12 as a
 * fallback), hhea, hmtx, loca, glyf (simple and composite glyphs), OS/2 (cap
 * and x height) and name (family, version). GPOS kerning is optional and
 * limited to pair adjustment lookups (formats 1 and 2) of the 'kern' feature
 * of the Latin (or default) script.
 *
 * Outlines are returned in font units, y-up, as contours of { x, y, on } points.
 * contoursToPath() converts them to absolute M / L / C / Z commands. Quadratic
 * segments become exact cubic segments, so consumers only ever see M/L/C/Z.
 *
 * Not supported: CFF (OpenType PostScript) outlines, variable fonts, hinting,
 * point-matched composite components.
 */

const tagAt = (view, off) =>
  String.fromCharCode(view.getUint8(off), view.getUint8(off + 1), view.getUint8(off + 2), view.getUint8(off + 3));

export function parseTTF(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u8 = (o) => view.getUint8(o);
  const i8 = (o) => view.getInt8(o);
  const u16 = (o) => view.getUint16(o);
  const i16 = (o) => view.getInt16(o);
  const u32 = (o) => view.getUint32(o);
  const f2dot14 = (o) => view.getInt16(o) / 16384;

  const sfnt = u32(0);
  if (sfnt !== 0x00010000 && sfnt !== 0x74727565) throw new Error('Not a TrueType (glyf) font');

  const tables = {};
  for (let i = 0, n = u16(4); i < n; i++) {
    const rec = 12 + i * 16;
    tables[tagAt(view, rec)] = { offset: u32(rec + 8), length: u32(rec + 12) };
  }
  const need = (name) => {
    if (!tables[name]) throw new Error(`Missing required table '${name}'`);
    return tables[name].offset;
  };

  /* head, maxp, hhea, hmtx */
  const head = need('head');
  const unitsPerEm = u16(head + 18);
  const indexToLocFormat = i16(head + 50);
  const numGlyphs = u16(need('maxp') + 4);
  const hhea = need('hhea');
  const ascender = i16(hhea + 4);
  const descender = i16(hhea + 6);
  const lineGap = i16(hhea + 8);
  const numberOfHMetrics = u16(hhea + 34);
  const hmtx = need('hmtx');
  const advance = (gid) => u16(hmtx + 4 * Math.min(gid, numberOfHMetrics - 1));
  const leftSideBearing = (gid) =>
    gid < numberOfHMetrics ? i16(hmtx + 4 * gid + 2) : i16(hmtx + 4 * numberOfHMetrics + 2 * (gid - numberOfHMetrics));

  /* OS/2 (optional) */
  let capHeight = null;
  let xHeight = null;
  if (tables['OS/2']) {
    const os2 = tables['OS/2'].offset;
    if (u16(os2) >= 2) {
      xHeight = i16(os2 + 86);
      capHeight = i16(os2 + 88);
    }
  }

  /* name (optional): Windows, Unicode BMP, US English records */
  const names = {};
  if (tables.name) {
    const nt = tables.name.offset;
    const strings = nt + u16(nt + 4);
    for (let i = 0, n = u16(nt + 2); i < n; i++) {
      const r = nt + 6 + i * 12;
      if (u16(r) !== 3 || u16(r + 2) !== 1 || u16(r + 4) !== 0x409) continue;
      const length = u16(r + 8);
      const off = strings + u16(r + 10);
      let s = '';
      for (let k = 0; k < length; k += 2) s += String.fromCharCode(u16(off + k));
      names[u16(r + 6)] = s;
    }
  }

  /* cmap */
  const cmap = need('cmap');
  const cmapSubtables = [];
  for (let i = 0, n = u16(cmap + 2); i < n; i++) {
    const r = cmap + 4 + i * 8;
    cmapSubtables.push({ platform: u16(r), encoding: u16(r + 2), offset: cmap + u32(r + 4) });
  }
  const pickCmap = (fmt) =>
    cmapSubtables.find(
      (s) => u16(s.offset) === fmt && ((s.platform === 3 && (s.encoding === 1 || s.encoding === 10)) || s.platform === 0),
    );
  let charToGlyph;
  const f4 = pickCmap(4);
  const f12 = pickCmap(12);
  if (f4) {
    const o = f4.offset;
    const segX2 = u16(o + 6);
    const ends = o + 14;
    const starts = ends + segX2 + 2;
    const deltas = starts + segX2;
    const ranges = deltas + segX2;
    charToGlyph = (code) => {
      if (code > 0xffff) return 0;
      for (let s = 0; s < segX2; s += 2) {
        if (code > u16(ends + s)) continue;
        const start = u16(starts + s);
        if (code < start) return 0;
        const delta = u16(deltas + s);
        const range = u16(ranges + s);
        if (range === 0) return (code + delta) & 0xffff;
        const gid = u16(ranges + s + range + 2 * (code - start));
        return gid === 0 ? 0 : (gid + delta) & 0xffff;
      }
      return 0;
    };
  } else if (f12) {
    const o = f12.offset;
    const groups = u32(o + 12);
    charToGlyph = (code) => {
      for (let g = 0; g < groups; g++) {
        const r = o + 16 + g * 12;
        if (code >= u32(r) && code <= u32(r + 4)) return u32(r + 8) + (code - u32(r));
      }
      return 0;
    };
  } else {
    throw new Error('No supported cmap subtable (format 4 or 12)');
  }

  /* loca + glyf */
  const loca = need('loca');
  const glyf = need('glyf');
  const glyphOffset = (gid) => (indexToLocFormat === 0 ? u16(loca + 2 * gid) * 2 : u32(loca + 4 * gid));
  const glyphCache = new Map();

  function readGlyph(gid, depth = 0) {
    if (glyphCache.has(gid)) return glyphCache.get(gid);
    if (gid < 0 || gid >= numGlyphs) throw new Error(`Glyph id ${gid} out of range`);
    if (depth > 8) throw new Error('Composite glyph nesting too deep');
    const start = glyphOffset(gid);
    const end = glyphOffset(gid + 1);
    let result;
    if (end <= start) {
      result = { xMin: 0, yMin: 0, xMax: 0, yMax: 0, contours: [] };
    } else {
      const g = glyf + start;
      const numberOfContours = i16(g);
      const box = { xMin: i16(g + 2), yMin: i16(g + 4), xMax: i16(g + 6), yMax: i16(g + 8) };
      const contours = numberOfContours >= 0 ? readSimple(g, numberOfContours) : readComposite(g, depth);
      result = { ...box, contours };
    }
    glyphCache.set(gid, result);
    return result;
  }

  function readSimple(g, numberOfContours) {
    let p = g + 10;
    const endPts = [];
    for (let i = 0; i < numberOfContours; i++, p += 2) endPts.push(u16(p));
    const numPoints = numberOfContours ? endPts[endPts.length - 1] + 1 : 0;
    p += 2 + u16(p); // skip instructions
    const flags = [];
    while (flags.length < numPoints) {
      const f = u8(p++);
      flags.push(f);
      if (f & 0x08) for (let r = u8(p++); r > 0; r--) flags.push(f);
    }
    const readAxis = (shortBit, sameBit) => {
      const out = new Array(numPoints);
      let v = 0;
      for (let i = 0; i < numPoints; i++) {
        const f = flags[i];
        if (f & shortBit) {
          const d = u8(p++);
          v += f & sameBit ? d : -d;
        } else if (!(f & sameBit)) {
          v += i16(p);
          p += 2;
        }
        out[i] = v;
      }
      return out;
    };
    const xs = readAxis(0x02, 0x10);
    const ys = readAxis(0x04, 0x20);
    const contours = [];
    let first = 0;
    for (const last of endPts) {
      const pts = [];
      for (let i = first; i <= last; i++) pts.push({ x: xs[i], y: ys[i], on: (flags[i] & 0x01) === 1 });
      contours.push(pts);
      first = last + 1;
    }
    return contours;
  }

  function readComposite(g, depth) {
    let p = g + 10;
    const out = [];
    let more = true;
    while (more) {
      const flags = u16(p);
      const component = u16(p + 2);
      p += 4;
      if (!(flags & 0x0002)) throw new Error('Point-matched composite components are not supported');
      let a;
      let b;
      if (flags & 0x0001) {
        a = i16(p);
        b = i16(p + 2);
        p += 4;
      } else {
        a = i8(p);
        b = i8(p + 1);
        p += 2;
      }
      let m = [1, 0, 0, 1];
      if (flags & 0x0008) {
        const s = f2dot14(p);
        m = [s, 0, 0, s];
        p += 2;
      } else if (flags & 0x0040) {
        m = [f2dot14(p), 0, 0, f2dot14(p + 2)];
        p += 4;
      } else if (flags & 0x0080) {
        m = [f2dot14(p), f2dot14(p + 2), f2dot14(p + 4), f2dot14(p + 6)];
        p += 8;
      }
      // SCALED_COMPONENT_OFFSET: the offset is transformed by the component matrix.
      const dx = flags & 0x0800 ? a * m[0] + b * m[2] : a;
      const dy = flags & 0x0800 ? a * m[1] + b * m[3] : b;
      for (const contour of readGlyph(component, depth + 1).contours) {
        out.push(contour.map((pt) => ({ x: pt.x * m[0] + pt.y * m[2] + dx, y: pt.x * m[1] + pt.y * m[3] + dy, on: pt.on })));
      }
      more = (flags & 0x0020) !== 0;
    }
    return out;
  }

  /* GPOS pair kerning (optional) */
  let kernLookups = null;

  const coverageMap = (o) => {
    const map = new Map();
    const fmt = u16(o);
    const n = u16(o + 2);
    if (fmt === 1) for (let i = 0; i < n; i++) map.set(u16(o + 4 + i * 2), i);
    else if (fmt === 2)
      for (let i = 0; i < n; i++) {
        const r = o + 4 + i * 6;
        for (let gid = u16(r), idx = u16(r + 4); gid <= u16(r + 2); gid++, idx++) map.set(gid, idx);
      }
    return map;
  };
  const classMap = (o) => {
    const map = new Map();
    const fmt = u16(o);
    if (fmt === 1) {
      const startGlyph = u16(o + 2);
      for (let i = 0, n = u16(o + 4); i < n; i++) map.set(startGlyph + i, u16(o + 6 + i * 2));
    } else if (fmt === 2) {
      for (let i = 0, n = u16(o + 2); i < n; i++) {
        const r = o + 4 + i * 6;
        for (let gid = u16(r); gid <= u16(r + 2); gid++) map.set(gid, u16(r + 4));
      }
    }
    return map;
  };
  const valueSize = (fmt) => {
    let n = 0;
    for (let bit = 0; bit < 8; bit++) if (fmt & (1 << bit)) n += 2;
    return n;
  };
  // XAdvance of a ValueRecord: bit 0x0004, after the optional XPlacement and YPlacement.
  const xAdvanceOf = (o, fmt) => (fmt & 0x0004 ? i16(o + (fmt & 0x0001 ? 2 : 0) + (fmt & 0x0002 ? 2 : 0)) : 0);

  function readPairPos(st) {
    const fmt = u16(st);
    const cov = coverageMap(st + u16(st + 2));
    const vf1 = u16(st + 4);
    const vf2 = u16(st + 6);
    const rec = valueSize(vf1) + valueSize(vf2);
    if (fmt === 1) {
      const sets = new Map();
      const setCount = u16(st + 8);
      for (const [first, idx] of cov) {
        if (idx >= setCount) continue;
        const set = st + u16(st + 10 + idx * 2);
        const seconds = new Map();
        for (let i = 0, n = u16(set); i < n; i++) {
          const r = set + 2 + i * (2 + rec);
          seconds.set(u16(r), xAdvanceOf(r + 2, vf1));
        }
        sets.set(first, seconds);
      }
      // Format 1 applies only when the pair is listed.
      return (left, right) => (sets.get(left)?.has(right) ? sets.get(left).get(right) : null);
    }
    if (fmt === 2) {
      const cd1 = classMap(st + u16(st + 8));
      const cd2 = classMap(st + u16(st + 10));
      const class1Count = u16(st + 12);
      const class2Count = u16(st + 14);
      const base = st + 16;
      // Format 2 applies whenever the first glyph is covered.
      return (left, right) => {
        if (!cov.has(left)) return null;
        const c1 = cd1.get(left) ?? 0;
        const c2 = cd2.get(right) ?? 0;
        if (c1 >= class1Count || c2 >= class2Count) return 0;
        return xAdvanceOf(base + (c1 * class2Count + c2) * rec, vf1);
      };
    }
    return () => null;
  }

  function buildKerning() {
    kernLookups = [];
    if (!tables.GPOS) return;
    const gpos = tables.GPOS.offset;
    const scriptList = gpos + u16(gpos + 4);
    const featureList = gpos + u16(gpos + 6);
    const lookupList = gpos + u16(gpos + 8);
    const scripts = {};
    for (let i = 0, n = u16(scriptList); i < n; i++) {
      const r = scriptList + 2 + i * 6;
      scripts[tagAt(view, r)] = scriptList + u16(r + 4);
    }
    const script = scripts.latn ?? scripts.DFLT ?? Object.values(scripts)[0];
    if (!script || !u16(script)) return;
    const langSys = script + u16(script);
    const lookupIndices = new Set();
    for (let i = 0, n = u16(langSys + 4); i < n; i++) {
      const fi = u16(langSys + 6 + i * 2);
      const r = featureList + 2 + fi * 6;
      if (tagAt(view, r) !== 'kern') continue;
      const feature = featureList + u16(r + 4);
      for (let k = 0, m = u16(feature + 2); k < m; k++) lookupIndices.add(u16(feature + 4 + k * 2));
    }
    for (const li of [...lookupIndices].sort((a, b) => a - b)) {
      const lookup = lookupList + u16(lookupList + 2 + li * 2);
      const type = u16(lookup);
      const subtables = [];
      for (let k = 0, m = u16(lookup + 4); k < m; k++) {
        let st = lookup + u16(lookup + 6 + k * 2);
        let stType = type;
        if (type === 9) {
          stType = u16(st + 2);
          st += u32(st + 4);
        }
        if (stType === 2) subtables.push(readPairPos(st));
      }
      if (subtables.length) kernLookups.push(subtables);
    }
  }

  /** GPOS 'kern' x-advance adjustment for a glyph pair, in font units. */
  function kerning(left, right) {
    if (!kernLookups) buildKerning();
    let total = 0;
    for (const subtables of kernLookups) {
      for (const sub of subtables) {
        const v = sub(left, right);
        if (v !== null) {
          total += v;
          break;
        }
      }
    }
    return total;
  }

  return {
    unitsPerEm,
    ascender,
    descender,
    lineGap,
    capHeight,
    xHeight,
    numGlyphs,
    names,
    family: names[16] ?? names[1] ?? '',
    subfamily: names[17] ?? names[2] ?? '',
    fullName: names[4] ?? '',
    version: names[5] ?? '',
    glyphIndex: (ch) => charToGlyph(typeof ch === 'number' ? ch : ch.codePointAt(0)),
    advance,
    leftSideBearing,
    glyph: (gid) => readGlyph(gid),
    kerning,
  };
}

/* ------------------------------------------------------------------ */
/* Outline to SVG path                                                 */
/* ------------------------------------------------------------------ */

const roundTo = (v, decimals) => {
  const k = 10 ** decimals;
  const r = Math.round(v * k) / k;
  return Object.is(r, -0) ? 0 : r;
};

/**
 * One TrueType contour to a start point and a list of absolute segments.
 * transform(x, y) maps font units to output space (typically scale, offset and
 * y flip) and returns { x, y }.
 */
export function contourSegments(contour, transform) {
  if (contour.length === 0) return null;
  const P = contour.map((p) => ({ ...transform(p.x, p.y), on: p.on }));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
  // Start on an on-curve point (or on the implied midpoint if there is none).
  const first = P.findIndex((p) => p.on);
  const pts = first === -1 ? [mid(P[0], P[1]), ...P.slice(1), P[0]] : [...P.slice(first), ...P.slice(0, first)];
  const start = pts[0];
  const at = (k) => (k < pts.length ? pts[k] : start);
  const segs = [];
  let cur = start;
  let i = 1;
  while (i <= pts.length) {
    const p = at(i);
    if (p.on) {
      segs.push({ type: 'L', to: p });
      cur = p;
      i += 1;
    } else {
      const next = at(i + 1);
      const to = next.on ? next : mid(p, next);
      // Exact quadratic-to-cubic conversion.
      segs.push({
        type: 'C',
        c1: { x: cur.x + (2 / 3) * (p.x - cur.x), y: cur.y + (2 / 3) * (p.y - cur.y) },
        c2: { x: to.x + (2 / 3) * (p.x - to.x), y: to.y + (2 / 3) * (p.y - to.y) },
        to,
      });
      cur = to;
      i += next.on ? 2 : 1;
    }
  }
  // A final straight line back to the start is implied by Z.
  const last = segs[segs.length - 1];
  if (last?.type === 'L' && Math.hypot(last.to.x - start.x, last.to.y - start.y) < 1e-9) segs.pop();
  return { start, segs };
}

/** Contours to one absolute M/L/C/Z path string (one closed subpath per contour). */
export function contoursToPath(contours, transform, decimals = 2) {
  const f = (v) => String(roundTo(v, decimals));
  const pt = (p) => `${f(p.x)} ${f(p.y)}`;
  return contours
    .map((c) => contourSegments(c, transform))
    .filter(Boolean)
    .map(({ start, segs }) => {
      let d = `M ${pt(start)}`;
      for (const s of segs) d += s.type === 'L' ? ` L ${pt(s.to)}` : ` C ${pt(s.c1)} ${pt(s.c2)} ${pt(s.to)}`;
      return `${d} Z`;
    })
    .join(' ');
}

/**
 * Lay out one line of text in font units. tracking (font units) is added
 * between glyphs; kerning: true adds the GPOS 'kern' pair values; pairAdjust
 * adds hand-tuned pair adjustments keyed by the two characters, e.g. { oV: -20 }.
 */
export function layoutLine(font, text, { tracking = 0, kerning = false, pairAdjust = {} } = {}) {
  const chars = [...text];
  const glyphs = [];
  let x = 0;
  chars.forEach((ch, i) => {
    const gid = font.glyphIndex(ch);
    if (gid === 0 && ch !== ' ') throw new Error(`Font '${font.fullName}' has no glyph for '${ch}'`);
    glyphs.push({ ch, gid, x, advance: font.advance(gid) });
    x += font.advance(gid);
    if (i < chars.length - 1) {
      const next = chars[i + 1];
      x += tracking + (pairAdjust[ch + next] ?? 0);
      if (kerning) x += font.kerning(gid, font.glyphIndex(next));
    }
  });
  return { glyphs, width: x };
}
