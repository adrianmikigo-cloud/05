#!/usr/bin/env python3
"""Buduje dane strony SMAX (przeszukiwarka + analiza problemów) z PDF instrukcji.

Dane wejściowe: SMAX/PLPOL_CG3533_GLX_og_200908.pdf
(Ford Galaxy / Ford S-MAX — Instrukcja obsługi, wydanie PL 08/2009, 304 strony).

Dane wyjściowe: SMAX/data/guide.js  (moduł ES: export const GUIDE = {...})

Struktura GUIDE:
  meta      — tytuł, model, wydanie, liczba stron, nazwa pliku PDF, kod części
  outline   — zakładki PDF: rozdziały → podrozdziały (strony PDF)
  messages  — tabela komunikatów z wyświetlacza: {cat, msg, lamp, meaning, pdf, n, refs}
  pages     — strony 9..302: {pdf, n, head, sec, blocks:[[typ, treść], ...]}
              typ: h1 (10 pt), h2 (9 pt), h3 (8 pt bold), p (akapit), tip (Wskazówka),
                   w (OSTRZEŻENIE / UWAGA), m (wiersz tabeli komunikatów)

Wymagane biblioteki (tylko do regeneracji — dane są commitowane):
  pip install pypdf pdfminer.six

Użycie:
  python3 scripts/build-smax-data.py
  python3 scripts/build-smax-data.py --diagnose      # podgląd komunikatów
"""
import argparse
import json
import re
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PDF = ROOT / 'SMAX' / 'PLPOL_CG3533_GLX_og_200908.pdf'
DEFAULT_OUT = ROOT / 'SMAX' / 'data' / 'guide.js'

BASE = 'https://adrianmikigo-cloud.github.io/05/SMAX/'

LAMP_MAP = {'czerwona': 'czerwona', 'żółta': 'żółta', '-': 'brak', '—': 'brak'}

# Poprawki tekstu komunikatów uciętych w oryginale PDF (weryfikowane w tekście).
MSG_FIXES = {
    'Transmission overtemperatur': 'Transmission overtemperature',
    'ESP off': 'ESP off',
    'Check ..... tyre!': 'Check ..... tyre!',
}

REF_RE = re.compile(r'Patrz\s+(.+?)\s*\(strona\s+(\d{1,3})\)')


def die(msg):
    print('build-smax-data: ' + msg, file=sys.stderr)
    raise SystemExit(1)


# ---------------------------------------------------------------------------
# Wczytanie linii z PDF (pozycja + czcionka + rozmiar)
# ---------------------------------------------------------------------------

def load_lines(pdf):
    from pdfminer.high_level import extract_pages
    from pdfminer.layout import LAParams, LTChar, LTTextContainer, LTTextLine

    laparams = LAParams(line_overlap=0.3, char_margin=2.0, word_margin=0.15, boxes_flow=0.4)
    pages = []
    for pg in extract_pages(str(pdf), laparams=laparams):
        lines = []
        for el in pg:
            if not isinstance(el, LTTextContainer):
                continue
            for ln in el:
                if not isinstance(ln, LTTextLine):
                    continue
                text = re.sub(r'\s+', ' ', ln.get_text()).strip()
                if not text:
                    continue
                chars = [c for c in ln if isinstance(c, LTChar)]
                if not chars:
                    continue
                size = max(c.size for c in chars)
                fonts = {}
                for c in chars:
                    name = c.fontname.split('+')[-1]
                    fonts[name] = fonts.get(name, 0) + 1
                main = max(fonts, key=fonts.get)
                lines.append({
                    'x0': round(ln.x0, 1), 'x1': round(ln.x1, 1),
                    'y0': round(ln.y0, 1), 'y1': round(ln.y1, 1),
                    'size': round(size, 1),
                    'bold': 'Bold' in main,
                    'italic': 'Italic' in main,
                    'text': text,
                })
        pages.append(lines)
    return pages


def is_header(l):
    return l['size'] >= 11.5 and l['y0'] > 480


def is_footer(l):
    return l['y0'] < 60 and l['size'] < 11.5


def join_hyphen(text):
    """Skleja wyrazy przeniesione myślnikiem między liniami („przepa- lone”)."""
    prev = None
    while prev != text:
        prev = text
        text = re.sub(r'([A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż])- ([a-ząćęłńóśźż])', r'\1\2', text)
    return text


def is_caps(text):
    letters = [c for c in text if c.isalpha()]
    return len(letters) >= 4 and all(c.isupper() for c in letters)


# ---------------------------------------------------------------------------
# Strony: bloki treści
# ---------------------------------------------------------------------------

