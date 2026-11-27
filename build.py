"""Assemble the offline game using Python's standard library."""
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / "game"
modules = "icons dinosaurs portraits island highlands waterways engine world archipelago race words audio game".split()
scripts = ["/* " + name + ".js */\n" + (src / (name + ".js")).read_text(encoding="utf-8-sig") for name in modules]
shell = (src / "shell.html").read_text(encoding="utf-8")
styles = (src / "style.css").read_text(encoding="utf-8")
html = shell.replace("/*__CSS__*/", styles).replace("/*__JS__*/", "\n;\n".join(scripts) + "\n;\n")
output = root / "dist"
output.mkdir(exist_ok=True)
bundle = html.rstrip("\n").replace("\n", "\r\n").encode("utf-8")
for filename in ("index.html", "Ciccios-Dino-World.html"):
    (output / filename).write_bytes(bundle)
