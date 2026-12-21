"""Rebuild the local plate extracts for the additional 17th edition drafts.

Run with Python 3 and Poppler. Existing local scans and frame adjustments are
preserved. Diagrams 1–3 and 14 already have independent high-resolution plates.
"""
import argparse
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=ROOT / 'docs/sources/cpg')
    args = parser.parse_args()
    book = ROOT / 'sources/cpg-pocket-17th.pdf'
    if not book.is_file():
        parser.error(f'Missing local scan at {book}')
    plates = json.loads(Path(__file__).with_name('cpg17-frames.json').read_text())
    for diagram, data in plates.items():
        folder = args.output / data['folder']
        folder.mkdir(parents=True, exist_ok=True)
        basename = folder / f'diagram-{diagram}'
        if not basename.with_suffix('.jpg').exists():
            page = str(11 + 2 * int(diagram))
            height = '1300' if diagram == '4' else '1250'
            subprocess.run(['pdftoppm', '-f', page, '-l', page, '-singlefile',
                            '-scale-to', height, '-jpeg', book, basename], check=True)
        frame = folder / f'diagram-{diagram}-frame.json'
        if data['frame'] and not frame.exists():
            frame.write_text(json.dumps(data['frame'], indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
