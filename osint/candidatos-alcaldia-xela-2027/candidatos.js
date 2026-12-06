// Renderiza las fichas de aspirantes a partir de datos.json
(async () => {
  const $ = (sel) => document.querySelector(sel);
  const contenedor = $("#fichas");
  let datos;
  try {
    const r = await fetch("datos.json", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    datos = await r.json();
  } catch {
    contenedor.innerHTML = '<p class="aviso">No se pudieron cargar los datos. Intenta recargar la página.</p>';
    return;
  }

  const el = (tag, props = {}, ...hijos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v);
    }
    for (const h of hijos) if (h != null) n.append(h);
    return n;
  };
  const enlace = (url, texto) => el("a", { href: url, rel: "noopener", target: "_blank", text: texto ?? url });
  const dominio = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };
  const etiquetaEstado = { proclamado: "Proclamado", reportado: "Reportado", mencionado: "Mencionado", recurrente: "Recurrente" };

  const meta = datos.meta;
  const aspirantes = datos.aspirantes;

  // Resumen
  const cuenta = (e) => aspirantes.filter((a) => a.estado_2027 === e).length;
  const resumen = $("#resumen");
  for (const [t, v] of [["Aspirantes", aspirantes.length], ["Proclamados", cuenta("proclamado")], ["Indecisos (encuesta)", "≈45 %"], ["Elección", "27 jun 2027"]]) {
    resumen.append(el("div", {}, el("dt", { text: t }), el("dd", { text: String(v) })));
  }

  // Fichas, ordenadas: proclamados primero y luego por encuesta
  const orden = { proclamado: 0, reportado: 1, mencionado: 2, recurrente: 3 };
  const lista = [...aspirantes].sort((a, b) =>
    (orden[a.estado_2027] - orden[b.estado_2027]) || ((b.encuesta_dicunoc_2026 ?? -1) - (a.encuesta_dicunoc_2026 ?? -1)));

  contenedor.replaceChildren();
  for (const a of lista) {
    const ficha = el("article", { class: "ficha", "data-estado": a.estado_2027, id: a.id });
    const cabeza = el("div", { class: "cabeza" },
      el("span", { class: `estado ${a.estado_2027}`, text: etiquetaEstado[a.estado_2027] ?? a.estado_2027 }));
    if (a.encuesta_dicunoc_2026 != null) cabeza.append(el("span", { class: "estado encuesta", text: `Encuesta ${a.encuesta_dicunoc_2026} %` }));
    ficha.append(cabeza, el("h3", { text: a.nombre }));
    if (a.alias?.length) ficha.append(el("p", { class: "alias", text: `También: ${a.alias.join(", ")}` }));
    ficha.append(el("p", { class: "partido" }, el("strong", { text: "Partido 2027: " }), a.partido_2027 ?? "Sin confirmar"));
    if (a.perfil) ficha.append(el("p", { class: "perfil", text: a.perfil }));

    if (a.candidaturas?.length) {
      const tbody = el("tbody");
      for (const c of a.candidaturas) {
        tbody.append(el("tr", {}, el("td", { text: String(c.anio) }), el("td", { text: c.cargo }),
          el("td", { text: c.partido ?? "—" }), el("td", { text: c.resultado })));
      }
      const tabla = el("table", { class: "tabla" },
        el("thead", {}, el("tr", {}, ...["Año", "Cargo", "Partido", "Resultado"].map((t) => el("th", { scope: "col", text: t })))), tbody);
      ficha.append(el("details", {}, el("summary", { text: `Candidaturas (${a.candidaturas.length})` }), tabla));
    }

    const extra = [
      ["Partidos", a.partidos_historial],
      ["Cargos públicos", a.cargos_publicos],
      ["Hechos y señalamientos", a.hechos_relevantes]
    ];
    for (const [titulo, items] of extra) {
      if (!items?.length) continue;
      ficha.append(el("details", {}, el("summary", { text: `${titulo} (${items.length})` }),
        el("ul", {}, ...items.map((t) => el("li", { text: t })))));
    }

    if (a.verificacion) {
      const dl = el("dl", { class: "verif" });
      for (const [k, t] of [["guatecompras", "Guatecompras"], ["contraloria", "Contraloría"], ["procesos", "Procesos"]]) {
        if (a.verificacion[k]) dl.append(el("dt", { text: t }), el("dd", { text: a.verificacion[k] }));
      }
      ficha.append(el("details", {}, el("summary", { text: "Verificación" }), dl));
    }

    if (a.fuentes?.length) {
      ficha.append(el("details", { class: "fuentes" }, el("summary", { text: `Fuentes (${a.fuentes.length})` }),
        el("ul", {}, ...a.fuentes.map((u) => el("li", {}, enlace(u, dominio(u)))))));
    }
    contenedor.append(ficha);
  }

  // Filtros
  const botones = document.querySelectorAll(".filtro");
  for (const b of botones) {
    b.addEventListener("click", () => {
      const estado = b.dataset.estado;
      for (const x of botones) x.setAttribute("aria-pressed", String(x === b));
      for (const f of contenedor.children) f.hidden = estado !== "todos" && f.dataset.estado !== estado;
    });
  }

  // Encuesta
  const enc = meta.encuesta_referencia;
  $("#nota-encuesta").append(`${enc.autor}. Indecisión: ${enc.indecision}. ${enc.nota}. `, enlace(enc.fuente, "Fuente"));
  const conEncuesta = aspirantes.filter((a) => a.encuesta_dicunoc_2026 != null)
    .sort((a, b) => b.encuesta_dicunoc_2026 - a.encuesta_dicunoc_2026);
  const max = Math.max(...conEncuesta.map((a) => a.encuesta_dicunoc_2026));
  for (const a of conEncuesta) {
    const relleno = el("div", { class: "relleno" });
    relleno.style.inlineSize = `${(a.encuesta_dicunoc_2026 / max) * 100}%`;
    $("#barras").append(el("li", {}, el("span", { text: a.nombre }), el("div", { class: "pista", "aria-hidden": "true" }, relleno),
      el("span", { class: "valor", text: `${a.encuesta_dicunoc_2026} %` })));
  }

  // TSE
  const tse = meta.fuentes_oficiales;
  if (tse) {
    $("#nota-tse").textContent = tse.nota;
    for (const [t, u] of Object.entries(tse.otros_enlaces)) $("#enlaces-tse").append(el("li", {}, enlace(u, t)));
    const lp = tse.tse_listado_partidos_2026_11_30;
    $("#corte-tse").append("Corte al 30 de noviembre de 2026. ", enlace(lp.url, "Ver PDF"));
    const tbody = $("#tabla-tse tbody");
    for (const [p, s] of Object.entries(lp.secretarios_generales)) tbody.append(el("tr", {}, el("td", { text: p }), el("td", { text: s })));
    for (const p of lp.no_aparece ?? []) tbody.append(el("tr", {}, el("td", { text: p }), el("td", { text: "No aparece en el listado" })));
  }

  // Pendientes
  for (const p of datos.pendientes_por_verificar) $("#pendientes").append(el("li", { text: p }));
})();