WARN_HEADS = {'OSTRZEŻENIE', 'OSTRZEŻENIA', 'UWAGA', 'WSKAZÓWKA', 'OSTRZEZENIE', 'OSTRZEZENIA'}


def warning_head(l):
    return l['bold'] and l['text'].strip().rstrip(':').upper() in WARN_HEADS and len(l['text']) < 24


def heading_level(l):
    """Poziom nagłówka wg typografii instrukcji; 0 = zwykły tekst."""
    t = l['text'].strip()
    if not l['bold']:
        return 0
    if l['size'] >= 9.8:
        return 1
    if l['size'] >= 8.6:
        return 2
    if 7.4 <= l['size'] <= 8.4 and len(t) <= 90:
        return 3
    return 0


def block_kind(line):
    if warning_head(line):
        return 'w-head'
    lvl = heading_level(line)
    if lvl:
        return 'h%d' % lvl
    if line['italic'] or re.match(r'^WSKAZÓWKA\b', line['text'].strip(), re.I):
        return 'tip'
    return 'p'


def merge_lines(lines):
    """Łączy linie jednej kolumny w akapity/bloki.

    Reguła odstępów w instrukcji: wiersze tego samego akapitu mają odstęp
    ~0.8 pt (stykają się), nowy akapit ~4.8 pt, nagłówek 6–8 pt.
    """
    lines = sorted(lines, key=lambda l: (-l['y1'], l['x0']))
    blocks = []
    cur = None  # {'kind', 'lines': [...]}

    def flush():
        nonlocal cur
        if cur:
            text = ' '.join(x['text'] for x in cur['lines'])
            text = re.sub(r'\s+', ' ', join_hyphen(text)).strip()
            if text:
                blocks.append([cur['kind'], text])
        cur = None

    for ln in lines:
        kind = block_kind(ln)
        if cur is not None:
            prev = cur['lines'][-1]
            gap = prev['y0'] - ln['y1']
            same_style = (kind == cur['kind'])
            if cur['kind'] == 'w-head':
                # po nagłówku OSTRZEŻENIE/UWAGA tekst jest wcięty i zaczyna się
                # z odstępem ~4.8 — zbieramy dopóki nie ma dużej przerwy
                if gap <= 9.6 and ln['size'] < 9.5:
                    cur['lines'].append(ln)
                    continue
                flush()
            elif same_style:
                limit = 2.2
                if cur['kind'] == 'tip':
                    limit = 2.2
                if cur['kind'].startswith('h'):
                    limit = 1.6
                if gap <= limit and abs(ln['x0'] - cur['lines'][0]['x0']) < 40:
                    cur['lines'].append(ln)
                    continue
                # literówka: linia kontynuująca akapit po nagłówku (rzadkie)
                if not cur['kind'].startswith('h') and kind == 'p' and gap <= 6.0 and cur['kind'] in ('p', 'w-head'):
                    cur['lines'].append(ln)
                    continue
            flush()
        cur = {'kind': kind, 'lines': [ln]}
    flush()

    # Poprawki klasyfikacji: pogrubione odsyłacze „Patrz … (strona N)” to nie nagłówki
    for b in blocks:
        if b[0].startswith('h') and (b[1].startswith('Patrz ') or b[1].startswith('(strona')
                                 or (b[1][:1].islower() and len(b[1]) < 80)):
            b[0] = 'p'

    # OSTRZEŻENIE/UWAGA: sklej nagłówek z treścią w jeden blok 'w'
    out = []
    i = 0
    while i < len(blocks):
        kind, text = blocks[i]
        if kind == 'w-head':
            head = text.upper()
            body = blocks[i + 1][1] if i + 1 < len(blocks) and blocks[i + 1][0] == 'p' else ''
            out.append(['w', (head + ': ' + body).strip(' :') if body else head])
            i += 2 if body else 1
            continue
        if kind == 'tip':
            text = re.sub(r'^Wskazówka:\s*', '', text)
            out.append(['tip', text])
            i += 1
            continue
        out.append([kind, text])
        i += 1
    return out


def split_columns(body):
    """Dzieli linie na kolumnę lewą, prawą i szerokie (przez całą stronę)."""
    left, right, wide = [], [], []
    for l in body:
        if l['x0'] < 195 and l['x1'] > 215:
            wide.append(l)
        elif l['x0'] < 200:
            left.append(l)
        else:
            right.append(l)
    return left, right, wide


def is_section_name(t):
    return bool(re.fullmatch(r'[A-ZĄĆĘŁŃÓŚŹŻ][A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż ,.\-]{2,70}', t)) \
        and not t.endswith('.') and len(t) < 60 and t.lower() not in ('spis treści',)


