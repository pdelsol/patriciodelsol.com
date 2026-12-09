#!/usr/bin/env python3
"""Genera versiones WebP livianas de las imágenes del sitio.

Para cada imagen de static/images (y static/images/clientes) crea, en
static/images/opt/, archivos <nombre>-<ancho>.webp en varios anchos
(sin agrandar nunca la original) y escribe src/_data/imagenes.json con
las medidas y anchos disponibles. Las plantillas usan esos datos para
armar src/srcset. Los originales no se tocan: los links antiguos siguen
funcionando.

Uso:  python3 scripts/optimizar_imagenes.py      (requiere Pillow)
Solo procesa lo que falta o cambió, así que se puede correr cada vez
que se agregan imágenes.
"""
import json, os, sys
from pathlib import Path
from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "static" / "images"
DESTINO = ORIGEN / "opt"
DATOS = RAIZ / "src" / "_data" / "imagenes.json"
ANCHOS = [400, 800, 1200, 1600, 2000]
ANCHOS_COLUMNA = [800]  # recortes de prensa: el visor usa el tamaño original
MAXIMO = 2400
CALIDAD = 80
EXTS = {".jpg", ".jpeg", ".png"}

def procesar(ruta: Path, previo: dict, columnas: set):
    rel = "/" + ruta.relative_to(RAIZ / "static").as_posix()
    base = ruta.relative_to(ORIGEN).with_suffix("").as_posix().replace("/", "--")
    peso = ruta.stat().st_size
    im = Image.open(ruta)
    im = ImageOps.exif_transpose(im)
    w, h = im.size
    lista = ANCHOS_COLUMNA if rel in columnas else ANCHOS
    anchos = sorted({a for a in lista if a < w} | {min(w, MAXIMO)})
    info = {"w": w, "h": h, "base": f"/images/opt/{base}", "anchos": anchos, "peso": peso}
    if previo.get(rel) == info and all((DESTINO / f"{base}-{a}.webp").exists() for a in anchos):
        return rel, info, False
    alfa = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    im = im.convert("RGBA" if alfa else "RGB")
    for a in anchos:
        out = DESTINO / f"{base}-{a}.webp"
        v = im if a == w else im.resize((a, round(h * a / w)), Image.LANCZOS)
        v.save(out, "WEBP", quality=CALIDAD, method=6, alpha_quality=90)
    return rel, info, True

def main():
    DESTINO.mkdir(parents=True, exist_ok=True)
    previo = json.loads(DATOS.read_text()) if DATOS.exists() else {}
    datos, nuevos = {}, 0
    columnas = {c["archivo"] for c in json.loads((RAIZ / "src/_data/columnas.json").read_text())}
    rutas = sorted(p for p in ORIGEN.rglob("*") if p.suffix.lower() in EXTS and DESTINO not in p.parents)
    for p in rutas:
        if "favicon" in p.name or p.name.startswith("icono-") or "og" in p.relative_to(ORIGEN).parts[:-1]:
            continue  # íconos y tarjetas para redes ya están optimizados
        rel, info, hecho = procesar(p, previo, columnas)
        datos[rel] = info
        nuevos += hecho
    usados = {f"{v['base'].rsplit('/', 1)[1]}-{a}.webp" for v in datos.values() for a in v["anchos"]}
    for f in DESTINO.glob("*.webp"):
        if f.name not in usados:
            f.unlink()
    DATOS.write_text(json.dumps(datos, ensure_ascii=False, indent=1, sort_keys=True))
    kb = sum(f.stat().st_size for f in DESTINO.glob("*.webp")) // 1024
    print(f"{len(datos)} imágenes, {nuevos} procesadas ahora, {kb} KB en {DESTINO.relative_to(RAIZ)}")

if __name__ == "__main__":
    sys.exit(main())
