import fs from "node:fs";
import cursos from "./src/_data/cursos.json" with { type: "json" };
import imagenes from "./src/_data/imagenes.json" with { type: "json" };
import columnas from "./src/_data/columnas.json" with { type: "json" };
import textos from "./src/_data/textos.json" with { type: "json" };

// Datos de una imagen optimizada (ver scripts/optimizar_imagenes.py)
const datosImagen = (src) => imagenes[String(src || "").split("?")[0]];

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ static: "." });

  // Todas las lecciones en una lista, con su curso, anterior y siguiente
  eleventyConfig.addGlobalData("lecciones", () =>
    cursos.flatMap((c) =>
      c.lecciones.map((l, i) => ({
        ...l,
        curso: { id: c.id, nombre: c.nombre, url: c.url, hero: c.hero, lecciones: c.lecciones },
        anterior: c.lecciones[i - 1] || null,
        siguiente: c.lecciones[i + 1] || null,
      }))
    )
  );

  // Imágenes WebP: el ancho más chico que cubra "ancho" (o el original)
  eleventyConfig.addFilter("webp", (src, ancho) => {
    const d = datosImagen(src);
    if (!d) return src;
    const a = (ancho && d.anchos.find((x) => x >= ancho)) || d.anchos.at(-1);
    return `${d.base}-${a}.webp`;
  });
  eleventyConfig.addFilter("srcset", (src) => {
    const d = datosImagen(src);
    return d ? d.anchos.map((a) => `${d.base}-${a}.webp ${a}w`).join(", ") : "";
  });
  eleventyConfig.addFilter("anchoImg", (src) => datosImagen(src)?.w || "");
  eleventyConfig.addFilter("altoImg", (src) => datosImagen(src)?.h || "");

  // Una página por columna (solo las que son recortes de prensa)
  eleventyConfig.addGlobalData("columnasPag", () => {
    const lista = columnas.filter((c) => c.slug);
    return lista.map((c, i) => ({
      ...c,
      url: `/en-los-medios/${c.slug}/`,
      fechaIso: (c.archivo.match(/(\d{4}-\d{2}-\d{2})/) || [])[1] || null,
      texto: textos[c.slug] || { parrafos: [] },
      masNueva: lista[i - 1] ? { titulo: lista[i - 1].titulo, url: `/en-los-medios/${lista[i - 1].slug}/` } : null,
      masAntigua: lista[i + 1] ? { titulo: lista[i + 1].titulo, url: `/en-los-medios/${lista[i + 1].slug}/` } : null,
    }));
  });
  eleventyConfig.addFilter("resumen", (parrafos, largo = 155) => {
    const t = (parrafos || []).filter((p) => !/^Se.or Director/i.test(p)).join(" ").replace(/\s+/g, " ").trim();
    if (t.length <= largo) return t;
    return t.slice(0, t.lastIndexOf(" ", largo)).replace(/[,;:.]$/, "") + "…";
  });
  // Título sin etiquetas ni entidades HTML (para <title>, JSON-LD y tarjetas)
  eleventyConfig.addFilter("textoPlano", (s) =>
    String(s || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
      .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );

  // Imagen para compartir en redes: tarjeta propia de la página, si existe
  eleventyConfig.addFilter("ogImagen", (url, propia, hero) => {
    const base = "https://www.patriciodelsol.com";
    if (propia) return base + propia;
    const slug = url === "/" ? "inicio" : String(url).replace(/^\/|\/$/g, "").replace(/\//g, "--");
    if (fs.existsSync(`static/images/og/${slug}.jpg`)) return `${base}/images/og/${slug}.jpg`;
    if (/^https?:/.test(hero || "")) return hero;
    return `${base}/images/og/inicio.jpg`;
  });

  eleventyConfig.addGlobalData("build", () => Date.now().toString(36));
  eleventyConfig.addFilter("anioActual", () => new Date().getFullYear());
  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addFilter("anio", (s) => (String(s || "").match(/\d{4}/) || [""])[0]);
  eleventyConfig.addFilter("tipoArchivo", (u) =>
    /youtu/.test(u) ? "video" : /\.pdf$/i.test(u) ? "pdf" : /^https?:/.test(u) ? "link" : "imagen"
  );
  eleventyConfig.addFilter("aniosDe", (lista) => [
    ...new Set(lista.map((c) => (String(c.fecha || "").match(/\d{4}/) || [""])[0]).filter(Boolean)),
  ]);
  eleventyConfig.addFilter("unique", (a) => [...new Set(a)]);
  eleventyConfig.addFilter("map", (a, k) => a.map((x) => x[k]));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", layouts: "_includes/layouts" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["html", "njk", "md"],
  };
}
