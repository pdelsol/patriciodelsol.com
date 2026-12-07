import cursos from "./src/_data/cursos.json" with { type: "json" };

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