def pypdf_footers(pdf):
    """Stopka każdej strony wg pypdf: {pdf_no: (numer wydrukowany, nazwa rozdziału)}.

    Na końcu tekstu strony pypdf zwraca numer strony i nazwę rozdziału
    (np. „60”, „Oświetlenie”); na stronach bez stopki zwraca pustą listę.
    """
    from pypdf import PdfReader
    out = {}
    reader = PdfReader(str(pdf))
    for i, pg in enumerate(reader.pages):
        try:
            txt = pg.extract_text() or ''
        except Exception:
            txt = ''
        lines = [l.strip() for l in txt.strip().split('\n') if l.strip()]
        num, sec = None, ''
        # kolejność w tekście pypdf: [..., numer strony, nazwa rozdziału]
        if lines and re.fullmatch(r'\d{1,3}', lines[-1]):
            num = int(lines[-1])
        elif len(lines) >= 2 and re.fullmatch(r'\d{1,3}', lines[-2]) and is_section_name(lines[-1]):
            num = int(lines[-2])
            sec = lines[-1]
        elif lines and is_section_name(lines[-1]):
            sec = lines[-1]
        out[i + 1] = (num, sec)
    return out


def parse_page_generic(lines):
    """Bloki strony dla zwykłej strony (dwukolumnowy tekst)."""
    body = [l for l in lines if not is_header(l) and not is_footer(l)]
    body = [l for l in body if not re.fullmatch(r'E\d{4,6}', l['text'])]
    left, right, wide = split_columns(body)
    blocks = []
    # szerokie linie (tytuły sekcji, tabele pełnej szerokości) wstawiamy wg y
    if wide:
        wide_blocks = merge_lines(wide)
    else:
        wide_blocks = []
    if not wide_blocks:
        return merge_lines(left) + merge_lines(right)
    # proste scalenie: lewa kolumna, szerokie, prawa — brane wg kolejności y
    left_blocks = merge_lines(left)
    right_blocks = merge_lines(right)
    return left_blocks + wide_blocks + right_blocks


# ---------------------------------------------------------------------------
# Tabela komunikatów (Wyświetlacze informacyjne, wydrukowane str. 99–106)
# ---------------------------------------------------------------------------

def table_header_line(l):
    return abs(l['size'] - 7.2) < 0.3 and l['text'] in ('Komunikat', 'Znaczenie')


def extract_refs(text):
    return [{'t': m.group(1).strip(' .'), 'n': int(m.group(2))} for m in REF_RE.finditer(text)]


def group_rows(col, threshold=11.0):
    """Grupuje linie w wiersze tabeli po odległości linii bazowych (y0).

    W instrukcji wiersze tabeli mają odstęp ~8.8 pt wewnątrz komórki
    i >= 12 pt między wierszami.
    """
    col = sorted(col, key=lambda l: -l['y0'])
    rows, cur, prev = [], [], None
    for l in col:
        if prev is not None and (prev['y0'] - l['y0']) > threshold:
            rows.append(cur)
            cur = []
        cur.append(l)
        prev = l
    if cur:
        rows.append(cur)
    return rows


def row_text(row):
    t = ' '.join(l['text'] for l in sorted(row, key=lambda l: -l['y1']))
    return re.sub(r'\s+', ' ', join_hyphen(t)).strip()


