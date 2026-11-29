"""Embed the same offline world menu in each independently built game."""
import base64
from pathlib import Path

SHARED = Path(__file__).resolve().parent
ROOT = SHARED.parent


def add_world_menu(page, world):
    css = (SHARED / "world-menu.css").read_text(encoding="utf-8")
    script = (SHARED / "world-menu.js").read_text(encoding="utf-8")
    menu = (SHARED / "world-menu.html").read_text(encoding="utf-8")
    portrait = (ROOT / "crocodile/assets/icons/portrait.webp").read_bytes()
    menu = menu.replace("{{WORLD}}", world).replace("{{PORTRAIT}}", base64.b64encode(portrait).decode("ascii"))
    assert page.count("<!-- WORLD_MENU -->") == 1
    head = '<link id="world-favicon" rel="icon" href="data:,"><style>\n' + css + "\n</style></head>"
    return page.replace("</head>", head, 1).replace(
        "<!-- WORLD_MENU -->", menu + "\n<script>\n" + script + "\n</script>")
