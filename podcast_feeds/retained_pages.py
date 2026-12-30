"""Upgrade retained episode pages without changing their routes or player data."""
import re
from pathlib import Path

SELECT = ('<label class="theme-setting"><span data-i18n="language">שפת הממשק</span>'
          '<select data-language-select aria-label="שפת הממשק" data-i18n-aria="language">'
          '<option value="he">עברית</option><option value="en">English</option>'
          '<option value="ru">Русский</option><option value="fr">Français</option>'
          '<option value="es">Español</option></select></label>')

def upgrade_retained_pages(public: Path, asset_version: str):
    for path in public.glob("*/episodes/*/index.html"):
        text = path.read_text(encoding="utf8")
        if "assets/messages.js" in text:
            continue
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
        path.write_text(text, encoding="utf8", newline="\n")
