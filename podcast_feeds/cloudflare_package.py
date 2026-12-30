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

def package(source: Path, destination: Path):
    source, destination = source.resolve(), destination.resolve()
    if destination.exists() or source == destination or source in destination.parents:
        raise ValueError("Destination must be a new directory outside the source")
    groups = {}
    headers = {}
    for line in (source / "_headers").read_text(encoding="utf-8").splitlines():
        if line.startswith("  ") and ":" in line:
            key, value = line.strip().split(":", 1)
            headers[key] = value.strip()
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
        groups.setdefault(identity[:2], {})[slug + "/" + identity] = page.read_bytes().decode("utf-8")
        count += 1
    if not count:
        raise ValueError("No episode pages found")
    directory = destination / "_episode-groups"
    directory.mkdir()
    for prefix, pages in groups.items():
        (directory / (prefix + ".json")).write_bytes(canonical({"headers": headers, "pages": pages}))
    function = destination / "functions" / "[show]" / "episodes" / "[[episode]].js"
    function.parent.mkdir(parents=True)
    function.write_text(FUNCTION, encoding="utf-8", newline="\n")
    (destination / "_routes.json").write_bytes(canonical({"version": 1, "include": ["/*/episodes/*"], "exclude": []}))
    digest = hashlib.sha256()
    for path in sorted(p for p in destination.rglob("*") if p.is_file()):
        digest.update(path.relative_to(destination).as_posix().encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return {"episodes": count, "groups": len(groups), "sha256": digest.hexdigest(),
            "largest_group": max(p.stat().st_size for p in directory.iterdir())}

def verify(source: Path, destination: Path):
    """Compare every static episode, including routes absent from the search index."""
    groups = {p.stem: json.loads(p.read_bytes())["pages"]
              for p in (destination / "_episode-groups").glob("*.json")}
    seen = set()
    for page in source.glob("*/episodes/*/index.html"):
        match = ROUTE.fullmatch(page.relative_to(source).as_posix())
        if not match:
            raise ValueError(f"Unexpected route {page}")
        slug, identity = match.groups()
        key = slug + "/" + identity
        value = groups.get(identity[:2], {}).get(key)
        if not isinstance(value, str) or value.encode("utf-8") != page.read_bytes():
            raise ValueError(f"Episode parity failed: {key}")
        seen.add((identity[:2], key))
    actual = {(prefix, key) for prefix, pages in groups.items() for key in pages}
    if not seen or seen != actual:
        raise ValueError("Grouped route set differs from static release")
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
