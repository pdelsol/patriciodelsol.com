#!/usr/bin/env python3
"""Genera las imágenes para compartir en redes (1200x630, JPG) en
static/images/og/: una por página principal y una por columna.

Uso:  python3 scripts/generar_og.py          (solo las que faltan)
      python3 scripts/generar_og.py --todas  (rehace todo)
Requiere Pillow. Usa la tipografía del sitio (static/fonts).
"""
import json, re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
ST = RAIZ / "static"
OUT = ST / "images" / "og"
FUENTE = ST / "fonts" / "open-sans-latin-wght-normal.woff2"
W, H = 1200, 630
MARINO = (0, 61, 81)
MARINO_OSC = (0, 34, 48)
CELESTE = (143, 208, 227)

def fuente(tam, peso="Regular"):
    f = ImageFont.truetype(str(FUENTE), tam)
    f.set_variation_by_name(peso)
    return f

def plano(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"&#(\d+);", lambda m: chr(int(m.group(1))), s)
    return re.sub(r"\s+", " ", s.replace("&amp;", "&")).strip()

def envolver(d, texto, f, ancho, max_lineas):
    palabras, lineas, l = texto.split(), [], ""
    for p in palabras:
        prueba = (l + " " + p).strip()
        if d.textlength(prueba, font=f) <= ancho:
            l = prueba
        else:
            lineas.append(l)
            l = p
    lineas.append(l)
    if len(lineas) > max_lineas:
        lineas = lineas[:max_lineas]
        while d.textlength(lineas[-1] + "…", font=f) > ancho:
            lineas[-1] = lineas[-1].rsplit(" ", 1)[0]
        lineas[-1] += "…"
    return lineas

def firma(img, x, y):
    foto = Image.open(ST / "images" / "2017-11-08-logo.png").convert("RGBA").crop((0, 0, 194, 194))
    foto = foto.resize((92, 92), Image.LANCZOS)
    img.alpha_composite(foto, (x, y))
    d = ImageDraw.Draw(img)
    d.text((x + 112, y + 14), "Patricio del Sol G.", font=fuente(30, "Bold"), fill="white")
    d.text((x + 112, y + 52), "PhD Stanford University", font=fuente(23, "Regular"), fill=(220, 235, 240))

def texto_izq(img, eyebrow, titulo, ancho, tam_titulo, max_lineas):
    d = ImageDraw.Draw(img)
    x, y = 72, 70
    fe, cx = fuente(22, "Bold"), x
    for ch in eyebrow.upper():  # letras espaciadas
        d.text((cx, y), ch, font=fe, fill=CELESTE)
        cx += d.textlength(ch, font=fe) + 3.5
    d.rectangle((x, y - 22, x + 44, y - 17), fill=(70, 168, 196))
    f = fuente(tam_titulo, "Regular")
    lineas = envolver(d, titulo, f, ancho, max_lineas)
    y += 60
    for l in lineas:
        d.text((x, y), l, font=f, fill="white")
        y += round(tam_titulo * 1.22)
    firma(img, x, H - 92 - 56)

def tarjeta_pagina(hero, eyebrow, titulo):
    img = Image.new("RGBA", (W, H), MARINO_OSC)
    if hero and (ST / hero.lstrip("/")).exists():
        foto = ImageOps.fit(Image.open(ST / hero.lstrip("/")).convert("RGB"), (W, H), Image.LANCZOS, centering=(0.6, 0.35))
        img.paste(foto, (0, 0))
    velo = Image.new("RGBA", (W, H))
    dv = ImageDraw.Draw(velo)
    for x in range(W):
        a = int(235 - 175 * min(1, x / (W * 0.85)))
        dv.line((x, 0, x, H), fill=MARINO_OSC + (a,))
    img.alpha_composite(velo)
    texto_izq(img, eyebrow, titulo, 800, 62, 3)
    return img.convert("RGB")

