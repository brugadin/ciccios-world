"""Build the world chooser and embed its navigation in each game."""
import base64
from pathlib import Path

SHARED = Path(__file__).resolve().parent
ROOT = SHARED.parent


def build_home():
    page = (SHARED / "home.html").read_text(encoding="utf-8")
    for marker, path in {
        "{{THEME}}": SHARED / "world-menu.css",
        "{{STYLE}}": SHARED / "home.css",
        "{{ICONS}}": ROOT / "game/icons.js",
        "{{SCRIPT}}": SHARED / "home.js",
    }.items():
        page = page.replace(marker, path.read_text(encoding="utf-8"))
    for world, path in {
        "dino": SHARED / "covers/dino.webp",
        "crocodile": SHARED / "covers/crocodile.webp",
        "flowers": ROOT / "flowers/assets/garden-cover.webp",
    }.items():
        page = page.replace("{{" + world + "}}", base64.b64encode(path.read_bytes()).decode("ascii"))
    return page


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
