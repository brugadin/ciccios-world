"""Build the three worlds as self-contained HTML for GitHub Pages and offline play."""
from pathlib import Path
from shutil import copyfile

from crocodile.build import build as build_crocodile
from flowers.build import build as build_flowers
from shared.world_menu import add_world_menu, build_home

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"


def build():
    source = ROOT / "game"
    modules = "icons dinosaurs portraits island highlands waterways engine world archipelago race words audio game".split()
    scripts = ["/* " + name + ".js */\n" + (source / (name + ".js")).read_text(encoding="utf-8-sig") for name in modules]
    shell = (source / "shell.html").read_text(encoding="utf-8")
    styles = (source / "style.css").read_text(encoding="utf-8")
    dino = shell.replace("/*__CSS__*/", styles).replace("/*__JS__*/", "\n;\n".join(scripts) + "\n;\n")
    dino = add_world_menu(dino, "dino").rstrip("\n").replace("\n", "\r\n").encode("utf-8")
    for world in ("dino", "crocodile", "flowers"):
        (DIST / world).mkdir(parents=True, exist_ok=True)
    (DIST / "dino/index.html").write_bytes(dino)
    copyfile(DIST / "dino/index.html", DIST / "Ciccios-Dino-World.html")
    build_crocodile(DIST / "crocodile/index.html")
    copyfile(DIST / "crocodile/index.html", DIST / "Ciccios-Crocodile.html")
    build_flowers(DIST / "flowers/index.html")
    copyfile(DIST / "flowers/index.html", DIST / "Ciccio-and-Ada-Flower-Garden.html")
    (DIST / "index.html").write_bytes(build_home().encode("utf-8"))


if __name__ == "__main__":
    build()
