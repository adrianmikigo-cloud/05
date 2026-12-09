# Uzasadnienie autonomicznego wyboru materiału źródłowego

**Projekt:** WARSAW FIVE — test animacji 2D/2.5D (`ANIMATION_TEST`)  
**Wybrany ciąg:** `LOC-01` — podwórko na Śródmieściu → właz → podziemny Pokój map (ciągłość odc. 6 → odc. 7)  
**Liczba wybranych masterów:** **6** (z wymaganego przedziału 5–15), wszystkie w natywnej rozdzielczości **1600×672** (2,381:1).  
**Pliki maszynowe:** `selected_shots.json` (pełne metadane + SHA-256), `location_clusters.json`, `shared_plate_pairs.json`, `full_inventory_audit.json` / `.csv`.

---

## 1. Dlaczego jeden ciąg lokacji zamiast kolażu najładniejszych kadrów?

Po przejrzeniu wszystkich **178 obrazów master** na 9 planszach kontaktowych (`02_CONTACT_SHEETS/`) i porównaniu ich ze scenariuszem (`SCENARIUSZ.md`, `SCENARIO.md`, `assets/data/project.json`) zdecydowano się zbudować **spójny, ciągły wycinek jednej sekwencji** zamiast zestawu luźnych ujęć z różnych części miasta.

W repo wyróżniono **10 klastrów lokalizacyjnych** (`location_clusters.json`), obejmujących łącznie wszystkie **96 panoramicznych plansz 1600×672**. Najsilniejszym kandydatem pod test animacji 28 s okazał się **LOC-01**, ponieważ łączy w jednym miejscu:

1. **Tę samą lokację nadrzędną i pod-lokację:** podwórko kamienicy na Śródmieściu oraz ukryty pod nim Pokój map — to jedno miejsce w logice przestrzennej (góra ↔ dół), a nie przypadkowe sceny.
2. **Wszystkich 5 głównych bohaterów w jednym kadrze:** Zosia, Kuba, Mila, Nina i Antek występują razem w S2, S5 i S6 w spójnych kostiumach.
3. **Cztery odrębne kąty / akcje:**
   - pusty establishing shot podwórka (S1),
   - plan średnio-ogólny piątki nad wyrwą (S2),
   - niski kąt przy otwartym włazie z parą (S3),
   - szeroki plan komnaty od wejścia — sylwetki od tyłu (S4),
   - plan grupowy od frontu przy mapach na ścianach (S5),
   - plan kulminacyjny nad rozłożoną mapą w snopie światła (S6).
4. **Jedyną w całym repo udowodnioną parę „shared plate”:** skan HSV + SIFT wszystkich 96 plansz 1600×672 wykazał dokładnie jedną parę kadrów dzielących tę samą geometrię tła: `scene-06-the-map-room.png` ↔ `act2-group-map-room.png` (74/74 inliery RANSAC na zewnętrznych ścianach, macierz homografii o skali ~0,993 i translacji ~3,6 px / 1,7 px). To umożliwia **płynne przejście na zablokowanej kamerze** bez skoku perspektywy i bez generatywnego przerysowywania postaci.

Pozostałe klastry (Stadion Narodowy — 16 kadrów, dachy Pragi — 15 kadrów, nocny tramwaj — 9 kadrów, warsztat Kuby — 9 kadrów itd.) mają duży potencjał pod kolejne testy, ale wprowadzenie ich do 28-sekundowego testu rozerwałoby ciągłość miejsca, pory dnia i kostiumów.

---

## 2. Tabela wybranych 6 masterów

