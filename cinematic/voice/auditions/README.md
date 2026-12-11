# Przesłuchania lektora

Jedno miejsce na wszystkie próbki głosu do narracji FIVE VOICES. Ten katalog **nie jest**
częścią gry: `sw.js` go nie precache'uje, `app.js` go nie importuje, a testy filmu go nie
dotykają. To materiał do decyzji reżyserskiej.

Otwórz `index.html` (albo przez `python3 -m http.server`) — lista odtwarza próbki po kolei,
klawisze `0`–`9` wybierają głos, spacja pauzuje.

## Fragment czytany przez wszystkich

> „Zamek nie ustąpił. Z drugiej strony coś odpowiedziało: trzy uderzenia, pauza, dwa, pauza
> i cztery. Zosia szepnęła, żeby nie odwracać kodu.”

Ten sam tekst dla każdego głosu, żeby porównanie było uczciwe — inaczej ocenia się treść,
nie barwę. Wpisy `00-voice-00-prolog.mp3` i `11-voice-11-scena-01.mp3` to wyjątki: prawdziwe zdanie
z gry, dla sprawdzenia głosu na tekście, który naprawdę czyta.

## Co dalej z wybranym głosem

`voice-11` czyta teraz wszystkie dwanaście scen gry (dziesięć nagranych, dwie ostatnie w kolejce).
Dalsza praca nie dzieje się w tym katalogu, tylko w systemie obsady: `cinematic/voice/casting.html`
(podgląd ról) i `node tools/voice-cast.mjs status` (co zostało do nagrania). Ten katalog zostaje
archiwum przesłuchań — nic tu nie jest precache'owane ani importowane przez grę.

## Pliki

| Plik | Głos | Charakter zgłoszony przy przesłuchaniu |
| --- | --- | --- |
| `00-voice-00-napiecie.mp3` | voice-00 | pierwszy wybór reżysera (kandydat bazowy) |
| `00-voice-00-prolog.mp3` | voice-00 | ten sam głos, zdanie prologu |
| `01-voice-01-napiecie.mp3` | voice-01 | męski, spokojny |
| `02-voice-02-napiecie.mp3` | voice-02 | męski, niższy |
| `03-voice-03-napiecie.mp3` | voice-03 | męski, reporterski |
| `04-voice-04-napiecie.mp3` | voice-04 | męski, miękki |
| `05-voice-05-napiecie.mp3` | voice-05 | męski, chropowaty |
| `06-voice-06-napiecie.mp3` | voice-06 | męski, dojrzały |
| `07-voice-07-napiecie.mp3` | voice-07 | męski, filmowy |
| `08-voice-08-napiecie.mp3` | voice-08 | męski, głęboki |
| `09-voice-09-napiecie.mp3` | voice-09 | męski, bardzo niski |
| `10-voice-10-napiecie.mp3` | voice-10 | męski, nowa runda |
| `11-voice-11-napiecie.mp3` | voice-11 | męski — **wybrany na lektora** |
| `12-voice-12-napiecie.mp3` | voice-12 | męski, nowa runda |
| `11-voice-11-scena-01.mp3` | voice-11 | ten sam głos na prawdziwym zdaniu sceny 1 |

Kolejne przesłuchania: numer z przodu rośnie, `voice-XX` to identyfikator z sesji, w której
próbka powstała.

## Zasady

1. **Nazwa = numer + identyfikator + rejestr.** `NN-voice-XX-napiecie.mp3`.
2. **Jedna próbka ≈ jedno zdanie–dwa.** Dłuższe fragmenty dopiero po wyborze głosu.
3. **Nic nie nadpisujemy.** Jeśli głos wypada, plik zostaje — historia decyzji jest częścią
   dokumentacji.
4. **Identyfikatory nie przenoszą się między sesjami.** Przy pełnej narracji wybrany głos
   rejestrujemy od nowa i wtedy dopiero nagrywamy 12 scen.
5. **Próbki nie idą do `cinematic/assets/`**, żeby nie wchodziły w limit 8 MB na klip sceny
   ani w cache offline gry.

## Co dalej, gdy głos będzie wybrany

- `narration-engine.js` z mapą `scena → plik` i fallbackiem do obecnych nagrań misji,
- przełącznik w Ustawieniach: **Lektor: AI / nagrania misji / wyłączony**,
- ducking muzyki (już jest w `score-engine.js`, 55% pod lektorem),
- docelowo pliki w `assets/audio/narration/`, gdzie leży już ludzkie nagranie
  `scenes-01-10-lektor.wav` (18,4 s) — porównanie AI z lektorem to osobny argument.
