// Eleventy: arma las páginas desde src/ (contenido) + src/_includes/ (plantillas)
// y copia static/ (CSS, JS, imágenes, PDFs) tal cual al sitio final en _site/.
export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ static: "." });
  return {
    dir: { input: "src", output: "_site", includes: "_includes" },
    // Las páginas .html no pasan por el motor de plantillas: traen JS con llaves { }.
    htmlTemplateEngine: false,
    templateFormats: ["html", "njk"],
  };
}
