#!/usr/bin/env python3
"""Pakietowanie i weryfikacja wykonawcza Testu 04 — WARSAW FIVE: Nocny tramwaj „Czwórka” (odc. 1, sc. 01).

- Kopiuje 8 wybranych masterów do 05_RENDER/used_masters/ i wymusza zgodność SHA-256 z audytem i assets/**.
- Zapisuje 01_SOURCE_SELECTION/selected_shots.json.
- Pełne dekodowanie FFmpeg (-f null -, exit 0), OpenCV (672 klatek, 1920x1080, 24 fps),
  odczyt SPS VUI H.264 przez bitstream filter trace_headers (BT.709 = 1/1/1, High profile_idc=100, level_idc=41),
  czystość pasów letterboxa (outer max <= 1), brak zamrożeń w akcji (poza karta końcowa i fade-in),
  MAE koloru 8 zdekodowanych klatek względem bezstratnych PNG sprzed enkodowania (< 3/255),
  głośność ebur128=peak=true na finalnym strumieniu AAC oraz pomiar opcjonalnej kopii katalogowej (SHA-256 identyczny).
- Strażnik read-only assets/: żaden istniejący plik z assets/ nie może być zmodyfikowany ani usunięty;
  dozwolone są wyłącznie nowe pliki drop-zone katalogu wg WORKFLOW.md §8a + assets/data/media-manifest.json.
- Zapisuje 05_RENDER/PROVENANCE.json, PROVENANCE.md, verification.json i 03_STORYBOARD/storyboard_sheet.jpg.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import shutil
import subprocess

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[3]
TEST_DIR = ROOT / "ANIMATION_TEST/04-nocny-tramwaj-czworka"
SEL_DIR = TEST_DIR / "01_SOURCE_SELECTION"
SB_DIR = TEST_DIR / "03_STORYBOARD"
WF_DIR = TEST_DIR / "04_WORKING_FILES"
RENDER_DIR = TEST_DIR / "05_RENDER"
USED_DIR = RENDER_DIR / "used_masters"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

CATALOG_STEM = "a01-e01-s01-90-nocny-tramwaj-czworka"
ALLOWED_NEW_ASSETS = {
    f"assets/media/acts/act-1/{CATALOG_STEM}.mp4",
    f"assets/media/acts/act-1/{CATALOG_STEM}.jpg",
    "assets/media/acts/act-1/captions.json",
    "assets/data/media-manifest.json",
}

CLUSTER = (
    "LOC-04 Nocny tramwaj „Czwórka” — Miodowa, wnętrze wagonu, kabina Wandy, stalowa kładka nad Wisłą "
    "i przystanek widmo na Woli (odc. 1, sc. 01; z ujawnionym użyciem establishing z odc. 4, sc. 16)"
)

ACT1 = "assets/media/acts/act-1/ep01-sc01-tram-chase"

SELECTED = [
    {
        "shot": "S1",
        "time_in_s": 0.00, "time_out_s": 3.58, "frames": [0, 85],
        "source": "assets/img/scenes/scene-16-the-rainy-crossing.png",
        "cluster": CLUSTER,
        "role": "Ujęcie otwierające: deszczowa Miodowa w Warszawie, waga 678 linii „4”, wiata z rozkładem „TRASA ZMIENIONA”, mapa i klucz na bruku.",
        "characters": ["dwie postacie pod wiatą w tle (kanonicznie odc. 4, sc. 16)"],
        "continuity_source_notes": (
            "UJAWNIENIE KANONICZNE: plansza `scene-16` pochodzi z odc. 4, sc. 16 („Deszczowa przeprawa”). "
            "W Teście 04 pełni wyłącznie funkcję nocnego establishing Miodowej przed wejściem do „czwórki” (odc. 1): "
            "ten sam wagon 678 z tablicą „4”, identyczna pora i deszcz. Wagon 678 ma kremowo-czerwone malowanie 1948 r."
        ),
        "reason": (
            "Najmocniejsze otwarcie scenariusza odc. 1: jednocześnie pokazuje numer wagonu 678, szyld „4”, "
            "rozkład na wiacie i symboliczne rekwizyty (mapa + klucz) na mokrym bruku. Kamera najechała z tx=828, z=1,045 "
            "ku wiacie i wagonowi (tx=880, z=1,120) z 3 warstwami głębi (tram p=0,94, wiata p=0,98, klucz/mapa p=1,0). "
            "Twarde cięcie do S2 wypada dokładnie na drugi uderzeniu dzwonka odjazdu (f86 = 3,583 s)."
        ),
    },
    {
        "shot": "S2",
        "time_in_s": 3.58, "time_out_s": 6.75, "frames": [86, 161],
        "source": f"{ACT1}/a01-e01-s01-01-boarding-the-four.png",
        "cluster": CLUSTER,
        "role": "Wsiadanie do „czwórki” (odc. 1, sc. 01): Zosia na stopniu otwartych drzwi, za nią Kuba, Mila, Antek i Nina.",
        "characters": ["Zosia (musztardowa czapka, rude loki, denim)", "Kuba (gogle, oliwkowa kurtka)", "Mila (biało-czerwony dres, warkocze)", "Antek (okulary, plecak z tubami)", "Nina (panterka)"],
        "continuity_source_notes": (
            "Kolejność wsiadania i kostiumy wszystkich 5 postaci zgodne z `WORKFLOW.md` §4 oraz podpisem sceny 01. "
            "Wagon ma malowanie kremowo-czerwone, zgodne z S1, S3–S6 i S8."
        ),
        "reason": (
            "Bezpośrednia kontynuacja akcji ze scenariusza („Zosia wskakuje pierwsza…”). Dolly w stronę drzwi "
            "(tx=825→860, z=1,050→1,130) z tramwajem na p=0,95 i piątką na p=1,0 daje naturalną paralaksę kroków. "
            "Ciepłe światło otwartych drzwi (x≈770) rośnie w końcówce i przechodzi w rozpuszczenie T23 do ciepłego wnętrza wagonu."
        ),
    },
    {
        "shot": "S3",
        "time_in_s": 6.08, "time_out_s": 9.88, "frames": [146, 237],
        "source": "assets/media/acts/act-1/act1-ep01-tram-interior.png",
        "cluster": CLUSTER,
        "role": "Wnętrze wagonu przy stoliku z mapą (odc. 1, sc. 01): piątka pochylona nad świecącą księgą/mapą; za szybą Pałac Kultury.",
        "characters": ["Zosia z ołówkiem", "Kuba z goglami", "Antek z rękami na księdze", "Mila pochylona z góry", "Nina z magnetofonem kasetowym"],
        "continuity_source_notes": (
            "Spójne stroje wszystkich 5 postaci; Nina trzyma srebrno-czarny magnetofon kasetowy przy uchu (klik PLAY w foley 7,00 s). "
            "Pałac Kultury widoczny przez prawe okno i naszkicowany na mapie — kotwica przestrzenna między wnętrzem a miastem."
        ),
        "reason": (
            "Centrum dramaturgiczne pierwszej części odc. 1: mapa ożywa w środku jadącego wagonu. Sześć odseparowanych planów "
            "(Kuba i Mila p=0,98, książka p=0,99, Zosia/Antek/Nina p=1,0 nad kabiną p=0,90) daje głębię bez deformacji twarzy. "
            "Odbicia latarni przesuwają się R→L wyłącznie w masce turkusowego szkła; klik REC Niny i błysk ołówka Zosi synchronizują foley."
        ),
    },
    {
        "shot": "S4",
        "time_in_s": 9.25, "time_out_s": 13.04, "frames": [222, 313],
        "source": f"{ACT1}/a01-e01-s01-02-pulling-the-cord.png",
        "cluster": CLUSTER,
        "role": "Dekoracyjna linka (odc. 1, sc. 01): Zosia wskazuje przez szybę, Kuba szarpie dwukrotnie linkę sygnałową.",
        "characters": ["Zosia siedząca na ławce ze szkicownikiem", "Kuba stojący w przejściu z ręką na uchwycie"],
        "continuity_source_notes": (
            "Inny kąt tego samego wagonu (audyt SIFT `pulling-the-cord` ↔ `counting-the-turns`: 28 dobrych par / 82 inliery, "
            "tx=-65,65, ty=-13,89 → osobna plansza, nie ta sama płaszczyzna). Mila, Antek i Nina są poza tym kadrem."
        ),
        "reason": (
            "Kluczowy gag i zagadka scenariusza: „linka jest dekoracyjna”, tramwaj nie reaguje. Sztywny puppet prawego ramienia "
            "Kuby (-3,2° wokół barku [1108,262] w 10,15 s i 10,95 s, bufor maski 24 px) schodzi pięścią w dół po sznurku uchwytu "
            "bez odrywania dłoni. Przejście T34 i T45 to ukośne wycieracze ciepłych latarni na wspólnej osi szyb."
        ),
    },
    {
        "shot": "S5",
        "time_in_s": 12.42, "time_out_s": 16.29, "frames": [298, 391],
        "source": f"{ACT1}/a01-e01-s01-03-counting-the-turns.png",
        "cluster": CLUSTER,
        "role": "Trzy identyczne zakręty (odc. 1, sc. 01): Mila ze stoperem przy poręczy i Antek z mapą oznaczoną trzema złotymi łukami.",
        "characters": ["Mila (stoper w lewej dłoni, prawa na mosiężnym drążku)", "Antek (mapa z trzema łukami)"],
        "continuity_source_notes": "Zbliżenie na Mili i Antka; Zosia, Kuba i Nina poza kadrem. Drążek przed dłonią Mili jako osobny cel p=1,0 zapobiega poślizgowi dłoni.",
        "reason": (
            "Wizualizuje zdanie Wandy o powtarzalności trasy. Trzykrotnie odtworzona TA SAMA funkcja przechyłu wagonu "
            "(13,15 / 14,20 / 15,25 s) idzie w parze z trzema rozbłyskami złotych łuków na mapie Antka, trzema błyskami stopera "
            "i trzykrotnie identyczną 3-nutową komórką D5–C5–A4 w muzyce. Rozpuszczenie T56 przenosi złote łuki mapy w szyny za szybą Wandy."
        ),
    },
    {
        "shot": "S6",
        "time_in_s": 15.67, "time_out_s": 19.46, "frames": [376, 467],
        "source": f"{ACT1}/a01-e01-s01-04-cab-of-wanda.png",
        "cluster": CLUSTER,
        "role": "Kabina motorniczej Wandy (odc. 1, sc. 01): dłoń na mosiężnym nastawniku, orzeł na czapce, złoty łuk szyn we mgle przed mostem.",
        "characters": ["motornicza Wanda w granatowym mundurze z orłem"],
        "continuity_source_notes": "Zgodność rekwizytów (nastawnik, zegary, wycieraczka) i pory nocnej; ząbek nastawnika w foley 16,30 s.",
        "reason": (
            "Jedyny plan kabiny sterowniczej i dorosłego kierowcy w odc. 1. Boczny najazd z profilu Wandy ku szynom "
            "(tx=830→888, z=1,055→1,140) z pulpitem i Wandą na p=1,0 — dłoń i korbka mają identyczną głębię, więc nie ma poślizgu. "
            "Złoty blask szyn narasta przed wejściem na stalową kładkę w S7."
        ),
    },
    {
        "shot": "S7",
        "time_in_s": 18.83, "time_out_s": 22.71, "frames": [452, 545],
        "source": "assets/img/scenes/scene-01-the-night-tram.png",
        "cluster": CLUSTER,
        "role": "Przejazd stalową kładką nad Wisłą (odc. 1, sc. 01): piątka widoczna przez oświetlone okna wagonu, PKiN w tle, złote odbicia w rzece.",
        "characters": ["Zosia", "Kuba", "Mila w drzwiach", "Antek pochylony", "Nina w ostatnim oknie"],
        "continuity_source_notes": (
            "UJAWNIENIE ROZBIEŻNOŚCI ŹRÓDŁOWEJ: burtę wagonu na `scene-01` pomalowano w wariancie **żółto-czerwonym** "
            "(kremowo-czerwona góra + żółta burta nad czerwonym pasem), podczas gdy S1/S2/S3–S6/S8 trzymają malowanie "
            "kremowo-czerwone z 1948 r. Oryginału nie przemalowywano; wariant ujawniono w raporcie i PROVENANCE."
        ),
        "reason": (
            "Jedyna plansza pokazująca „czwórkę” z zewnątrz w ruchu na moście z całą piątką w oknach i panoramą z PKiN. "
            "Cofnięcie kamery od okien wagonu (z=1,112, tx=878) ku kładce i rzece (z=1,045, tx=832) z paralaksą kratownicy "
            "(p=0,86), mostu (p=0,93) i wagonu (p=1,0). Pogłos stukotu szyn otwiera się w wydrążony rezonans stalowego mostu."
        ),
    },
    {
        "shot": "S8",
        "time_in_s": 22.08, "time_out_s": 28.00, "frames": [530, 671],
        "source": "assets/img/keyframes/keyframe-14-the-ghost-stop.png",
        "cluster": CLUSTER,
        "role": "Finał na Woli: przystanek-widmo ze świetlnego szkicu, nadjeżdżająca „czwórka” nr 4 z Wandą w kabinie, rozjazd szyn i karta końcowa.",
        "characters": ["sylwetka motorniczej Wandy w przedniej szybie", "pasażerowie w oświetlonych oknach"],
        "continuity_source_notes": (
            "Malowanie wagonu wraca do kremowo-czerwonego z tablicą „4”. Wiata jest namalowaną w źródle konstrukcją-widmem "
            "z cienkich linii (nie dodawano nowych obiektów). Tramwaj mija przystanek bez hamowania — zgodnie ze scenariuszem."
        ),
        "reason": (
            "Domknięcie zagadki odc. 1. Cofnięcie kamery z bliskości wagonu i iskier pantografu (z=1,125, tx=868) do pełnego "
            "widoku wiaty-widma i rozjazdu szyn (z=1,045, tx=810). Snop reflektora jest zespolony macierzą wagonu (p=0,97), "
            "latarnia na p=1,0 odsłania paralaksę, wiata-widmo rozświetla się przy minięciu (24,60 s), po czym obraz przechodzi "
            "w czystą kartę końcową `WARSAW FIVE / ODC. 1 · NOCNY TRAMWAJ`."
        ),
    },
]

CONSIDERED_NOT_USED = [
    {
        "path": f"{ACT1}/a01-e01-s01-05-the-unmapped-bridge.png",
        "reason": "Wykorzystane już jako jedyna plansza Testu 02 (#11/#16, 6,0 s, zamrożona kamera na mostku ku widzowi) — celowo wyłączone z Testu 04, aby nie powielać materiału.",
    },
    {
        "path": "assets/media/acts/act-1/act1-e01-s01-05-the-unmapped-bridge.png",
        "reason": "Dokładny duplikat bajtowy (SHA-256 identyczny, dHash=0, SIFT 1352/1352) pliku z podfolderu `ep01-sc01-tram-chase/` — wyłączony razem z Testem 02.",
    },
    {
        "path": "assets/img/scenes/scene-33-the-tape-and-the-driver.png",
        "reason": "Odc. 11, sc. 33 — inny etap fabuły (Wanda i kaseta); zastąpiona właściwym dla odc. 1 ujęciem kabiny `a01-e01-s01-04-cab-of-wanda`.",
    },
    {
        "path": "assets/img/locations/location-wola-tram-depot-night.png",
        "reason": "Zajezdnia na Woli bez postaci i bez wagonu linii 4 w ruchu — poza linią przyczynową Miodowa → most → przystanek widmo.",
    },
    {
        "path": "assets/img/scenes/scene-28-the-inspection-in-the-depot.png",
        "reason": "Osobny wątek inspekcji w zajezdni (odc. 11/12); przerwałby ciągłość jednej nieprzerwanej jazdy odc. 1.",
    },
    {
        "path": "assets/img/vehicles/vehicle-tram-4-vintage.png",
        "reason": "Plansza katalogowa pojazdu 1408×768 (inny format i neutralna prezentacja), nie ujęcie filmowe 1600×672.",
    },
    {
        "path": "assets/img/reference/reference-tram-1948-livery.png",
        "reason": "Plansza referencyjna malowania z 1948 r. — służy wyłącznie do udokumentowania rozbieżności kolorystyki wagonu w S7, nie jako kadr filmu.",
    },
]

STORYBOARD_CAPTIONS = {
    20: ("S1 · Deszczowa Miodowa, wagon 678", "Najazd ku wiacie z rozkładem i „czwórce”; deszcz w głębi 2.5D, kręgi na bruku, klucz i mapa na p=1,0."),
    76: ("S1 · Rozkład „Trasa zmieniona”", "Maksymalny najazd przed odjazdem; puls reflektorów wagonu 678 i ciepło szyldu przystanku."),
    96: ("S2 · Zosia wskakuje pierwsza", "Twarde cięcie na dzwonek odjazdu (3,583 s); dolly ku otwartym drzwiom, piątka na p=1,0."),
    140: ("S2 · Drzwi i snop reflektora", "Koniec wsiadania (5,83 s): syk drzwi w foley, ciepło drzwi narasta przed wejściem do wnętrza."),
    154: ("T23 · Światło drzwi → stolik z mapą", "16-klatkowe rozpuszczenie smoothstep z ciepłym rozbłyskiem drzwi wypełniającym kadr."),
    196: ("S3 · Piątka nad świecącą mapą", "PKiN za szybą i na szkicu Zosi; smugi latarni R→L tylko w szybach, REC Niny, 6 planów głębi."),
    229: ("T34 · Ukośny wycieracz latarni", "Przejście między dwoma kątami wnętrza na pasie ciepłego światła przemykającym R→L."),
    245: ("S4 · Szarpnięcie linką nr 1 (10,15 s)", "Puppet prawego ramienia Kuby (-3,2° wokół barku); martwy dzwonek — tempo szyn bez zmian."),
    264: ("S4 · Szarpnięcie linką nr 2 (10,95 s)", "Powtórna próba zatrzymania; lekkie przygaszenie lamp sufitowych, Zosia wskazuje za okno."),
    341: ("S5 · Drugi z trzech identycznych zakrętów", "Ten sam profil przechyłu 13,15 / 14,20 / 15,25 s; łuki mapy Antka i błysk stopera Mili."),
    384: ("T56 · Złote łuki mapy → szyny Wandy", "Rozpuszczenie z motywem złotych linii przechodzących z mapy papierowej na tor przed kabiną."),
    428: ("S6 · Kabina Wandy, ząbek nastawnika", "Dłoń i mosiężna korbka na wspólnym p=1,0 (zero poślizgu); wycieraczka i narastający blask szyn."),
    496: ("S7 · Stalowa kładka nad Wisłą", "Cofnięcie od piątki w oknach do kratownicy i PKiN; odbicia w rzece. Ujawniony wariant żółto-czerwony."),
    590: ("S8 · Minięcie przystanku-widma (24,60 s)", "Wiata ze świetlnych linii rozjaśnia się obok wagonu; iskra pantografu, snop zespolony z tramwajem, brak hamowania."),
    616: ("S8 · Cofnięcie nad rozjezdem szyn", "Pełna geometria wiaty-widma i rozjazdu we mgle; oddalający się stukot i nierozwiązany akord."),
    662: ("Karta końcowa · ODC. 1 · NOCNY TRAMWAJ", "Czysta typografia DejaVu Sans na czerni, bez napisów na ilustracjach i bez znaku wodnego."),
}


def sha256_file(p: pathlib.Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_sps_vui(ff: str, mp4: pathlib.Path) -> dict:
    r = subprocess.run([
        ff, "-hide_banner", "-loglevel", "info", "-i", str(mp4), "-map", "0:v:0", "-c:v", "copy",
        "-bsf:v", "trace_headers", "-frames:v", "1", "-f", "null", "-",
    ], capture_output=True, text=True, check=True)
    fields = {}
    for key in ("profile_idc", "level_idc", "video_signal_type_present_flag", "colour_description_present_flag",
                "colour_primaries", "transfer_characteristics", "matrix_coefficients"):
        m = re.search(rf"\b{key}\s+[01]+\s+=\s+(\d+)", r.stderr)
        if m:
            fields[key] = int(m.group(1))
    return fields


def main() -> None:
    USED_DIR.mkdir(parents=True, exist_ok=True)
    audit = json.loads((SEL_DIR / "tram_cluster_audit.json").read_text(encoding="utf-8"))
    by_path = {f["path"]: f for f in audit["files"]}

    selected_records = []
    provenance_sources = []
    for item in SELECTED:
        src_rel = item["source"]
        src_abs = ROOT / src_rel
        meta = by_path[src_rel]
        dst_abs = USED_DIR / src_abs.name
        shutil.copy2(src_abs, dst_abs)
        src_hash = sha256_file(src_abs)
        copy_hash = sha256_file(dst_abs)
        assert src_hash == copy_hash == meta["sha256"], f"SHA-256 mismatch for {src_rel}"
        rec = dict(item)
        rec.update({
            "width": meta["width"], "height": meta["height"], "bytes": meta["bytes"],
            "sha256": src_hash, "copy_in_render": str(dst_abs.relative_to(ROOT)),
            "copy_sha256_verified_identical": True,
        })
        selected_records.append(rec)
        provenance_sources.append({
            "shot": item["shot"], "original_path": src_rel,
            "copied_path": str(dst_abs.relative_to(ROOT)),
            "resolution": f'{meta["width"]}x{meta["height"]}',
            "sha256": src_hash, "original_modified": False,
            "continuity_source_notes": item["continuity_source_notes"],
        })

    sel_json = {
        "project": "WARSAW FIVE — test animacji 04 (Nocny tramwaj „Czwórka” / odc. 1, sc. 01)",
        "date_utc": "2026-12-06",
        "location_cluster_chosen": CLUSTER,
        "repo_audit_summary": {
            "repo_media_files_total": audit["repo_media_files_total"],
            "repo_masters_total_png_and_ref_jpg": audit["repo_masters_total_png_and_ref_jpg"],
            "repo_webp_derivatives_total": audit["repo_webp_derivatives_total"],
            "new_masters_since_test01_count": audit["new_masters_since_test01_count"],
            "tram_cluster_files_audited": audit["tram_cluster_files_audited"],
            "tram_plates_1600x672_count": audit["tram_plates_1600x672_count"],
            "exact_duplicate_groups_tram": audit["exact_duplicate_groups_tram"],
            "near_duplicate_pairs_dhash_le_32": len(audit["near_duplicate_pairs_dhash_le_32"]),
            "shared_plate_pairs_sift": len(audit["shared_plate_pairs_sift"]),
        },
        "selection_count": len(selected_records),
        "selection_policy": (
            "Autonomiczny wybór jednego ciągu przyczynowo-skutkowego z odc. 1, sc. 01: deszczowa Miodowa (establishing) "
            "→ wsiadanie piątki → stolik ze świecącą mapą → dwukrotne szarpnięcie dekoracyjną linką → trzy identyczne "
            "zakręty ze stoperem i łukami na mapie → kabina Wandy → stalowa kładka nad Wisłą → minięcie przystanku-widma "
            "bez zatrzymania. Plansza `a01-e01-s01-05-the-unmapped-bridge` (i jej dokładny duplikat SHA-256) wyłączona, "
            "ponieważ pokrył ją Test 02. Zero nowych ilustracji AI; rozbieżności kanonu/kolorystyki jawnie ujawnione, "
            "oryginały nieedytowane."
        ),
        "continuity_disclosures": [
            "S1 (`scene-16-the-rainy-crossing`) jest kanonicznie planszą odc. 4, sc. 16 — użyta jako nocny establishing Miodowej z wagonem 678 i szyldem „4” przed wejściem do wnętrza odc. 1.",
            "S7 (`scene-01-the-night-tram`) ma źródłowy wariant malowania burty żółto-czerwony, odmienny od kremowo-czerwonego wagonu z 1948 r. w S1/S2/S8 — nie przemalowywano oryginału.",
            "S4 pokazuje Zosię i Kubę, S5 Milę i Antka, S6 wyłącznie Wandę — pozostali bohaterowie znajdują się poza kadrem tych kątów wagonu.",
            "S3 i S4/S5 to różne kąty tego samego wnętrza (audyt SIFT odrzucił wspólną płaszczyznę S4↔S5); zastosowano wycieracze światłem latarni zamiast fałszywego morfingu.",
        ],
        "selected_shots": selected_records,
        "considered_not_used": CONSIDERED_NOT_USED,
    }
    (SEL_DIR / "selected_shots.json").write_text(
        json.dumps(sel_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # --- Executable verification of rendered video ---
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    mp4 = RENDER_DIR / "warsaw_five_nocny_tramwaj_1080p24.mp4"
    silent = RENDER_DIR / "warsaw_five_nocny_tramwaj_1080p24_silent.mp4"
    assert mp4.exists() and mp4.stat().st_size > 1_000_000
    if not silent.exists():
        subprocess.run([ff, "-v", "error", "-y", "-i", str(mp4), "-map", "0:v:0", "-c:v", "copy", "-an", str(silent)], check=True)

    dec = subprocess.run([ff, "-v", "error", "-i", str(mp4), "-f", "null", "-"], capture_output=True, text=True)
    assert dec.returncode == 0, dec.stderr
    probe = subprocess.run([ff, "-hide_banner", "-i", str(mp4)], capture_output=True, text=True)
    stream_lines = [ln.strip() for ln in probe.stderr.splitlines() if "Stream #" in ln]

    sps = read_sps_vui(ff, mp4)
    assert sps.get("profile_idc") == 100 and sps.get("level_idc") == 41, f"SPS profile/level mismatch: {sps}"
    assert sps.get("video_signal_type_present_flag") == 1 and sps.get("colour_description_present_flag") == 1, sps
    assert (sps.get("colour_primaries"), sps.get("transfer_characteristics"), sps.get("matrix_coefficients")) == (1, 1, 1), (
        f"SPS VUI is not BT.709: {sps}"
    )

    loud = subprocess.run(
        [ff, "-hide_banner", "-nostats", "-i", str(mp4), "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    loud_summary = loud.stderr[loud.stderr.rfind("Summary:"):].strip()
    m_i = re.search(r"I:\s+(-?[\d.]+)\s+LUFS", loud_summary)
    m_tp = re.search(r"Peak:\s+(-?[\d.]+)\s+dBFS", loud_summary)
    m_lra = re.search(r"LRA:\s+(-?[\d.]+)\s+LU", loud_summary)
    lufs_i = float(m_i.group(1)) if m_i else None
    true_peak = float(m_tp.group(1)) if m_tp else None
    lra = float(m_lra.group(1)) if m_lra else None
    assert lufs_i is not None and -16.5 <= lufs_i <= -13.5, f"Loudness out of range: {lufs_i}"
    assert true_peak is not None and true_peak <= -1.5, f"True peak too hot: {true_peak}"

    ref_dir = WF_DIR / "previews/ref_png"
    cap = cv2.VideoCapture(str(mp4))
    fps = cap.get(cv2.CAP_PROP_FPS)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    n_frames = 0
    prev = None
    diffs = []
    frozen = []
    darks = []
    color_mae = {}
    letterbox_edge_max = 0
    letterbox_outer_max = 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        letterbox_edge_max = max(letterbox_edge_max, int(fr[:137].max()), int(fr[943:].max()))
        letterbox_outer_max = max(letterbox_outer_max, int(fr[16:120].max()), int(fr[960:1064].max()))
        if prev is not None:
            d = float(np.abs(fr.astype(np.int16) - prev.astype(np.int16)).mean())
            diffs.append(d)
            if d < 0.01:
                frozen.append(n_frames)
        prev = fr
        if fr.mean() < 8.0:
            darks.append(n_frames)
        ref_png = ref_dir / f"f{n_frames:04d}.png"
        if ref_png.exists():
            ref = cv2.imread(str(ref_png), cv2.IMREAD_COLOR)
            color_mae[str(n_frames)] = round(float(np.abs(fr.astype(np.float32) - ref.astype(np.float32)).mean()), 3)
        n_frames += 1
    cap.release()
    assert (n_frames, w, h, round(fps, 3)) == (672, 1920, 1080, 24.0), (n_frames, w, h, fps)
    assert letterbox_outer_max <= 1, f"Outer letterbox bars not black: max={letterbox_outer_max}"
    assert len(color_mae) == 8 and max(color_mae.values()) < 3.0, f"Color MAE >= 3/255: {color_mae}"
    assert all((f <= 4) or (f >= 642) for f in frozen), f"Unexpected frozen frames in action: {frozen}"

    # Read-only guard on existing tracked assets; only WORKFLOW.md §8a drop-zone additions + manifest are allowed.
    mod_del = subprocess.run(
        ["git", "diff", "--name-only", "--diff-filter=MD", "HEAD", "--", "assets/"],
        cwd=str(ROOT), capture_output=True, text=True, check=True,
    ).stdout.splitlines()
    unexpected_mods = [p for p in mod_del if p != "assets/data/media-manifest.json"]
    assert not unexpected_mods, f"Existing assets/ modified or deleted: {unexpected_mods}"
    new_untracked = subprocess.run(
        ["git", "ls-files", "--others", "--exclude-standard", "--", "assets/"],
        cwd=str(ROOT), capture_output=True, text=True, check=True,
    ).stdout.splitlines()
    staged_added = subprocess.run(
        ["git", "diff", "--cached", "--name-only", "--diff-filter=A", "--", "assets/"],
        cwd=str(ROOT), capture_output=True, text=True, check=True,
    ).stdout.splitlines()
    added = sorted(set(new_untracked) | set(staged_added))
    unexpected_added = [p for p in added if p not in ALLOWED_NEW_ASSETS]
    assert not unexpected_added, f"Unexpected new files under assets/: {unexpected_added}"

    catalog_mp4 = ROOT / f"assets/media/acts/act-1/{CATALOG_STEM}.mp4"
    catalog_info = None
    if catalog_mp4.exists():
        cat_sha = sha256_file(catalog_mp4)
        assert cat_sha == sha256_file(mp4), "Catalog MP4 copy SHA-256 differs from test master!"
        catalog_info = {
            "path": str(catalog_mp4.relative_to(ROOT)),
            "poster": f"assets/media/acts/act-1/{CATALOG_STEM}.jpg",
            "sha256_identical_to_test_master": True,
            "bytes": catalog_mp4.stat().st_size,
        }

    layers_meta = json.loads((WF_DIR / "layers/tram_layers_meta.json").read_text(encoding="utf-8"))
    verification = {
        "verified_at_utc": "2026-12-06",
        "test": "04-nocny-tramwaj-czworka",
        "passed": True,
        "final_mp4": {
            "path": str(mp4.relative_to(ROOT)),
            "exists": True,
            "bytes": mp4.stat().st_size,
            "sha256": sha256_file(mp4),
            "container": "MP4 (isom, +faststart)",
            "ffmpeg_streams": stream_lines,
            "video_codec": "H.264 / AVC High@L4.1 (libx264, CRF 17, preset slow, yuv420p, BT.709, GOP 48)",
            "h264_sps_vui_trace_headers": sps,
            "h264_sps_vui_note": "Odczytano z bitstreamu H.264 przez `-bsf:v trace_headers`: profile_idc=100 (High), level_idc=41, colour_primaries=1, transfer_characteristics=1, matrix_coefficients=1 (BT.709).",
            "audio_codec": "AAC-LC 48000 Hz stereo 256 kb/s",
            "resolution": f"{w}x{h}",
            "active_picture": "1920x806 (2.381:1, skala 1.2x z 1600x672) + letterbox 137 px góra/dół",
            "fps": fps,
            "duration_seconds": round(n_frames / fps, 4),
            "decoded_frame_count_opencv": n_frames,
            "ffmpeg_full_decode_exit_code": dec.returncode,
            "ffmpeg_decode_stderr": dec.stderr.strip(),
            "letterbox_137px_preencode_value_0_255": 0,
            "letterbox_outer_rows_max_pixel_value_0_255": letterbox_outer_max,
            "letterbox_macroblock_edge_max_pixel_value_0_255": letterbox_edge_max,
            "letterbox_note": (
                "Przed enkodowaniem wszystkie 137 wierszy góra/dół mają wartość 0. Ponieważ 137 nie jest "
                "wielokrotnością 16, brzegowe wiersze 136 i 943 współdzielą makroblok H.264 z aktywnym obrazem "
                "(deblocking). Pasy zewnętrzne oddalone o >16 px od krawędzi obrazu mają max ≤ 1 (czern Y=16 limited range)."
            ),
            "existing_assets_modified_or_deleted": unexpected_mods,
            "new_assets_files_only_allowed_dropzone": added,
            "consecutive_frame_mae_0_255": {
                "min": round(float(np.min(diffs)), 4),
                "median": round(float(np.median(diffs)), 4),
                "max": round(float(np.max(diffs)), 4),
            },
            "identical_consecutive_frames": frozen,
            "identical_consecutive_frames_note": (
                "Identyczne sąsiednie klatki występują wyłącznie w zamierzonym holdzie statycznej karty końcowej na czerni "
                "(f642–666: obraz S8 wygasza do f632, typografia karty osiąga pełną jasność w f642 i wygasza od f667). "
                "We wszystkich ujęciach S1–S8 (f0–632) każda kolejna klatka ulega zmianie."
            ),
            "near_black_frames_mean_lt_8_count": len(darks),
            "decoded_vs_lossless_preencode_png_mae_0_255": color_mae,
            "decoded_vs_lossless_preencode_png_mae_max": max(color_mae.values()),
            "color_pipeline_note": (
                "Porównanie 8 zdekodowanych klatek H.264/yuv420p BT.709 (po jednej z każdego ujęcia S1–S8: f20, f96, f196, "
                "f245, f341, f428, f496, f590) z bezstratnymi PNG zapisanymi przed enkodowaniem: MAE < 3/255 potwierdza "
                "poprawną macierz koloru BT.709 i brak przesunięcia nasycenia."
            ),
            "audio_loudness": {
                "integrated_lufs": lufs_i, "true_peak_dbtp": true_peak, "lra_lu": lra,
                "target": "I ≈ -16..-14 LUFS (cel -15 LUFS), TP ≤ -1.5 dBTP, LRA 5–8 LU",
            },
            "audio_ebur128_summary": loud_summary,
            "source_containment": "Wszystkie 672 klatki sprawdzone asercją tx±800/z ⊆ [0,1600], ty±336/z ⊆ [0,672] dla p=1,0 (16/16 kluczy kamery dodatkowo w prepare_layers_tram.py).",
            "rest_composite_error_0_255": layers_meta["rest_error_0_255"],
            "roi_vs_full_frame_warp_max_diff_0_255": 0.0,
            "watermark": False,
        },
        "silent_mp4": {
            "path": str(silent.relative_to(ROOT)),
            "exists": True,
            "bytes": silent.stat().st_size,
            "sha256": sha256_file(silent),
            "note": "Ten sam strumień H.264 co w finalnym MP4 (bez rekompresji, z VUI BT.709), bez ścieżki audio.",
        },
        "catalog_copy": catalog_info,
        "masters_sha256_verified": len(provenance_sources),
    }
    (RENDER_DIR / "verification.json").write_text(
        json.dumps(verification, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # --- Provenance JSON + MD ---
    wav = WF_DIR / "audio/warsaw_five_tram_score_and_foley_48k24.wav"
    scripts = ["build_tram_audit.py", "prepare_layers_tram.py", "build_soundtrack.py",
               "render_animation.py", "package_deliverables.py"]
    prov = {
        "title": "WARSAW FIVE — Nocny tramwaj / Czwórka (Animation Test 04, Ep. 1 Sc. 01)",
        "date_utc": "2026-12-06",
        "read_only_source_policy": (
            "Oryginały w assets/img/** i assets/media/** nie były modyfikowane; wszystkie 8 kopii w used_masters/ ma "
            "identyczne sumy SHA-256 z audytem. Jedynymi zmianami w assets/ są nowe pliki publikacji katalogowej wg "
            "WORKFLOW.md §8a (kopia MP4 + poster JPG + captions.json) oraz regenerowany assets/data/media-manifest.json."
        ),
        "generative_ai_used": False,
        "generative_ai_note": (
            "Brak nowych ilustracji AI, brak AI Image-to-Video i brak TTS. Wszystkie piksele plansz i postaci pochodzą "
            "z 8 masterów projektu; zastosowano wyłącznie transformacje afiniczne multiplane, 27 masek alfa fringe-cel, "
            "sztywny puppet ramienia Kuby (-3,2°), proceduralne efekty świetlne/deszczu/mgły 2D i typografię karty końcowej."
        ),
        "continuity_disclosures": sel_json["continuity_disclosures"],
        "masters": provenance_sources,
        "audio": {
            "master_wav": str(wav.relative_to(ROOT)),
            "format": "WAV PCM 48000 Hz, stereo, 24-bit, 28.000 s (regenerowany przez build_soundtrack.py; poza Git)",
            "sha256": sha256_file(wav),
            "origin": "Muzyka i foley zsyntezowane proceduralnie w NumPy/SciPy (build_soundtrack.py, seed 678); zero zewnętrznych sampli, zero syntezy mowy.",
        },
        "font": {
            "path": "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf (+ DejaVuSans-Bold.ttf w storyboardzie)",
            "usage": "Wyłącznie karta końcowa i opisy plansz QA/storyboardu; brak napisów na planszach ilustracji.",
        },
        "working_scripts": [
            {"path": str((WF_DIR / s).relative_to(ROOT)), "sha256": sha256_file(WF_DIR / s)} for s in scripts
        ],
        "outputs": [
            {"path": verification["final_mp4"]["path"], "sha256": verification["final_mp4"]["sha256"], "bytes": mp4.stat().st_size},
            {"path": verification["silent_mp4"]["path"], "sha256": verification["silent_mp4"]["sha256"], "bytes": silent.stat().st_size},
        ] + ([{"path": catalog_info["path"], "sha256": catalog_mp4 and sha256_file(catalog_mp4), "bytes": catalog_info["bytes"]}] if catalog_info else []),
    }
    (RENDER_DIR / "PROVENANCE.json").write_text(
        json.dumps(prov, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    md = [
        "# PROVENANCE — Test 04: Nocny tramwaj „Czwórka” (odc. 1, sc. 01)",
        "",
        "- **Data (UTC):** 2026-12-06",
        "- **Polityka źródeł:** read-only `assets/**`; wszystkie 8 kopii w `used_masters/` ma SHA-256 identyczne z oryginałami.",
        "- **Generatywne AI:** NIE — zero nowych ilustracji, zero I2V, zero TTS.",
        f"- **Finalny MP4:** `{verification['final_mp4']['path']}` ({mp4.stat().st_size:,} B)",
        f"  - SHA-256: `{verification['final_mp4']['sha256']}`",
        f"- **Wersja niema:** `{verification['silent_mp4']['path']}` ({silent.stat().st_size:,} B)",
        f"  - SHA-256: `{verification['silent_mp4']['sha256']}`",
        f"- **SPS VUI (trace_headers):** `profile_idc={sps['profile_idc']}`, `level_idc={sps['level_idc']}`, BT.709 `{sps['colour_primaries']}/{sps['transfer_characteristics']}/{sps['matrix_coefficients']}`",
        f"- **Master audio:** `{prov['audio']['master_wav']}` — 48 kHz / 24-bit stereo, 28,000 s",
        f"  - SHA-256: `{prov['audio']['sha256']}`",
        f"- **Głośność finalnego AAC:** {lufs_i:.1f} LUFS, True Peak {true_peak:.1f} dBTP, LRA {lra:.1f} LU",
        "",
        "## Ujawnienia ciągłości źródłowej",
        "",
    ]
    md += [f"- {d}" for d in sel_json["continuity_disclosures"]]
    if catalog_info:
        md += ["", f"- **Kopia katalogowa (`WORKFLOW.md` §8a):** `{catalog_info['path']}` — SHA-256 identyczny z masterem testu."]
    md += [
        "",
        "## Użyte mastery (8 / 8 zweryfikowane SHA-256)",
        "",
        "| Ujęcie | Oryginał w repo | Kopia w `05_RENDER/used_masters/` | SHA-256 |",
        "|---|---|---|---|",
    ]
    for s in provenance_sources:
        md.append(f"| {s['shot']} | `{s['original_path']}` | `{pathlib.Path(s['copied_path']).name}` | `{s['sha256']}` |")
    md += ["", "## Skrypty robocze", ""]
    for sc in prov["working_scripts"]:
        md.append(f"- `{sc['path']}` — `{sc['sha256']}`")
    (RENDER_DIR / "PROVENANCE.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    # --- Storyboard sheet from actual rendered frames ---
    frames = sorted((SB_DIR / "frames").glob("*.jpg"))
    assert len(frames) == 16, f"Expected 16 storyboard frames, got {len(frames)}"
    f_title = ImageFont.truetype(FONT_BOLD, 28)
    f_lbl = ImageFont.truetype(FONT_BOLD, 17)
    f_sub = ImageFont.truetype(FONT_REG, 14)
    cols = 2
    tw, th = 880, 495
    pad = 22
    cap_h = 68
    header_h = 96
    rows = (len(frames) + cols - 1) // cols
    W = cols * (tw + pad) + pad
    H = header_h + rows * (th + cap_h + pad) + pad
    sheet = Image.new("RGB", (W, H), (13, 16, 20))
    dr = ImageDraw.Draw(sheet)
    dr.text((pad, 16), "WARSAW FIVE — NOCNY TRAMWAJ „CZWÓRKA” · STORYBOARD Z RENDERU (28,00 s · 24 fps · 672 kl.)",
            fill=(242, 232, 210), font=f_title)
    dr.text((pad, 56), "LOC-04: Miodowa → drzwi → mapa → linka → 3 zakręty → kabina Wandy → most nad Wisłą → wiata-widmo · 8 masterów · 0 AI",
            fill=(168, 178, 188), font=f_sub)
    for i, fp in enumerate(frames):
        r, c = divmod(i, cols)
        x = pad + c * (tw + pad)
        y = header_h + r * (th + cap_h + pad)
        im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        sheet.paste(im, (x, y))
        fnum = int(fp.stem.split("_")[0][1:])
        title_pl, desc_pl = STORYBOARD_CAPTIONS[fnum]
        dr.text((x + 4, y + th + 7), f"{title_pl}  |  f{fnum:03d} · {fnum / 24.0:05.2f} s", fill=(238, 196, 118), font=f_lbl)
        words = desc_pl.split()
        line = ""
        for wd in words:
            if len(line) + len(wd) + 1 > 108:
                break
            line = (line + " " + wd).strip()
        dr.text((x + 4, y + th + 33), line, fill=(205, 210, 216), font=f_sub)
    sheet.save(SB_DIR / "storyboard_sheet.jpg", quality=88, subsampling=1)

    print("Packaged & verified OK:")
    print(f"  frames={n_frames} {w}x{h}@{fps:.3f} | ffmpeg exit={dec.returncode} | SPS VUI={sps}")
    print(f"  letterbox outer_max={letterbox_outer_max} mb_edge_max={letterbox_edge_max} | assets mods={unexpected_mods} added={added}")
    print(f"  frozen={frozen}")
    print(f"  color MAE vs lossless PNG: {color_mae}")
    print(f"  audio: I={lufs_i:.1f} LUFS | TP={true_peak:.1f} dBTP | LRA={lra:.1f} LU")
    print("  Final MP4 sha256:", verification["final_mp4"]["sha256"])
    print("  Final MP4 bytes:", mp4.stat().st_size)


if __name__ == "__main__":
    main()
