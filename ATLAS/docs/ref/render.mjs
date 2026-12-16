// Software renderer for the Audi R8 GLB (dev helper, not shipped).
// node render.mjs <view> [out.png] [--ids] [--only nodeA,nodeB] [--ghost]
import fs from "node:fs";
import zlib from "node:zlib";
import { createRequire } from "node:module";
const require = createRequire("/tmp/draco3d/");
const draco3dgltf = require("draco3dgltf");

const FILE = "/tmp/obd-car-models/models/audi-r8.glb";
const W = 960, H = 640;

const args = process.argv.slice(2);
const view = args[0] || "34f";
const out = args[1] && !args[1].startsWith("--") ? args[1] : `/tmp/r8work/${view}${args.includes("--ids") ? "-ids" : ""}.png`;
const IDS = args.includes("--ids");
const LABELS = args.includes("--labels");
const OVERLAY = args.includes("--overlay");
const ONLY = (() => { const i = args.indexOf("--only"); return i >= 0 ? new Set(args[i + 1].split(",")) : null; })();

const buf = fs.readFileSync(FILE);
const jl = buf.readUInt32LE(12);
const j = JSON.parse(buf.subarray(20, 20 + jl).toString("utf8"));
const binStart = 20 + jl + 8;

const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const fromNode = (n) => { if (n.matrix) return n.matrix.slice(); const [tx, ty, tz] = n.translation ?? [0, 0, 0]; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1]; const [sx, sy, sz] = n.scale ?? [1, 1, 1]; const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2; return [(1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0, (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0, (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0, tx, ty, tz, 1]; };
const apply = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

const nodes = j.nodes;
const parent = new Array(nodes.length).fill(-1);
nodes.forEach((n, i) => (n.children ?? []).forEach((c) => (parent[c] = i)));
const world = new Array(nodes.length);
const worldOf = (i) => { if (world[i]) return world[i]; const l = fromNode(nodes[i]); world[i] = parent[i] >= 0 ? mul(worldOf(parent[i]), l) : l; return world[i]; };

const mod = await draco3dgltf.createDecoderModule({});
const dec = new mod.Decoder();

const matColor = (mi) => {
  const m = j.materials[mi];
  if (m.pbrMetallicRoughness?.baseColorFactor) return m.pbrMetallicRoughness.baseColorFactor.slice(0, 3);
  if (m.name === "tire") return [0.08, 0.08, 0.09];
  if (m.name === "carbon_fiber") return [0.05, 0.05, 0.06];
  if (m.name === "secondary") return [0.45, 0.47, 0.5];
  if (m.name === "license_plate") return [0.85, 0.85, 0.82];
  return [0.5, 0.5, 0.5];
};

const parts = [];
nodes.forEach((node, ni) => {
  if (node.mesh === undefined) return;
  const prim = j.meshes[node.mesh].primitives[0];
  const ext = prim.extensions.KHR_draco_mesh_compression;
  const bv = j.bufferViews[ext.bufferView];
  const data = buf.subarray(binStart + (bv.byteOffset ?? 0), binStart + (bv.byteOffset ?? 0) + bv.byteLength);
  const db = new mod.DecoderBuffer(); db.Init(new Int8Array(data), data.byteLength);
  const geom = new mod.Mesh(); dec.DecodeBufferToMesh(db, geom);
  const att = dec.GetAttributeByUniqueId(geom, ext.attributes.POSITION);
  const arr = new mod.DracoFloat32Array(); dec.GetAttributeFloatForAllPoints(geom, att, arr);
  const nPts = geom.num_points();
  const fa = new mod.DracoInt32Array();
  const nF = geom.num_faces();
  const pos = new Float32Array(nPts * 3);
  const w = worldOf(ni);
  for (let i = 0; i < nPts; i++) {
    const q = apply(w, [arr.GetValue(i * 3), arr.GetValue(i * 3 + 1), arr.GetValue(i * 3 + 2)]);
    pos[i * 3] = q[0]; pos[i * 3 + 1] = q[1]; pos[i * 3 + 2] = q[2];
  }
  const idx = new Uint32Array(nF * 3);
  for (let i = 0; i < nF; i++) { dec.GetFaceFromMesh(geom, i, fa); idx[i * 3] = fa.GetValue(0); idx[i * 3 + 1] = fa.GetValue(1); idx[i * 3 + 2] = fa.GetValue(2); }
  parts.push({ node: node.name, mat: j.materials[prim.material].name, color: matColor(prim.material), pos, idx, faces: nF });
  mod.destroy(arr); mod.destroy(fa); mod.destroy(geom); mod.destroy(db);
});

// normalize like the app: scale to length 4.6, center XZ, ground at y=0
let gmin = [1e9, 1e9, 1e9], gmax = [-1e9, -1e9, -1e9];
for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) for (let d = 0; d < 3; d++) { const v = p.pos[i + d]; if (v < gmin[d]) gmin[d] = v; if (v > gmax[d]) gmax[d] = v; }
const size = gmax.map((v, d) => v - gmin[d]);
const scale = 4.6 / Math.max(size[0], size[2]);
const cx = (gmin[0] + gmax[0]) / 2, cz = (gmin[2] + gmax[2]) / 2, gy = gmin[1];
for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] = (p.pos[i] - cx) * scale; p.pos[i + 1] = (p.pos[i + 1] - gy) * scale; p.pos[i + 2] = (p.pos[i + 2] - cz) * scale; }

