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
    indexed = {entry["page_url"] for entry in json.loads(
        (args.public / "search-index.json").read_bytes())["episodes"]}
    retained = next((page for page in pages if page.parent.relative_to(args.public).as_posix() + "/"
                     not in indexed), pages[0])
    groups = {}
    for page in pages:
        prefix = page.parent.name.removeprefix("episode-")[:2]
        groups[prefix] = groups.get(prefix, 0) + page.stat().st_size
    largest = max(groups, key=groups.get)
    heavy = next(page for page in pages if page.parent.name.startswith("episode-" + largest))
    samples = list(dict.fromkeys([pages[0], pages[len(pages) // 2], pages[-1], retained, heavy]))
    for page in samples:
        route = "/" + page.parent.relative_to(args.public).as_posix() + "/"
        expected = page.read_bytes()
        for _ in range(4):
            status, body, headers, elapsed = fetch(route)
            assert status == 200 and body == expected, (route, status, hashlib.sha256(body).hexdigest())
            assert headers.get("Content-Security-Policy"), route
            timings.append(elapsed)
        status, body, _, _ = fetch(route, "HEAD")
        assert status == 200 and not body, (route, status)
        for variant in [route.rstrip("/"), route + "index.html", route + "?share=1"]:
            status, body, _, _ = fetch(variant)
            assert status == 200 and body == expected, (variant, status)
        wrong = next(other for other in samples if other.parents[2] != page.parents[2])
        assert fetch("/" + wrong.parents[2].name + "/episodes/" + page.parent.name + "/")[0] == 404
    assert fetch("/unknown/episodes/episode-0000000000000000/")[0] == 404
    static = {}
    for route in ["/", "/explore/", "/catalog.json", "/assets/messages.js", "/metadata/v1/latest.json"]:
        status, body, _, elapsed = fetch(route)
        assert status == 200 and body == (args.public / route.lstrip("/") /
                                        ("index.html" if route.endswith("/") else "")).read_bytes(), route
        static[route] = elapsed
    print(json.dumps({"routes_tested": len(samples), "static_ms": static, "get_ms": timings,
                      "median_ms": statistics.median(timings), "head_and_404": "passed"}, indent=2))


if __name__ == "__main__":
    main()
