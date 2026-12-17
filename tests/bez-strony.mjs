// Test projektu BEZ-STRONY (schemat pozyskiwania firm bez strony WWW).
// Uruchom: `node tests/bez-strony.mjs`.
//
// Test nie wymaga sieci ani zależności — pilnuje integralności schematu
// (pliki, fazy w README), szablonów oferty oraz bazy leadów (data/leads.json):
// unikalne id, statusy z dozwolonych zbiorów, daty ISO, źródła z URL https,
// kontakt telefoniczny lub e-mail, brak strony potwierdzony statusem.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const dir = path.join(repo, 'BEZ-STRONY');

const STRONA = new Set(['brak', 'tylko-social', 'martwa', 'dziala', 'nieznany']);
const LEJAK = new Set([
  'nowy', 'zweryfikowany', 'skontaktowany', 'follow-up',
  'oferta', 'klient', 'odrzucony', 'nieaktualny',
]);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const TELEFON = /^\+?[\d\s()-]{9,}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

// --- schemat: pliki projektu ---
for (const f of [
  'README.md',
  'ZBIERANIE.md',
  'LISTA.md',
  'SZKICE-TRESCI.md',
  'demos/index.html',
  'demos/alemar/index.html',
  'demos/dax/index.html',
  'demos/krzeczkowski/index.html',
  'data/leads.json',
  'templates/email-pierwszy-kontakt.md',
  'templates/email-followup.md',
]) {
  assert.ok(fs.existsSync(path.join(dir, f)), `brak pliku BEZ-STRONY/${f}`);
}

// --- schemat: README opisuje wszystkie fazy lejka i zasady ---
const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
for (const faza of ['RESEARCH', 'WERYFIKACJA', 'BAZA', 'OFERTA', 'DEMO', 'FOLLOW-UP']) {
  assert.ok(readme.includes(faza), `README opisuje fazę ${faza}`);
}
assert.ok(readme.includes('RODO'), 'README ma zasady RODO');
assert.ok(/nie jest\*\* publikowany na GitHub Pages|nie na Pages/i.test(readme),
  'README zaznacza, że projekt nie idzie na GitHub Pages');

// --- baza leadów ---
const db = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'leads.json'), 'utf8'));

assert.equal(db.meta.projekt, 'BEZ-STRONY');
assert.match(db.meta.generowane, ISO, 'meta.generowane w formacie ISO');
assert.ok(Array.isArray(db.meta.kampanie) && db.meta.kampanie.length >= 1,
  'meta.kampanie: min. 1 kampania');
for (const k of db.meta.kampanie) {
  assert.ok(k.id && k.branza && k.miasto, `kampania ${k.id}: id/branza/miasto`);
}

assert.ok(Array.isArray(db.leady) && db.leady.length >= 5,
  'baza ma min. 5 leadów (PoC)');
