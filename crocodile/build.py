"""Build the standalone Sunfall Lagoon game and its offline assets."""
import base64
import html
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from shared.world_menu import add_world_menu
GAME_TITLE = "Ciccio's Crocodile"
SOURCES = ("game-data", "physics", "scene", "beach", "shaders", "foam", "performance", "gl-support",
           "sculpt", "skin-paint", "swimmer", "body-shape", "volume", "swimmer-water",
           "shore-wildlife", "adventure", "game-water", "save", "strings", "audio", "interface",
           "beach-props", "play-props", "renderer", "fallback", "controls", "prop-cues", "app")
IMAGES = {"floor": "floor.webp", "bank": "bank.webp", "frame": "frame.webp",
          "cast": "fauna.webp", "shoreCast": "shore-wildlife.webp", "eastGlade": "east-glade.webp",
          "field": "water-field.png", "shore": "shore.png", "wake": "wake.webp"}

def build(target=None):
    images = {}
    for key, filename in IMAGES.items():
        mime = "image/png" if filename.endswith(".png") else "image/webp"
        encoded = base64.b64encode((ROOT / "assets" / filename).read_bytes()).decode("ascii")
        images[key] = f"data:{mime};base64,{encoded}"
    layout = (ROOT / "assets/game-layout.json").read_text(encoding="utf-8")
    code = ['"use strict";', "const GAME_TITLE="+json.dumps(GAME_TITLE)+";",
            "const EMBEDDED_ART="+json.dumps(images)+";", "const ART_LAYOUT="+layout+";"]
    icons = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode("ascii")
            for p in sorted((ROOT / "assets/icons").glob("*.webp"))}
    code.append("const ICON_ART=" + json.dumps(icons) + ";")
    code.append((ROOT.parent / "game/icons.js").read_text(encoding="utf-8"))
    code.extend((ROOT / "src" / (name+".js")).read_text(encoding="utf-8") for name in SOURCES)
    shell = (ROOT / "src/shell.html").read_text(encoding="utf-8")
    assert shell.count("{{GAME_TITLE}}") == 1
    shell = shell.replace("{{GAME_TITLE}}", html.escape(GAME_TITLE, quote=False))
    assert shell.count("<!-- GENERATED_SCRIPT -->") == 1
    skin = (ROOT / "src/menu.css").read_text(encoding="utf-8")
    shell = shell.replace("</head>", "<style>\n"+skin+"\n</style></head>")
    target = target or ROOT / "dist/index.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    page = shell.replace("<!-- GENERATED_SCRIPT -->","<script>\n"+"\n".join(code)+"\n</script>")
    target.write_bytes(add_world_menu(page, "crocodile").encode("utf-8"))
    print(target.name,target.stat().st_size)

if __name__ == "__main__":
    build()
