# patriciodelsol.com

Sitio estático de Patricio del Sol. Reemplaza al antiguo WordPress (DigitalOcean):
sin base de datos, sin admin, sin PHP. Solo archivos HTML/CSS/JS/imágenes.

## Estructura (Eleventy + Tailwind CSS)

| Carpeta | Qué es |
|---|---|
| `src/<ruta>/index.html` | **El texto de cada página.** Arriba, entre `---`, sus datos: `titulo`, `hero` (foto de cabecera), `antetitulo`; en los libros, `libro:` (portada, link a Amazon). |
| `src/index.njk` | La portada: carrusel (`slides:`), libros, clases y últimas columnas. |
| `src/clases.njk` | Genera las páginas de cada clase en video a partir de `src/_data/cursos.json`. |
| `src/en-los-medios/index.njk` | Columnas con buscador, filtro por año y visor. |
| `src/_data/` | Datos: `columnas.json` (columnas), `cursos.json` (videos de YouTube), `menu.json` (menú), `sitio.json` (correo, teléfono, redes). |
| `src/_includes/layouts/` | `base.njk` (menú lateral, contacto, pie) y `pagina.njk` (páginas interiores y de libros). |
| `src/_includes/formulario.njk` | Formulario de *Ganar por Suerte*. |
| `src/css/app.css` | Estilos: Tailwind CSS. Colores del sitio en `@theme`. |
| `static/assets/app.js` | Interacciones (menú móvil, carrusel, videos, buscador, visor, formulario). Sin jQuery. |
| `static/` | Se publica tal cual: `images/` (`AAAA-MM-DD-nombre.jpg`), `archivos/` (PDFs), `_redirects` (links antiguos de WordPress). |
| `functions/` + `mailer/` | El formulario envía un e-mail a pdelsolg@gmail.com. |
| `_site/` | El sitio generado (no se guarda en git; lo crea Cloudflare en cada publicación). |

### Agregar una clase en video

Agregar `{ "num": 17, "titulo": "…", "url": "/17-…/", "youtube": "ID_DEL_VIDEO" }` al curso en `src/_data/cursos.json`.

### Agregar una columna nueva

1. Subir la imagen a `static/images/` con nombre `AAAA-MM-DD-titulo.jpg`.
2. Agregar al **comienzo** de `src/_data/columnas.json` (el `slug` es la dirección de su página, `/en-los-medios/<slug>/`):
   ```json
   { "id": "NombreCorto", "titulo": "Título de la columna", "fecha": "diciembre 2026", "archivo": "/images/2026-12-06-titulo.jpg", "slug": "titulo" },
   ```
3. Generar sus versiones livianas, su texto y su imagen para redes (ver abajo).

### Imágenes, texto de las columnas y vistas previas

Después de agregar o cambiar imágenes, correr (requiere Python con Pillow, y `tesseract-ocr` + `tesseract-ocr-spa` para el texto):

```
python3 scripts/optimizar_imagenes.py   # versiones WebP en static/images/opt + src/_data/imagenes.json
python3 scripts/transcribir_columnas.py # texto de cada recorte (OCR) en src/_data/textos.json
python3 scripts/generar_og.py           # imágenes para compartir en static/images/og
```

Cada script procesa solo lo que falta. Los originales de `static/images/` no se tocan (los links antiguos siguen funcionando).

### Probar en el computador

```
npm install
npm start        # abre http://localhost:8080 y recarga al guardar
```

## Hosting

Cloudflare Pages (proyecto `patriciodelsol`), conectado a este repo. Cada push a `main` se publica solo.
Comando de build: `npm run build` · Carpeta de salida: `_site` · Node 22.

## Respaldo del WordPress

El respaldo completo (base de datos, export XML, medios, tema) **no** está en este repo
porque el repo es público y la base de datos contiene datos privados. Ver el mensaje de
la migración para su ubicación.


