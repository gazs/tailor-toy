#!/usr/bin/env python3
"""OCR every page of every book into a searchable index — to LOCATE, never to quote.

    python3 scripts/index.py                    every book, skipping what is done
    python3 scripts/index.py --book first-course
    python3 scripts/index.py --force            re-OCR pages already indexed
    python3 scripts/index.py --list             what is indexed now

Writes one file per PDF page under `sources/.page-cache/index/`, beside the page
renders and gitignored with them. `npm run draft:table -- --grep` searches those files
alongside the drafts' own `book:` fields, and labels every hit from here.

---------------------------------------------------------------------------
WHAT IT IS FOR
---------------------------------------------------------------------------
`draft:table --grep` searches the `book:` field of every drafted point, which means it
searches the pages this repo has already read. The findings that settle an undetermined
reading are usually on the pages it has not.

`src/draft/firstCourse/bookRules.ts` is the shape of it: the knee line at ½ leg less 2in
is nowhere in either trouser chapter and is stated four times over in Walking Breeches
(p. 38), Riding Breeches (p. 40) and Jodhpurs (p. 42) — three chapters nobody is going to
draft. Those were found by reading the book. With an index, *which pages say "small"* is
one grep.

---------------------------------------------------------------------------
IT IS TRIAGE. THE NUMBERS IN IT ARE WRONG
---------------------------------------------------------------------------
Apple's Vision recogniser reads this typography's prose almost perfectly and its stacked
fractions not at all. Measured on First Course p. 71, a page whose every figure is known:

    "Mark out 14in. from 20 to 23."          the page sets 1½in.
    "... on the back, less fin."             ¼in.
    "25 from 24 is jin."                     ⅜in.
    "at the last point a tin. \"step\""      ¼in.

So a number read out of this index is not evidence and never will be. What it gives is a
page number: go and look at it with `page.py`, and read the fraction off the scan. Every
file here says so in its header, and `--grep` repeats it on every hit.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from page import BOOKS, CACHE, ROOT  # noqa: E402 — the offsets and the cache live there

INDEX = CACHE / 'index'
OCR = Path(__file__).resolve().parent / 'ocr'

# The alt MTOC scan is the same book, so indexing it doubles every MTOC hit. It is
# still indexable by name, for the pages the other scan sets solid.
DEFAULT_BOOKS = ('cpg', 'mtoc', 'first-course')

# How many pages are rendered before they are OCR'd and deleted. Bounds the disk a run
# needs and makes an interrupted run resume where it stopped.
CHUNK = 25


def book_page(book: str, pdf_page: int) -> int | None:
    """The number PRINTED on that PDF page, where a folio has been checked against it.

    The offsets in `page.py` cover the ranges someone verified, and they have gaps — the
    index covers the whole PDF regardless, because a page nobody has checked the folio of
    is still a page that may say "small". Outside a checked range this returns None and
    the file carries the PDF number alone.
    """
    for lo, hi, off in BOOKS[book]['offsets']:
        p = pdf_page - off
        if lo <= p <= hi:
            return p
    return None


def pdf_pages(book: str) -> int:
    src = ROOT / 'sources' / BOOKS[book]['pdf']
    if not src.exists():
        raise SystemExit(f'index.py: {src} is not here. The scans are gitignored; see docs/sources/{book}/README.md')
    out = subprocess.run(['pdfinfo', str(src)], capture_output=True, text=True, check=True).stdout
    for line in out.splitlines():
        if line.startswith('Pages:'):
            return int(line.split()[1])
    raise SystemExit(f'index.py: pdfinfo said nothing about the page count of {src.name}')


def ocr(paths: list[Path]) -> dict[str, str]:
    """`scripts/ocr` over several images at once, split back up by its `=== path` lines."""
    out = subprocess.run([str(OCR), *[str(p) for p in paths]], capture_output=True, text=True).stdout
    pages: dict[str, str] = {}
    current: str | None = None
    for line in out.splitlines():
        if line.startswith('=== '):
            current = line[4:].strip()
            pages[current] = ''
            continue
        if current is not None:
            pages[current] += line + '\n'
    return pages


def index_book(book: str, dpi: int, force: bool) -> None:
    src = ROOT / 'sources' / BOOKS[book]['pdf']
    n = pdf_pages(book)
    INDEX.mkdir(parents=True, exist_ok=True)
    todo = [p for p in range(1, n + 1) if force or not (INDEX / f'{book}-pdf{p:03d}.txt').exists()]
    print(f'  {book}: {n} PDF pages, {len(todo)} to do')
    for start in range(0, len(todo), CHUNK):
        chunk = todo[start : start + CHUNK]
        with tempfile.TemporaryDirectory() as tmp:
            stem = Path(tmp) / 'p'
            # One pdftoppm call per chunk rather than per page: the process start is most
            # of the cost at this resolution.
            subprocess.run(
                ['pdftoppm', '-r', str(dpi), '-f', str(chunk[0]), '-l', str(chunk[-1]), '-png', str(src), str(stem)],
                check=True,
            )
            rendered = {}
            for f in sorted(Path(tmp).glob('p-*.png')):
                rendered[int(f.stem.split('-')[-1])] = f
            wanted = {p: f for p, f in rendered.items() if p in set(chunk)}
            text = ocr(list(wanted.values()))
            for p, f in wanted.items():
                bp = book_page(book, p)
                head = (
                    f'# {book} PDF p. {p}'
                    + (f' — book p. {bp}' if bp is not None else ' — book page unchecked')
                    + '  |  OCR (Apple Vision), TRIAGE ONLY: the prose is good and every'
                    ' stacked fraction is wrong. Go and look with page.py.\n'
                )
                (INDEX / f'{book}-pdf{p:03d}.txt').write_text(head + text.get(str(f), ''))
        print(f'    ... through PDF p. {chunk[-1]}')


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--book', action='append', help=f'default: {", ".join(DEFAULT_BOOKS)}')
    ap.add_argument('--dpi', type=int, default=300, help='render resolution for the OCR (default 300)')
    ap.add_argument('--force', action='store_true', help='re-OCR pages already indexed')
    ap.add_argument('--list', action='store_true', help='what is indexed now')
    a = ap.parse_args()

    if a.list:
        if not INDEX.exists():
            print('\n  nothing indexed yet\n')
            return
        print()
        for key in BOOKS:
            files = sorted(INDEX.glob(f'{key}-pdf*.txt'))
            if files:
                print(f'  {key:14} {len(files)} pages   {INDEX}')
        print()
        return

    if not OCR.exists():
        raise SystemExit(
            f'index.py: {OCR} is not built. It is one Swift file:\n'
            f'  swiftc -O -o {OCR} {OCR}.swift'
        )
    print()
    for book in a.book or DEFAULT_BOOKS:
        if book not in BOOKS:
            raise SystemExit(f'index.py: no book "{book}". One of: {", ".join(BOOKS)}')
        index_book(book, a.dpi, a.force)
    print(f'\n  {INDEX}\n  Searchable with: npm run draft:table -- --grep "<phrase>"\n')


if __name__ == '__main__':
    main()
