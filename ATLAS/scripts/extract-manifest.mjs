// Ekstrahuje statyczny manifest modelu z pliku GLB — bez zależności.
//
//   node scripts/extract-manifest.mjs            # public/models/audi-r8.glb -> public/data/manifest.json
//   node scripts/extract-manifest.mjs <glb> <out.json>
//
// Manifest jest commitowany (public/data/manifest.json) i służy do:
//   1) kontroli spójności w CI (scripts/verify-model.mjs): liczba części, trójkąty, materiały,
//   2) rankingu najcięższych części i filtrów „po materiale” w UI (dane są dostępne
//      natychmiast, jeszcze przed dekodowaniem Draco w przeglądarce).
//
// Uwaga: geometria w audi-r8.glb jest skompresowana Draco, więc pozycje wierzchołków
// nie są czytane — używamy accessorów `min`/`max` (obowiązkowych dla POSITION w glTF),
// przeliczonych przez macierze świata węzłów.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

export function readGlbStats(file) {
  const buf = fs.readFileSync(file);
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error(`${file}: to nie jest plik GLB`);
  const total = buf.readUInt32LE(8);
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  if (jsonType !== 0x4e4f534a) throw new Error(`${file}: brak chunku JSON`);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString("utf8"));

  // —— macierze 4x4 (kolumnowo, jak w glTF) ——
  const mul = (a, b) => {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
        o[c * 4 + r] = s;
      }
    }
    return o;
  };
  const fromNode = (n) => {
    if (n.matrix) return n.matrix.slice();
    const [tx, ty, tz] = n.translation ?? [0, 0, 0];
    const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
    const [sx, sy, sz] = n.scale ?? [1, 1, 1];
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    return [
      (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
      (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
      (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
      tx, ty, tz, 1,
    ];
  };
  const apply = (m, p) => [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];

  const nodes = gltf.nodes ?? [];
  const parent = new Array(nodes.length).fill(-1);
  nodes.forEach((n, i) => (n.children ?? []).forEach((c) => (parent[c] = i)));
  const world = new Array(nodes.length);
  const worldOf = (i) => {
    if (world[i]) return world[i];
    const local = fromNode(nodes[i]);
    world[i] = parent[i] >= 0 ? mul(worldOf(parent[i]), local) : local;
    return world[i];
  };
  const pathOf = (i) => {
    const out = [];
    for (let c = i; c >= 0; c = parent[c]) out.unshift(nodes[c].name || `node_${c}`);
    return out;
  };

  const parts = [];
  let tris = 0;
  let verts = 0;
  const gmin = [Infinity, Infinity, Infinity];
  const gmax = [-Infinity, -Infinity, -Infinity];

  nodes.forEach((node, i) => {
    if (node.mesh === undefined) return;
    const mesh = gltf.meshes[node.mesh];
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    let partTris = 0;
    let partVerts = 0;
    const materials = [];
    const w = worldOf(i);
    for (const prim of mesh.primitives) {
      const pos = gltf.accessors[prim.attributes.POSITION];
      const idx = prim.indices !== undefined ? gltf.accessors[prim.indices] : null;
      partTris += Math.round((idx ? idx.count : pos.count) / 3);
      partVerts += pos.count;
      if (prim.material !== undefined) materials.push(gltf.materials[prim.material].name);
      // 8 narożników lokalnego AABB -> AABB świata
      const lo = pos.min, hi = pos.max;
      for (let k = 0; k < 8; k++) {
        const pt = [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]];
        const q = apply(w, pt);
        for (let d = 0; d < 3; d++) {
          if (q[d] < min[d]) min[d] = q[d];
          if (q[d] > max[d]) max[d] = q[d];
        }
      }
    }
    for (let d = 0; d < 3; d++) {
      if (min[d] < gmin[d]) gmin[d] = min[d];
      if (max[d] > gmax[d]) gmax[d] = max[d];
    }
    tris += partTris;
    verts += partVerts;
    const full = pathOf(i);
    parts.push({
      node: node.name || `node_${i}`,
      mesh: mesh.name || node.name || `mesh_${node.mesh}`,
      group: full.length >= 2 ? full[full.length - 2] : "",
      path: full.join("/"),
      material: materials[0] ?? "",
      materials,
      tris: partTris,
      verts: partVerts,
      min: min.map((v) => +v.toFixed(3)),
      max: max.map((v) => +v.toFixed(3)),
    });
  });

  const bytes = buf.length;
  return {
    file: path.basename(file),
    bytes,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
    generator: gltf.asset?.generator ?? null,
    copyright: gltf.asset?.copyright ?? null,
    extensionsUsed: gltf.asset ? gltf.extensionsUsed ?? [] : [],
    stats: {
      nodes: nodes.length,
      meshes: (gltf.meshes ?? []).length,
      materials: (gltf.materials ?? []).length,
      textures: (gltf.textures ?? []).length,
      images: (gltf.images ?? []).length,
      animations: (gltf.animations ?? []).length,
      parts: parts.length,
      tris,
      verts,
    },
    bbox: { min: gmin.map((v) => +v.toFixed(3)), max: gmax.map((v) => +v.toFixed(3)) },
    materials: (gltf.materials ?? []).map((m) => m.name),
    parts: parts.sort((a, b) => a.path.localeCompare(b.path, "en", { numeric: true })),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const src = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.join(root, "public", "models", "audi-r8.glb");
  const out = process.argv[3]
    ? path.resolve(process.argv[3])
    : path.join(root, "public", "data", "manifest.json");
  if (!fs.existsSync(src)) {
    console.error(`extract-manifest: brak pliku ${src}`);
    process.exit(1);
  }
  const manifest = readGlbStats(src);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(manifest, null, 1) + "\n", "utf8");
  console.log(
    `manifest: ${path.relative(root, out)} — ${manifest.stats.parts} części, ` +
      `${manifest.stats.tris.toLocaleString("pl-PL")} trójkątów, ${manifest.stats.materials} materiałów, ` +
      `${(manifest.bytes / 1024).toFixed(0)} kB`,
  );
}