def tarjeta_columna(archivo, eyebrow, titulo):
    img = Image.new("RGBA", (W, H), MARINO)
    d = ImageDraw.Draw(img)
    for y in range(H):  # degradé suave
        t = y / H
        d.line((0, y, W, y), fill=tuple(round(MARINO[i] * (1 - t) + MARINO_OSC[i] * t) for i in range(3)))
    rec = Image.open(ST / archivo.lstrip("/")).convert("RGB")
    rec.thumbnail((400, 500), Image.LANCZOS)
    marco = Image.new("RGBA", (rec.width + 16, rec.height + 16), "white")
    marco.paste(rec, (8, 8))
    marco = marco.rotate(-2.5, expand=True, resample=Image.BICUBIC)
    sombra = Image.new("RGBA", marco.size, (0, 0, 0, 0))
    sombra.paste((0, 0, 0, 120), mask=marco.split()[3])
    sombra = sombra.filter(ImageFilter.GaussianBlur(14))
    px = W - marco.width - 70
    py = (H - marco.height) // 2
    img.alpha_composite(sombra, (px + 6, py + 12))
    img.alpha_composite(marco, (px, py))
    texto_izq(img, eyebrow, titulo, px - 72 - 50, 50, 5)
    return img.convert("RGB")

def frontmatter(p):
    t = p.read_text()
    fm = t.split("---")[1]
    get = lambda k: (re.search(rf'^{k}:\s*"?(.*?)"?\s*$', fm, re.M) or [None, None])[1]
    portada = re.search(r'^\s+portada:\s*"?(.*?)"?\s*$', fm, re.M)
    return {"titulo": get("titulo"), "antetitulo": get("antetitulo"), "hero": get("hero"), "permalink": get("permalink"),
            "portada": portada and portada.group(1)}

def main():
    todas = "--todas" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    trabajos = []
    trabajos.append(("inicio", lambda: tarjeta_pagina("/images/2017-11-08-foto-home3.jpg", "Profesor · Investigador · Consultor", "Estrategia y Evaluación de Proyectos")))
    trabajos.append(("en-los-medios", lambda: tarjeta_pagina("/images/2017-12-12-fotos-en-los-medios-final.jpg", "En los medios", "Columnas y cartas")))
    for p in sorted((RAIZ / "src").glob("*/index.html")):
        f = frontmatter(p)
        if not f["permalink"]:
            continue
        slug = f["permalink"].strip("/")
        if f["portada"]:  # libros: la portada al lado del título
            trabajos.append((slug, lambda f=f: tarjeta_columna(f["portada"], "Libro de Patricio del Sol", plano(f["titulo"]))))
        else:
            trabajos.append((slug, lambda f=f: tarjeta_pagina(f["hero"], f["antetitulo"] or "", plano(f["titulo"]))))
    for c in json.loads((RAIZ / "src/_data/cursos.json").read_text()):
        slug = c["url"].strip("/")
        trabajos.append((slug, lambda c=c: tarjeta_pagina(c.get("hero"), "Clases en video", c["nombre"])))
    textos = json.loads((RAIZ / "src/_data/textos.json").read_text())
    for c in json.loads((RAIZ / "src/_data/columnas.json").read_text()):
        if not c.get("slug"):
            continue
        t = textos.get(c["slug"], {})
        partes = ["Carta" if t.get("tipo") == "carta" else "Columna"] + ([t["medio"]] if t.get("medio") else []) + [c["fecha"]]
        trabajos.append(("columna-" + c["slug"], lambda c=c, e=" · ".join(partes): tarjeta_columna(c["archivo"], e, plano(c["titulo"]))))
    hechas = 0
    for slug, hacer in trabajos:
        destino = OUT / f"{slug}.jpg"
        if destino.exists() and not todas:
            continue
        hacer().save(destino, "JPEG", quality=82, optimize=True, progressive=True)
        hechas += 1
    print(f"{len(trabajos)} tarjetas, {hechas} generadas ahora")

if __name__ == "__main__":
    main()
