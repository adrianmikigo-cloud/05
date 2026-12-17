# Ściąganie informacji i zdjęć — audyt możliwości

**Stan:** 2026-12-17 · **Kampania:** `waw-mechanika-2026-12` ·
**Cel:** dopracować Fazę 1–2 schematu (research + weryfikacja) — maksimum
informacji i **prawdziwych zdjęć** o każdej firmie, zanim ktokolwiek zacznie
budować stronę.

## 1. Co daje jedna karta katalogu (wzorzec: karta pkt.pl)

Karta firmy w pkt.pl (sprawdzone na leadzie Alemar) to obecnie najbogatsze
pojedyncze źródło — jedno `fetch_page` wyciąga:

| Pole | Przykład (Alemar) |
|---|---|
| Nazwa + opis działalności | Alemar Auto Serwis i Wulkanizacja… |
| Adres z kodem pocztowym | ul. Łodygowa 43, 03-687 Warszawa |
| Telefon / e-mail | 513 226 047 · marek.slodkowicz@gmail.com |
| Status strony WWW | brak linku www → „bez strony" |
| **Dane rejestrowe: NIP, REGON** | 7712816776 · 383772310 |
| **Rok założenia** | 2019 |
| **Link Google My Business** | maps.google.com/maps?cid=… → wizytówka Google + zdjęcia |
| **Galeria zdjęć (z opisami!)** | 3 foto: „naprawa samochodów", „serwis olejowy", „wymiana kół" |
| **Oferta / zakres usług** | gotowy tekst na stronę (LPG, klimatyzacja, zawieszenie…) |
| Godziny pracy, opinie (Google) | Pn–Pt 08:00–17:00, oceny z Google |

Karta **Panorama Firm** uzupełnia: e-mail, linki social (ikona Facebook),
godziny w rozbiciu na dni, własne opinie, drugą galerię (cloudfront) i
**rok założenia**. Karta **Aleo** daje status prawny spółki (patrz pułapki).

## 2. Macierz źródeł × pola

