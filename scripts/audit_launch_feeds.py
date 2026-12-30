"""Read publisher feeds and sample byte ranges without downloading recordings."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import requests
from podcast_feeds.existing_feed import _rss_items, _atom_items, USER_AGENT
from podcast_feeds.config import load_show
from scripts.stage_launch_feeds import FEEDS

def audit(row):
    slug, _, _, _, url = row
    response = requests.get(url, timeout=45, headers={"User-Agent": USER_AGENT})
    response.raise_for_status()
    root = ET.fromstring(response.content)
    items = _rss_items(root, url) or _atom_items(root, url)
    audio = Counter(item.enclosure_url for item in items)
    guids = Counter(item.guid for item in items if item.guid)
    samples = []
    for item in (items[:1] + items[-1:] if items else []):
        for byte_range in ("bytes=0-1023", "bytes=1024-2047"):
            try:
                with requests.get(item.enclosure_url, headers={"Range": byte_range, "User-Agent": "Mozilla/5.0"},
                                  timeout=30, stream=True) as media:
                    samples.append({"range": byte_range, "status": media.status_code,
                                    "content_type": media.headers.get("Content-Type"),
                                    "content_range": media.headers.get("Content-Range")})
            except requests.RequestException as exc:
                samples.append({"range": byte_range, "error": str(exc)})
    return {"slug": slug, "raw": len(items), "distinct_audio": len(audio),
            "repeated_audio_occurrences": sum(n - 1 for n in audio.values()),
            "repeated_guid_occurrences": sum(n - 1 for n in guids.values()),
            "samples": samples}

def safe_audit(row):
    try:
        return audit(row)
    except (requests.RequestException, ET.ParseError) as exc:
        return {"slug": row[0], "error": str(exc)}

if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(safe_audit, FEEDS))
    Path("launch-feed-audit.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