const VIEWS = {
  "34f": { eye: [4.6, 2.2, 5.6], target: [0, 0.55, 0.2], fov: 30 },
  "side": { eye: [8.5, 0.9, 0.0], target: [0, 0.6, 0], fov: 26 },
  "rear": { eye: [-3.4, 2.0, -6.0], target: [0, 0.6, -0.3], fov: 30 },
  "top": { eye: [0.01, 9.5, 0.01], target: [0, 0, 0], fov: 28 },
  "front": { eye: [0, 1.0, 8.5], target: [0, 0.55, 0], fov: 26 },
  "back": { eye: [0, 1.0, -8.5], target: [0, 0.55, 0], fov: 26 },
  "side2": { eye: [-8.5, 0.9, 0.0], target: [0, 0.6, 0], fov: 26 },
  "34r": { eye: [-4.4, 2.3, -5.4], target: [0, 0.55, -0.2], fov: 30 },
  "low": { eye: [3.6, 0.35, 4.8], target: [0, 0.5, 0.3], fov: 32 },
  "cabin": { eye: [1.6, 1.7, 1.6], target: [0.1, 0.6, -0.2], fov: 40 },
  "frontclose": { eye: [1.3, 1.3, 4.6], target: [0, 0.45, 1.0], fov: 34 },
  "rearclose": { eye: [-1.2, 1.5, -4.6], target: [0, 0.6, -1.2], fov: 34 },
  "frontlow": { eye: [1.8, 0.5, 6.5], target: [0, 0.3, 0.6], fov: 30 },
  "backlow": { eye: [-1.6, 0.65, -6.6], target: [0, 0.4, -0.5], fov: 30 },
  "topclose": { eye: [0.01, 5.2, -1.6], target: [0, 0.5, -0.4], fov: 34 },
  "cabinside": { eye: [4.2, 1.5, 1.6], target: [0, 0.6, 0.3], fov: 30 },
  "hood": { eye: [1.6, 1.9, 2.6], target: [0, 0.75, 1.0], fov: 34 },
  "tail": { eye: [1.0, 1.1, -3.6], target: [0, 0.6, -1.3], fov: 30 },
  "hatch": { eye: [1.5, 2.3, -2.6], target: [0, 0.55, -0.6], fov: 30 },
};
const V = process.env.EYE ? { eye: process.env.EYE.split(",").map(Number), target: (process.env.TGT||"0,0.55,0").split(",").map(Number), fov: Number(process.env.FOV||30) } : VIEWS[view];
if (!V) { console.error("unknown view", view, Object.keys(VIEWS)); process.exit(1); }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

const fwd = norm(sub(V.target, V.eye));
const right = norm(cross(fwd, [0, 1, 0]));
const upv = cross(right, fwd);
const fl = (H / 2) / Math.tan((V.fov * Math.PI / 180) / 2);

