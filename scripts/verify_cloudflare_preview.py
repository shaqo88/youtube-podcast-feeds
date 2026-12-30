"""Compare a local Pages preview with the static release without publishing."""
import argparse
import hashlib
import json
from pathlib import Path
import statistics
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:8788")
    parser.add_argument("--public", type=Path, default=Path("public"))
    args = parser.parse_args()
    pages = sorted(args.public.glob("*/episodes/*/index.html"))
    if not pages:
        raise ValueError("No static episode pages")

    def fetch(path, method="GET"):
        start = time.perf_counter()
        try:
            with urlopen(Request(args.base.rstrip("/") + path, method=method), timeout=30) as response:
                body, status, headers = response.read(), response.status, response.headers
        except HTTPError as error:
            body, status, headers = error.read(), error.code, error.headers
        return status, body, headers, round((time.perf_counter() - start) * 1000, 2)

    timings = []
    for page in [pages[0], pages[len(pages) // 2], pages[-1]]:
        route = "/" + page.parent.relative_to(args.public).as_posix() + "/"
        expected = page.read_bytes()
        for _ in range(4):
            status, body, headers, elapsed = fetch(route)
            assert status == 200 and body == expected, (route, status, hashlib.sha256(body).hexdigest())
            assert headers.get("Content-Security-Policy"), route
            timings.append(elapsed)
        status, body, _, _ = fetch(route, "HEAD")
        assert status == 200 and not body, (route, status)
    assert fetch("/unknown/episodes/episode-0000000000000000/")[0] == 404
    assert fetch("/")[0] == 200
    print(json.dumps({"routes_tested": 3, "get_ms": timings,
                      "median_ms": statistics.median(timings), "head_and_404": "passed"}, indent=2))


if __name__ == "__main__":
    main()
