"""Resumable scrape manifest backed by SQLite.

One row per discovered asset across (source, category, source_id). Status flows
pending -> downloaded | failed | skipped. The file path on disk is content-
addressed by sha1, so re-runs never overwrite or re-fetch.
"""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, Iterator, Optional

SCHEMA = """
CREATE TABLE IF NOT EXISTS assets (
    source       TEXT NOT NULL,
    category     TEXT NOT NULL,
    source_id    TEXT NOT NULL,
    title        TEXT,
    url          TEXT NOT NULL,
    license      TEXT,
    author       TEXT,
    width        INTEGER,
    height       INTEGER,
    sha1         TEXT,
    rel_path     TEXT,
    status       TEXT NOT NULL DEFAULT 'pending',
    error        TEXT,
    fetched_at   TEXT,
    PRIMARY KEY (source, category, source_id)
);

CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
"""


@dataclass(slots=True)
class Asset:
    source: str
    category: str
    source_id: str
    url: str
    title: str | None = None
    license: str | None = None
    author: str | None = None
    width: int | None = None
    height: int | None = None


class Manifest:
    def __init__(self, db_path: Path) -> None:
        db_path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(db_path)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)
        self.conn.commit()

    def upsert_pending(self, assets: Iterable[Asset]) -> int:
        """Insert newly-discovered assets; never downgrade an existing row."""
        rows = [
            (a.source, a.category, a.source_id, a.title, a.url, a.license, a.author, a.width, a.height)
            for a in assets
        ]
        cur = self.conn.executemany(
            """
            INSERT INTO assets (source, category, source_id, title, url, license, author, width, height)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(source, category, source_id) DO NOTHING
            """,
            rows,
        )
        self.conn.commit()
        return cur.rowcount

    def pending(self, source: str, category: str | None = None) -> Iterator[sqlite3.Row]:
        sql = "SELECT * FROM assets WHERE source = ? AND status = 'pending'"
        params: tuple = (source,)
        if category is not None:
            sql += " AND category = ?"
            params = (source, category)
        yield from self.conn.execute(sql, params)

    def mark_downloaded(self, source: str, category: str, source_id: str, sha1: str, rel_path: str) -> None:
        self.conn.execute(
            """
            UPDATE assets SET status='downloaded', sha1=?, rel_path=?, error=NULL,
                   fetched_at=datetime('now')
             WHERE source=? AND category=? AND source_id=?
            """,
            (sha1, rel_path, source, category, source_id),
        )
        self.conn.commit()

    def mark_failed(self, source: str, category: str, source_id: str, error: str) -> None:
        self.conn.execute(
            "UPDATE assets SET status='failed', error=? WHERE source=? AND category=? AND source_id=?",
            (error[:500], source, category, source_id),
        )
        self.conn.commit()

    def mark_skipped(self, source: str, category: str, source_id: str, reason: str) -> None:
        self.conn.execute(
            "UPDATE assets SET status='skipped', error=? WHERE source=? AND category=? AND source_id=?",
            (reason[:500], source, category, source_id),
        )
        self.conn.commit()

    def stats(self, source: str, category: str | None = None) -> dict[str, int]:
        sql = "SELECT status, COUNT(*) as n FROM assets WHERE source=?"
        params: tuple = (source,)
        if category is not None:
            sql += " AND category=?"
            params = (source, category)
        sql += " GROUP BY status"
        return {row["status"]: row["n"] for row in self.conn.execute(sql, params)}

    def downloaded(self, source: str, category: str | None = None) -> Iterator[sqlite3.Row]:
        sql = "SELECT * FROM assets WHERE source=? AND status='downloaded'"
        params: tuple = (source,)
        if category is not None:
            sql += " AND category=?"
            params = (source, category)
        yield from self.conn.execute(sql, params)

    def close(self) -> None:
        self.conn.close()
