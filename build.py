"""Build the worlds as self-contained HTML for GitHub Pages and offline play."""
import base64
import json
from pathlib import Path
from shutil import copyfile

from crocodile.build import build as build_crocodile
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
    garden = ROOT / "flowers"
    page = (garden / "index.template.html").read_text(encoding="utf-8")
    for filename in ("guide", "camera", "water", "art", "nursery", "game"):
        marker = f"/*__{filename.upper()}_JS__*/"
        assert page.count(marker) == 1, f"Missing or repeated garden script marker {marker}"
        page = page.replace(marker, (garden / (filename + ".js")).read_text(encoding="utf-8"))
    page = page.replace("/*__LAGOON_FOAM__*/", (ROOT / "crocodile/src/foam.js").read_text(encoding="utf-8"))
    textures = {"GARDEN_SCENE": garden / "assets/garden-scene.webp",
                "POOL_FLOOR": ROOT / "crocodile/assets/floor.webp",
                "POOL_BANK": ROOT / "crocodile/assets/bank.webp",
                "POOL_FRAME": ROOT / "crocodile/assets/frame.webp",
                "ORCHID_GROVE": ROOT / "crocodile/assets/east-glade.webp"}
    for key, path in textures.items():
        marker = "{{" + key + "}}"
        assert page.count(marker) == 1
        page = page.replace(marker, "data:image/webp;base64," + base64.b64encode(path.read_bytes()).decode("ascii"))
    voice = garden / "voice"
    lines = json.loads((voice / "lines.json").read_text(encoding="utf-8"))
    timings = json.loads((voice / "timings.json").read_text(encoding="utf-8"))
    assert set(lines) == set(timings) == {"en", "es", "nl", "pl"}
    recordings = {}
    for lang in lines:
        assert set(lines[lang]) == set(timings[lang]) == set(lines["en"])
        recordings[lang] = base64.b64encode((voice / (lang + ".mp3")).read_bytes()).decode("ascii")
    for marker, value in (("LINES", lines), ("TIMINGS", timings), ("RECORDINGS", recordings)):
        page = page.replace(f"/*__{marker}__*/ {{}}", json.dumps(value, ensure_ascii=False))
    icons = (source / "icons.js").read_text(encoding="utf-8")
    page = page.replace("<!-- WORLD_MENU -->", "<script>\n" + icons + "\n</script>\n<!-- WORLD_MENU -->")
    (DIST / "flowers/index.html").write_bytes(add_world_menu(page, "flowers").encode("utf-8"))
    copyfile(DIST / "flowers/index.html", DIST / "Ciccio-and-Ada-Flower-Garden.html")
    (DIST / "index.html").write_bytes(build_home().encode("utf-8"))


if __name__ == "__main__":
    build()
