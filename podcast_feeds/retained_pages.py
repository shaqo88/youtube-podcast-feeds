"""Upgrade retained episode pages without changing their routes or player data."""
import re
from pathlib import Path

from .site import _brand_mark, language_picker

SELECT = ('<label class="theme-setting"><span data-i18n="language">שפת הממשק</span>'
          '<select data-language-select aria-label="שפת הממשק" data-i18n-aria="language">'
          '<option value="he">עברית</option><option value="en">English</option>'
          '<option value="ru">Русский</option><option value="fr">Français</option>'
          '<option value="es">Español</option></select></label>')

def upgrade_retained_pages(public: Path, asset_version: str, build_id: str):
    for path in public.glob("*/episodes/*/index.html"):
        text = path.read_text(encoding="utf8")
        if f"assets/messages.js?v={asset_version}" in text:
            continue
        if "assets/messages.js" not in text:
            if "data-torah-pod-labels" not in text:
                raise ValueError(f"Unrecognized retained episode page: {path}")
            text, count = re.subn(r'<button[^>]*data-language-toggle[^>]*>.*?</button>', SELECT, text, count=1)
            if not count:
                raise ValueError(f"Missing language control: {path}")
            text = re.sub(r'data-torah-pod-labels="[^"]*"', 'data-torah-pod-labels=""', text)
            text = re.sub(r'<script src="((?:\.\./)+assets/)app\.js(?:\?v=[a-zA-Z0-9]+)?"',
                          lambda m: (f'<script src="{m[1]}messages.js?v={asset_version}" defer></script>\n  '
                                     f'<script src="{m[1]}app.js?v={asset_version}"'), text)
            if "assets/messages.js" not in text:
                raise ValueError(f"Missing app script: {path}")
        if 'class="language-picker"' not in text:
            # Early episode pages used a native details menu instead of a div.
            menu = re.search(r'<(?:div|details) class="nav-overflow">', text)
            if not menu or SELECT not in text:
                raise ValueError(f"Missing retained header controls: {path}")
            text = re.sub(r"[ \t]*" + re.escape(SELECT), "", text, count=1)
            text = text.replace(menu[0], language_picker() + "\n        " + menu[0], 1)
        # Pages absent from the index keep their original publisher and player data.
        text = re.sub(r'<svg class="brand-mark"[^>]*>.*?</svg>', _brand_mark(), text, flags=re.S)
        text = re.sub(r'((?:src|href)="(?:\.\./)+assets/[\w.-]+\?v=)[a-zA-Z0-9]+(?=")',
                      lambda m: m[1] + asset_version, text)
        text = re.sub(r'data-site-build="[a-f0-9]+" data-app-version>Site [a-f0-9]+',
                      f'data-site-build="{build_id}" data-app-version>Site {build_id}', text)
        text = text.replace("<h2>על הפרק</h2>", '<h2 data-i18n="episode_description">על הפרק</h2>')
        path.write_text(text, encoding="utf8", newline="\n")
