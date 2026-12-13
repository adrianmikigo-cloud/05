// FIVE VOICES — data.js z edytora scen (wersja gracza, edycje w polach scen).
// Po podmianie pliku zbij wersję ?v= we wszystkich importach data.js.
const MEDIA_ROOT = 'https://adrianmikigo-cloud.github.io/04/';
export const media = {
  // Ścieżki zaczynające się od ./ albo http(s):// przechodzą bez sklejania —
  // tak edytor kadrów (własny URL) i spokojna warstwa score (./assets/) trafiają
  // prosto do pliku zamiast pod MEDIA_ROOT z repo04.
  image: (path) => /^(https?:\/\/|\.\/)/i.test(String(path)) ? path : MEDIA_ROOT + `assets/img-webp/${path}`,
  audio: (path) => MEDIA_ROOT + `book02/audio/${path}`,
  narration: (path) => MEDIA_ROOT + `assets/audio/narration/${path}`,
  dialogue: (path) => MEDIA_ROOT + `assets/audio/dialogue/${path}`,
  video: (path) => MEDIA_ROOT + `assets/media/acts/${path}`,
  sfx: (path) => MEDIA_ROOT + `assets/audio/sfx/${path}`,
  music: (path) => /^(https?:\/\/|\.\/)/i.test(String(path)) ? path : MEDIA_ROOT + `story-studio/assets/audio/${path}`,
  // Ścieżki bezwzględne (https://...) przechodzą bez sklejania — locations.json
  // i katalog city-reborn trzymają pełne URL-e; sklejenie dawało
  // `04/https://...` i 404 na zdjęciach archiwum miasta.
  asset: (path) => /^(https?:\/\/)/i.test(String(path)) ? path : MEDIA_ROOT + path.replace(/^\/+/, ''),
};

export const palettes = {
  nocturne: { label: '01 · Nocny bursztyn' }, amber: { label: '02 · Archiwum' }, ocean: { label: '03 · Wisła' }, moss: { label: '04 · Zielona czytelnia' }, plum: { label: '05 · Ametyst' }, rose: { label: '06 · Różany neon' }, ivory: { label: '07 · Pergamin' }, steel: { label: '08 · Stal i miedź' },
};
export const layouts = {
  cinema: { label: '01 · Cinematic fullscreen' }, editorial: { label: '02 · Redakcyjny' }, left: { label: '03 · Narracja z lewej' }, right: { label: '04 · Narracja z prawej' }, lower: { label: '05 · Dolny pas' }, minimal: { label: '06 · Minimal' }, dossier: { label: '07 · Akta misji' }, dialogue: { label: '08 · Dialog' },
  topMenu: { label: '09 · Menu u góry', toggles: { captions: true, autoPlay: false } },
  topLektor: { label: '10 · Menu u góry + lektor', toggles: { narration: 'ai', captions: true, autoPlay: false } },
  topCC: { label: '11 · Menu u góry + napisy CC', toggles: { captions: true, narration: 'off', autoPlay: false } },
  topAuto: { label: '12 · Menu u góry + auto', toggles: { autoPlay: true, autoSpeed: 11000, captions: true } },
  topAll: { label: '13 · Menu u góry + wszystko', toggles: { narration: 'ai', captions: true, autoPlay: true, autoSpeed: 11000 } },
};

// Wybór czcionek w Ustawieniach: `stack` trafia do zmiennej CSS (--sans / --hand).
export const fonts = {
  main: {
    manrope: { label: 'Manrope — domyślna', stack: 'Manrope,Arial,sans-serif' },
    inter: { label: 'Inter', stack: 'Inter,Arial,sans-serif' },
    dmSans: { label: 'DM Sans', stack: "'DM Sans',Arial,sans-serif" },
    cormorant: { label: 'Cormorant Garamond — szeryfowa', stack: "'Cormorant Garamond',Georgia,serif" },
  },
  hand: {
    caveat: { label: 'Caveat — domyślna', stack: "'Caveat','Segoe Print','Bradley Hand',cursive" },
    kalam: { label: 'Kalam', stack: "'Kalam','Segoe Print','Bradley Hand',cursive" },
    shadows: { label: 'Shadows Into Light', stack: "'Shadows Into Light','Segoe Print','Bradley Hand',cursive" },
    indie: { label: 'Indie Flower', stack: "'Indie Flower','Segoe Print','Bradley Hand',cursive" },
    patrick: { label: 'Patrick Hand — drukowana', stack: "'Patrick Hand','Segoe Print','Bradley Hand',cursive" },
    brush: { label: 'Caveat Brush — pędzel', stack: "'Caveat Brush','Segoe Print','Bradley Hand',cursive" },
    pacifico: { label: 'Pacifico — retro', stack: "'Pacifico','Segoe Print','Bradley Hand',cursive" },
    yellowtail: { label: 'Yellowtail — kursywa', stack: "'Yellowtail','Segoe Print','Bradley Hand',cursive" },
    shadowsTwo: { label: 'Shadows Into Light Two — miękka', stack: "'Shadows Into Light Two','Segoe Print','Bradley Hand',cursive" },
    courgette: { label: 'Courgette — okrągła', stack: "'Courgette','Segoe Print','Bradley Hand',cursive" },
  },
};

