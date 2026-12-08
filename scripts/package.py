#!/usr/bin/env python3
"""Create a reproducible source ZIP containing only project files."""
from __future__ import annotations

import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "fivefold-source.zip"
ROOT_FILES = {
    ".gitignore",
    "DATA_LICENSE.md",
    "LICENSE",
    "README.md",
    "THIRD_PARTY_NOTICES.md",
    "VERIFICATION.md",
    "index.html",
    "package.json",
    "package-lock.json",
    "playwright.config.ts",
    "tsconfig.json",
    "tsconfig.app.json",
    "tsconfig.node.json",
    "vite.config.ts",
}
ROOT_DIRS = {".github", "licenses", "public", "scripts", "src", "tests"}
EXCLUDED_NAMES = {".DS_Store", ".netrc", ".git-credentials"}
EXCLUDED_SUFFIXES = {".tsbuildinfo", ".log", ".zip"}

files = []
for path in ROOT.rglob("*"):
    if not path.is_file():
        continue
    relative = path.relative_to(ROOT)
    if len(relative.parts) == 1:
        if relative.name not in ROOT_FILES:
            continue
    elif relative.parts[0] not in ROOT_DIRS:
        continue
    if path.name in EXCLUDED_NAMES or path.suffix in EXCLUDED_SUFFIXES:
        continue
    files.append((path, relative))

with ZipFile(OUTPUT, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
    for path, relative in sorted(files, key=lambda item: item[1].as_posix()):
        info = ZipInfo.from_file(path, f"fivefold/{relative.as_posix()}")
        info.date_time = (2026, 1, 1, 0, 0, 0)
        info.compress_type = ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, path.read_bytes())

digest = hashlib.sha256(OUTPUT.read_bytes()).hexdigest()
print(f"Created {OUTPUT.name}: {len(files)} files, {OUTPUT.stat().st_size:,} bytes")
print(f"SHA-256: {digest}")