const rgb = new Float32Array(W * H * 3);
const zb = new Float32Array(W * H).fill(Infinity);
const pid = new Int32Array(W * H).fill(-1);
// background
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = y / H; rgb[(y * W + x) * 3] = 0.05 + 0.06 * (1 - t); rgb[(y * W + x) * 3 + 1] = 0.06 + 0.07 * (1 - t); rgb[(y * W + x) * 3 + 2] = 0.08 + 0.09 * (1 - t); }

// ground plane grid
const groundHit = new Float32Array(W * H).fill(0);
// simple ground draw: ray from eye through pixel to y=0
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = (x - W / 2) / fl, dy = -(y - H / 2) / fl;
  const rd = [fwd[0] + right[0] * dx + upv[0] * dy, fwd[1] + right[1] * dx + upv[1] * dy, fwd[2] + right[2] * dx + upv[2] * dy];
  if (rd[1] >= -1e-4) continue;
  const t = -V.eye[1] / rd[1];
  const gx = V.eye[0] + rd[0] * t, gz = V.eye[2] + rd[2] * t;
  const chk = (Math.floor(gx * 2) + Math.floor(gz * 2)) & 1;
  const fade = Math.max(0, 1 - t / 26);
  const base = chk ? 0.16 : 0.10;
  const base2 = chk ? 0.17 : 0.11;
  rgb[(y * W + x) * 3] = 0.05 + base * fade; rgb[(y * W + x) * 3 + 1] = 0.06 + base * fade; rgb[(y * W + x) * 3 + 2] = 0.08 + base2 * fade;
  zb[y * W + x] = t; groundHit[y * W + x] = 1;
}

const lightDir = norm([0.5, 0.85, 0.45]);
const light2 = norm([-0.6, 0.4, -0.6]);

function hsv(i) { const h = (i * 0.61803398875) % 1; const s = 0.75, v = 0.95; const k = (n) => (n + h * 6) % 6; const f = (n) => v - v * s * Math.max(0, Math.min(k(n), 4 - k(n), 1)); return [f(5), f(3), f(1)]; }

parts.forEach((p, pi) => {
  const highlighted = (ONLY && !OVERLAY) ? ONLY.has(p.node) : false;
  const dimmed = ONLY && !OVERLAY && !highlighted;
  for (let f = 0; f < p.faces; f++) {
    const ia = p.idx[f * 3], ib = p.idx[f * 3 + 1], ic = p.idx[f * 3 + 2];
    const A = [p.pos[ia * 3], p.pos[ia * 3 + 1], p.pos[ia * 3 + 2]];
    const B = [p.pos[ib * 3], p.pos[ib * 3 + 1], p.pos[ib * 3 + 2]];
    const C = [p.pos[ic * 3], p.pos[ic * 3 + 1], p.pos[ic * 3 + 2]];
    const n = norm(cross(sub(B, A), sub(C, A)));
    // project
    const proj = (P) => {
      const rel = sub(P, V.eye);
      const z = dot(rel, fwd);
      return [W / 2 + (dot(rel, right) / z) * fl, H / 2 - (dot(rel, upv) / z) * fl, z];
    };
    const pa = proj(A), pb = proj(B), pc = proj(C);
    if (pa[2] <= 0.05 || pb[2] <= 0.05 || pc[2] <= 0.05) continue;
    const minx = Math.max(0, Math.floor(Math.min(pa[0], pb[0], pc[0])));
    const maxx = Math.min(W - 1, Math.ceil(Math.max(pa[0], pb[0], pc[0])));
    const miny = Math.max(0, Math.floor(Math.min(pa[1], pb[1], pc[1])));
    const maxy = Math.min(H - 1, Math.ceil(Math.max(pa[1], pb[1], pc[1])));
    if (minx > maxx || miny > maxy) continue;
    const area = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1]);
    if (Math.abs(area) < 1e-9) continue;
    const ndl = Math.abs(dot(n, lightDir));
    const ndl2 = Math.max(0, dot(n, light2));
    const viewDir = norm(sub(V.eye, A));
    const rim = Math.pow(1 - Math.min(1, Math.abs(dot(n, viewDir))), 2) * 0.35;
    let col = p.color;
    let R, G, Bc;
    if (IDS) { [R, G, Bc] = hsv(pi + 1); if (dimmed) { R = 0.25; G = 0.25; Bc = 0.25; } }
    else {
      const sh = 0.18 + 0.72 * ndl + 0.22 * ndl2 + rim;
      const spec = Math.pow(Math.max(0, dot(norm(sub(lightDir, viewDir.map((v) => -v))), n)), 40) * 0.25;
      R = col[0] * sh + spec; G = col[1] * sh + spec; Bc = col[2] * sh + spec;
      if (highlighted) { R = 0.95; G = 0.16; Bc = 0.2; }
      else if (dimmed) { const g = (R + G + Bc) / 3 * 0.5; R = g; G = g; Bc = g; }
    }
    // edge darkening for readability (fake)
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5, py = y + 0.5;
      const w0 = ((pb[0] - px) * (pc[1] - py) - (pc[0] - px) * (pb[1] - py)) / area;
      const w1 = ((pc[0] - px) * (pa[1] - py) - (pa[0] - px) * (pc[1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
      const z = w0 * pa[2] + w1 * pb[2] + w2 * pc[2];
      const k = y * W + x;
      if (z < zb[k]) {
        zb[k] = z; groundHit[k] = 0; pid[k] = pi;
        const e = Math.max(w0, w1, w2);
        const edge = e < 0.985 ? 0.72 : 1;
        rgb[k * 3] = Math.min(1, R * edge); rgb[k * 3 + 1] = Math.min(1, G * edge); rgb[k * 3 + 2] = Math.min(1, Bc * edge);
      }
    }
  }
});