export const world = {
  "title": "Ulica Pięciu Głosów",
  "startMission": "prologue",
  "missionOrder": [
    "prologue",
    "archive",
    "depot",
    "cipher",
    "dawn"
  ],
  "sceneEditions": {},
  "characters": {
    "zosia": {
      "name": "Zosia",
      "image": "characters/portraits/zosia-wisniewska-portrait.webp"
    },
    "kuba": {
      "name": "Kuba",
      "image": "characters/portraits/kuba-nowak-portrait.webp"
    },
    "antek": {
      "name": "Antek",
      "image": "characters/portraits/antek-zielinski-portrait.webp"
    },
    "nina": {
      "name": "Nina",
      "image": "characters/portraits/nina-sokolowska-portrait.webp"
    },
    "mila": {
      "name": "Mila",
      "image": "characters/portraits/mila-kowalczyk-portrait.webp"
    },
    "halina": {
      "name": "Halina",
      "image": "characters/portraits/halina-wroblewska-portrait.webp"
    }
  },
  "evidence": [
    {
      "flag": "found_stop",
      "title": "Bilet na przystanku",
      "text": "Bilet z numerem nieistniejącej linii."
    },
    {
      "flag": "found_map_line",
      "title": "Nazwa wymazanej ulicy",
      "text": "Pod tuszem widnieje nazwa Ślepa 4."
    },
    {
      "flag": "archive_open",
      "title": "Włókno na szufladzie",
      "text": "Świeże włókno czerwonej wełny."
    },
    {
      "flag": "future_date",
      "title": "Data z fotografii",
      "text": "Na odwrocie zapisano jutrzejszą datę."
    },
    {
      "flag": "depot_gate",
      "title": "Zamek zajezdni",
      "text": "Zamek bramy jest otwarty od środka."
    },
    {
      "flag": "bell_rhythm",
      "title": "Rytm dzwonka",
      "text": "Trzy uderzenia, pauza, dwa, pauza i cztery."
    },
    {
      "flag": "cipher_hint",
      "title": "Echo w tunelu",
      "text": "Echo powtarza numer ukrytej linii."
    },
    {
      "flag": "clock_found",
      "title": "Zegar 3:24",
      "text": "Wskazówki stanęły na 3:24."
    }
  ],
  "deductions": [
    {
      "id": "route-memory",
      "title": "Przystanek wskazuje ulicę",
      "requires": [
        "found_stop",
        "found_map_line"
      ],
      "flag": "deduction_route",
      "clue": "Bilet i szkic wskazują ten sam przebieg linii — Ślepa 4 nie jest legendą.",
      "item": "Połączona mapa Ślepej 4",
      "relationships": {
        "zosia": 1
      },
      "response": "Zosia widzi, że połączyliście dwa ślady. „To nie przypadkowa kreska. Ktoś próbował zachować trasę.”"
    },
    {
      "id": "tomorrow-proof",
      "title": "Fotografia ostrzega przed jutrem",
      "requires": [
        "future_date",
        "cipher_hint"
      ],
      "flag": "deduction_future",
      "clue": "Data na fotografii zgadza się z rytmem zapisanym przy tunelu — zdjęcie ostrzega przed jutrzejszym zniknięciem.",
      "item": "Hipoteza o jutrze",
      "relationships": {
        "halina": 1
      },
      "response": "Halina przestaje ukrywać kopię. „Skoro sami połączyliście datę z rytmem, zasługujecie na całą historię.”"
    },
    {
      "id": "rhythm-clock",
      "title": "Dzwonek jest godziną",
      "requires": [
        "bell_rhythm",
        "clock_found"
      ],
      "flag": "deduction_timing",
      "clue": "Rytm tramwaju odpowiada godzinie 3:24 — kod należy powtórzyć, nie odwracać.",
      "item": "Zsynchronizowany kod 3–2–4",
      "relationships": {
        "antek": 1
      },
      "response": "Antek wybija rytm palcami. Zegar odpowiada dokładnie na ostatnim uderzeniu."
    }
  ],
  "score": {
    "calm": "./assets/music/piano-ambient.ogg",
    "tense": "./assets/music/tension-pulse.ogg",
    "volume": 0.12
  },
  "soundscape": {
    "base": "city-night.wav",
    "byMission": {
      "prologue": "city-night.wav",
      "archive": "lamp-buzz.wav",
      "depot": "rain.wav",
      "cipher": "rain.wav",
      "dawn": "city-night.wav"
    },
    "tensionCue": "tram-bell.wav",
    "inspectCue": "knocking.wav",
    "volume": 0.16
  },
  "film": {
    "creditsVideo": "act-1/ep01-sc01-tram-chase/a01-e01-s01-18-train-bridge-endcard.mp4",
    "note": "Sześć klipów z akt I: otwarcie, tunel, most, finał, wybór zakończenia i karta końcowa. Masters 24 MB i 22 MB świadomie poza pakietem (limit 8 MB na scenę)."
  },
  "atlas": {
    "title": "Atlas ulicy",
    "city": "warsaw",
    "note": "Sześć miejsc, przez które prowadzi sezon. Mapa jest stylizowana: pokazuje kolejność tropów, nie rzeczywiste odległości.",
    "places": [
      {
        "id": "srodmiescie",
        "name": "Śródmieście",
        "sub": "Przystanek widmo",
        "note": "Mokry przystanek, którego nie pokazuje żaden telefon.",
        "x": 176,
        "y": 150,
        "mission": "prologue",
        "scene": "intro-1",
        "districtKey": "srodmiescie",
        "map": {
          "id": "metro-centrum",
          "label": "Stacja metra Centrum",
          "precision": "approx"
        }
      },
      {
        "id": "most",
        "name": "Most nad Wisłą",
        "sub": "Dwa tropy",
        "note": "Żeton wskazuje archiwum albo zajezdnię.",
        "x": 262,
        "y": 126,
        "mission": "prologue",
        "scene": "intro-choice",
        "districtKey": "srodmiescie",
        "map": {
          "id": "most-slasko-dabrowski",
          "label": "Most Śląsko-Dąbrowski",
          "precision": "exact"
        }
      },
      {
        "id": "miodowa",
        "name": "Miodowa",
        "sub": "Archiwum po godzinach",
        "note": "Czytelnia, w której pachnie kurzem i mokrym papierem.",
        "x": 203,
        "y": 92,
        "mission": "archive",
        "scene": "archive-1",
        "districtKey": "stare-miasto",
        "map": {
          "id": "pokoj-map",
          "label": "Pokój map",
          "precision": "fiction"
        }
      },
      {
        "id": "zajezdnia",
        "name": "Stara zajezdnia",
        "sub": "Dzwonek w tunelu",
        "note": "Tramwaj, który nie powinien już jeździć.",
        "x": 336,
        "y": 150,
        "mission": "depot",
        "scene": "depot-1",
        "districtKey": "wola",
        "map": {
          "id": "zajezdnia",
          "label": "Zajezdnia tramwajowa",
          "precision": "fiction"
        }
      },
      {
        "id": "tunel",
        "name": "Tunel pod brukiem",
        "sub": "Rytm 3–2–4",
        "note": "Echo powtarza numer ukrytej linii.",
        "x": 252,
        "y": 186,
        "mission": "cipher",
        "scene": "cipher-1",
        "districtKey": "praga",
        "map": {
          "id": "archiwum-pomiarow",
          "label": "Archiwum pomiarów",
          "precision": "fiction"
        }
      },
      {
        "id": "powisle",
        "name": "Powiśle",
        "sub": "Pierwsze światło",
        "note": "Brzeg Wisły, na którym mapa zmienia się w ulicę.",
        "x": 212,
        "y": 214,
        "mission": "dawn",
        "scene": "dawn-choice",
        "districtKey": "srodmiescie",
        "map": {
          "id": "bulwary",
          "label": "Bulwary Wiślane",
          "precision": "approx"
        }
      }
    ]
  },
  "missions": {
    "prologue": {
      "number": "01",
      "title": "Ulica, której nie ma",
      "chapter": "NOCNA LINIA",
      "location": "Śródmieście · 01:17",
      "cast": [
        "zosia",
        "antek",
        "nina"
      ],
      "description": "Na szkicowniku Zosi pojawia się nowa ulica. Mosiężny żeton wskazuje dwie drogi — archiwum albo starą zajezdnię.",
      "audio": "game-intro.mp3",
      "objectives": [
        {
          "id": "clue-stop",
          "text": "Zbadaj przystanek widmo",
          "optional": true,
          "type": "flag",
          "key": "found_stop"
        },
        {
          "id": "choose-route",
          "text": "Wybierz trop na dalszą drogę",
          "type": "complete"
        },
        {
          "id": "deduce-route",
          "text": "Połącz bilet z wymazaną linią",
          "optional": true,
          "type": "flag",
          "key": "deduction_route"
        }
      ],
      "scenes": [
        {
          "id": "intro-1",
          "title": "Przystanek widmo",
          "kicker": "PROLOG · 00:54",
          "image": "keyframes/keyframe-99-two-names-on-the-card.webp",
          "location": "ŚRÓDMIEŚCIE · 00:54",
          "text": "Latarnie mrugają raz. Na mokrym przystanku, którego nie pokazuje żaden telefon, szyny drżą, zanim rozlegnie się dzwonek.",
          "caption": "Warszawa, która zniknęła z mapy.",
          "inspect": {
            "flag": "found_stop",
            "clue": "Na słupku został bilet z numerem nieistniejącej linii.",
            "item": "Skasowany bilet"
          },
          "next": "intro-2"
        },
        {
          "id": "intro-2",
          "title": "Linia pod tuszem",
          "kicker": "SZKICOWNIK ZOSI",
          "image": "keyframes/keyframe-01-the-depot-at-dawn.webp",
          "location": "ŚRÓDMIEŚCIE · 01:17",
          "text": "W starym szkicowniku Zosi pojawia się nowa linia, choć nikt nie dotykał ołówka. Prowadzi od przystanku wprost pod zamkniętą bramę dawnej zajezdni.",
          "dialogue": {
            "speaker": "ZOSIA",
            "text": "Nie rysowałam tego. Ale linia prowadzi dokładnie tam, gdzie wskazuje żeton."
          },
          "inspect": {
            "flag": "found_map_line",
            "clue": "Pod warstwą tuszu widać nazwę ulicy: Ślepa 4.",
            "item": "Nazwa ulicy"
          },
          "next": "intro-choice",
          "audio": null
        },
        {
          "id": "intro-choice",
          "title": "Dwie drogi",
          "kicker": "DECYZJA · PIERWSZY TROP",
          "image": "keyframes/keyframe-112-the-terrace-map.webp",
          "location": "MOST NAD WISŁĄ · 01:17",
          "text": "Z kieszeni wypada mosiężny żeton. Na odwrocie ktoś wyrył: „Nie szukaj ulicy. Zapytaj tych, którzy ją pamiętają”. Mgła rozdziela się na dwie strony miasta.",
          "dialogue": {
            "speaker": "ANTEK",
            "text": "Mamy kilka minut, zanim ślad zniknie. Gdzie idziemy?"
          },
          "choices": [
            {
              "id": "trust-halina",
              "label": "Do archiwum. Zaufajmy Halinie.",
              "nextMission": "archive",
              "set": {
                "route": "archive",
                "trusted_halina": true
              },
              "relationships": {
                "halina": 1,
                "nina": -1
              },
              "item": "Mosiężny żeton"
            },
            {
              "id": "follow-bell",
              "label": "Do zajezdni. Podążajmy za dzwonkiem.",
              "nextMission": "depot",
              "set": {
                "route": "depot",
                "followed_bell": true
              },
              "relationships": {
                "kuba": 1,
                "halina": -1
              },
              "item": "Mosiężny żeton"
            }
          ]
        }
      ]
    },
    "archive": {
      "number": "02A",
      "title": "Archiwum, które nie śpi",
      "chapter": "CZYTELNIA PO GODZINACH",
      "location": "Miodowa · 01:42",
      "cast": [
        "zosia",
        "nina",
        "halina"
      ],
      "description": "Halina zna symbol z żetonu. Czy pokaże wam dokumenty, jeśli obdarzycie ją zaufaniem?",
      "audio": "game-archive.mp3",
      "unlockWhen": {
        "flag": "route",
        "equals": "archive"
      },
      "objectives": [
        {
          "id": "archive-drawer",
          "text": "Otwórz szufladę zaginionej ulicy",
          "type": "flag",
          "key": "archive_open"
        },
        {
          "id": "archive-photo",
          "text": "Zdobądź fotografię lub kopię planu",
          "type": "itemAny",
          "items": [
            "Stara fotografia",
            "Kopia planu"
          ]
        },
        {
          "id": "archive-secret",
          "text": "Odkryj datę z przyszłości",
          "optional": true,
          "type": "flag",
          "key": "future_date"
        },
        {
          "id": "archive-trust",
          "text": "Zdobądź zaufanie Haliny",
          "optional": true,
          "type": "relationship",
          "character": "halina",
          "minimum": 2
        },
        {
          "id": "archive-copy",
          "text": "Zachowaj kopię mapy zamiast zabierać fotografię",
          "optional": true,
          "type": "flagValue",
          "key": "archive_evidence",
          "value": "map"
        }
      ],
      "scenes": [
        {
          "id": "archive-1",
          "title": "Czytelnia po godzinach",
          "kicker": "MISJA 02A · ARCHIWUM",
          "image": "scenes/scene-08-the-archive.webp",
          "location": "ULICA MIODOWA · 01:42",
          "text": "W czytelni pachnie kurzem i mokrym papierem. Starszy archiwista rozpoznaje żeton, ale przez chwilę nie odpowiada.",
          "dialogue": {
            "speaker": "HALINA",
            "text": "Ten znak widziałam na kopii, którą ktoś wyniósł stąd w 1988 roku.",
            "variants": [
              {
                "when": {
                  "flags": {
                    "deduction_route": true
                  }
                },
                "text": "Połączyliście bilet z linią na szkicu. „Właśnie tak odtworzyliśmy trasę w 1988 roku. Ktoś chciał, byście ją odnaleźli.”"
              },
              {
                "when": {
                  "relationships": {
                    "halina": {
                      "min": 1
                    }
                  }
                },
                "text": "„Wróciliście z dowodami, nie z oskarżeniami. Dobrze. Ten znak widziałam na kopii z 1988 roku.”"
              }
            ]
          },
          "inspect": {
            "flag": "archive_open",
            "clue": "Na uchwycie szuflady zostało świeże włókno czerwonej wełny.",
            "item": "Włókno czerwonej wełny"
          },
          "next": "archive-2"
        },
        {
          "id": "archive-2",
          "title": "Fotografia sprzed siedemdziesięciu lat",
          "kicker": "DOWÓD · 1956",
          "image": "scenes/scene-14-the-old-photograph.webp",
          "location": "CZYTELNIA · CHWILĘ PÓŹNIEJ",
          "text": "W środku leży plan zaginionej ulicy i fotografia pięciorga dzieci. Jedno z nich ma twarz archiwistki. Na odwrocie widnieje data: jutro.",
          "dialogue": {
            "speaker": "HALINA",
            "text": "Wybierzcie: zabierzecie zdjęcie, czy przepiszecie plan i zostawicie oryginał?",
            "variants": [
              {
                "when": {
                  "flags": {
                    "deduction_future": true
                  }
                },
                "text": "„Połączyliście datę z rytmem. Macie rację — zdjęcie ostrzega przed jutrem. Wybierzcie, co zachowamy.”"
              }
            ]
          },
          "inspect": {
            "flag": "future_date",
            "clue": "Data na rewersie jest o jeden dzień późniejsza niż dzisiejsza.",
            "item": "Data z fotografii"
          },
          "choices": [
            {
              "id": "take-photo",
              "label": "Zabrać fotografię — może ostrzega przed jutrem.",
              "nextMission": "cipher",
              "set": {
                "archive_evidence": "photo"
              },
              "relationships": {
                "halina": -1,
                "zosia": 1
              },
              "item": "Stara fotografia"
            },
            {
              "id": "copy-map",
              "label": "Przepisać plan i zostawić zdjęcie.",
              "nextMission": "cipher",
              "set": {
                "archive_evidence": "map"
              },
              "relationships": {
                "halina": 1,
                "nina": 1
              },
              "item": "Kopia planu"
            }
          ]
        }
      ]
    },
    "depot": {
      "number": "02B",
      "title": "Zajezdnia pod mgłą",
      "chapter": "DZWONEK W TUNELU",
      "location": "Stara zajezdnia · 02:06",
      "cast": [
        "zosia",
        "kuba",
        "antek"
      ],
      "description": "W zajezdni czeka tramwaj, który nie powinien już jeździć. Trop zależy od tego, jak odpowiecie na jego sygnał.",
      "audio": "game-depot.mp3",
      "unlockWhen": {
        "flag": "route",
        "equals": "depot"
      },
      "objectives": [
        {
          "id": "depot-gate",
          "text": "Znajdź ślad przy bramie",
          "type": "flag",
          "key": "depot_gate"
        },
        {
          "id": "depot-rhythm",
          "text": "Odkryj rytm dzwonka",
          "type": "flag",
          "key": "bell_rhythm"
        },
        {
          "id": "depot-trust",
          "text": "Zdobądź zaufanie Kuby",
          "optional": true,
          "type": "relationship",
          "character": "kuba",
          "minimum": 2
        },
        {
          "id": "depot-token",
          "text": "Zostaw żeton na torach",
          "optional": true,
          "type": "flag",
          "key": "token_on_tracks"
        }
      ],
      "scenes": [
        {
          "id": "depot-1",
          "title": "Brama zajezdni",
          "kicker": "MISJA 02B · ZAJEZDNIA",
          "image": "keyframes/keyframe-01-the-depot-at-dawn.webp",
          "location": "WOLA · 02:06",
          "text": "Brama ustępuje pod naciskiem, choć od lat nie ma tu prądu. W środku stoi tramwaj z mokrymi liśćmi na dachu.",
          "dialogue": {
            "speaker": "KUBA",
            "text": "Ten dzwonek jest podłączony. Ale do czego, skoro tory urywają się w ścianie?"
          },
          "inspect": {
            "flag": "depot_gate",
            "clue": "Zamek bramy jest otwarty od środka.",
            "item": "Odprysk mosiądzu"
          },
          "next": "depot-2"
        },
        {
          "id": "depot-2",
          "title": "Rytm, który odpowiada",
          "kicker": "ŚLAD DŹWIĘKOWY",
          "image": "scenes/scene-27-the-last-tram.webp",
          "location": "HALA TRAMWAJOWA · 02:11",
          "text": "Antek uruchamia dzwonek. Z tunelu odpowiadają trzy uderzenia, pauza, dwa, pauza i cztery. Kuba dostrzega świeży odcisk na pulpicie.",
          "dialogue": {
            "speaker": "ANTEK",
            "text": "Nie powtarzajmy tego w ciemno. Najpierw zapamiętajmy cały rytm."
          },
          "inspect": {
            "flag": "bell_rhythm",
            "clue": "Rytm dzwonka to 3 — pauza — 2 — pauza — 4.",
            "item": "Rytm tramwaju"
          },
          "next": "depot-choice"
        },
        {
          "id": "depot-choice",
          "title": "Odpowiedź",
          "kicker": "DECYZJA · OSTATNI TRAMWAJ",
          "image": "keyframes/keyframe-13-the-underpass-echo.webp",
          "location": "WEJŚCIE DO TUNELU",
          "text": "Na pulpicie leży mosiężny żeton. Tunel czeka na odpowiedź. Możecie zagrać rytm albo położyć żeton na torach.",
          "choices": [
            {
              "id": "ring-bell",
              "label": "Odpowiedzieć dzwonkiem: trzy krótkie sygnały.",
              "nextMission": "cipher",
              "set": {
                "depot_evidence": "bell",
                "bell_answered": true
              },
              "relationships": {
                "antek": 1
              },
              "item": "Rytm tramwaju"
            },
            {
              "id": "place-token",
              "label": "Położyć żeton na torach i zaczekać.",
              "nextMission": "cipher",
              "set": {
                "depot_evidence": "token",
                "token_on_tracks": true
              },
              "relationships": {
                "kuba": 1
              },
              "item": "Ślad pod torami"
            }
          ]
        }
      ]
    },
    "cipher": {
      "number": "03",
      "title": "Szyfr pod brukiem",
      "chapter": "RYTM STAREJ CZWÓRKI",
      "location": "Podziemny tunel · 03:24",
      "cast": [
        "zosia",
        "kuba",
        "antek",
        "nina"
      ],
      "description": "Dwa tropy prowadzą do jednego zamkniętego przejścia. Zebrane wskazówki zmienią podpowiedź — i to, jak zespół zareaguje na pomyłkę.",
      "audio": "game-puzzle.mp3",
      "unlockWhen": {
        "anyFlag": [
          "archive_evidence",
          "depot_evidence"
        ]
      },
      "objectives": [
        {
          "id": "cipher-clue",
          "text": "Odkryj kod 3 — 2 — 4",
          "type": "flag",
          "key": "cipher_hint"
        },
        {
          "id": "cipher-solve",
          "text": "Wybierz sekwencję dla zamka",
          "type": "flag",
          "key": "cipher_solved"
        },
        {
          "id": "cipher-detail",
          "text": "Zbadaj zegar na ścianie",
          "optional": true,
          "type": "flag",
          "key": "clock_found"
        },
        {
          "id": "deduce-rhythm",
          "text": "Połącz dzwonek z godziną 3:24",
          "optional": true,
          "type": "flag",
          "key": "deduction_timing"
        }
      ],
      "scenes": [
        {
          "id": "cipher-1",
          "title": "Tunel, który słucha",
          "kicker": "MISJA 03 · POD BRUKIEM",
          "image": "keyframes/keyframe-13-the-underpass-echo.webp",
          "video": "act-1/ep01-sc01-tram-chase/a01-e01-s01-16-train-bridge-bug.mp4",
          "location": "PODZIEMIA · 03:24",
          "text": "W bębnie tramwaju ktoś wystukał rytm. Z tunelu wraca echo, krótsze o jedno uderzenie. Na drzwiach widnieją cyfry, których nie ma na żadnym planie.",
          "dialogue": {
            "speaker": "ZOSIA",
            "text": "Jeśli fotografia mówi prawdę, to nie zgadujemy przyszłości. Rozpoznajemy ślad, który już tu zostawili.",
            "variants": [
              {
                "when": {
                  "flags": {
                    "deduction_route": true
                  }
                },
                "text": "„Połączyliśmy przystanek z linią. To ta sama ulica — miasto zostawiło nam mapę w dwóch kawałkach.”"
              },
              {
                "when": {
                  "flags": {
                    "deduction_future": true
                  }
                },
                "text": "„Data nie jest przepowiednią. To dowód, że ktoś już próbował ocalić jutro.”"
              }
            ]
          },
          "inspect": {
            "flag": "cipher_hint",
            "clue": "Rytm 3 — 2 — 4 powtarza numer ukrytej linii.",
            "item": "Kod z tunelu"
          },
          "next": "cipher-choice"
        },
        {
          "id": "cipher-choice",
          "title": "Otworzyć przejście",
          "kicker": "OSTATNIA DECYZJA",
          "image": "keyframes/keyframe-04-the-clock-face.webp",
          "location": "DRZWI W TUNELU",
          "text": "Zegar zatrzymał się na 3:24. Wskażcie kolejność. Jeśli znaleźliście rytm albo zapisaliście go wcześniej, Zosia podpowie wam właściwą sekwencję.",
          "conditionText": {
            "flag": "deduction_timing",
            "true": "Tablica dowodów łączy rytm dzwonka z godziną 3:24. Sekwencja jest potwierdzona: 3 — 2 — 4.",
            "false": "Na drzwiach widać 3, 2 i 4, lecz kolejność pozostaje niepewna."
          },
          "dialogue": {
            "speaker": "ZOSIA",
            "text": "Wybierzmy kolejność, zanim echo ucichnie.",
            "variants": [
              {
                "when": {
                  "flags": {
                    "deduction_timing": true
                  }
                },
                "text": "„Połączyliśmy dzwonek z zegarem. To nie trzy liczby — to godzina, którą miasto próbowało nam powiedzieć.”"
              }
            ]
          },
          "inspect": {
            "flag": "clock_found",
            "clue": "Wskazówki zegara zatrzymały się dokładnie na 3:24.",
            "item": "Godzina 3:24"
          },
          "choices": [
            {
              "id": "code-324",
              "label": "3 — 2 — 4 · powtórzyć rytm z kasety Niny.",
              "nextMission": "dawn",
              "set": {
                "cipher_solved": true,
                "cipher_method": "remembered",
                "ending": "open"
              },
              "relationships": {
                "nina": 1
              },
              "item": "Otwarty szyfr"
            },
            {
              "id": "code-324-deduced",
              "label": "3 — 2 — 4 · dopasować rytm do zegara i otworzyć z dowodem.",
              "requires": [
                {
                  "flag": "deduction_timing"
                }
              ],
              "nextMission": "dawn",
              "set": {
                "cipher_solved": true,
                "cipher_method": "deduced",
                "ending": "open"
              },
              "relationships": {
                "antek": 1,
                "nina": 1
              },
              "item": "Potwierdzony szyfr"
            },
            {
              "id": "code-342",
              "label": "3 — 4 — 2 · odwrócić kolejność uderzeń.",
              "nextMission": "dawn",
              "set": {
                "cipher_solved": false,
                "ending": "detour"
              },
              "relationships": {
                "kuba": -1
              },
              "item": "Złamany rytm"
            }
          ]
        }
      ]
    },
    "dawn": {
      "number": "04",
      "title": "Ulica Pięciu Głosów",
      "chapter": "PRZED ŚWITEM",
      "location": "Most nad Wisłą · 04:51",
      "cast": [
        "zosia",
        "kuba",
        "antek",
        "nina",
        "mila"
      ],
      "description": "Finał zależy od zebranych dowodów, relacji i decyzji przy szyfrze. Ulica zostanie odnaleziona — ale nie przez wszystkich w ten sam sposób.",
      "audio": "game-ending.mp3",
      "unlockWhen": {
        "anyFlag": [
          "ending"
        ]
      },
      "objectives": [
        {
          "id": "final-evidence",
          "text": "Doprowadź do finału ze znalezionym dowodem",
          "type": "itemAny",
          "items": [
            "Stara fotografia",
            "Kopia planu",
            "Rytm tramwaju",
            "Ślad pod torami"
          ]
        },
        {
          "id": "final-choice",
          "text": "Zdecyduj, jak zachować nową ulicę",
          "type": "complete"
        }
      ],
      "scenes": [
        {
          "id": "dawn-1",
          "title": "Most nad Wisłą",
          "kicker": "FINAŁ · PRZED ŚWITEM",
          "image": "keyframes/keyframe-110-the-track-at-six.webp",
          "location": "POWIŚLE · 04:51",
          "text": "Żeton dotyka mapy. Tusz rozlewa się światłem, a dwie drogi łączą w Ulicę Pięciu Głosów.",
          "conditionText": {
            "flag": "cipher_solved",
            "true": "Żeton dotyka mapy. Tusz rozlewa się światłem, a dwie drogi łączą w Ulicę Pięciu Głosów.",
            "false": "Zły rytm nie otwiera drzwi — lecz znalezione wskazówki prowadzą do bocznego wyjścia."
          },
          "dialogue": {
            "speaker": "ZOSIA",
            "text": "Tym razem linia nie zniknie. Zostawimy ją na mapie wszystkich.",
            "variants": [
              {
                "when": {
                  "flags": {
                    "deduction_future": true
                  }
                },
                "text": "„Nie tylko znaleźliśmy ulicę. Wiemy, dlaczego ktoś próbował ocalić ją przed jutrem.”"
              },
              {
                "when": {
                  "flags": {
                    "deduction_timing": true
                  }
                },
                "text": "„Wszyscy usłyszeliśmy ten sam rytm. Tym razem żadne z nas nie musi wierzyć na słowo.”"
              },
              {
                "speaker": "HALINA",
                "when": {
                  "flags": {
                    "route": "archive",
                    "archive_evidence": "map",
                    "future_date": true
                  },
                  "relationships": {
                    "halina": {
                      "min": 2
                    }
                  }
                },
                "text": "Halina staje obok Zosi. „Ta kopia jest już nasza wspólna. Żaden rejestr nie wymaże waszej wersji.”"
              },
              {
                "speaker": "KUBA",
                "when": {
                  "flags": {
                    "route": "depot",
                    "token_on_tracks": true
                  },
                  "relationships": {
                    "kuba": {
                      "min": 2
                    }
                  }
                },
                "text": "Kuba rozkłada księgę dziadka na moście. „Zostawił ją nam, żebyśmy dokończyli mapę razem.”"
              },
              {
                "when": {
                  "flags": {
                    "route": "depot"
                  }
                },
                "text": "„To dzwonek zajezdni doprowadził nas tutaj. Kuba, zachowaj jego zapis.”"
              }
            ]
          },
          "next": "dawn-choice"
        },
        {
          "id": "dawn-choice",
          "title": "Co zostawimy po sobie?",
          "kicker": "ZAKOŃCZENIE · WYBÓR GRACZA",
          "image": "scenes/scene-12-the-second-map.webp",
          "video": "act-1/ep01-sc01-tram-chase/a01-e01-s01-19-train-bridge-logo-sting.mp4",
          "location": "BRZEG WISŁY · PIERWSZE ŚWIATŁO",
          "text": "Warszawa wygląda zwyczajnie. Każde z was pamięta tę samą ulicę, ale jej przyszłość wciąż możecie wybrać.",
          "conditionText": {
            "flag": "trusted_halina",
            "true": "Halina przekazuje wam kopię archiwum — miasto nie wymaże tej wersji historii.",
            "false": "Kuba odnajduje w warsztacie dziadka ślad, którego nie było w żadnym archiwum."
          },
          "dialogue": {
            "speaker": "ZOSIA",
            "text": "Co zostawimy po sobie, kiedy świt odsłoni mapę?",
            "variants": [
              {
                "speaker": "HALINA",
                "when": {
                  "flags": {
                    "route": "archive",
                    "archive_evidence": "map",
                    "future_date": true
                  },
                  "relationships": {
                    "halina": {
                      "min": 2
                    }
                  }
                },
                "text": "Halina podaje wam oryginalny rejestr. „Jeśli teraz go ujawnicie, nikt już nie wymaże tej ulicy.”"
              },
              {
                "speaker": "KUBA",
                "when": {
                  "flags": {
                    "route": "depot",
                    "token_on_tracks": true
                  },
                  "relationships": {
                    "kuba": {
                      "min": 2
                    }
                  }
                },
                "text": "Kuba trzyma księgę dziadka pod pachą. „Zaufaliście mi z żetonem. Czas, żebym wam pokazał, co naprawdę ukrywał.”"
              }
            ]
          },
          "choices": [
            {
              "id": "share-map",
              "label": "Opublikować mapę i oddać historię mieszkańcom.",
              "nextMission": "dawn",
              "end": true,
              "set": {
                "final_choice": "shared"
              },
              "missionComplete": true
            },
            {
              "id": "keep-secret",
              "label": "Ukryć mapę, dopóki miasto nie będzie gotowe.",
              "nextMission": "dawn",
              "end": true,
              "set": {
                "final_choice": "hidden"
              },
              "relationships": {
                "zosia": -1,
                "antek": 1
              },
              "missionComplete": true
            },
            {
              "id": "archive-record",
              "label": "Ujawnić archiwalny oryginał razem z Haliną.",
              "requires": [
                {
                  "flag": "route",
                  "equals": "archive"
                },
                {
                  "flag": "archive_evidence",
                  "equals": "map"
                },
                {
                  "flag": "future_date"
                },
                {
                  "relationship": "halina",
                  "min": 2
                }
              ],
              "nextMission": "dawn",
              "end": true,
              "set": {
                "final_choice": "archive-record",
                "archive_public": true
              },
              "relationships": {
                "halina": 1
              },
              "item": "Ujawniony rejestr",
              "missionComplete": true
            },
            {
              "id": "workshop-ledger",
              "label": "Opublikować księgę dziadka razem z Kubą.",
              "requires": [
                {
                  "flag": "route",
                  "equals": "depot"
                },
                {
                  "flag": "token_on_tracks"
                },
                {
                  "relationship": "kuba",
                  "min": 2
                }
              ],
              "nextMission": "dawn",
              "end": true,
              "set": {
                "final_choice": "workshop-ledger",
                "workshop_public": true
              },
              "relationships": {
                "kuba": 1
              },
              "item": "Księga warsztatowa",
              "missionComplete": true
            }
          ]
        }
      ]
    }
  }
};