def parse_messages(raw_pages):
    """Zwraca (lista komunikatów, zbiór stron-tabel)."""
    msg_pages = []
    for i, lines in enumerate(raw_pages):
        if sum(1 for l in lines if table_header_line(l)) >= 2:
            msg_pages.append(i)

    messages = []
    current_cat = '(inne)'
    for idx in msg_pages:
        lines = raw_pages[idx]
        pdf = idx + 1
        printed = pdf - 2
        body = [l for l in lines if not is_header(l) and not is_footer(l)]
        body = [l for l in body if not re.fullmatch(r'E\d{4,6}', l['text'])]
        # nagłówki kategorii: 9 pt bold
        heads = sorted(
            [l for l in body if l['bold'] and 8.6 <= l['size'] <= 9.5],
            key=lambda l: -l['y1'],
        )
        cat_before_page = current_cat
        body = [l for l in body if not (l['bold'] and 8.6 <= l['size'] <= 9.5)]
        rows_lines = [l for l in body if abs(l['size'] - 8.0) < 0.4]
        msg_col = [l for l in rows_lines if l['x0'] < 118]
        lamp_col = [l for l in rows_lines if 118 <= l['x0'] < 172]
        mean_col = [l for l in rows_lines if l['x0'] >= 172]

        msg_rows = group_rows(msg_col)
        mean_rows = group_rows(mean_col)
        lamp_rows = group_rows(lamp_col)

        def ycenter(row):
            return (max(l['y1'] for l in row) + min(l['y0'] for l in row)) / 2

        used_mean = set()
        for mrow in msg_rows:
            my = ycenter(mrow)
            # kategoria: ostatni nagłówek powyżej wiersza (albo przeniesiony z poprzedniej strony)
            cat = cat_before_page
            above = [h for h in heads if h['y0'] >= my - 4]
            if above:
                cat = min(above, key=lambda h: h['y0'])['text'].strip()
            best_i, best_d = None, 1e9
            for j, zrow in enumerate(mean_rows):
                if j in used_mean:
                    continue
                d = abs(ycenter(zrow) - my)
                if d < best_d:
                    best_i, best_d = j, d
            meaning = ''
            if best_i is not None and best_d < 26:
                used_mean.add(best_i)
                meaning = row_text(mean_rows[best_i])
            lamp = 'brak'
            best_l, best_ld = None, 1e9
            for lrow in lamp_rows:
                d = abs(ycenter(lrow) - my)
                if d < best_ld:
                    best_l, best_ld = lrow, d
            if best_l is not None and best_ld < 12:
                lamp = LAMP_MAP.get(row_text(best_l).lower(), row_text(best_l).lower())
            msg = row_text(mrow)
            msg = MSG_FIXES.get(msg, msg)
            if re.match(r'^\d\.\s', msg):  # instrukcje obsługi, nie komunikat
                continue
            if not meaning:
                continue
            messages.append({
                'cat': cat,
                'msg': msg,
                'lamp': lamp,
                'meaning': meaning,
                'pdf': pdf,
                'n': printed,
                'refs': extract_refs(meaning),
            })
        if heads:
            current_cat = heads[-1]['text'].strip()
    return messages, set(i + 1 for i in msg_pages)


def message_page_blocks(lines, messages, pdf):
    """Bloki strony z tabelą komunikatów: wstęp + kategorie + wiersze ('m')."""
    body = [l for l in lines if not is_header(l) and not is_footer(l)]
    body = [l for l in body if not re.fullmatch(r'E\d{4,6}', l['text'])]
    headers = [l for l in body if table_header_line(l)]
    top_y = max((l['y1'] for l in headers), default=999)
    pre = [l for l in body if l['y1'] > top_y + 2]
    # nagłówki kategorii występujące nad pierwszą tabelą trafiają do messages,
    # więc nie powtarzamy ich w blokach wstępu
    page_msgs = [m for m in messages if m['pdf'] == pdf]
    cat_heads = {m['cat'] for m in page_msgs}
    pre = [l for l in pre if not (l['bold'] and 8.6 <= l['size'] <= 9.5 and l['text'].strip() in cat_heads)]
    blocks = []
    if pre:
        left = sorted([l for l in pre if l['x0'] < 200], key=lambda l: (-l['y1'], l['x0']))
        right = sorted([l for l in pre if l['x0'] >= 200], key=lambda l: (-l['y1'], l['x0']))
        # ustawienie 2-kolumnowego wstępu: czytamy kolumnę lewą potem prawą
        blocks = parse_page_generic(pre) if not (left and right) else merge_lines(left) + merge_lines(right)
    cat = None
    for m in page_msgs:
        if m['cat'] != cat:
            cat = m['cat']
            blocks.append(['h2', cat])
        blocks.append(['m', m['msg']])
    return blocks


# ---------------------------------------------------------------------------
# Zakładki PDF (outline)
# ---------------------------------------------------------------------------

def parse_outline(reader):
    def convert(items, depth=0):
        result = []
        i = 0
        while i < len(items):
            it = items[i]
            if isinstance(it, list):
                i += 1
                continue
            title = str(it.get('/Title', '')).strip()
            try:
                page = reader.get_destination_page_number(it) + 1
            except Exception:
                page = None
            kids = []
            if i + 1 < len(items) and isinstance(items[i + 1], list):
                kids = convert(items[i + 1], depth + 1)
                i += 1
            node = {'t': title, 'p': page}
            if kids:
                node['c'] = kids
            result.append(node)
            i += 1
        return result

    try:
        ol = reader.outline or []
    except Exception:
        ol = []
    return [o for o in convert(ol) if o.get('p') and o['t'] != 'Spis treści']


