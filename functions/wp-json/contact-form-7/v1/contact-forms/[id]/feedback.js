// Replaces the WordPress "Contact Form 7" endpoint used by the form on
// /ganar-por-suerte/. The page's original JavaScript posts here and expects
// the same JSON answer WordPress used to give, so the page looks and behaves
// exactly as before. The e-mail itself is sent by the "mailer" Worker
// (see mailer/), reached through the MAILER service binding.

const FIELDS = ["nombre", "apellido", "mail", "empresa", "cargo", "pais"];
const MSG = {
  ok: "Tus datos fueron enviados satisfactoriamente.  Gracias.",
  validation: "Error.  Por favor revisa que todos los datos estén completos.",
  required: "Este campo es obligatorio.",
  email: "Ingresa un correo válido.",
  failed: "No pudimos enviar tus datos. Por favor inténtalo más tarde.",
};

export async function onRequestPost({ request, env, params }) {
  const form = await request.formData();
  const into = "#" + (form.get("_wpcf7_unit_tag") || "wpcf7-f" + params.id + "-o1");
  const data = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) || "").trim()]));

  const invalid = [];
  for (const f of FIELDS) {
    if (!data[f]) invalid.push({ into: "span.wpcf7-form-control-wrap." + f, message: MSG.required, idref: null });
  }
  if (data.mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.mail)) {
    invalid.push({ into: "span.wpcf7-form-control-wrap.mail", message: MSG.email, idref: null });
  }
  if (invalid.length) {
    return Response.json({ into, status: "validation_failed", message: MSG.validation, invalidFields: invalid });
  }

  // Avisar por e-mail
  let mailed = false;
  try {
    const r = await env.MAILER.fetch("https://mailer/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error(await r.text());
    mailed = true;
  } catch (e) {
    console.error("mail failed", e);
  }

  if (mailed) return Response.json({ into, status: "mail_sent", message: MSG.ok });
  return Response.json({ into, status: "mail_failed", message: MSG.failed });
}
