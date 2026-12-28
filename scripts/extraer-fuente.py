#!/usr/bin/env python3
"""Extrae el texto de una fuente de trabajo local para leerla sin ruido.

Uso: python3 -I scripts/extraer-fuente.py <fichero.ipynb|fichero.pdf>

- .ipynb: imprime solo el markdown (`MD>`) y el código (`CODE>`) de cada celda;
  se descartan las salidas y las imágenes en base64.
- .pdf: delega en `pdftotext -layout` (poppler).
"""
import json
import subprocess
import sys
from pathlib import Path


def ipynb(ruta: Path) -> None:
    nb = json.loads(ruta.read_text(encoding="utf-8"))
    for celda in nb.get("cells", []):
        tipo = celda.get("cell_type")
        if tipo not in ("markdown", "code"):
            continue
        texto = "".join(celda.get("source", []))
        if tipo == "markdown":
            # Las imágenes incrustadas (data:image/...;base64) no aportan nada al leer.
            texto = "\n".join(l for l in texto.splitlines() if "base64," not in l)
        etiqueta = "MD>" if tipo == "markdown" else "CODE>"
        for linea in texto.splitlines() or [""]:
            print(f"{etiqueta} {linea}")
        print()


def pdf(ruta: Path) -> None:
    r = subprocess.run(["pdftotext", "-layout", str(ruta), "-"], check=False)
    sys.exit(r.returncode)


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    ruta = Path(sys.argv[1])
    sufijo = ruta.suffix.lower()
    if sufijo == ".ipynb":
        ipynb(ruta)
    elif sufijo == ".pdf":
        pdf(ruta)
    else:
        sys.exit(f"Formato no soportado: {sufijo} (usa .ipynb o .pdf)")


if __name__ == "__main__":
    main()
