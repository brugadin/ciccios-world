"""Embed the garden's paintings, guide recordings and shared navigation for offline play."""
import base64
import re
from pathlib import Path

from shared.world_menu import add_world_menu

ROOT = Path(__file__).resolve().parent
MODULES = ("hud", "voice", "camera", "water", "art", "nursery", "game")


def build(target):
    scripts = [(ROOT / (name + ".js")).read_text(encoding="utf-8") for name in MODULES]
    scripts.append((ROOT.parent / "game/icons.js").read_text(encoding="utf-8"))
    code = "\n".join("<script>\n" + source + "\n</script>" for source in scripts)

    def embed(match):
        filename = match[1]
        source = ROOT.parent / "crocodile" if filename in {"floor.webp", "bank.webp", "frame.webp"} else ROOT
        return base64.b64encode((source / "assets" / filename).read_bytes()).decode("ascii")

    code = re.sub(r"\{\{([a-z]+\.(?:webp|mp3))\}\}", embed, code)
    shell = (ROOT / "shell.html").read_text(encoding="utf-8")
    page = add_world_menu(shell.replace("<!-- FLOWER_SCRIPTS -->", code), "flowers")
    target.write_bytes(page.encode("utf-8"))
