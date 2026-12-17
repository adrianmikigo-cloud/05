#!/usr/bin/env python3
"""Dopisuje kafelki galerii do strony głównej artefaktu Pages.

Strona główna pochodzi z read-only checkoutu (gałąź `arena/f4647ca7-05`), więc
nie modyfikujemy źródła — patchujemy dopiero skopiowany plik w artefakcie.

Użycie:  python3 scripts/patch-root-index.py .pages-out/index.html
"""
import io
import sys

CARDS = [
    (
        'ATLAS',
        '3D',
        'AUDI ATLAS — Audi R8 3D',
        'Interaktywny atlas 3D Audi R8: 94 części, rozkładanka, lakier, X-ray, siatka, pokaz.',
    ),
    (
        'SMAX',
        'Narzędzie',
        'SMAX — instrukcja',
        'Przeszukiwarka instrukcji Ford Galaxy / S-MAX (PDF 304 str.) z analizą problemów.',
    ),
    (
        'AUTO',
        'Narzędzie',
        'AUTO — awarie auta',
        'Kody OBD-II (9 533), objaw → kroki diagnozy i katalog baz wiedzy o awariach.',
    ),
    (
        'lista-stron',
        'Indeks',
        'LISTA STRON',
        'Wszystkie strony opublikowane pod /05/ — projekty, podstrony, galerie.',
    ),
    (
        'moje-strony',
        'Katalog',
        'MOJE STRONY',
        'Wszystkie działające strony i wersje projektów, z linkami aktualizowanymi po wdrożeniu.',
    ),
    (
        'galeria-grafik',
        'Grafiki',
        'GALERIA GRAFIK',
        'Wszystkie grafiki z repozytorium — miniatury, podglądy i oryginały.',
    ),
    (
        'ReksioProms',
        'Grafiki',
        'REKSIO PROMS',
        'Plansze postaci, tapety, panoramy i kampanie 4K.',
    ),
    (
        'FrightWorld',
        'Grafiki',
        'FRIGHT WORLD',
        'Brand sheet 4K: logo, 10 propozycji i 10 alternatyw.',
    ),
]

ANCHOR = '    <a class="card" href="warsaw-map/">'


def main() -> int:
    if len(sys.argv) < 2:
        print('usage: patch-root-index.py <index.html>', file=sys.stderr)
        return 2
    path = sys.argv[1]
    html = io.open(path, encoding='utf-8').read()

    add = ''
    for href, tag, name, desc in CARDS:
        if 'href="%s/"' % href in html:
            continue
        add += (
            '    <a class="card" href="%s/"><span class="tag">%s</span>'
            '<b>%s</b><span>%s</span></a>\n' % (href, tag, name, desc)
        )

    if not add:
        print('root index: kafelki już są')
        return 0
    if ANCHOR not in html:
        print('root index: nie znaleziono punktu wstawienia', file=sys.stderr)
        return 1

    html = html.replace(ANCHOR, add + ANCHOR, 1)
    io.open(path, 'w', encoding='utf-8').write(html)
    print('root index: dodano %d kafelków' % add.count('class="card"'))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