// --- draw index labels at visible centroids (needs --ids pass: pid holds part idx) ---
if (LABELS) {
  const FONT = {
    "0": ["111","101","101","101","111"], "1": ["010","110","010","010","111"], "2": ["111","001","111","100","111"],
    "3": ["111","001","111","001","111"], "4": ["101","101","111","001","001"], "5": ["111","100","111","001","111"],
    "6": ["111","100","111","101","111"], "7": ["111","001","010","010","010"], "8": ["111","101","111","101","111"],
    "9": ["111","101","111","001","111"],
  };
  const acc = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const pi = pid[y * W + x];
    if (pi < 0) continue;
    const a = acc.get(pi) ?? { sx: 0, sy: 0, n: 0, minx: 1e9, maxx: -1e9, miny: 1e9, maxy: -1e9 };
    a.sx += x; a.sy += y; a.n++;
    if (x < a.minx) a.minx = x; if (x > a.maxx) a.maxx = x; if (y < a.miny) a.miny = y; if (y > a.maxy) a.maxy = y;
    acc.set(pi, a);
  }
  const S = 3; // pixel scale of font
  const set = (x, y, r, g, b) => { if (x >= 0 && x < W && y >= 0 && y < H) { const k = (y * W + x) * 3; rgb[k] = r; rgb[k+1] = g; rgb[k+2] = b; } };
  for (const [pi, a] of acc) {
    if (a.n < 220) continue; // skip tiny slivers
    const text = String(pi + 1);
    const cw = 4 * S, chh = 7 * S;
    const tw = text.length * cw + 2 * S, th = chh + 2 * S;
    let cx = Math.round(a.sx / a.n), cy = Math.round(a.sy / a.n);
    cx = Math.max(tw / 2 + 2, Math.min(W - tw / 2 - 2, cx));
    cy = Math.max(th / 2 + 2, Math.min(H - th / 2 - 2, cy));
    for (let y = cy - th / 2; y < cy + th / 2; y++) for (let x = cx - tw / 2; x < cx + tw / 2; x++) set(Math.round(x), Math.round(y), 0.02, 0.02, 0.02);
    let ox = Math.round(cx - tw / 2 + S);
    for (const ch of text) {
      const g = FONT[ch];
      for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 3; gx++) if (g[gy][gx] === "1") {
        for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) set(ox + gx * S + dx, Math.round(cy - chh / 2 + S) + gy * S + dy, 1, 1, 1);
      }
      ox += cw;
    }
  }
  const leg = [...acc.entries()].sort((a, b) => (a[0] - b[0])).map(([pi, a]) => `${String(pi + 1).padStart(3)} ${parts[pi].node} (px ${a.n})`).join("\n");
  fs.writeFileSync(`/tmp/r8work/${view}-legend.txt`, leg + "\n");
}


