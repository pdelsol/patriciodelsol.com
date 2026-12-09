// Interacciones del sitio. Sin dependencias.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Menú lateral (teléfonos y tablets) ---------- */
  const menu = $("[data-menu]");
  const velo = $("[data-velo]");
  const abrir = $("[data-abrir-menu]");
  const escritorio = matchMedia("(min-width: 64rem)");
  let ultimoFoco = null;

  const setMenu = (abierto) => {
    if (!menu) return;
    if (abierto) {
      ultimoFoco = document.activeElement;
      velo.hidden = false;
      requestAnimationFrame(() => velo.classList.add("opacity-100"));
      menu.classList.remove("-translate-x-full");
      document.body.classList.add("menu-abierto");
      abrir?.setAttribute("aria-expanded", "true");
      menu.setAttribute("aria-modal", "true");
      menu.setAttribute("role", "dialog");
      setTimeout(() => $("[data-cerrar-menu]", menu)?.focus(), 50);
    } else {
      velo.classList.remove("opacity-100");
      setTimeout(() => (velo.hidden = true), 300);
      if (!escritorio.matches) menu.classList.add("-translate-x-full");
      document.body.classList.remove("menu-abierto");
      abrir?.setAttribute("aria-expanded", "false");
      menu.removeAttribute("aria-modal");
      menu.removeAttribute("role");
      ultimoFoco?.focus?.();
    }
  };
  const menuAbierto = () => abrir?.getAttribute("aria-expanded") === "true";
  abrir?.addEventListener("click", () => setMenu(true));
  $("[data-cerrar-menu]")?.addEventListener("click", () => setMenu(false));
  velo?.addEventListener("click", () => setMenu(false));
  escritorio.addEventListener("change", (e) => {
    if (e.matches && menuAbierto()) setMenu(false);
    if (!e.matches) menu?.classList.add("-translate-x-full");
  });
  document.addEventListener("keydown", (e) => {
    if (!menuAbierto()) return;
    if (e.key === "Escape") setMenu(false);
    if (e.key === "Tab") {
      // Mantener el foco dentro del menú mientras está abierto
      const f = $$("a, button", menu);
      const [p, u] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === p) (e.preventDefault(), u.focus());
      else if (!e.shiftKey && document.activeElement === u) (e.preventDefault(), p.focus());
    }
  });
  // Deslizar hacia la izquierda para cerrar
  let x0 = null;
  menu?.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  menu?.addEventListener("touchend", (e) => {
    if (x0 !== null && e.changedTouches[0].clientX - x0 < -60 && menuAbierto()) setMenu(false);
    x0 = null;
  });

  /* ---------- Aparición al hacer scroll ---------- */
  const revelar = $$(".revelar");
  if ("IntersectionObserver" in window && !sinMovimiento) {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), io.unobserve(e.target))),
      { rootMargin: "0px 0px -8% 0px" }
    );
    revelar.forEach((el) => io.observe(el));
  } else revelar.forEach((el) => el.classList.add("visible"));

  /* ---------- Volver arriba ---------- */
  const arriba = $("[data-arriba]");
  if (arriba) {
    let visible = false;
    const revisar = () => {
      const v = scrollY > innerHeight * 1.2;
      if (v === visible) return;
      visible = v;
      if (v) {
        arriba.hidden = false;
        requestAnimationFrame(() => arriba.classList.remove("opacity-0", "translate-y-4"));
      } else {
        arriba.classList.add("opacity-0", "translate-y-4");
        setTimeout(() => !visible && (arriba.hidden = true), 300);
      }
    };
    addEventListener("scroll", revisar, { passive: true });
    arriba.addEventListener("click", () => {
      scrollTo({ top: 0, behavior: sinMovimiento ? "auto" : "smooth" });
      $("#contenido")?.focus({ preventScroll: true });
    });
  }

  /* ---------- Video: carga YouTube solo al hacer clic ---------- */
  $$("[data-video]").forEach((caja) => {
    const btn = $("button", caja);
    btn?.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${caja.dataset.video}?autoplay=1&rel=0&modestbranding=1`;
      f.title = caja.dataset.titulo || "Video";
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.className = "absolute inset-0 size-full";
      caja.replaceChildren(f);
    });
  });

  /* ---------- Columnas: búsqueda, filtro por año y visor ---------- */
  const col = $("[data-columnas]");
  if (col) {
    const items = $$("[data-lista] > li", col);
    const buscar = $("[data-buscar]", col);
    const chips = $$("[data-anio]", col).filter((b) => b.tagName === "BUTTON");
    const conteo = $("[data-conteo]", col);
    const vacio = $("[data-vacio]", col);
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const textos = items.map((li) => norm(li.dataset.texto));
    let anio = "";

    const filtrar = () => {
      const q = norm(buscar.value.trim());
      let n = 0;
      items.forEach((li, k) => {
        const ok = (!anio || li.dataset.anio === anio) && (!q || textos[k].includes(q));
        li.hidden = !ok;
        if (ok) n++;
      });
      conteo.textContent = n === items.length ? `${n} publicaciones` : `${n} de ${items.length} publicaciones`;
      vacio.classList.toggle("hidden", n > 0);
      const p = new URLSearchParams();
      if (anio) p.set("anio", anio);
      if (q) p.set("q", buscar.value.trim());
      history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname + location.hash);
    };
    const setAnio = (a) => {
      anio = a;
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.anio === a)));
      filtrar();
    };
    chips.forEach((c) => c.addEventListener("click", () => setAnio(c.dataset.anio)));
    let t;
    buscar.addEventListener("input", () => { clearTimeout(t); t = setTimeout(filtrar, 120); });
    $("[data-limpiar]", col).addEventListener("click", () => { buscar.value = ""; setAnio(""); buscar.focus(); });
    const params = new URLSearchParams(location.search);
    buscar.value = params.get("q") || "";
    setAnio(params.get("anio") || "");

    // Visor
    const visor = $("[data-visor]");
    const img = $("[data-visor-img]", visor);
    const titulo = $("[data-visor-titulo]", visor);
    const abrirEn = $("[data-visor-abrir]", visor);
    let actual = -1;
    const visibles = () => items.filter((li) => !li.hidden && $("[data-ver]", li));
    const mostrar = (li) => {
      const a = $("[data-ver]", li);
      const lista = visibles();
      actual = lista.indexOf(li);
      const fuente = a.dataset.img || a.getAttribute("href");
      if (img.getAttribute("src") !== fuente) {
        img.style.visibility = "hidden"; // no mostrar la nueva con el tamaño de la anterior
        img.src = fuente;
      }
      img.alt = $("[data-titulo]", li).textContent.trim();
      titulo.textContent = img.alt;
      abrirEn.href = a.href;
      setZoom(false);
      $("[data-visor-zona]", visor).scrollTop = 0;
      $("[data-visor-prev]", visor).disabled = actual <= 0;
      $("[data-visor-next]", visor).disabled = actual >= lista.length - 1;
      if (!visor.open) { visor.showModal(); document.body.classList.add("menu-abierto"); }
      history.replaceState(null, "", location.pathname + location.search + "#" + li.id);
    };
    // La imagen nunca se muestra a más de 2x su tamaño real (para que no se pixele).
    // Tocarla la amplía hasta ese máximo; tocar otra vez la reduce.
    const zona = $("[data-visor-zona]", visor);
    let ampliada = false;
    const maximo = () => img.naturalWidth * 2;
    const puedeAmpliar = () => maximo() > img.getBoundingClientRect().width + 8;
    const setZoom = (on, base) => {
      ampliada = on;
      img.style.width = on ? Math.min(base * 2, maximo()) + "px" : "";
      img.style.maxWidth = on ? "none" : (img.naturalWidth ? Math.min(maximo(), 1152) + "px" : "");
      img.classList.toggle("cursor-zoom-in", !on && img.naturalWidth > 0 && puedeAmpliar());
      img.classList.toggle("cursor-zoom-out", on);
      zona.classList.toggle("justify-center", !on);
    };
    img.addEventListener("load", () => { setZoom(false); img.style.visibility = ""; });
    img.addEventListener("error", () => { img.style.visibility = ""; });
    img.addEventListener("click", (e) => {
      const r = img.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      if (!ampliada && !puedeAmpliar()) return;
      setZoom(!ampliada, r.width);
      if (ampliada) { // centrar donde se tocó
        zona.scrollLeft = fx * img.offsetWidth - zona.clientWidth / 2;
        zona.scrollTop = fy * img.offsetHeight - zona.clientHeight / 2;
      }
    });
    const mover = (d) => { const l = visibles(); const n = l[actual + d]; if (n) mostrar(n); };
    col.addEventListener("click", (e) => {
      const a = e.target.closest("[data-ver]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      mostrar(a.closest("li"));
    });
    $("[data-visor-cerrar]", visor).addEventListener("click", () => visor.close());
    $("[data-visor-prev]", visor).addEventListener("click", () => mover(-1));
    $("[data-visor-next]", visor).addEventListener("click", () => mover(1));
    visor.addEventListener("close", () => {
      document.body.classList.remove("menu-abierto");
      const li = visibles()[actual];
      li && $("[data-ver]", li).focus({ preventScroll: true });
    });
    visor.addEventListener("click", (e) => { if (e.target === visor || e.target === $("[data-visor-zona]", visor)) visor.close(); });
    visor.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") mover(1);
      if (e.key === "ArrowLeft") mover(-1);
    });
    let vx = null;
    visor.addEventListener("touchstart", (e) => (vx = e.touches[0].clientX), { passive: true });
    visor.addEventListener("touchend", (e) => {
      const d = e.changedTouches[0].clientX - vx;
      if (Math.abs(d) > 60 && !ampliada) mover(d < 0 ? 1 : -1);
      vx = null;
    });
    // Llegar con #id abre la columna
    const destino = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (destino && $("[data-ver]", destino) && !destino.hidden) {
      destino.scrollIntoView({ block: "center" });
      setTimeout(() => mostrar(destino), 250);
    }
  }

  /* ---------- Copiar link ---------- */
  $$("[data-copiar]").forEach((b) => {
    b.addEventListener("click", async () => {
      const url = b.dataset.copiar;
      try {
        if (navigator.share && matchMedia("(pointer: coarse)").matches) {
          await navigator.share({ title: document.title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        const t = b.textContent;
        b.textContent = "¡Link copiado!";
        setTimeout(() => (b.textContent = t), 2000);
      } catch (e) { /* el usuario canceló */ }
    });
  });

  /* ---------- Formulario ---------- */
  $$("[data-formulario]").forEach((form) => {
    const resp = $("[data-respuesta]", form);
    const btn = $("[data-enviar]", form);
    const MSG = { requerido: "Este campo es obligatorio.", correo: "Ingresa un correo válido." };
    const validar = (inp) => {
      const v = inp.value.trim();
      let m = "";
      if (!v) m = MSG.requerido;
      else if (inp.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) m = MSG.correo;
      inp.setAttribute("aria-invalid", m ? "true" : "false");
      $("#e-" + inp.name, form).textContent = m;
      return !m;
    };
    const campos = $$("input[required]", form);
    campos.forEach((inp) => {
      inp.addEventListener("blur", () => inp.value && validar(inp));
      inp.addEventListener("input", () => inp.getAttribute("aria-invalid") === "true" && validar(inp));
    });
    const aviso = (ok, texto) => {
      resp.className = `mt-6 rounded-xl px-4 py-3 text-sm font-medium ${ok ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200" : "bg-red-50 text-red-800 ring-1 ring-red-200"}`;
      resp.textContent = texto;
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const malos = campos.filter((c) => !validar(c));
      if (malos.length) { malos[0].focus(); aviso(false, "Revisa los campos marcados."); return; }
      btn.disabled = true;
      $("[data-cargando]", btn).classList.remove("hidden");
      $("[data-texto]", btn).textContent = "Enviando…";
      try {
        const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        const j = await r.json();
        if (j.status === "mail_sent") {
          aviso(true, j.message || "¡Gracias! Te enviaremos el material.");
          form.reset();
          campos.forEach((c) => c.removeAttribute("aria-invalid"));
        } else if (j.status === "validation_failed") {
          (j.invalidFields || []).forEach((f) => {
            const name = (f.into.match(/\.([a-z]+)$/) || [])[1];
            const inp = name && form.elements[name];
            if (inp) { inp.setAttribute("aria-invalid", "true"); $("#e-" + name, form).textContent = f.message; }
          });
          aviso(false, j.message);
        } else aviso(false, j.message || "No pudimos enviar tus datos. Inténtalo más tarde.");
      } catch {
        aviso(false, "No pudimos enviar tus datos. Revisa tu conexión e inténtalo de nuevo.");
      } finally {
        btn.disabled = false;
        $("[data-cargando]", btn).classList.add("hidden");
        $("[data-texto]", btn).textContent = "Enviar";
      }
    });
  });
})();
