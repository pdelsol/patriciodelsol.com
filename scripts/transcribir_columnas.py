#!/usr/bin/env python3
"""Transcribe con OCR (Tesseract, español) los recortes de prensa de
src/_data/columnas.json y guarda el texto en src/_data/textos.json.

El texto se muestra en la página de cada columna, marcado como
transcripción automática, para que los buscadores puedan leerla.

Uso:  python3 scripts/transcribir_columnas.py          (solo las que faltan)
      python3 scripts/transcribir_columnas.py --todas  (rehace todo)
Requiere: tesseract-ocr y tesseract-ocr-spa (apt), Pillow.
"""
import json, re, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
COLUMNAS = RAIZ / "src/_data/columnas.json"
TEXTOS = RAIZ / "src/_data/textos.json"

MEDIOS = [
    (r"MERCURIO", "El Mercurio"),
    (r"TERCERA", "La Tercera"),
    (r"PULSO", "Pulso"),
    (r"FINANCIERO", "Diario Financiero"),
    (r"SEGUNDA", "La Segunda"),
]
FECHA = re.compile(r"(LUNES|MARTES|MI[EÉ]RCOLES|JUEVES|VIERNES|S[AÁ]BADO|DOMINGO)?\s*\d{1,2}\s+DE\s+[A-ZÁÉÍÓÚ]+\s+DE\s+\d{4}", re.I)

def ocr(ruta: Path) -> str:
    im = Image.open(ruta).convert("L")
    w, h = im.size
    if w < 2400:
        f = 2400 / w
        im = im.resize((round(w * f), round(h * f)), Image.LANCZOS)
    with tempfile.NamedTemporaryFile(suffix=".png") as tmp:
        im.save(tmp.name)
        r = subprocess.run(["tesseract", tmp.name, "-", "-l", "spa", "--psm", "3"],
                           capture_output=True, text=True, check=True)
    return r.stdout

def normal(s: str) -> str:
    return re.sub(r"[^a-z0-9ñ]", "", s.lower().translate(str.maketrans("áéíóúü", "aeiouu")))

def limpiar(texto: str, titulo: str):
    lineas = texto.splitlines()
    cabecera = " ".join(l for l in lineas[:6])
    medio = next((m for patron, m in MEDIOS if re.search(patron, cabecera, re.I)), None)
    tit = normal(re.sub(r"<[^>]+>", " ", titulo))
    parrafos, actual = [], []
    for l in lineas:
        l = l.strip()
        if not l:
            if actual:
                parrafos.append(actual)
                actual = []
            continue
        actual.append(l)
    if actual:
        parrafos.append(actual)
    salida = []
    for p in parrafos:
        t = ""
        for l in p:
            if t.endswith("-") and l[:1].islower():
                t = t[:-1] + l
            else:
                t = (t + " " + l).strip()
        t = re.sub(r"\s+", " ", t).strip()
        n = normal(t)
        letras = sum(ch.isalpha() for ch in t)
        if len(t) < 3 or letras < 0.6 * len(t.replace(" ", "")):
            continue  # ruido
        if len(t.split()) <= 3 and not t.endswith(":"):
            continue  # rótulos sueltos del diario (p. ej. "PLAZA de IDEAS")
        if len(salida) < 4 and (
            re.search(r"MERCURIO|TERCERA|ECONOM[IÍ]A Y NEGOCIOS|^Análisis$", t, re.I)
            or FECHA.fullmatch(t.strip(" .|])"))
            or (tit and n and (n in tit or tit in n))
            or re.fullmatch(r"(POR )?PATRICIO DEL SOL( G\.?)?", t.strip(), re.I)
        ):
            continue  # cabecera, fecha, título o firma repetidos
        salida.append(t)
    tipo = "carta" if re.search(r"Se[ñn]or Director", texto, re.I) else "columna"
    return {"medio": medio, "tipo": tipo, "parrafos": salida}

def main():
    todas = "--todas" in sys.argv
    columnas = json.loads(COLUMNAS.read_text())
    textos = {} if todas or not TEXTOS.exists() else json.loads(TEXTOS.read_text())
    for c in columnas:
        slug = c.get("slug")
        if not slug or slug in textos:
            continue
        crudo = ocr(RAIZ / "static" / c["archivo"].lstrip("/"))
        textos[slug] = limpiar(crudo, c["titulo"])
        print("ok", slug)
    TEXTOS.write_text(json.dumps(textos, ensure_ascii=False, indent=1, sort_keys=True))
    print(len(textos), "transcripciones")

if __name__ == "__main__":
    main()
