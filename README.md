# patriciodelsol.com

Sitio estático de Patricio del Sol. Reemplaza al antiguo WordPress (DigitalOcean):
sin base de datos, sin admin, sin PHP. Solo archivos HTML/CSS/JS/imágenes.

## Estructura (Eleventy)

| Carpeta | Qué es |
|---|---|
| `src/<ruta>/index.html` | **El contenido de cada página.** Arriba, entre `---`, sus datos: título, foto de cabecera, título grande (`h1`). Abajo, el HTML propio de la página. |
| `src/_includes/base.njk` | Lo común a todas las páginas: `<head>`, menú lateral, contacto (LinkedIn, X, Instagram), pie y scripts. Cambiar algo aquí cambia el sitio entero. |
| `src/_includes/interior.njk` | Cabecera con foto + título de las páginas interiores. |
| `src/_includes/hero-home.html` | El slider de la portada. |
| `src/_data/columnas.json` | **La lista de "Columnas, cartas y artículos".** Una entrada por columna. |
| `static/` | Archivos que se publican tal cual. `static/images/` (todas las imágenes, `AAAA-MM-DD-nombre.jpg`), `static/archivos/` (PDFs), `static/assets/` (CSS y JS: `tema/`, `revslider/`, `formulario/`, `jquery/`, `sitio.css` con los colores y ajustes propios). |
| `functions/` + `mailer/` | El formulario de *Ganar por Suerte*: envía un e-mail a pdelsolg@gmail.com. |
| `_site/` | El sitio generado (no se guarda en git; lo crea Cloudflare en cada publicación). |

### Agregar una columna nueva

1. Subir la imagen a `static/images/` con nombre `AAAA-MM-DD-titulo.jpg`.
2. Agregar al **comienzo** de `src/_data/columnas.json`:
   ```json
   { "id": "NombreCorto", "titulo": "Título de la columna", "fecha": "diciembre 2026", "archivo": "/images/2026-12-06-titulo.jpg" },
   ```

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


