# BEZ STRONY — schemat pozyskiwania firm bez strony WWW

Cel: **powtarzalny schemat** (lejek) znajdowania firm, które nie mają własnej
strony internetowej, i prowadzenia do nich oferty zrobienia strony — z użyciem
narzędzi dostępnych w tym środowisku (internet → GitHub → Gmail → Vercel →
Kalendarz → Drive). Pierwsza kampania: **mechanicy z Warszawy**
(`data/leads.json`).

> **Ważne:** **baza leadów i dane kampanii nie są** publikowane na GitHub
> Pages ani w żadnym publicznym katalogu (zasada RODO). Wyjątek testowy
> (2026-12-17, decyzja właściciela): same **strony demo** z `demos/` idą na
> Pages pod `/bez-strony-demo/` — zawsze z meta `noindex`, bez plików bazy,
> wyłącznie na próbę (do zdjęcia po teście). Dane kontaktowe leadów zostają
> w repozytorium; gdy baza urośnie, przenieś ją do arkusza na Google Drive
> (patrz „Zasady").

## Schemat w skrócie

```
1. RESEARCH            2. WERYFIKACJA          3. BAZA              4. OFERTA            5. DEMO            6. FOLLOW-UP
   web_search     →      „czy na pewno     →     data/leads.json  →  Gmail            →  Vercel         →  Kalendarz
   fetch_page           brak strony?"            statusy             draft → akcept.     link w ofercie     cykl 5–7 dni
   katalogi firm        domena / FB-only         źródła + daty       → send_draft        demo branżowe      max 1 przypomnienie
```

## Narzędzia i po co

| Narzędzie | Rola w schemacie |
|---|---|
| `web_search` / `fetch_page` | research: katalogi firm, wizytówki, weryfikacja domen |
| GitHub (repo `05`) | ten schemat, szablony, wersjonowana baza leadów (`data/leads.json`), historia zmian (git) |
| Gmail | oferta: `create_draft` → akceptacja przez użytkownika → `send_draft` |
| Google Calendar | przypomnienie follow-up po 5–7 dniach |
| Google Drive | prywatny arkusz roboczy / raport, gdy baza urośnie (dane wrażliwe zostają poza repo) |
| Vercel | demo strony dla branży — link w ofercie („tak może wyglądać Państwa strona") |

## Faza 1 — Research

**Źródła (Polska):** panoramafirm.pl, pkt.pl, aleo.com, cylex-polska.pl,
baza-firm.com.pl, dobrymechanik.pl, targeo, Facebook, wizytówki Google
(widoczne w wynikach `web_search`).

> Pełny audyt ściągania — co daje karta katalogu (NIP, REGON, oferta,
> galeria zdjęć, Google My Business), skąd brać **prawdziwe zdjęcia** i na
> jakie pułapki uważać: **`BEZ-STRONY/ZBIERANIE.md`**.
>
> **Wszystkie 10 leadów w jednym pliku** (dane, kontakty, galerie,
> argumenty): **`BEZ-STRONY/LISTA.md`**.
>
> **Gotowe teksty na stronę** (szkice treści — Alemar, Dax, Krzeczkowski
> + szablon): **`BEZ-STRONY/SZKICE-TRESCI.md`**.
>
> **Trzy strony demo** (trzy różne style — industrialny / nowoczesny /
> rzemieślniczy): **`BEZ-STRONY/demos/`** — `alemar/`, `dax/`,
> `krzeczkowski/` + `index.html` z nawigacją.

**Sygnały „firma bez strony":**

- **Panorama Firm** — karta firmy ma **szarą** ikonkę `www` (niebieska ikona
  z linkiem = firma ma stronę → odpada).
- **pkt.pl** — przy telefonie **brak linku** `www.domena` (link obok telefonu
  = ma stronę → odpada).
- **Wyszukiwarka** — dla frazy `„<nazwa firmy>" <miasto>` wyniki to tylko
  katalogi i/lub Facebook; brak własnej domeny w wynikach.
- Wizytówka bez pola „strona", ale z telefonem i/lub e-mailem.

**Wzory zapytań:**

- `web_search`: „`<branża>` `<miasto>` katalog firm", „warsztaty samochodowe
  lista firm `<dzielnica>`", „panoramafirm `<branża>` `<miasto>`".
- `fetch_page`: listing katalogu (panoramafirm ma 5–7 „chunków" na stronę —
  czytaj po kolei i odfiltruj karty z szarą ikoną `www`).
- Weryfikacja: `web_search` „`„<nazwa firmy>" <miasto> strona`" — jeśli jedyne
  wyniki to katalogi/Facebook → brak strony.

**Kryteria kwalifikacji leada:**

1. brak własnej strony (albo wyłącznie profil na Facebooku),
2. firma aktywna (działający telefon i/lub e-mail — inaczej nie da się
   skontaktować),
3. dane z publicznego katalogu, zapisane **ze źródłem i datą pobrania**.

## Faza 2 — Weryfikacja

- Sprawdź sygnał w **drugim** niezależnym źródle (np. Panorama Firm + pkt.pl).
- Sprawdź, czy telefon/e-mail jest widoczny publicznie w katalogu.
- Odnotuj w rekordzie: `strona.sprawdzone` (data) i `strona.sygnal` (co
  zobaczyliśmy). Nie spekuluj — jeśli sygnał niepewny, `strona.status =
  "nieznany"` i wróć do leada później.

## Faza 3 — Baza leadów (`data/leads.json`) i analizy (`analizy/`)

- `data/leads.json` — kwalifikowane leady (statusy, historia kontaktu),
- `analizy/<rynek>.md` + `analizy/<rynek>.json` — pełne analizy rynku
  (np. `analizy/warszawa-mechanik-50.md`: 50 warsztatów, statusy stron,
  statystyki, lista leadów). Analiza to szeroki zrzut; do bazy trafiają
  tylko firmy „bez strony + kontakt".

Struktura rekordu:

```json
{
  "id": "waw-targowek-001",
  "kampania": "waw-mechanika-2026-12",
  "nazwa": "…", "branza": "…", "miasto": "…", "dzielnica": "…", "adres": "…",
  "kontakt": { "telefon": "…", "email": "…" },
  "strona": { "status": "brak", "url": null, "sprawdzone": "2026-12-17", "sygnal": "…" },
  "zrodla": [ { "serwis": "panoramafirm.pl", "url": "https://…", "pobrano": "2026-12-17" } ],
  "status": "nowy",
  "uwagi": "…",
  "kontakt_historia": []
}
```

- `strona.status`: `brak` | `tylko-social` | `martwa` | `dziala` | `nieznany`
- `status` (lejek): `nowy` → `zweryfikowany` → `skontaktowany` → `follow-up`
  → `oferta` → `klient` / `odrzucony` / `nieaktualny`
- Każdy lead musi mieć ≥ 1 źródło z URL-em `https` i datę oraz telefon **lub**
  e-mail. Integralność pilnuje `node tests/bez-strony.mjs`.
- Po **90 dniach** od `strona.sprawdzone` weryfikuj lead ponownie (firma mogła
  w międzyczasie dostać stronę → zmień status strony i usuń z lejka).

## Faza 4 — Oferta (Gmail)

- Szablony: `templates/email-pierwszy-kontakt.md` i
  `templates/email-followup.md`.
- **Zawsze** przygotuj draft (`create_draft`) i pokaż użytkownikowi do
  akceptacji — wysyłka (`send_draft`) dopiero po zgodzie.
- Cykl: 1 wiadomość + maks. 1 follow-up (5–7 dni później). Odpowiedź
  negatywna lub „nie kontaktujcie się" → `odrzucony` i koniec kontaktu.
- Personalizuj: nazwa, adres, miasto, branża, link demo.

## Faza 5 — Demo (Vercel)

- Jedno demo na branżę + miasto (np. „warsztat samochodowy — Warszawa"):
  oferta, dane kontaktowe, mapa, opinie, formularz — mobile-first.
- Link do demo trafia do oferty; po akceptacji klienta demo przerabiamy na
  jego stronę (Vercel → produkcja).

## Faza 6 — Follow-up (Kalendarz)

- Przypomnienie w Kalendarzu 5–7 dni po pierwszej wiadomości.
- Maksymalnie jedno przypomnienie; potem `nieaktualny` i archiwum.

## Zasady

1. **Zakres danych:** zbieramy tylko to, co katalogi publikują dla kontaktu:
   nazwa, adres, telefon, e-mail, źródła. Bez NIP-ów, REGON-ów, danych
   klientów firmy.
2. **RODO / spam:** kontakt B2B z ofertą — 1 wiadomość + 1 follow-up; każda
   rezygnacja = natychmiastowy koniec kontaktu (status `odrzucony`).
3. **Źródła i daty:** każdy lead ma `zrodla[]` i `strona.sprawdzone` — bez
   tego nie wchodzi do bazy (pilnuje test).
4. **Nie na Pages — baza:** bazy leadów i danych kampanii nie publikujemy
   na GitHub Pages ani w żadnym publicznym katalogu. Wyłącznie strony demo
   (`demos/`) wolno publikować tymczasowo na próbę — zawsze z `noindex`,
   bez plików bazy i za zgodą właściciela danych.
5. **Skala:** gdy baza urośnie (setki leadów), trzymaj ją w arkuszu Google
   Drive (prywatnie), a w repo zostaw schemat, szablony i okresowy eksport.

## Status kampanii (2026-12-17)

- **AJK Integrale** — weryfikacja KRS: spółka **w likwidacji** (KRS 0000672079,
  uchwała o rozwiązaniu 13.04.2022) → status `nieaktualny`, wyłączony z kampanii.
- **Drafty ofert (Gmail)** — przygotowane, **nie wysłane** (czekają na akceptację
  użytkownika, zgodnie z zasadą draft → akceptacja → `send_draft`):
  - Alemar → `marek.slodkowicz@gmail.com` (draft `r3674357375871362280`),
  - Krzeczkowski → `chlodnice-klima@wp.pl` (draft `r6863573884600151169`),
  - Dax → `artur.wasilewski85@o2.pl` (draft `r2593707179202305064`).
- **Demo w ofertach** — na razie tymczasowe demo z Pages
  (`/05/bez-strony-demo/alemar/`, `/dax/`, `/krzeczkowski/`, meta `noindex`).
  Publikacja na Vercel nie powiodła się: obecny token Vercel odrzuca zapis
  („Access denied" — brak uprawnień do utworzenia projektu/deploymentu).
- Po akceptacji draftu: `send_draft`, wpis do `kontakt_historia[]`, przypomnienie
  w Kalendarzu na +5–7 dni (max 1 follow-up).

## Pierwsza kampania (PoC)

- Branża: mechanika samochodowa (z pokrewnymi: blacharstwo) — Warszawa.
- Data: 2026-12-17. Wynik:
  - **analiza 50 warsztatów** (`analizy/warszawa-mechanik-50.md`): 21 bez
    strony WWW (42%), z czego 9 z kontaktem — reszta to martwe wizytówki,
  - **10 leadów** w bazie (`data/leads.json`), wszystkie z telefonem i/lub
    e-mailem, sygnał „bez strony" ze źródłami i datą (po weryfikacji:
    9 aktywnych + AJK Integrale `nieaktualny` — spółka w likwidacji).
- Test integralności: `node tests/bez-strony.mjs`.
