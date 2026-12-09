# Uzasadnienie wyboru plansz — Test 03: Stadion Narodowy / Druga mapa (odc. 5, 8–10)

## 1. Punkt wyjścia: świeży audyt całego repozytorium

Przed wyborem kadrów ponownie przeskanowano całe `assets/` (`build_stadium_audit.py`):

- **751 plików mediów** (`750 grafik: 220 PNG + 1 JPG referencyjny + 528 WebP + 1 SVG` oraz `1 MP4` z równoległego Testu 02),
- **221 masterów** (PNG + JPG w `img/reference/`) — o **43 więcej** niż w Teście 01 (178),
- w klastrze **Stadionu Narodowego (`LOC-02`)** zidentyfikowano **19 plików** (14 plansz `1600×672`, 2 rekwizyty/studia `1408×768`, 1 studium referencyjne splotu `1408×768`, 1 fotografię referencyjną `1920×803`),
- **0 duplikatów** (SHA-256 i dHash256 ≤ 32) oraz **0 par wspólnych plansz** (SIFT+RANSAC, w tym kontrolny pełny skan bez prefiltra HSV — odrzucono fałszywe dopasowanie 51/107 inlierów o anizotropowej skali 1,134×1,295 na powtarzalnych filarach).

Wizualnie obejrzano oba wygenerowane contact sheets:
- `../02_CONTACT_SHEETS/contact_sheet_01_stadion_plansze_glowne.jpg` (10 plansz głównych),
- `../02_CONTACT_SHEETS/contact_sheet_02_stadion_dach_koncept_rekwizyty_ref.jpg` (9 plansz dachu, konceptu, rekwizytów i referencji).

## 2. Wybrany łuk przyczynowo-skutkowy (jedno miejsce, 8 ujęć, 28,00 s)

Zamiast kolażu odrębnych obrazków wybrano jedną podróż przez Stadion Narodowy, spójną z zadaniami odc. 5, 8, 9 i 10:

1. **S1 — `location-national-stadium-night.png` (0,00–3,58 s):** nocna panorama Wisły, mostu Świętokrzyskiego i rozświetlonej miski. Ujęcie bez postaci otwiera skalę miejsca i pozwala na spokojny najazd lotniczy.
2. **S2 — `scene-17-the-stadium-gate.png` (3,58–7,04 s):** podejście pod biało-czerwoną fasadę do otwartej Bramy 7 (odc. 5 — Brama otwarta dzięki taśmie Niny). Twarde cięcie z lotu na zamek bariery sprowadza widza na poziom bohaterów. Ciepłe drzwi na osi `x≈805` przygotowują przejście T23.
3. **S3 — `act2-ep09-stadium-tunnel.png` (6,42–10,67 s):** tunel płyty (odc. 9). Piątka z tyłu zmierza ku oślepiającemu łukowi `(800,290)`. Rozpuszczenie T23 łączy drzwi Bramy 7 z łukiem tunelu na tej samej osi pionowej.
4. **S4 — `scene-10-under-the-stadium.png` (9,96–13,75 s):** wyjście z tunelu na poziom balustrady (odc. 9). Kolejność postaci od lewej odpowiada S3 (czapka → parka → Mila → Nina → Kuba), a ciepły blask łuku przechodzi w poświatę boiska `(820,345)` w przejściu T34. Ruch crane/pull-back odsłania skalę pustej miski.
5. **S5 — `scene-11-the-empty-seats.png` (13,79–17,79 s):** „Puste miejsca” (odc. 8 — odsłuch śladu 41, który nagrał ulicę w trakcie jej zacierania). Twarde cięcie na klik PLAY magnetofonu przenosi z ogółu miski do jedynego planu z wyraźnymi twarzami Niny i Antka wśród czerwonych krzeseł. Najazd boczny zaczyna od murawy i kończy na słuchającej parze.
6. **S6 — `scene-12-the-second-map.png` (17,17–21,29 s):** „Druga mapa” (odc. 10). Sygnał przewinięcia taśmy („Odtwórz jeszcze raz. Tym razem od początku.”) wprowadza zbliżenie na Zosię (musztardowa czapka, rude loki) i Antka klęczących nad mapą z jaśniejącą ulicą. Ramię Wiktora z latarką na pierwszym planie daje głębię i sztywny puppet snopa światła.
7. **S7 — `act3-ep10-second-map-floor.png` (20,58–24,54 s):** kulminacja odc. 10 — ulica nieobecna na wydruku rysuje się sama, a Zosia stoi z uniesionymi dłońmi („Ja nie trzymam pióra”). Ta sama architektura korytarza pod trybunami i czarnej balustrady po prawej co w S6 spina przestrzeń; błysk linii na mapie rozszerza się w T67 w złoto-błękitną siatkę ulic odbitą w mokrej posadzce.
8. **S8 — `act3-group-stadium-dawn.png` (24,00–28,00 s):** finał o świcie na murawie — piątka z tyłu przed panoramą Warszawy z iglicą PKiN. Przejście T78 prowadzi z nocnego złota posadzki w bursztyn horyzontu; okna miasta wygaszają się wraz z narastaniem świtu i rozwiązaniem muzycznym D-dur przed kartą końcową.

