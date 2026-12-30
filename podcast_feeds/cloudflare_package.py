"""Derive a Cloudflare Pages package from a validated static release."""
import argparse
import hashlib
import json
import re
import shutil
from pathlib import Path

ROUTE = re.compile(r"([a-z0-9]+(?:-[a-z0-9]+)*)/episodes/episode-([0-9a-f]{16})/index\.html")

FUNCTION = (Path(__file__).parent / "cloudflare" / "episode-function.mjs").read_text(encoding="utf8")

def canonical(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n").encode()

MAX_FILES = 20_000
MAX_BYTES = 25 * 1024 * 1024
FUNCTION_PATH = "functions/[show]/episodes/[[episode]].js"


def routes(slugs):
    include = [f"/{slug}/episodes/*" for slug in sorted(slugs)]
    if len(include) > 100 or any(len(rule) > 100 for rule in include):
        raise ValueError("Pages route limit exceeded")
    return canonical({"version": 1, "include": include, "exclude": []})


def group_bytes(headers, pages):
    # One JSON line, then unescaped static bytes. Offsets are relative to the
    # first byte after the newline, independent of UTF-8 character length.
    index = {}
    body = bytearray()
    for key, page in sorted(pages.items()):
        index[key] = [len(body), len(page)]
        body.extend(page)
    return canonical({"headers": headers, "pages": index}) + body


def security_headers(source):
    headers = {}
    for line in (source / "_headers").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith(" "):
            if line != "/*":
                raise ValueError("Review route-specific headers before packaging")
        elif ":" in line:
            key, value = line.strip().split(":", 1)
            headers[key] = value.strip()
    return headers


def package(source: Path, destination: Path):
    source, destination = source.resolve(), destination.resolve()
    if destination.exists() or source == destination or source in destination.parents:
        raise ValueError("Destination must be a new directory outside the source")
    groups = {}
    slugs = set()
    headers = security_headers(source)
    shutil.copytree(source, destination, ignore=lambda directory, names: [
        name for name in names if name == "episodes" and (Path(directory) / name).is_dir()
        and (Path(directory).parent == source)
    ])
    count = 0
    for page in sorted(source.glob("*/episodes/*/index.html")):
        match = ROUTE.fullmatch(page.relative_to(source).as_posix())
        if not match:
            raise ValueError(f"Unexpected episode route: {page}")
        slug, identity = match.groups()
        slugs.add(slug)
        groups.setdefault(identity[:2], {})[slug + "/" + identity] = page.read_bytes()
        count += 1
    if not count:
        raise ValueError("No episode pages found")
    directory = destination / "_episode-groups"
    directory.mkdir()
    for prefix, pages in groups.items():
        (directory / (prefix + ".bin")).write_bytes(group_bytes(headers, pages))
    function = destination / FUNCTION_PATH
    function.parent.mkdir(parents=True)
    function.write_text(FUNCTION, encoding="utf-8", newline="\n")
    (destination / "_routes.json").write_bytes(routes(slugs))
    # Without an explicit 404 Pages can serve the SPA root for unknown shows.
    missing = destination / "404.html"
    if not missing.exists():
        missing.write_bytes(b'<!doctype html><title>404</title><h1>404</h1><a href="/">Torah Pod</a>')
    digest = hashlib.sha256()
    files = sorted(p for p in destination.rglob("*") if p.is_file())
    if len(files) > MAX_FILES:
        raise ValueError("Cloudflare file count exceeded")
    for path in files:
        if path.stat().st_size > MAX_BYTES:
            raise ValueError(f"Cloudflare asset too large: {path}")
        digest.update(path.relative_to(destination).as_posix().encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return {"episodes": count, "groups": len(groups), "files": len(files),
            "bytes": sum(p.stat().st_size for p in files), "sha256": digest.hexdigest(),
            "largest_group": max(p.stat().st_size for p in directory.iterdir())}

def verify(source: Path, destination: Path):
    """Compare every static episode, including routes absent from the search index."""
    if (destination / FUNCTION_PATH).read_bytes() != FUNCTION.encode():
        raise ValueError("Function differs from release")
    groups = {}
    headers = security_headers(source)
    for path in (destination / "_episode-groups").glob("*.bin"):
        line, _, body = path.read_bytes().partition(b"\n")
        index = json.loads(line)
        if index["headers"] != headers:
            raise ValueError("Incorrect episode headers")
        pages = {key: body[start:start + length] for key, (start, length) in index["pages"].items()}
        if group_bytes(headers, pages) != line + b"\n" + body:
            raise ValueError("Invalid episode group offsets")
        groups[path.stem] = pages
    slugs = set()
    seen = set()
    for page in source.glob("*/episodes/*/index.html"):
        match = ROUTE.fullmatch(page.relative_to(source).as_posix())
        if not match:
            raise ValueError(f"Unexpected route {page}")
        slug, identity = match.groups()
        slugs.add(slug)
        key = slug + "/" + identity
        value = groups.get(identity[:2], {}).get(key)
        if value != page.read_bytes():
            raise ValueError(f"Episode parity failed: {key}")
        seen.add((identity[:2], key))
    actual = {(prefix, key) for prefix, pages in groups.items() for key in pages}
    if not seen or seen != actual:
        raise ValueError("Grouped route set differs from static release")
    if (destination / "_routes.json").read_bytes() != routes(slugs):
        raise ValueError("Incorrect Function routes")
    return len(seen)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    if args.verify:
        print(f"Verified {verify(args.source, args.destination)} episode routes")
    else:
        result = package(args.source, args.destination)
        result["verified_routes"] = verify(args.source, args.destination)
        print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()
