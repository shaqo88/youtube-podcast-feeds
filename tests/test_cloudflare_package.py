import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from podcast_feeds.cloudflare_package import package, verify

class CloudflarePackageTests(unittest.TestCase):
    def test_preserves_all_routes_including_unindexed_pages(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "static"
            source.mkdir()
            (source / "_headers").write_text("/*\n  X-Content-Type-Options: nosniff\n", encoding="utf8")
            identities = ["episode-ab0123456789abcd", "episode-ab9876543210abcd"]
            for identity in identities:
                page = source / "show" / "episodes" / identity / "index.html"
                page.parent.mkdir(parents=True)
                page.write_text("<html>" + identity + "</html>", encoding="utf8")
            destination = root / "cloudflare"
            result = package(source, destination)
            self.assertEqual(result["episodes"], 2)
            self.assertEqual(result["groups"], 1)
            self.assertEqual(verify(source, destination), 2)
            self.assertEqual(json.loads((destination / "_routes.json").read_bytes())["include"], ["/show/episodes/*"])
            line, _, data = (destination / "_episode-groups/ab.bin").read_bytes().partition(b"\n")
            group = json.loads(line)
            self.assertEqual(group["headers"]["X-Content-Type-Options"], "nosniff")
            for identity in identities:
                start, length = group["pages"]["show/" + identity.removeprefix("episode-")]
                self.assertEqual(data[start:start + length].decode(), "<html>" + identity + "</html>")
            (destination / "_routes.json").write_bytes(b"{}")
            with self.assertRaisesRegex(ValueError, "Incorrect Function routes"):
                verify(source, destination)
            self.assertFalse((destination / "show/episodes").exists())
            self.assertTrue((source / "show/episodes").exists())
