import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from podcast_feeds.cloudflare_package import package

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
            group = json.loads((destination / "_episode-groups/ab.json").read_text())
            self.assertEqual(group["headers"]["X-Content-Type-Options"], "nosniff")
            for identity in identities:
                self.assertEqual(group["pages"]["show/" + identity.removeprefix("episode-")], "<html>" + identity + "</html>")
            self.assertFalse((destination / "show/episodes").exists())
            self.assertTrue((source / "show/episodes").exists())