| Ujęcie | Czas (z overlapami przejść) | Plik źródłowy (read-only) | Rola w sekwencji | Postacie | Dlaczego wybrano |
|---|---|---|---|---|---|
| **S1** | 0,00–4,50 s (f0–107) | `assets/img/locations/location-srodmiescie-courtyard-rain.png` | Otwarcie: puste podwórko w deszczu | brak | Czysta plansza bez postaci; oś obumarłego drzewa (x≈812) pokrywa się z S2, dając naturalny **match cut**. Duża powierzchnia mokrego bruku pod deszcz i fale na kałużach. |
| **S2** | 4,50–9,00 s (f108–215) | `assets/img/scenes/scene-04-under-the-courtyard.png` | Odkrycie wejścia; pukanie 3–2–4 spod ziemi | Antek, Kuba, Zosia, Nina, Mila | Spójne kostiumy z Pokojem map. Pierwszy plan wprowadzający całą piątkę; wyrwa na pierwszym planie pozwala na paralaksę (p=1,0 wobec tła p=0,82) i świetlne pulsowanie w rytm pukania. |
| **S3** | 9,00–13,21 s (f216–317, w tym rozpuszczenie od f300) | `assets/media/acts/act-2/act2-ep06-courtyard-stairs.png` | Zejście: niski kąt na właz, para i ciepłe światło | Kuba, Antek, Mila (+ tło z klatki aktu 2) | Jedyna plansza pokazująca otwarty właz od dołu i unoszący się opar — pomost akcji między podwórkiem a komnatą. Złote światło w otworze motywuje przejście świetlne do S4. |
| **S4** | 12,50–18,00 s (f300–431) | `assets/media/acts/act-2/act2-ep07-map-room-wide.png` | Szeroki plan Pokoju map (perspektywa odwrotna) | piątka — sylwetki z tyłu | Odsłania skalę sklepienia i odwraca oś patrzenia (w głębi schody i turkusowe drzwi, z których weszli bohaterowie). Idealna symetria do ruchu **crane / pull-back** od kraty w suficie do pełnej szerokości. |
| **S5** | 18,00–22,50 s (f432–539, w tym rozpuszczenie od f522) | `assets/img/scenes/scene-06-the-map-room.png` | Plan aktorski z twarzami: badanie ścian, latarnia Kuby | Zosia, Kuba, Mila, Nina, Antek | Czytelne twarze i charakterystyczne pozy. Wspólna geometria ścian z S6 pozwala rozdzielić postacie na warstwy głębi (p=0,72…1,0) i animować latarnię jako sztywny 2D puppet bez deformacji dłoni i twarzy. |
| **S6** | 21,75–28,00 s (f522–671) | `assets/media/acts/act-2/act2-group-map-room.png` | Kulminacja nad rozłożoną mapą + karta końcowa | Zosia, Kuba, Mila, Nina, Antek | Ci sami bohaterowie i te same kostiumy co w S5, ale zmieniona sytuacja: wszyscy skupieni nad rozłożoną mapą pod złotym światłem z kraty. Domyka łuk dramaturgiczny wycinka. |

---

## 3. Uwagi o ciągłości kostiumów (świadoma decyzja reżyserska)

- **S1 → S2 → S4 → S5 → S6** zachowują pełną ciągłość kostiumów piątki (m.in. zielona kurtka Kuby, panterkowy płaszcz Mili, ciemna kurtka z kapturem Antka, kratowana koszula Niny, ciemny golf Zosi).
- **S3 (`act2-ep06-courtyard-stairs.png`)** pochodzi z wygenerowanych wcześniej w projekcie kadrów aktu 2 i zawiera wariant kostiumów (Mila w czerwonym dresie, Antek w denimowej kurtce) oraz dodatkową postać w tle. Zgodnie z zakazem generowania/przerysowywania ilustracji **nie poprawiano tych ubrań AI**. Zamiast tego S3 potraktowano jako krótkie ujęcie ruchu w dół (3,5 s właściwego planu + 0,75 s złotego rozbłysku), gdzie uwaga widza skupia się na włazie, parze i wiązce latarki. To ograniczenie jest jawnie opisane w raporcie (`06_REPORT/RAPORT_KONCOWY.md`).

---

## 4. Materiał rozważany, ale nieużyty w wersji 28 s

| Plik | Decyzja | Powód |
|---|---|---|
| `assets/img/keyframes/keyframe-06-the-escalator.png` | rezerwa na kolejny test | Bardzo dobry potencjał ruchu (schody ruchome w dołkach perspektywy), ale to inna przestrzeń — przerwałaby spójność podwórko → Pokój map. |
| `assets/img/scenes/scene-09-the-first-drawing.png` | rezerwa na kolejny test | Działałby jako cichy epilog, ale rozrzedziłby finał na rozłożonej mapie i wydłużył sekwencję. |
| `assets/img/styles/*` (10 wariantów stylu) | odrzucone | Zawierają warianty fotorealistyczne / 3D / akwarelowe — naruszyłyby zasadę zachowania oryginalnego stylu 2D feature-cartoon. |
| `assets/img/characters/turnarounds`, `poses`, `expressions-sheets` | materiał referencyjny, nieużyty w renderze | Plansze modelowe na białym/szarym tle służą do kontroli sylwetek i proporcji; wklejanie ich w scenę zmieniłoby oświetlenie i styl malowania. |

Oryginały w `assets/**` pozostały **niezmienione**; kopie 6 wybranych plików z bitowo zweryfikowanym SHA-256 znajdują się w `05_RENDER/used_masters/`.
