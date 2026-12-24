#!/usr/bin/env python3
"""
Check OpenAlex for new publications citing the HARMES paper or dataset.
Updates static/data/benchmarks.json with newly discovered papers under
`pending_papers` so a GitHub Actions workflow can open a Pull Request.
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

ZENODO_ID = "W7156615923"
ARXIV_ID = "W7160246476"

SELF_IDS = {
    ZENODO_ID,
    ARXIV_ID,
    f"https://openalex.org/{ZENODO_ID}",
    f"https://openalex.org/{ARXIV_ID}",
}
SELF_DOIS = ("2605.02596", "19425718", "19425719", "23416820")

REPO_ROOT = Path(__file__).resolve().parent.parent
BENCHMARKS_PATH = REPO_ROOT / "static" / "data" / "benchmarks.json"


def normalize_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (title or "").lower())


def fetch_json(url: str) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "HARMES-Benchmark-Bot/1.0 (mailto:robin.burchard@uni-siegen.de)"},
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def query_openalex() -> list[dict[str, Any]]:
    zenodo_query = urllib.parse.quote('("19425718" OR "19425719" OR "23416820")')
    arxiv_query = urllib.parse.quote('"2605.02596"')
    urls = [
        f"https://api.openalex.org/works?filter=cites:{ZENODO_ID}|{ARXIV_ID}&sort=publication_date:desc&per-page=50",
        f"https://api.openalex.org/works?filter=fulltext.search:{zenodo_query}&sort=publication_date:desc&per-page=50",
        f"https://api.openalex.org/works?filter=fulltext.search:{arxiv_query}&sort=publication_date:desc&per-page=50",
    ]

    by_title: dict[str, dict[str, Any]] = {}
    for url in urls:
        try:
            data = fetch_json(url)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            print(f"Warning: OpenAlex query failed ({url}): {exc}", file=sys.stderr)
            continue

        for work in data.get("results", []):
            work_id = work.get("id", "")
            if work_id in SELF_IDS:
                continue
            doi = (work.get("doi") or "").lower()
            if any(d in doi for d in SELF_DOIS):
                continue
            title = work.get("title") or ""
            if title.lower().startswith("harmes: a multi-modal dataset"):
                continue

            key = normalize_title(title) or work_id
            existing = by_title.get(key)
            if existing is None or (not existing.get("doi") and work.get("doi")):
                by_title[key] = work

    return list(by_title.values())


def format_authors(authorships: list[dict[str, Any]]) -> str:
    names = [
        a["author"]["display_name"]
        for a in (authorships or [])
        if isinstance(a.get("author"), dict) and a["author"].get("display_name")
    ]
    if not names:
        return "Unknown authors"
    if len(names) <= 5:
        return ", ".join(names)
    return ", ".join(names[:4]) + ", et al."


def write_github_output(has_new: bool, new_papers: list[dict[str, Any]]) -> None:
    output_path = os.environ.get("GITHUB_OUTPUT")
    if not output_path:
        return

    lines = []
    for p in new_papers:
        title = p["title"]
        authors = p["authors"]
        year = p.get("year") or "n.d."
        pdf = p.get("pdf_url") or "N/A"
        landing = p.get("landing_url") or p.get("doi") or "N/A"
        lines.append(
            f"- **{title}** ({year}) — {authors}\n"
            f"  - Landing/DOI: {landing}\n"
            f"  - PDF: {pdf}\n"
            f"  - OpenAlex ID: `{p['openalex_id']}`"
        )
    summary_md = "\n".join(lines)

    with open(output_path, "a", encoding="utf-8") as f:
        f.write(f"has_new_papers={'true' if has_new else 'false'}\n")
        f.write("new_papers_markdown<<EOF\n")
        f.write(summary_md + "\n")
        f.write("EOF\n")


def main() -> int:
    if not BENCHMARKS_PATH.exists():
        print(f"Error: {BENCHMARKS_PATH} not found.", file=sys.stderr)
        return 1

    data = json.loads(BENCHMARKS_PATH.read_text(encoding="utf-8"))
    entries = data.get("entries", [])
    pending = data.get("pending_papers", [])
    ignored = set(data.get("ignored_work_ids", []))

    known_titles = {normalize_title(e.get("paper_title", "")) for e in entries}
    known_titles.update(normalize_title(p.get("title", "")) for p in pending)

    known_ids = {e.get("openalex_id", "") for e in entries if e.get("openalex_id")}
    known_ids.update(p.get("openalex_id", "") for p in pending if p.get("openalex_id"))
    known_ids.update(ignored)

    known_urls = {
        u
        for item in (*entries, *pending)
        for u in (item.get("paper_url"), item.get("doi"), item.get("landing_url"))
        if u
    }

    works = query_openalex()
    today = dt.date.today().isoformat()
    newly_added: list[dict[str, Any]] = []

    for work in works:
        work_id = work.get("id", "")
        title = work.get("title") or "Untitled Publication"
        norm_title = normalize_title(title)
        loc = work.get("primary_location") or {}
        landing_url = loc.get("landing_page_url") or work.get("doi") or work_id
        doi = work.get("doi") or ""
        pdf_url = loc.get("pdf_url") or ""

        if (
            work_id in known_ids
            or norm_title in known_titles
            or (doi and (doi in known_urls or doi in ignored))
            or (landing_url and (landing_url in known_urls or landing_url in ignored))
        ):
            continue

        year = work.get("publication_year")
        if not year and work.get("publication_date"):
            year = int(work["publication_date"].split("-")[0])

        record = {
            "openalex_id": work_id,
            "title": title,
            "authors": format_authors(work.get("authorships", [])),
            "year": year,
            "doi": doi,
            "pdf_url": pdf_url,
            "landing_url": landing_url,
            "discovered_at": today,
            "status": "pending_review",
        }
        pending.append(record)
        newly_added.append(record)
        known_ids.add(work_id)
        known_titles.add(norm_title)

    if newly_added:
        data["last_updated"] = today
        data["pending_papers"] = pending
        BENCHMARKS_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Discovered {len(newly_added)} new citing paper(s). Updated {BENCHMARKS_PATH}.")
    else:
        print("No new citing papers found.")

    write_github_output(bool(newly_added), newly_added)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
