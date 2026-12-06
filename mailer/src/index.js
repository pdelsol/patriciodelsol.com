// Tiny Worker that e-mails the "Ganar por Suerte" form to Patricio.
// Called only by the Pages site through a service binding (no public route).
// Uses Cloudflare Email Routing, already active on patriciodelsol.com.
import { EmailMessage } from "cloudflare:email";

const FROM = "formulario@patriciodelsol.com";

function encodeHeader(s) {
  return "=?UTF-8?B?" + btoa(String.fromCharCode(...new TextEncoder().encode(s))) + "?=";
}

function clean(s) {
  return String(s || "").replace(/[\r\n]+/g, " ").slice(0, 300);
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("no", { status: 405 });
    const d = await request.json();
    const body =
      `De: ${clean(d.nombre)} ${clean(d.apellido)} <${clean(d.mail)}>\n\n` +
      `Empresa: ${clean(d.empresa)}\nCargo: ${clean(d.cargo)}\nPais: ${clean(d.pais)}\n`;
    const replyTo = /^[^\s@<>]+@[^\s@<>]+$/.test(clean(d.mail)) ? `Reply-To: ${clean(d.mail)}\r\n` : "";
    const raw =
      `From: ${encodeHeader("Patricio Del Sol (sitio web)")} <${FROM}>\r\n` +
      `To: <${env.TO}>\r\n` +
      replyTo +
      `Subject: ${encodeHeader("Contacto Libro Ganar por Suerte")}\r\n` +
      `Message-ID: <${crypto.randomUUID()}@patriciodelsol.com>\r\n` +
      `Date: ${new Date().toUTCString()}\r\n` +
      `MIME-Version: 1.0\r\n` +
      `Content-Type: text/plain; charset=UTF-8\r\n` +
      `Content-Transfer-Encoding: 8bit\r\n\r\n` +
      body.replace(/\n/g, "\r\n");
    await env.SEND.send(new EmailMessage(FROM, env.TO, raw));
    return new Response("ok");
  },
};