const ids = new Set();
for (const l of db.leady) {
  const opis = `lead ${l.id ?? '(bez id)'}`;
  assert.ok(l.id && /^[a-z0-9-]+$/.test(l.id), `${opis}: id w formacie slug`);
  assert.ok(!ids.has(l.id), `${opis}: id unikalne`);
  ids.add(l.id);
  assert.ok(db.meta.kampanie.some((k) => k.id === l.kampania),
    `${opis}: kampania ${l.kampania} istnieje w meta`);
  assert.ok(l.nazwa && l.nazwa.length > 2, `${opis}: nazwa`);
  assert.ok(l.branza && l.miasto && l.adres, `${opis}: branza/miasto/adres`);

  // strona: lead „bez strony" musi mieć status z dozwolonego zbioru i datę
  assert.ok(STRONA.has(l.strona?.status), `${opis}: strona.status w zbiorze`);
  // UWAGA (2026-12-17): lead moze miec strone 'dziala'/'tylko-social', jesli jest
  // slaba/wspolna (patrz Krzeczkowski -> chlodnica.pl) — wtedy oferta = profesjonalna
  // strona wlasna. Twardy warunek "bez strony" dotyczy tylko kwalifikacji pierwotnej.
  assert.match(l.strona?.sprawdzone ?? '', ISO, `${opis}: strona.sprawdzone ISO`);
  assert.ok(l.strona.sygnal, `${opis}: odnotowany sygnał „bez strony"`);

  // źródła: min. 1, każde z https i datą
  assert.ok(Array.isArray(l.zrodla) && l.zrodla.length >= 1, `${opis}: min. 1 źródło`);
  for (const z of l.zrodla) {
    assert.ok(z.serwis, `${opis}: źródło ma serwis`);
    assert.match(z.url ?? '', /^https:\/\//, `${opis}: URL źródła po https`);
    assert.match(z.pobrano ?? '', ISO, `${opis}: data pobrania źródła ISO`);
  }

  // kontakt: telefon lub e-mail (bez tego lead jest niezdatny do kontaktu)
  const t = l.kontakt?.telefon;
  const e = l.kontakt?.email;
  assert.ok((t && TELEFON.test(t)) || (e && EMAIL.test(e)),
    `${opis}: telefon lub e-mail do kontaktu`);

  assert.ok(LEJAK.has(l.status), `${opis}: status lejka w zbiorze`);
  assert.ok(Array.isArray(l.kontakt_historia), `${opis}: kontakt_historia to tablica`);
}

// --- wzbogacenie leadów: dane rejestrowe, social, galerie zdjęć ---
for (const l of db.leady) {
  const opis = `lead ${l.id}`;
  if (l.galeria !== undefined) {
    // pusta galeria = sprawdzone i brak (foto do zrobienia) — dozwolone;
    // niepusta = wpisy z URL, opisem i zrodlem
    assert.ok(Array.isArray(l.galeria),
      `${opis}: galeria to tablica`);
    for (const g of l.galeria) {
      assert.match(g.url ?? '', /^https:\/\//, `${opis}: URL zdjęcia po https`);
      assert.ok(g.opis && g.zrodlo, `${opis}: zdjęcie ma opis i źródło`);
    }
  }
  if (l.dane_rejestrowe?.nip) {
    assert.match(l.dane_rejestrowe.nip, /^\d{10}$/, `${opis}: NIP ma 10 cyfr`);
  }
  // oferta: krotki opis "co robi" + lista uslug (katalogi / zrodla wlasne)
  assert.ok(l.oferta?.profil && l.oferta.profil.length > 10, `${opis}: oferta.profil`);
  assert.ok(Array.isArray(l.oferta.uslugi) && l.oferta.uslugi.length >= 1,
    `${opis}: oferta.uslugi`);
  assert.ok(typeof l.oferta.opis_wlasny === 'boolean', `${opis}: oferta.opis_wlasny`);
}
const alemar = db.leady.find((l) => l.id === 'waw-targowek-001');
assert.ok(alemar?.galeria?.length === 3, 'Alemar: galeria 3 zdjęć z karty pkt.pl');
assert.ok(alemar?.dane_rejestrowe?.nip, 'Alemar: NIP z karty pkt.pl');
assert.ok(alemar?.social?.google_maps?.startsWith('https://maps.google.com/'),
  'Alemar: link Google My Business');

// --- demos: trzy strony roznicowane stylowo ---
for (const [plik, tel] of [
  ['demos/alemar/index.html', '513 226 047'],
  ['demos/dax/index.html', '502 419 867'],
  ['demos/krzeczkowski/index.html', '607 081 490'],
]) {
  const d = fs.readFileSync(path.join(dir, plik), 'utf8');
  assert.ok(d.includes('tel:+48'), `${plik}: link telefoniczny`);
  assert.ok(d.includes(tel), `${plik}: numer ${tel}`);
  assert.ok(d.includes('Demo robocze'), `${plik}: notka demo robocze`);
  assert.ok(d.includes('noindex'), `${plik}: meta robots noindex (publikacja testowa)`);
  assert.ok(d.includes('maps.google.com/maps'), `${plik}: mapa Google`);
  assert.ok(d.includes('<form'), `${plik}: formularz kontaktowy`);
  assert.ok(d.includes('gsap'), `${plik}: animacje GSAP`);
  assert.ok(/img\/[a-z-]+\.jpg/.test(d), `${plik}: lokalne zdjecia stokowe img/`);
  const img = d.match(/img\/([a-z-]+\.jpg)/);
  assert.ok(fs.existsSync(path.join(dir, path.dirname(plik), 'img', img[1])),
    `${plik}: plik ${img[1]} istnieje`);
}

// --- SZKICE-TRESCI.md: gotowe copy dla firm przykladowych ---
const szkice = fs.readFileSync(path.join(dir, 'SZKICE-TRESCI.md'), 'utf8');
for (const slowo of ['Alemar', 'LPG', 'szkic', 'UZUPEŁNIĆ']) {
  assert.ok(szkice.includes(slowo), `SZKICE-TRESCI.md zawiera: ${slowo}`);
}

// --- ZBIERANIE.md: audyt ściągania informacji i zdjęć ---
const zbieranie = fs.readFileSync(path.join(dir, 'ZBIERANIE.md'), 'utf8');
for (const slowo of ['image_search', 'NIP', 'Galeria', 'Google My Business']) {
  assert.ok(zbieranie.includes(slowo), `ZBIERANIE.md opisuje: ${slowo}`);
}

// --- szablony oferty mają placeholdery pod personalizację ---
for (const t of ['templates/email-pierwszy-kontakt.md', 'templates/email-followup.md']) {
  const s = fs.readFileSync(path.join(dir, t), 'utf8');
  assert.ok(s.includes('{{nazwa}}'), `${t}: placeholder {{nazwa}}`);
  assert.ok(s.includes('{{demo_url}}'), `${t}: placeholder {{demo_url}}`);
}

// --- analiza rynkowa: Warszawa, mechanika, 50 warsztatów ---
const an = JSON.parse(
  fs.readFileSync(path.join(dir, 'analizy', 'warszawa-mechanik-50.json'), 'utf8'));
assert.equal(an.meta.projekt, 'BEZ-STRONY');
assert.equal(an.meta.typ, 'analiza-rynkowa');
assert.match(an.meta.data, ISO, 'meta.data analizy ISO');
assert.equal(an.firmy.length, 50, 'analiza ma dokładnie 50 firm');
const WWW = new Set(['brak', 'jest', 'nieznany']);
const widziane = new Set();
let bezStrony = 0;
let bezStronyZKontaktem = 0;
for (const f of an.firmy) {
  const opis = `firma #${f.lp ?? f.nazwa}`;
  assert.ok(f.nazwa && f.adres, `${opis}: nazwa i adres (50 adresów)`);
  assert.ok(WWW.has(f.www?.status), `${opis}: www.status w zbiorze`);
  assert.ok(f.www?.sygnal, `${opis}: odnotowany sygnał www`);
  assert.ok(Array.isArray(f.zrodla) && f.zrodla.length >= 1, `${opis}: min. 1 źródło`);
  for (const z of f.zrodla) {
    assert.match(z.url ?? '', /^https:\/\//, `${opis}: URL źródła po https`);
    assert.match(z.pobrano ?? '', ISO, `${opis}: data pobrania ISO`);
  }
  const klucz = `${f.nazwa}|${f.adres}`;
  assert.ok(!widziane.has(klucz), `${opis}: brak duplikatu nazwa+adres`);
  widziane.add(klucz);
  if (f.www.status === 'brak') {
    bezStrony++;
    if (f.kontakt?.telefon || f.kontakt?.email) bezStronyZKontaktem++;
  }
}
assert.equal(an.statystyki.firm, 50, 'statystyki: liczba firm');
assert.equal(an.statystyki.bez_strony, bezStrony, 'statystyki bez_strony zgodne z danymi');
assert.equal(an.statystyki.bez_strony_z_kontaktem, bezStronyZKontaktem,
  'statystyki bez_strony_z_kontaktem zgodne z danymi');
assert.ok(bezStrony >= 20, 'w próbie min. 20 firm bez strony (potwierdzenie sygnału)');

const zTelefonem = db.leady.filter((l) => l.kontakt?.telefon).length;
const zMailem = db.leady.filter((l) => l.kontakt?.email).length;
console.log(
  `OK — BEZ-STRONY: ${db.leady.length} leadów ` +
  `(${zTelefonem} z telefonem, ${zMailem} z e-mailem), ` +
  `${db.meta.kampanie.length} kampania(e), analiza: 50 firm ` +
  `(${bezStrony} bez strony, ${bezStronyZKontaktem} z kontaktem), ` +
  `schemat i szablony na miejscu.`
);