## 3. Spójność kolorystyczna, kierunku ruchu i kostiumów

- **Paleta:** S1–S7 utrzymują nocny kontrast **petrol-teal betonu ↔ bursztyn praktycznych świateł**, z biało-czerwonym akcentem fasady w S1–S2 i złoto-błękitną siatką w S6–S7. Zmiana pory dnia następuje dopiero w motywowanym przejściu T78 (noc → świt w S8).
- **Kierunek ruchu:** S1→S2→S3→S4 prowadzi konsekwentnie **w głąb stadionu** (z lotu ptaka → brama → tunel → balustrada). S5 zmienia oś na boczną wzdłuż rzędu krzeseł, S6 schodzi do detalu mapy na posadzce, S7 odwraca patrzenie na reakcję grupy frontem, a S8 wraca do spokojnego planu z tyłu ku panoramie miasta — domknięcie ramowe względem S2–S4.
- **Kostiumy:** S5, S6 i S8 mają zgodne atrybuty postaci z `WORKFLOW.md` §4 (Nina: panterka + pomarańczowe słuchawki; Antek: granatowy kaptur + okulary; Zosia w S6 i S8: musztardowa czapka + rude loki + plecak).

### Uczciwie odnotowane rozbieżności źródłowe (niepoprawiane generatywnie)
- **S2:** źródłowa plansza sceny 17 pokazuje **4 sylwetki z tyłu** zamiast pięciu.
- **S3 / S4:** postać po lewej w musztardowej czapce i kurtce denim ma krótkie ciemne włosy (wcześniejszy wariant z aktu 2 / sceny 10 zamiast rudych loków Zosi).
- **S7:** plansza `act3-ep10-second-map-floor` przedstawia źródłowo **6 stojących postaci** (dwóch chłopców po lewej i dziewczynę w długim denimowym płaszczu obok Antka w odmiennych wariantach ubrań).

Zgodnie z §1.3 `ANIMATION_WORKFLOW.md` nie przerysowywano ubrań ani nie usuwano/doklejano osób AI. Rozbieżności łagodzi montaż świetlny (T34 i T67 w rozbłysku na osi centralnej), a pełny opis trafia do raportu i `selected_shots.json`.

## 4. Dlaczego pominięto pozostałe 11 plików klastra

- `location-stadium-concourse-night.png`, `scene-25-the-empty-terrace.png` — puste tła bez postaci; w 28 s powtarzałyby funkcję S3/S4 bez postępu akcji.
- `act2-ep08-empty-seats-glow.png` — wariant trybun z mocniej wypaloną poświatą i mniej czytelnymi twarzami niż `scene-11` (S5).
- `scene-31-the-stand-and-the-heir.png` — otwiera osobny wątek spadkobiercy wymagający kontekstu dialogowego.
- `location-stadium-roof-catwalk.png`, `keyframe-20-the-catwalk-above-the-city.png` — osobna pod-lokalizacja na kurtynie dachu (dobry materiał na oddzielny test nad reflektorami).
- `concept-stadium-skyline-dusk.png` — studium koncepcyjne panoramy bez bohaterów; S8 realizuje finał z grupą.
- `prop-stadium-ticket-stub.png` (1408×768) — rekwizyt biletu Sowy z 1998 r. na neutralnym tle; wklejenie go jako insertu wymagałoby osobnej planszy dłoni/stołu, której nie ma w klastrze.
- `vehicle-stadium-floodlight-rig.png` (1408×768) — techniczna plansza konstrukcji reflektorów; masywy są już obecne w S8.
- `reference-national-stadium-aerial.jpg` (1920×803) i `reference-stadium-facade-study.png` (1408×768) — materiały referencyjne, nie ilustracje w docelowym malowanym stylu serialu.