# ---------------------------------------------------------------------------
# Główna procedura
# ---------------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pdf', default=str(DEFAULT_PDF))
    ap.add_argument('--out', default=str(DEFAULT_OUT))
    ap.add_argument('--diagnose', action='store_true', help='wypisz komunikaty i rozmiar danych')
    args = ap.parse_args()

    pdf = Path(args.pdf)
    if not pdf.exists():
        die('brak pliku PDF: %s' % pdf)
    try:
        from pypdf import PdfReader
    except ImportError:
        die('brak biblioteki pypdf — zainstaluj: pip install pypdf pdfminer.six')

    t0 = time.time()
    reader = PdfReader(str(pdf))
    raw = load_lines(pdf)
    print('PDF: %d stron (%.1f MB), linie wczytane w %.1f s' % (
        len(reader.pages), pdf.stat().st_size / 1e6, time.time() - t0))

    outline = parse_outline(reader)
    messages, msg_pages = parse_messages(raw)
    footers = pypdf_footers(pdf)

    pages = []
    for idx, lines in enumerate(raw):
        pdf_no = idx + 1
        if pdf_no < 9 or pdf_no > 302:
            continue
        header = next((l['text'] for l in lines if is_header(l)), '')
        fnum, sec = footers.get(pdf_no, (None, ''))
        printed = fnum if fnum is not None else pdf_no - 2
        if pdf_no in msg_pages:
            blocks = message_page_blocks(lines, messages, pdf_no)
        else:
            blocks = parse_page_generic(lines)
        page = {
            'pdf': pdf_no,
            'n': printed,
            'head': header,
            'sec': sec,
            'blocks': blocks,
        }
        if sec == 'Indeks':
            page['kind'] = 'index'
        elif sec == 'Spis treści':
            page['kind'] = 'toc'
        pages.append(page)

    # uzupełnij brakujące nagłówki/rozdziały z zakładek PDF (kilka stron ACC nie ma
    # nazwy rozdziału w stopce wyciąganej przez pypdf)
    def walk_outline(nodes):
        out = []
        for n in nodes:
            out.append((n['p'], n['t']))
            for k in n.get('c', []):
                out.append((k['p'], k['t']))
        return sorted(out)

    ol_pages = walk_outline(outline)
    for page in pages:
        if page['head'] and page['sec']:
            continue
        prev = [t for (pg, t) in ol_pages if pg <= page['pdf']]
        if prev:
            top = max([n for n in outline if n['p'] <= page['pdf']], key=lambda n: n['p']) if any(n['p'] <= page['pdf'] for n in outline) else None
            # najbliższy rozdział wyżej w zakładkach
            tops = [n for n in outline if n['p'] <= page['pdf']]
            if tops:
                ch = max(tops, key=lambda n: n['p'])
                page['head'] = page['head'] or ch['t']
                page['sec'] = page['sec'] or ch['t']

    guide = {
        'meta': {
            'title': 'Ford Galaxy / Ford S-MAX — Instrukcja obsługi',
            'model': 'Ford Galaxy · Ford S-MAX (2006–2010)',
            'edition': 'Wydanie polskie 08/2009',
            'code': 'AM2J-19A321-RA (CG3533pl)',
            'pages': len(reader.pages),
            'pdf': 'PLPOL_CG3533_GLX_og_200908.pdf',
            'pdfUrl': BASE + 'PLPOL_CG3533_GLX_og_200908.pdf',
            'bytes': pdf.stat().st_size,
            'generated': time.strftime('%Y-%m-%d'),
        },
        'outline': outline,
        'messages': messages,
        'pages': pages,
    }

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(guide, ensure_ascii=False, separators=(',', ':'))
    out.write_text(
        '/* Wygenerowane przez scripts/build-smax-data.py — nie edytuj ręcznie. */\n'
        'export const GUIDE = ' + payload + ';\n',
        encoding='utf-8')

    print('komunikaty: %d w %d kategoriach; strony: %d; outline: %d rozdziałów' % (
        len(messages), len({m['cat'] for m in messages}), len(pages), len(outline)))
    print('%s: %.0f KB' % (out.relative_to(ROOT), out.stat().st_size / 1024))

    if args.diagnose:
        print()
        for m in messages:
            print('%-36s | %-34s | %-8s | str. %-3s | %s' % (
                m['cat'][:36], m['msg'][:34], m['lamp'], m['n'], m['meaning'][:66]))
        print()
        for p in pages[:14]:
            print('--- PDF %d (str. %s) %s / %s' % (p['pdf'], p['n'], p['head'], p['sec']))
            for k, t in p['blocks'][:6]:
                print('   [%s] %s' % (k, t[:90]))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
