// Navegación adaptable: una sola lista que es popover cuando no cabe en la
// cabecera y fila en línea cuando sí cabe. Sin script, queda como popover.
(() => {
  const header = document.querySelector(".site-header");
  if (!header) return;
  const inner = header.querySelector(".header-inner");
  const menu = header.querySelector(".site-menu");
  let ultimoAncho = 0;

  function sincronizar() {
    const ancho = inner.clientWidth;
    const esAncho = header.classList.contains("is-wide");
    // en modo colapsado solo se vuelve a medir si la cabecera creció
    if (!esAncho && ancho <= ultimoAncho) return;
    ultimoAncho = ancho;

    const estabaAbierto = menu.matches(":popover-open, .\\:popover-open");
    header.classList.add("is-measuring", "is-wide");
    menu.removeAttribute("popover");
    const cabe = inner.scrollWidth <= inner.clientWidth;
    if (!cabe) {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      if (estabaAbierto) menu.showPopover?.();
    }
    requestAnimationFrame(() => header.classList.remove("is-measuring"));
  }

  const ro = new ResizeObserver(sincronizar);
  ro.observe(header);
  ro.observe(menu);

  // Cerrar el popover al elegir un enlace a una sección de la misma página
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a") && menu.hasAttribute("popover")) menu.hidePopover?.();
  });
})();

// Submenús (<details>): se cierran al hacer clic fuera o con Escape
(() => {
  const submenus = [...document.querySelectorAll(".site-menu .submenu details")];
  if (!submenus.length) return;
  document.addEventListener("click", (e) => {
    for (const d of submenus) if (d.open && !d.contains(e.target)) d.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    for (const d of submenus) if (d.open) { d.open = false; d.querySelector("summary")?.focus(); }
  });
})();

// Botón de tema: dos estados (sistema y su contrario). Se guarda solo si difiere del sistema.
(() => {
  const boton = document.getElementById("tema-boton");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!boton || !meta) return;
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const aplicar = (valor) => { meta.content = valor ?? "light dark"; };
  boton.addEventListener("click", () => {
    const actual = meta.content === "light" || meta.content === "dark" ? meta.content : (sistema.matches ? "dark" : "light");
    const destino = actual === "dark" ? "light" : "dark";
    const delSistema = sistema.matches ? "dark" : "light";
    const guardado = destino === delSistema ? null : destino;
    try {
      if (guardado) localStorage.setItem("color-scheme", guardado); else localStorage.removeItem("color-scheme");
    } catch { /* sin almacenamiento: el cambio se aplica igual en esta visita */ }
    aplicar(guardado);
  });
  addEventListener("storage", (e) => { if (e.key === "color-scheme") aplicar(e.newValue); });
})();

// Quetzal de fondo: aparece cuando la cabecera (con su propio quetzal) sale de la vista
(() => {
  const hero = document.querySelector(".hero");
  if (!hero || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(([e]) => {
    document.body.classList.toggle("con-fondo", e.intersectionRatio < 0.35);
  }, { threshold: [0, 0.35, 1] }).observe(hero);
})();

if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  import("https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js");
}
