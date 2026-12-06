// Replaces the WordPress "Contact Form 7" endpoint used by the form on
// /ganar-por-suerte/. The page's original JavaScript posts here and expects
// the same JSON answer WordPress used to give, so the page looks and behaves
// exactly as before. The e-mail itself is sent by the "mailer" Worker
// (see mailer/), reached through the MAILER service binding.

const FIELDS = ["nombre", "apellido", "mail", "empresa", "cargo", "pais"];
const MSG = {
  ok: "Tus datos fueron enviados satisfactoriamente.  Gracias.",
  validation: "Error.  Por favor revisa que todos los datos estén completos.",
  required: "Please fill in the required field.",
  email: "Email address seems invalid.",
  failed: "Failed to send your message. Please try later or contact the administrator by another method.",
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

  try {
    const r = await env.MAILER.fetch("https://mailer/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!r.ok) throw new Error(await r.text());
    return Response.json({ into, status: "mail_sent", message: MSG.ok });
  } catch (e) {
    console.error("mail failed", e);
    return Response.json({ into, status: "mail_failed", message: MSG.failed });
  }
}
