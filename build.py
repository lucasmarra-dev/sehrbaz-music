#!/usr/bin/env python3
"""Junta index.html + style.css + script.js em dist/index.html e copia a pasta demo/ (playlist de exemplo), se existir."""
import shutil
from pathlib import Path

raiz = Path(__file__).parent
ler = lambda nome: (raiz / nome).read_text(encoding="utf-8")
html, css, js = ler("index.html"), ler("style.css"), ler("script.js")

link = '<link rel="stylesheet" href="style.css">'
script = '<script src="script.js" defer></script>'
assert link in html and script in html, "index.html mudou: ajuste os marcadores em build.py"

saida = html.replace(link, "<style>\n" + css + "</style>").replace(script, "<script>\n" + js + "</script>")
dist = raiz / "dist"
dist.mkdir(exist_ok=True)
(dist / "index.html").write_text(saida, encoding="utf-8")
print(f"dist/index.html gerado ({len(saida) / 1024:.1f} KB)")

demo = raiz / "demo"
if demo.is_dir():
    shutil.copytree(demo, dist / "demo", dirs_exist_ok=True)
    print("dist/demo copiada (playlist de exemplo)")
