"""Compare a fixed-time offline rebuild with the current static release."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys

def inventory(root):
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in root.rglob("*") if p.is_file()}

if __name__ == "__main__":
    root = Path("public")
    before = inventory(root)
    env = {**os.environ, "TORAH_POD_RELEASE_RENDER": "1",
           "TORAH_POD_BUILD_INSTANT": os.environ.get("TORAH_POD_BUILD_INSTANT") or
           subprocess.check_output(["git", "show", "-s", "--format=%cI", "HEAD"], text=True).strip()}
    subprocess.run([sys.executable, "-m", "podcast_feeds.build"], env=env, check=True,
                   stdout=subprocess.DEVNULL)
    after = inventory(root)
    changed = sorted(key for key in before.keys() | after.keys() if before.get(key) != after.get(key))
    print(f"Compared {len(before)} before and {len(after)} after; {len(changed)} changed")
    if changed:
        print("\n".join(changed[:30]))
        raise SystemExit(1)
