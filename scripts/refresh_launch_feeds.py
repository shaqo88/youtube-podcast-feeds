"""Refresh only the staged launch feeds and prepare publisher artwork."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from io import BytesIO
from PIL import Image, ImageOps
import requests
from scripts.stage_launch_feeds import FEEDS, main
from podcast_feeds.config import load_show
from podcast_feeds.existing_feed import extract_existing_feed_metadata
from podcast_feeds.linked_feed_refresh import refresh_source

def refresh(row):
    slug, _, _, _, url = row
    show = load_show(slug)
    refresh_source(show, show.source)
    meta = extract_existing_feed_metadata(url)
    if not meta["thumbnail"]:
        raise ValueError(f"{slug}: publisher artwork missing")
    response = requests.get(meta["thumbnail"], timeout=45, headers={"User-Agent": "Mozilla/5.0"})
    response.raise_for_status()
    with Image.open(BytesIO(response.content)) as image:
        image = ImageOps.fit(ImageOps.exif_transpose(image).convert("RGB"), (1400, 1400))
        show.podcast.artwork_path.parent.mkdir(parents=True, exist_ok=True)
        image.save(show.podcast.artwork_path, "PNG", optimize=True)
    return slug

if __name__ == "__main__":
    main()
    # Pilot the two specified feeds before the remaining ten.
    pilot = [row for row in FEEDS if row[0] in {"yy-jacobson-all-classes", "the-parsha-podcast"}]
    errors = []
    for batch in (pilot, [row for row in FEEDS if row not in pilot]):
        with ThreadPoolExecutor(max_workers=4) as pool:
            futures = {pool.submit(refresh, row): row[0] for row in batch}
            for future in as_completed(futures):
                try:
                    print("READY", future.result(), flush=True)
                except Exception as exc:
                    errors.append(futures[future])
                    print("FAILED", futures[future], repr(exc), flush=True)
    if errors:
        raise SystemExit(f"Failed feeds: {errors}")
