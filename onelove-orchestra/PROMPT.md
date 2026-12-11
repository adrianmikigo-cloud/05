# PROMPT — One Love Orchestra (zapis oryginalnego zlecenia)

Ten plik zapisuje **dokładne zlecenie**, z którego powstała strona, oraz gotowe
wersje do ponownego użycia. Używaj go, gdy chcesz odtworzyć taki sam projekt
od zera, przenieść go na inną stronę/zespół albo wznowić pracę w nowej sesji.

---

## 1. Oryginalna treść (PL, dosłownie)

> nowy projekt. [https://www.oneloveorchestra.com/](https://www.oneloveorchestra.com/) zebrac z tej strony wszystko co mozliwe i zrobic nowo dynamiczna efektowna strone w stylu reage, koncerty muyzka dobre wibracje

**Co to znaczyło w praktyce:**

| Fragment | Wymaganie, które z niego wynikało |
|---|---|
| „nowy projekt" | osobna aplikacja, nie doklejka do istniejących stron w repo |
| „zebrać z tej strony wszystko co możliwe" | zescrapować home, about, galerię, filmy, kontakt; uzupełnić publicznymi źródłami (YouTube, Bandsintown, Ticketmaster, See Tickets, FixTheMusic, Encore Musicians) |
| „nowo dynamiczna efektowna strona" | nowy, mocny kierunek wizualny + dużo ruchu (parallax, reveal, marquee, kursor, licznik, sprężysty player) |
| „w stylu reage" | React (18 + TypeScript + Vite) |
| „koncerty" | sekcja Shows z datami, line-upem i linkami do biletów |
| „muzyka dobre wibracje" | dźwięk i klimat: syntezowany groove „One Drop", playery YouTube, cytaty o atmosferze koncertu |

---

## 2. Wersja do skopiowania (PL) — pełna, gotowa do wklejenia

```
Nowy projekt: zbuduj od zera nowoczesną, dynamiczną i efektowną stronę zespołu
na podstawie https://www.oneloveorchestra.com/ — w React + TypeScript + Vite.

1. ZBIERZ WSZYSTKO, CO SIĘ DA
   - Przeczytaj wszystkie podstrony oryginału (home, about us, gallery & videos, contact).
   - Wyciągnij: historię zespołu (Londyn, 2010, Marcin Bobkowski), pełny skład,
     kontakt, galerię zdjęć i wszystkie filmy z YouTube.
   - Uzupełnij dane publicznymi źródłami: YouTube (tytuły filmów przez oembed),
     Bandsintown, Ticketmaster, See Tickets, FixTheMusic (opinie), Encore Musicians
     (pełna lista utworów). Do każdej daty/cytatu dodaj link źródłowy.

2. ZRÓB EFEKTOWNĄ STRONĘ (reggae, dobre wibracje)
   - Hero: duża typografia, paralaksa, licznik do najbliższego koncertu,
     działający „One Drop" syntezowany w Web Audio (bez plików audio).
   - Koncerty: najbliższe + archiwum, rozwijane line-upy, linki do biletów.
   - Songbook: wyszukiwarka, zwijanie (136 utworów), lata wydania tylko sprawdzone.
   - Zespół: historia, skład z muzyków, wspólne sceny z legendami.
   - Wideo: własny player + playlista wszystkich filmów.
   - Galeria: lightbox z obsługą klawiatury.
   - Booking: kreator zapytania (mailto), FAQ, polityka prywatności.
   - Ruch: scroll-reveal, marquee, kursor; wszystko respektuje
     prefers-reduced-motion. Fonty self-hosted, zero cookies/trackingu.

3. DOSTARCZ I WDROŻ
   - Osobny katalog w repo (nie ruszaj istniejących stron), czysty build
     `tsc -b && vite build`, test w wersji desktop i mobile.
   - Deploy na GitHub Pages (/05/onelove-orchestra/) + konfiguracja pod Vercel.

Na koniec: podaj adresy live, listę źródeł i rzeczy do potwierdzenia przez zespół.
```

## 3. Wersja do skopiowania (EN)

```
New project: rebuild https://www.oneloveorchestra.com/ from scratch as a modern,
dynamic and striking band site with React + TypeScript + Vite.

1. COLLECT EVERYTHING
   - Read every page of the original site (home, about us, gallery & videos, contact).
   - Extract the band story (London, 2010, Marcin Bobkowski), full line-up, contact
     details, photos and every YouTube video.
   - Complete with public sources: YouTube (titles via oembed), Bandsintown,
     Ticketmaster, See Tickets, FixTheMusic (reviews), Encore Musicians (full song
     list). Link a source for every date and quote.

2. BUILD AN EFFECTFUL SITE (reggae, good vibrations)
   - Hero: huge type, parallax, countdown to the next show, a working "One Drop"
     groove synthesised with Web Audio (no audio files).
   - Shows: upcoming + archive, expandable line-ups, ticket links.
   - Songbook: search, collapse (136 songs), release years only when verified.
   - Band: story, player line-up, stages shared with legends.
   - Videos: custom player + playlist of every video.
   - Gallery: all 17 photos from the band's own gallery page, masonry wall + keyboard-accessible lightbox.
   - Hero background: a real, unedited 2400x1600 photo of the band (no AI imagery anywhere).
   - Booking: enquiry builder (mailto), FAQ, privacy note.
   - Motion: scroll reveals, marquees, cursor; honour prefers-reduced-motion.
     Self-hosted fonts, no cookies or tracking.

3. SHIP IT
   - A separate folder in the repo (don't touch existing sites), a clean build
     (`tsc -b && vite build`), tested on desktop and mobile.
   - Deploy to GitHub Pages (/05/onelove-orchestra/) and set up Vercel.

Finally: report the live URLs, the sources and anything the band must confirm.
```

## 4. Jak wywołać ponownie

| Sytuacja | Co napisać w nowej sesji |
|---|---|
| **Wznowić dokładnie ten projekt** | `Wróć do projektu One Love Orchestra z gałęzi arena/eedc2955-05 — przeczytaj onelove-orchestra/README.md i PROMPT.md, potem kontynuuj: <co chcesz zmienić>.` |
| **Odtworzyć stronę od zera** | Wklej **wersję PL** (sekcja 2) bez zmian. |
| **Ten sam schemat dla innego zespołu** | Sekcja 2, ale podmień adres, nazwę i dodaj: „Ten sam schemat i poziom efektowności co One Love Orchestra, ale nowa identyfikacja wizualna — nie kopiuj palety ani typografii.” |
| **Tylko sekcja koncertów** | `W projekcie One Love Orchestra zaktualizuj sekcję koncertów: dodaj daty <lista>. Zachowaj styl, źródła i linki do biletów.` |
| **Wdrożenie / hosting** | `Wdróż onelove-orchestra/ na Vercel (root directory: onelove-orchestra, framework: Vite).` |

**Ważne przy ponownym wywołaniu:**
- Nowa sesja dostaje inną gałąź roboczą — to nie przeszkadza, ale przy deployu na
  Pages pamiętaj, że środowisko `github-pages` dopuszcza tylko `main` (deploy po merge,
  nie z gałęzi roboczej).
- Connector Vercel na koncie `adrianmikigo` ma tylko uprawnienia odczytu — tworzenie
  projektu wymaga szerszego tokena (szczegóły w README.md).
- Linki Instagram/Facebook to placeholdery w `src/components/Social.tsx` — podmień,
  gdy zespół poda swoje profile.

## 5. Gdzie co leży (żeby wznowić bez szukania)

```
onelove-orchestra/
  README.md              ← instrukcja projektu, deploy, źródła
  PROMPT.md              ← ten plik
  src/data.ts            ← CAŁA treść: zespół, koncerty, 136 utworów, wideo, skład
  src/audio.ts           ← syntezowany groove „One Drop”
  src/audio-extra.ts     ← dźwięk „sting” przy filmach
  src/components/*.tsx   ← sekcje strony (Hero, Shows, Songs, Band, Videos, Gallery, Booking)
  src/styles.css         ← cały wygląd i animacje
  public/media/          ← prawdziwe zdjęcia zespołu (hero-real.jpg + real/*.jpg)
  src/gallery-photos.ts  ← galeria: oryginał z media/orig/ → CDN zespołu → zdjęcie lokalne
  scripts/fetch-gallery.mjs ← pobiera i kompresuje 17 oryginałów galerii (sharp, uruchamiane w CI)
.github/workflows/pages.yml ← publikuje na /05/onelove-orchestra/
```

Wersja opublikowana: <https://adrianmikigo-cloud.github.io/05/onelove-orchestra/>