export function validateWorld(data = world) {
  const errors = [];
  const evidenceFlags=new Set((data.evidence||[]).map(item=>item.flag));
  for(const item of data.deductions||[]) for(const flag of item.requires||[]) if(!evidenceFlags.has(flag)) errors.push(`${item.id}: unknown evidence ${flag}`);
  const score = data.score || {};
  for (const file of [score.calm, score.tense].filter(Boolean)) {
    // Plain stem names live in the media repo; `./…` is a file served next to the game.
    if (!/^[a-z0-9-]+\.mp3$/.test(file) && !/^\.\/[a-z0-9/._-]+\.(ogg|mp3)$/.test(file)) errors.push(`score: unexpected file name ${file}`);
  }
  const sound = data.soundscape || {};
  for (const file of [sound.base, sound.tensionCue, sound.inspectCue, ...Object.values(sound.byMission || {})].filter(Boolean)) {
    if (!/^[a-z0-9-]+\.wav$/.test(file)) errors.push(`soundscape: unexpected file name ${file}`);
  }
  for (const place of data.atlas?.places || []) {
    if (!place.id || !place.name) errors.push(`atlas: place without id/name`);
    if (!(place.x >= 0 && place.x <= 420) || !(place.y >= 0 && place.y <= 280)) errors.push(`atlas ${place.id}: coordinates outside the map`);
    const mission = data.missions[place.mission];
    if (!mission) errors.push(`atlas ${place.id}: unknown mission ${place.mission}`);
    else if (!mission.scenes.some(scene => scene.id === place.scene)) errors.push(`atlas ${place.id}: unknown scene ${place.scene}`);
    if (place.map && (!place.map.id || !place.map.label)) errors.push(`atlas ${place.id}: city link needs an id and a label`);
  }
  const allSceneIds = new Set();
  for (const [id, mission] of Object.entries(data.missions)) {
    if (!mission.title || !mission.scenes?.length) errors.push(`${id}: missing title/scenes`);
    const sceneIds = new Set(mission.scenes.map(scene => scene.id));
    for (const scene of mission.scenes) {
      allSceneIds.add(scene.id);
      if (!scene.image) errors.push(`${scene.id}: missing image`);
      if (scene.inspect && !evidenceFlags.has(scene.inspect.flag)) errors.push(`${scene.id}: unknown evidence ${scene.inspect.flag}`);
      if (scene.next && !sceneIds.has(scene.next)) errors.push(`${scene.id}: invalid next ${scene.next}`);
      for (const choice of scene.choices || []) {
        if (!data.missions[choice.nextMission]) errors.push(`${scene.id}: invalid mission ${choice.nextMission}`);
      }
    }
  }
  for (const [sceneId, entry] of Object.entries(data.sceneEditions || {})) {
    if (!allSceneIds.has(sceneId)) errors.push(`sceneEditions: unknown scene ${sceneId}`);
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) errors.push(`sceneEditions ${sceneId}: not an object`);
    else {
      if ('text' in entry && (typeof entry.text !== 'string' || !entry.text.trim() || entry.text.length > 800)) errors.push(`sceneEditions ${sceneId}: text must be a non-empty string of at most 800 characters`);
      if ('image' in entry && (typeof entry.image !== 'string' || !entry.image.trim() || entry.image.includes('..'))) errors.push(`sceneEditions ${sceneId}: image must be a clean relative path`);
      if ('dialogue' in entry) {
        const dialogue = entry.dialogue;
        if (!dialogue || typeof dialogue !== 'object' || Array.isArray(dialogue) || typeof dialogue.text !== 'string' || !dialogue.text.trim() || dialogue.text.length > 800) errors.push(`sceneEditions ${sceneId}: dialogue needs a non-empty text of at most 800 characters`);
        else if ('speaker' in dialogue && (typeof dialogue.speaker !== 'string' || dialogue.speaker.length > 40)) errors.push(`sceneEditions ${sceneId}: dialogue speaker must be a string of at most 40 characters`);
      }
    }
  }
  return errors;
}
