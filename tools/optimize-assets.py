#!/usr/bin/env python3
"""
optimize-assets.py — shrink downloaded imagery to web-appropriate sizes.

The download scripts fetch *source quality* files: full-resolution Commons
photographs and Poly Haven HDRI previews that can be 10 MB+ each. That is
correct for an archive but wrong for a website, and it makes the repository
painful to clone.

This tool re-encodes those files in place:

  * assets/photos/**              -> max 1920 px on the long edge, JPEG q85
  * assets/textures/_hdri/*_preview.jpg -> max 2048 px on the long edge, JPEG q82

Everything else (PBR textures, .hdr files, video, audio, models) is left
untouched — those need their full fidelity.

The operation is idempotent: a file that is already within the limits and
already small enough is skipped, so re-running costs nothing.

Usage
-----
    python tools/optimize-assets.py
    python tools/optimize-assets.py --dry-run
    python tools/optimize-assets.py --photos-max 1600 --quality 80
"""

from __future__ import annotations

import argparse
import sys
from dataclasses import dataclass
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:  # pragma: no cover - dependency guard
    sys.exit("Pillow is required:  pip install Pillow")


# --------------------------------------------------------------------------
#  Configuration
# --------------------------------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ASSETS = PROJECT_ROOT / "assets"
PHOTOS_DIR = ASSETS / "photos"
PREVIEW_DIR = ASSETS / "textures" / "_hdri"

JPEG_SUFFIXES = {".jpg", ".jpeg"}

# A file is considered "already optimised" when it satisfies both the pixel
# limit and this byte ceiling for its class.
PHOTO_BYTE_CEILING = 500 * 1024          # 500 KB
PREVIEW_BYTE_CEILING = 700 * 1024        # 700 KB


@dataclass(frozen=True)
class Profile:
    """How a class of images should be re-encoded."""

    name: str
    max_edge: int
    quality: int
    byte_ceiling: int
    directories: tuple[Path, ...]


PHOTO_PROFILE = Profile(
    name="photos",
    max_edge=1920,
    quality=85,
    byte_ceiling=PHOTO_BYTE_CEILING,
    directories=(PHOTOS_DIR,),
)

PREVIEW_PROFILE = Profile(
    name="hdri-previews",
    max_edge=2048,
    quality=82,
    byte_ceiling=PREVIEW_BYTE_CEILING,
    directories=(PREVIEW_DIR,),
)


# --------------------------------------------------------------------------
#  Core
# --------------------------------------------------------------------------

def needs_work(path: Path, profile: Profile) -> bool:
    """True when a file is bigger than the profile allows."""
    if path.suffix.lower() not in JPEG_SUFFIXES:
        return False
    if not path.is_file():
        return False
    if path.stat().st_size > profile.byte_ceiling:
        return True
    try:
        with Image.open(path) as im:
            return max(im.size) > profile.max_edge
    except OSError:
        return False


def reencode(path: Path, profile: Profile, dry_run: bool) -> tuple[int, int]:
    """
    Resize and re-encode one image in place.
    Returns (bytes_before, bytes_after).
    """
    before = path.stat().st_size

    if dry_run:
        return before, before

    with Image.open(path) as im:
        # Respect the camera's orientation flag before we discard EXIF.
        im = ImageOps.exif_transpose(im)

        if im.mode not in ("RGB", "L"):
            im = im.convert("RGB")

        long_edge = max(im.size)
        if long_edge > profile.max_edge:
            scale = profile.max_edge / long_edge
            new_size = (max(1, round(im.width * scale)), max(1, round(im.height * scale)))
            im = im.resize(new_size, Image.LANCZOS)

        im.save(
            path,
            format="JPEG",
            quality=profile.quality,
            optimize=True,
            progressive=True,
        )

    return before, path.stat().st_size


def collect(profile: Profile) -> list[Path]:
    """Every candidate file for a profile, largest first."""
    found: list[Path] = []
    for directory in profile.directories:
        if not directory.is_dir():
            continue
        found.extend(p for p in directory.rglob("*") if needs_work(p, profile))
    return sorted(found, key=lambda p: p.stat().st_size, reverse=True)


def human(num_bytes: float) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if abs(num_bytes) < 1024:
            return f"{num_bytes:,.0f} {unit}"
        num_bytes /= 1024
    return f"{num_bytes:,.1f} TB"


def run_profile(profile: Profile, dry_run: bool) -> tuple[int, int, int]:
    """Process one profile. Returns (files_changed, bytes_before, bytes_after)."""
    targets = collect(profile)

    print(f"\n=== {profile.name} ===")
    print(f"max edge {profile.max_edge}px · quality {profile.quality} · "
          f"ceiling {human(profile.byte_ceiling)}")
    print(f"candidates: {len(targets)}")

    changed = 0
    total_before = 0
    total_after = 0

    for path in targets:
        before, after = reencode(path, profile, dry_run)
        total_before += before
        total_after += after
        changed += 1
        rel = path.relative_to(PROJECT_ROOT)
        print(f"  {human(before):>10} -> {human(after):>10}   {rel}")

    return changed, total_before, total_after


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true",
                        help="report what would change without writing anything")
    parser.add_argument("--photos-max", type=int, default=PHOTO_PROFILE.max_edge,
                        help=f"longest edge for photos (default {PHOTO_PROFILE.max_edge})")
    parser.add_argument("--preview-max", type=int, default=PREVIEW_PROFILE.max_edge,
                        help=f"longest edge for HDRI previews (default {PREVIEW_PROFILE.max_edge})")
    parser.add_argument("--quality", type=int, default=PHOTO_PROFILE.quality,
                        help=f"JPEG quality for photos (default {PHOTO_PROFILE.quality})")
    args = parser.parse_args()

    photos = Profile(
        name=PHOTO_PROFILE.name,
        max_edge=args.photos_max,
        quality=args.quality,
        byte_ceiling=PHOTO_PROFILE.byte_ceiling,
        directories=PHOTO_PROFILE.directories,
    )
    previews = Profile(
        name=PREVIEW_PROFILE.name,
        max_edge=args.preview_max,
        quality=PREVIEW_PROFILE.quality,
        byte_ceiling=PREVIEW_PROFILE.byte_ceiling,
        directories=PREVIEW_PROFILE.directories,
    )

    if not ASSETS.is_dir():
        sys.exit(f"No assets directory at {ASSETS} — run the fetch scripts first.")

    if args.dry_run:
        print("DRY RUN - nothing will be written")

    grand_before = 0
    grand_after = 0
    grand_files = 0

    for profile in (photos, previews):
        changed, before, after = run_profile(profile, args.dry_run)
        grand_files += changed
        grand_before += before
        grand_after += after

    print("\n" + "=" * 60)
    print(f"files optimised : {grand_files}")
    print(f"before          : {human(grand_before)}")
    print(f"after           : {human(grand_after)}")
    if grand_before:
        saved = grand_before - grand_after
        print(f"saved           : {human(saved)}  ({saved / grand_before:.0%})")
    print("=" * 60)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
