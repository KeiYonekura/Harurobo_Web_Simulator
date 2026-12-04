#!/usr/bin/env python3
"""Reassemble ordered source fragments into one distributable v13 HTML file."""
import argparse
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
OUT = ROOT / 'docs' / 'index.html'

def read(name):
    return (SRC / name).read_bytes().decode('utf-8')

def build():
    manifest = json.loads(read('manifest.json'))
    fragments = {f'HTML:{name}': read(name) for name in manifest['html']}
    fragments['CSS'] = ''.join(read(name) for name in manifest['css'])
    fragments['JS'] = ''.join(read(name) for name in manifest['javascript'])
    template = read('index.template.html')
    return re.sub(r'\{\{(CSS|JS|HTML:[^}]+)\}\}', lambda m: fragments[m.group(1)], template).encode('utf-8')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check docs/index.html without changing it')
    parser.add_argument('--verify-original', action='store_true', help='Compare against the original v13 (before feature edits)')
    args = parser.parse_args()
    data = build()
    if args.verify_original:
        if data != (ROOT / 'reference' / 'original-v13.html').read_bytes():
            raise SystemExit('DIFF: source no longer matches original v13.')
        print('OK: byte-for-byte identical to original v13.')
    if args.check:
        if not OUT.exists() or OUT.read_bytes() != data:
            raise SystemExit('OUT OF DATE: run python tools/build.py')
        print('OK: docs/index.html is up to date.')
    else:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_bytes(data)
        print(f'Built {OUT.relative_to(ROOT)} ({len(data):,} bytes)')

if __name__ == '__main__':
    main()
