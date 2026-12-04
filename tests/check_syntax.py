#!/usr/bin/env python3
"""Validate combined JS and complete internal fragments with Node.js."""
import json
import shutil
import subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src'
node = shutil.which('node')
if not node:
    raise SystemExit('Node.js is required for the syntax check.')
files = json.loads((SRC / 'manifest.json').read_text(encoding='utf-8'))['javascript']
parts = [(SRC / f).read_text(encoding='utf-8') for f in files]
subprocess.run([node, '--check'], input=''.join(parts), encoding='utf-8', check=True)
for name, part in zip(files[1:-1], parts[1:-1]):
    result = subprocess.run([node, '--check'], input='(function(){\n' + part + '\n})();', encoding='utf-8', capture_output=True)
    if result.returncode:
        raise SystemExit(f'{name}:\n{result.stderr}')
print(f'OK: combined JS and {len(parts)-2} internal fragments. (Syntax only)')