if (ONLY) {
  let sx=0, sy=0, n=0, minx=1e9, maxx=-1e9, miny=1e9, maxy=-1e9;
  for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const pi = pid[y*W+x];
    if (pi>=0 && ONLY.has(parts[pi].node)) { sx+=x; sy+=y; n++; if(x<minx)minx=x; if(x>maxx)maxx=x; if(y<miny)miny=y; if(y>maxy)maxy=y; }
  }
  console.log(`HL pixels=${n} bbox=${minx},${miny},${maxx},${maxy} centroid=${n?Math.round(sx/n):-1},${n?Math.round(sy/n):-1}`);
}


if (OVERLAY && ONLY) {
  // draw ONLY parts in pink with depth test disabled, on top of rendered image
  for (const p of parts) {
    if (!ONLY.has(p.node)) continue;
    for (let f = 0; f < p.faces; f++) {
      const ia = p.idx[f*3], ib = p.idx[f*3+1], ic = p.idx[f*3+2];
      const A=[p.pos[ia*3],p.pos[ia*3+1],p.pos[ia*3+2]], B=[p.pos[ib*3],p.pos[ib*3+1],p.pos[ib*3+2]], C=[p.pos[ic*3],p.pos[ic*3+1],p.pos[ic*3+2]];
      const proj=(P)=>{const rel=sub(P,V.eye); const z=dot(rel,fwd); return [W/2+(dot(rel,right)/z)*fl, H/2-(dot(rel,upv)/z)*fl, z];};
      const pa=proj(A), pb=proj(B), pc=proj(C);
      if(pa[2]<=0.05||pb[2]<=0.05||pc[2]<=0.05) continue;
      const minx=Math.max(0,Math.floor(Math.min(pa[0],pb[0],pc[0]))), maxx=Math.min(W-1,Math.ceil(Math.max(pa[0],pb[0],pc[0])));
      const miny=Math.max(0,Math.floor(Math.min(pa[1],pb[1],pc[1]))), maxy=Math.min(H-1,Math.ceil(Math.max(pa[1],pb[1],pc[1])));
      if(minx>maxx||miny>maxy) continue;
      const area=(pb[0]-pa[0])*(pc[1]-pa[1])-(pc[0]-pa[0])*(pb[1]-pa[1]);
      if(Math.abs(area)<1e-9) continue;
      for(let y=miny;y<=maxy;y++) for(let x=minx;x<=maxx;x++){
        const px=x+0.5, py=y+0.5;
        const w0=((pb[0]-px)*(pc[1]-py)-(pc[0]-px)*(pb[1]-py))/area;
        const w1=((pc[0]-px)*(pa[1]-py)-(pa[0]-px)*(pc[1]-py))/area;
        const w2=1-w0-w1;
        if(w0<-1e-6||w1<-1e-6||w2<-1e-6) continue;
        const k=(y*W+x)*3;
        rgb[k]=Math.min(1, rgb[k]*0.45+0.6); rgb[k+1]=Math.min(1, rgb[k+1]*0.45+0.05); rgb[k+2]=Math.min(1, rgb[k+2]*0.45+0.12);
      }
    }
  }
}

// PNG encode
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, "ascii"), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
const raw = Buffer.alloc(H * (W * 3 + 1));
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) raw[y * (W * 3 + 1) + 1 + x * 3 + c] = Math.max(0, Math.min(255, Math.round(Math.pow(rgb[(y * W + x) * 3 + c], 1 / 2.2) * 255))); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
fs.writeFileSync(out, png);

// visible pixel counts
const counts = new Map();
for (let k = 0; k < W * H; k++) if (pid[k] >= 0) counts.set(pid[k], (counts.get(pid[k]) ?? 0) + 1);
const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);
const txt = `/tmp/r8work/${view}-visible.txt`;
fs.writeFileSync(txt, list.map(([pi, n]) => `${String(n).padStart(6)}  ${(IDS ? "#" + (pi + 1) + " " : "")}${parts[pi].node}`).join("\n") + "\n");
console.log(`wrote ${out}; visible parts ${list.length}; top:`, list.slice(0, 8).map(([pi, n]) => `${parts[pi].node}:${n}`).join(" | "));
console.log(`parts with 0 visible px: ${parts.filter((_, i) => !counts.has(i)).map((p) => p.node).join(", ") || "(none)"}`);