| Źródło | Adres | Tel | E-mail | www | Godziny | Opinie | NIP/REGON | Oferta | Zdjęcia | Social | Status prawny |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pkt.pl (karta) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ galeria | ✅ GMB | — |
| Panorama Firm (karta) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ galeria | ✅ FB | — |
| Aleo | ✅ | ✅ | ✅ | — | — | — | ✅ | — | — | — | ✅ (np. „w likwidacji") |
| dobrymechanik.pl | ✅ | — | — | — | ✅ | ✅ | — | — | — | — | — |
| baza-firm.com.pl | ✅ | ✅ | — | ✅ | — | — | — | — | — | — | — |
| web_search (Google) | ✅ | fragmenty | — | ✅ | fragmenty | ✅ | — | — | ⚠️ szum | — | — |
| image_search | — | — | — | — | — | — | — | — | ✅ (gdy zaindeksowane) | — | — |
| Facebook / Instagram | — | — | — | — | — | — | — | — | ✅ publiczne | ✅ | — |
| CEIDG / KRS | ✅ | — | — | — | — | — | ✅ | PKD | — | — | ✅ |
| Właściciel (wizyta/rozmowa) | ✅ | ✅ | ✅ | — | ✅ | — | — | ✅ | ✅✅ najlepsze | ✅ | — |

## 3. Prawdziwe zdjęcia — skąd i jak

1. **Galerie na kartach katalogów (główne źródło).** Zdjęcia leżą na
   `cdn.pkt.pl` / `d32z7op07v8pur.cloudfront.net` — pełne URL-e widać na
   karcie firmy (wzorzec Alemar: `…/1_BYD26_48081612_9_.jpg` +
   miniatury `…_m.jpg`). **Ograniczenie:** `curl` z sandboxa nie dochodzi
   do tych CDN-ów (test 2026-12-17: exit 35) — więc:
   - URL-e zapisujemy w bazie (`galeria[]` w `data/leads.json`),
   - same pliki ściąga `image_search` (gdy są zaindeksowane) albo downloader
     z maszyny z pełnym dostępem.
2. **`image_search`** — szuka po nazwie/adresie firmy; zwraca plik do
   workspace + `source_url` (skąd pochodzi). **Filtr jakości:** zdjęcie
   liczymy jako „prawdziwe", tylko gdy `source_url` prowadzi do katalogu
   tej firmy albo jej domeny/FB — reszta to obce firmy i stock.
3. **Google My Business** — link jest na karcie pkt.pl (Alemar ma!).
   Zdjęcia z Maps to najbogatsze źródło foto firmy; dostęp raczej poza
   automatem (właściciel / downloader).
4. **Facebook/Instagram** — PF pokazuje ikony/linki; zdjęcia publiczne,
   ale zautomatyzowane pobieranie jest zawodne (przekierowania, login).
5. **Właściciel / wizyta** — jedyne pełne rozwiązanie dla firm bez śladu
   zdjęciowego (patrz testy: ASO Witek → 0 wyników).

## 4. Testy ściągania zdjęć — 2026-12-17

| Zapytanie (`image_search`) | Wynik |
|---|---|
| „Alemar Auto Serwis wulkanizacja Warszawa Łodygowa warsztat" | ✅ **1 prawdziwe zdjęcie** warsztatu (auto na podnośniku, z galerii pkt.pl) + 2 obce firmy (szum) |
| „AJK Integrale Warszawa Niesulicka warsztat" | ⚠️ 0 foto warsztatu; medal „Orły Motoryzacji 2018" (info do wykorzystania w ofercie!); logo Aleo z **sygnałem „w likwidacji"** |
| „ASO Witek Jankowski Oszmiańska Warszawa" | ❌ 0 wyników — firma bez śladu zdjęciowego |
| szerokie: „warsztat samochodowy Bródno Targówek" | ❌ szum (zdjęcia z newsów, obce firmy) |

Wniosek: **prawdziwe zdjęcia ma ~30–50% firm** i to w galeriach katalogów;
`image_search` je wyławia tylko wtedy, gdy są zaindeksowane. Szerokie
zapytania dają szum — zawsze szukamy po konkretnej nazwie + adresie.

## 5. Pułapki jakości danych (z dzisiejszych zbiorów)

- **Rozbieżność źródeł** — 4performance: PF ma link www, pkt.pl nie;
  rozstrzyga drugie źródło + data.
- **Duplikaty wizytówek** — A.B. Auto = „A.B. Moto" (ten sam adres/telefon);
  „Aliaksandr Poka Maxalt" i „Anatoli Poka Mix Auto Pro" (ten sam adres);
  Alltop pod dwoma adresami.
- **Status prawny spółki** — Aleo pokazało „AJK Integrale… **w likwidacji**";
  przed kontaktem weryfikować w KRS/CEIDG (nowe pole do zbierania!).
- **Martwe wizytówki** — 12 z 21 firm bez strony nie ma żadnego kontaktu
  w katalogu (patrz `analizy/warszawa-mechanik-50.md`).
- **Przycięte zrzuty** — pełne dane (np. domeny, telefony) wymagają wejścia
  na kartę firmy, nie sam listing.
- **„Zakres działalności" to nie zawsze oferta firmy** — na pkt.pl firmy
  z listingu kategorii mają IDENTYCZNĄ, standardową listę usług (mechanika:
  A.B. Moto = AJK = Matadero…; blach/lakier: Mat-Mar = Aluauto…). Opis
  napisany przez firmę siedzi w sekcjach „Oferta"/„O firmie" (Alemar —
  tekst własny z LPG/klimatyzacją; Dax — profil MaXserwis; Krzeczkowski —
  chlodnica.pl). Przy pisaniu strony: listy kategorii = punkt wyjścia,
  tekst własny = wiążący.

## 6. Rekomendowany pipeline ściągania (jeden lead = 5 kroków)

1. **Karta pkt.pl** → pełne pola + NIP/REGON + rok założenia + link GMB +
   `galeria[]` (URL-e + opisy) + oferta (tekst).
2. **Karta PF** → e-mail, FB, godziny, druga galeria, opinie.
3. **Weryfikacja:** status www (sygnały) + status prawny (Aleo/CEIDG/KRS)
   + rozbieżności między źródłami.
4. **`image_search`** „`<nazwa>` `<adres>` `<miasto>`" → dodatkowe foto;
   odfiltrować szum po `source_url`.
5. **Zapis w `data/leads.json`:** dane + `galeria[]` + `dane_rejestrowe` +
   `social` + data sprawdzenia. Brak zdjęć → notatka „foto: brak — do
   zrobienia".

## 7. Polityka mediów

- Pobrane pliki trzymamy lokalnie (`image-search/`, `BEZ-STRONY/media/`) —
  oba katalogi są w `.gitignore`; **cudzych zdjęć nie commitujemy** do repo.
- Na stronach demo: foto z katalogów tylko za zgodą właściciela lub z
  przypisaniem źródła; docelowo własne zdjęcia (sesja u klienta).
- **Zdjęcia „stokowe" na demo** — najlepiej generować obrazy AI (jak
  `demos/*/img/`): własne, bez praw osób trzecich, bezpieczne do
  commitowania i publikacji. Zdjęć ze stoków/podglądów wyszukiwarki
  NIE commitujemy (prawa autorskie).

## 8. Co mamy w tym momencie (inwentarz)

- **50 firm** w analizie (pola podstawowe + status www + źródła + daty) —
  `analizy/warszawa-mechanik-50.json`,
- **10 leadów** z kontaktem i statusem „bez strony" — `data/leads.json`,
- **10 leadów w pełni wzbogaconych** (2026-12-17, poziom Alemara): NIP
  (wszystkie), REGON (8), KRS (AJK), rok założenia, 4 e-maile, social
  (GMB Alemar, profil MaXserwis Dax, wpisy Aleo), oferta z kart
  (zakres działalności), galeria: **Alemar — 3 prawdziwe zdjęcia** z
  opisami; pozostali — pusto (foto do zrobienia u klienta),
- **weryfikacja ujawniła 2 ukryte strony**: Krzeczkowski → chlodnica.pl
  (wspólna, rodzinna) i Maciej Fogiel z analizy → fogielauto.pl —
  oba wpisy w analizie skorygowane,
- pliki w `image-search/` (2 potwierdzone prawdziwe: foto warsztatu
  Alemar, medal AJK),
- potwierdzona ścieżka do **Google My Business** (link z karty pkt.pl),
- znane ograniczenie: brak bezpośredniego pobierania z CDN-ów z sandboxa.
