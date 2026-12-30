"""Report local package capacity and catalog coverage without contacting production."""
from collections import Counter
import json
from pathlib import Path
import sys

def inventory(root):
    files = [p for p in root.rglob("*") if p.is_file()]
    return {"files": len(files), "bytes": sum(p.stat().st_size for p in files),
            "largest_file_bytes": max((p.stat().st_size for p in files), default=0)}

if __name__ == "__main__":
    public = Path("public")
    catalog = json.loads((public / "catalog.json").read_text(encoding="utf8"))
    index = json.loads((public / "search-index.json").read_text(encoding="utf8"))["episodes"]
    indexed = {item["page_url"].rstrip("/") for item in index}
    routes = {p.parent.relative_to(public).as_posix() for p in public.glob("*/episodes/*/index.html")}
    report = {
        "baseline_revision": "55c5387382d",
        "catalog_shows": len(catalog),
        "languages": dict(sorted(Counter(show["language"] for show in catalog).items())),
        "published_episodes": sum(show["episode_count"] for show in catalog),
        "search_index_bytes": (public / "search-index.json").stat().st_size,
        "episode_routes": len(routes),
        "unindexed_episode_routes": len(routes - indexed),
        "static": inventory(public),
        "cloudflare": inventory(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("public-cf")),
        "production_tier_and_usage": "unverified",
    }
    print(json.dumps(report, indent=2))
