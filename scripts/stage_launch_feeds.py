"""Stage the approved publisher feeds locally. Never submits onboarding requests."""
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]
FEEDS = [
    ("yoav-akrish", "פרשת השבוע במבט עכשווי", "Rabbi Yoav Akrish", "he", "https://feeds.captivate.fm/rakrish/"),
    ("tanya-rabbi-gordon", "Tanya With Rabbi Gordon", "Rabbi Gordon", "en", "https://www.chabad.org/tools/rss/itunes/dailylessonrss_cdo/lesson/tanya/variant/21054/"),
    ("rabbi-sacks-legacy", "The Rabbi Sacks Legacy", "Rabbi Jonathan Sacks", "en", "https://feeds.soundcloud.com/users/soundcloud:users:58624303/sounds.rss"),
    ("the-parsha-podcast", "The Parsha Podcast", "Rabbi Yaakov Wolbe", "en", "https://rabbiwolbe.com/feed/parsha/"),
    ("yy-jacobson-all-classes", "Rabbi YY Jacobson — All Classes", "Rabbi YY Jacobson", "en", "https://portal.theyeshiva.net/api/itunes/podcasts/33"),
    ("tora-cast", "Тора-каст", "Rabbi Velvel Belinsky", "ru", "https://feeds.castos.com/q4kp1"),
    ("nedelnye-glavy-tory", "Недельные главы Торы", "Rabbi Benzion Zilber", "ru", "https://toldot.com/rss/iTunesPodcasts/podcast_755.rss"),
    ("eclairages-sur-la-paracha", "Éclairages sur la Paracha", "Rav Levi Azimov", "fr", "https://feed.ausha.co/4AAJxS2z5xPk"),
    ("un-moment-de-torah", "Un moment de Torah", "Rav Mickaël Ceylon", "fr", "https://anchor.fm/s/73e1ba2c/podcast/rss"),
    ("historias-jasidicas", "Historias Jasídicas", "Rab Najum Lifsitz", "es", "https://anchor.fm/s/1d820d80/podcast/rss"),
    ("rabino-amram-anidjar", "Rabino Amram Anidjar", "Rabino Amram Anidjar", "es", "https://feeds.ivoox.com/feed_fg_f12750625_filtro_1.xml"),
    ("best-shiurim", "BEST SHIURIM", "BEST SHIURIM", "es", "https://feeds.ivoox.com/feed_fg_f12013128_filtro_1.xml"),
]

def main():
    for slug, title, author, language, url in FEEDS:
        directory = ROOT / "shows" / slug
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / "config.yml"
        if path.exists():
            continue
        config = {
            "slug": slug, "enabled": True,
            "sources": [{"type": "existing_feed", "feed_url": url, "delivery_mode": "linked", "start_date": "1900-01-01"}],
            "podcast": {"title": title, "owner_name": "Torah Pod", "author": author,
                        "description": title, "language": language, "category": "Religion & Spirituality",
                        "subcategory": "Judaism", "explicit": "no",
                        "copyright": "Copyright and other rights remain with the respective rights holders.",
                        "website_url": url, "feed_url": url,
                        "artwork_path": f"shows/{slug}/assets/podcast-cover.png",
                        "artwork_url": f"https://torah-pod.pages.dev/{slug}/assets/podcast-cover.png"},
            "r2": {"prefix": slug},
        }
        path.write_text(yaml.safe_dump(config, sort_keys=False, allow_unicode=True), encoding="utf-8")

if __name__ == "__main__":
    main()
