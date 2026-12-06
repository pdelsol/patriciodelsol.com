# patriciodelsol.com

Sitio estático de Patricio del Sol. Reemplaza al antiguo WordPress (DigitalOcean):
sin base de datos, sin admin, sin PHP. Solo archivos HTML/CSS/JS/imágenes.

## Estructura

| Carpeta | Qué es |
|---|---|
| `site/` | **El sitio.** Lo que se publica tal cual. Cada página es `site/<ruta>/index.html`. |
| `site/wp-content/uploads/` | Imágenes y archivos (mismas rutas que en WordPress, así no se rompe ningún link). |
| `functions/` | Única parte "dinámica": recibe el formulario de *Ganar por Suerte* (Cloudflare Pages Function). |
| `mailer/` | Worker de Cloudflare que envía ese formulario por e-mail (Email Routing). |
| `scripts/wp_to_static.py` | Script usado una sola vez para convertir la copia del WordPress en `site/`. |

## Hosting

Cloudflare Pages (proyecto `patriciodelsol`), conectado a este repo de GitHub, igual que danilorca.com.
Cada push a `main` publica el sitio automáticamente; cada otra rama genera una vista previa.

- Comando de build: *(ninguno)*
- Carpeta de salida: `site`
- Binding de servicio: `MAILER` → Worker `patriciodelsol-mailer`

## Cómo hacer cambios

Pedírselos a Claude ("cambia el texto de Curriculum…"), o editar directamente el
`index.html` de la página en `site/`. Al hacer push a `main`, queda publicado en ~1 minuto.

## Respaldo del WordPress

El respaldo completo (base de datos, export XML, medios, tema) **no** está en este repo
porque el repo es público y la base de datos contiene datos privados. Ver el mensaje de
la migración para su ubicación.

Publicación automática: cada push a `main` se publica solo en Cloudflare Pages.

## Registros del formulario "Ganar por Suerte"

Cada envío (1) se guarda en la base de datos Cloudflare D1 `patriciodelsol-registros`, tabla `registros`,
y (2) llega por e-mail a pdelsolg@gmail.com. Para verlos: Cloudflare → Storage & Databases → D1 →
patriciodelsol-registros → Console: `SELECT * FROM registros ORDER BY id DESC;`
