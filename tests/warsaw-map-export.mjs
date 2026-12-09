/**
 * Test logiki rysowania zrzutu mapy (warsaw-map/js/map-export.js).
 *
 * jsdom nie ma canvasa, więc test podstawia ctx, który ZAPISUJE wywołania.
 * Dzięki temu sprawdzamy nie „czy funkcja istnieje", tylko czy render naprawdę
 * rysuje: kafelki podkładu, pinezki, granice dzielnic, rzekę i skalę.
 * Sprawdzono nim realny błąd: `coords.multiplyBy` nie istnieje na zwykłym
 * obiekcie {x,y,z}, który daje Leaflet.
 *
 *     node tests/warsaw-map-export.mjs
 *
 * Wyjście: 0 = OK, 1 = błąd asercji, 2 = brak jsdom.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(path.join(ROOT, 'warsaw-map/index.html'), 'utf8');
const calls = [];
const makeCtx = () => new Proxy({}, {
  get(t, k) {
    if (k === 'canvas') return { width: 800, height: 600 };
    if (['fillRect','beginPath','moveTo','lineTo','closePath','stroke','fill','arc','ellipse','save','restore','scale','drawImage','fillText','setTransform'].includes(k))
      return (...a) => calls.push([k, ...a.map(x => typeof x === 'object' ? '[obj]' : x)]);
    return () => {};
  },
  set() { return true; },
});

const dom = new JSDOM(html, { url: 'http://localhost/warsaw-map/', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = () => makeCtx();
w.HTMLCanvasElement.prototype.toBlob = (cb) => cb({ size: 123456 });
w.URL.createObjectURL = () => 'blob:stub';
w.URL.revokeObjectURL = () => {};
w.scrollTo = () => {};

// minimalny Leaflet-zamiennik z realnym map.project (Web Mercator)
const L = {
  map: () => ({
    getSize: () => ({ x: 800, y: 600, divideBy: (n) => ({ x: 800 / n, y: 600 / n }) }),
    getZoom: () => 12, getCenter: () => ({ lat: 52.2297, lng: 21.0122 }),
    project: (ll, z) => {
      const s = 256 * Math.pow(2, z);
      const lat = ll.lat !== undefined ? ll.lat : ll.y;
      const lng = ll.lng !== undefined ? ll.lng : ll.x;
      const x = ((lng + 180) / 360) * s;
      const sin = Math.sin((lat * Math.PI) / 180);
      const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s;
      return { x, y, subtract: (p) => ({ x: x - p.x, y: y - p.y }) };
    },
    setView(){}, on(){}, fitBounds(){}, createPane: () => ({ style: {}, appendChild(){} }),
    removeLayer(){}, addLayer(){},
  }),
  tileLayer: () => ({ on(){}, addTo(){ return this; }, getTileSize: () => ({ x: 256 }), _tiles: {}, _url: 'x' }),
  layerGroup: () => ({ addTo(){ return this; }, clearLayers(){}, eachLayer(){} }),
  control: { scale: () => ({ addTo(){} }) },
  divIcon: () => ({}), point: (x, y) => ({ x, y }), marker: () => ({ addTo(){ return this; }, getLatLng: () => ({ lat: 52.23, lng: 21.01 }), getElement: () => null, bindPopup(){ return this; }, on(){} }),
};
w.L = L;

w.eval(fs.readFileSync(path.join(ROOT, 'warsaw-map/js/map-export.js'), 'utf8'));
const Exporter = w.WM.MapExporter;

// widok z dwoma kafelkami i dwiema pinezkami
const view = {
  map: L.map(),
  tiles: { _url: 't', _tiles: {
    a: { coords: { x: 1, y: 1, z: 12 }, el: { getAttribute: () => 'tile-a.png' } },
    b: { coords: { x: 2, y: 1, z: 12 }, el: { getAttribute: () => 'tile-b.png' } },
  }, getTileSize: () => ({ x: 256 }) },
  markers: new Map([['a', { getLatLng: () => ({ lat: 52.23, lng: 21.01 }), getElement: () => null }]]),
  districtLayer: { eachLayer: (fn) => fn({ getLatLngs: () => [[{lat:52.2,lng:21.0},{lat:52.24,lng:21.03},{lat:52.26,lng:21.05}]] }) },
  riverLayer: { eachLayer: (fn) => fn({ getLatLngs: () => [{lat:52.24,lng:21.02},{lat:52.25,lng:21.03}] }) },
  base: 'satellite', active: 'a',
};
w.WM.store = { db: { locations: [{ id:'a', precision:'real', _cat:{ glyph:'♜', color:'#c9a227' } }] } };

// obraz kafelka: Image nie ładuje nic w jsdom, więc podstawiamy udawany sukces
w.Image = class { set src(v){ this._s=v; setTimeout(()=>this.onload&&this.onload(),0);} get src(){return this._s;} };

const out = await new Exporter(view).render();
const kinds = {};
calls.forEach(([k]) => kinds[k] = (kinds[k]||0)+1);
console.log('kafelki użyte:', out.tiles, '| nieudane:', out.failed);
console.log('drawImage:', kinds.drawImage||0, '| fillText (glify+skala):', kinds.fillText||0);
console.log('stroke (granice+rzeka+skala):', kinds.stroke||0, '| arc (pinezki):', kinds.arc||0);
const ok = (kinds.drawImage===2) && (kinds.arc>=1) && (kinds.stroke>=2) && (kinds.fillText>=2);
console.log(ok ? 'PASS: renderuje kafelki, pinezki, granice i skalę' : 'FAIL');
process.exit(ok?0:1);
