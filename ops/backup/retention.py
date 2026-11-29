#!/usr/bin/env python3
"""Retention for Sodo Gebeya backups.

Database dumps (db-YYYYmmdd-HHMMSS.dump.enc):
  keep the newest backup of each of the last 7 days that has one   (daily)
  keep the newest backup of each of the last 4 ISO weeks           (weekly)
  keep the newest backup of each of the last 3 calendar months     (monthly)
  Anything else is deleted. A file kept by any rule is kept.

Tagged database dumps (db-pre-deploy-...): kept for `tagged_days` (default 30) in addition to the
rules above, so a copy taken before a release is still there when a bad release is found days later.

Media chains (media-YYYYmmdd-HHMMSS-full.tar.gz.enc and media-...-incr...):
  a chain is one weekly full archive plus the daily increments after it.
  keep the newest N chains (default 4). Older chains are deleted whole, so an
  increment is never kept without the full archive it depends on.

Dry run by default. Nothing is deleted unless --apply is given.
"""
from __future__ import annotations

import argparse
import os
import re
import sys
from datetime import datetime, timezone
from typing import Callable, Iterable

DB_RE = re.compile(r"^db-(?:([a-z][a-z-]*)-)?(\d{8}-\d{6})\.dump\.enc$")  # optional tag, e.g. pre-deploy
MEDIA_RE = re.compile(r"^media-(\d{8}-\d{6})-(full|incr)\.tar\.gz\.enc$")
STAMP = "%Y%m%d-%H%M%S"


def parse_stamp(text: str) -> datetime:
    return datetime.strptime(text, STAMP)


def _pick(stamps: Iterable[datetime], key: Callable[[datetime], object], count: int) -> set[datetime]:
    """Newest entry for each of the `count` most recent distinct keys."""
    keep: set[datetime] = set()
    seen: list[object] = []
    for stamp in sorted(stamps, reverse=True):
        k = key(stamp)
        if k in seen:
            continue
        if len(seen) == count:
            break
        seen.append(k)
        keep.add(stamp)
    return keep


def select_db_keep(stamps: Iterable[datetime], daily: int, weekly: int, monthly: int) -> set[datetime]:
    stamps = list(stamps)
    keep = _pick(stamps, lambda s: s.date(), daily)
    keep |= _pick(stamps, lambda s: s.isocalendar()[:2], weekly)
    keep |= _pick(stamps, lambda s: (s.year, s.month), monthly)
    return keep


def select_media_keep(chains: dict[datetime, list[str]], chains_to_keep: int) -> set[str]:
    """chains maps a full archive's stamp to the file names in that chain. Returns the file names to keep."""
    newest = sorted(chains, reverse=True)[:chains_to_keep]
    keep: set[str] = set()
    for stamp in newest:
        keep.update(chains[stamp])
    return keep


def plan(directory: str, daily: int, weekly: int, monthly: int, chains: int,
         tagged_days: int = 30, now: datetime | None = None) -> tuple[list[str], list[str]]:
    """Returns (keep, delete) as file names for the folder. The folder must exist."""
    names = os.listdir(directory)
    now = now or datetime.now(timezone.utc).replace(tzinfo=None)  # stamps are UTC
    db_files: dict[datetime, str] = {}
    tagged_keep: set[str] = set()
    media: dict[str, tuple[datetime, str]] = {}
    for name in names:
        m = DB_RE.match(name)
        if m:
            stamp = parse_stamp(m.group(2))
            if m.group(1):  # tagged: time-limited, independent of the daily/weekly/monthly rules
                if (now - stamp).days < tagged_days:
                    tagged_keep.add(name)
                continue
            db_files[stamp] = name
            continue
        m = MEDIA_RE.match(name)
        if m:
            media[name] = (parse_stamp(m.group(1)), m.group(2))

    keep_db = select_db_keep(db_files.keys(), daily, weekly, monthly)
    keep_names = {db_files[s] for s in keep_db} | tagged_keep

    # Build media chains: each full starts a chain; increments belong to the latest full at or before them.
    fulls = sorted(s for s, kind in media.values() if kind == "full")
    chain_files: dict[datetime, list[str]] = {f: [] for f in fulls}
    for name, (stamp, kind) in media.items():
        owner = [f for f in fulls if f <= stamp]
        if owner:
            chain_files[owner[-1]].append(name)
        else:
            # An increment with no full before it cannot be restored; keep it visible rather than hide it.
            keep_names.add(name)
    keep_names |= select_media_keep(chain_files, chains)

    delete = sorted(n for n in names if (DB_RE.match(n) or MEDIA_RE.match(n)) and n not in keep_names)
    keep = sorted(n for n in names if n in keep_names)
    # The checksum sidecars follow their archive.
    for name in list(delete):
        sidecar = name + ".sha256"
        if sidecar in names:
            delete.append(sidecar)
    for name in list(keep):
        sidecar = name + ".sha256"
        if sidecar in names:
            keep.append(sidecar)
    return sorted(keep), sorted(delete)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("directory")
    ap.add_argument("--daily", type=int, default=7)
    ap.add_argument("--weekly", type=int, default=4)
    ap.add_argument("--monthly", type=int, default=3)
    ap.add_argument("--media-chains", type=int, default=4)
    ap.add_argument("--tagged-days", type=int, default=30)
    ap.add_argument("--apply", action="store_true", help="really delete (default: dry run)")
    args = ap.parse_args(argv)
    keep, delete = plan(args.directory, args.daily, args.weekly, args.monthly, args.media_chains, args.tagged_days)
    for name in delete:
        print(("DELETE " if args.apply else "would delete ") + name)
    print(f"keeping {len(keep)} file(s), {'deleting' if args.apply else 'would delete'} {len(delete)}")
    if args.apply:
        for name in delete:
            os.remove(os.path.join(args.directory, name))
    return 0


if __name__ == "__main__":
    sys.exit(main())
