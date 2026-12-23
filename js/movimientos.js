// Gastos e ingresos: listado, filtros y formulario.
import { $, esc, S, pad, movimientos, ocurrencias, totales, categoria, guardar, borrar, nuevoId, hoy, sumaMes, ultimoDia, mesTexto, fechaTexto, dinero, primerMes, CAT_GASTO, CAT_INGRESO, TIPOS, METODOS, COLORES } from "./core.js";
import { t } from "./i18n.js";
import { icono, abrir, cerrar, toast, fallo, confirmar, campo, selector, traducidas, vacio, acciones, formularios, cambios, entradas } from "./ui.js";
import { subirAdjunto, quitarAdjunto, verAdjunto, TIPOS_ADJUNTO } from "./auth.js";

const POR_PAGINA = 15;
const limpio = () => ({ clase: "todos", q: "", cat: "", metodo: "", tipo: "", mes: "", min: "", max: "", orden: "reciente" });
let f = { ...limpio(), mes: null }, pagina = 1, abierto = false;

export function aCent(s) {
  s = String(s ?? "").replace(/[€$£\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return /^\d+(\.\d+)?$/.test(s) && +s <= 1e9 ? Math.round(+s * 100) : 0;
}
export const aTexto = c => (c ? String(c / 100).replace(".", ",") : "");
const nombreCat = x => t((x.k === "i" ? CAT_INGRESO : CAT_GASTO)[categoria(x)]);

export function filaMovimiento(x) {
  const c = categoria(x), ing = x.k === "i";
  return `<li><button type="button" class="fila" data-a="editar" data-id="${esc(x.id)}" data-mes="${x.mes}"><i class="chapa" style="--c:${COLORES[c]}">${icono(c)}</i>
  <span class="t">${esc(x.concepto)}<small>${fechaTexto(x.fecha)} · ${nombreCat(x)}${x.metodo ? " · " + t(METODOS[x.metodo] || "Otro") : ""}${x.rep ? " · " + t("cada mes") : ""}${(x.tags || []).map(g => ` <em class="etiqueta">${esc(g)}</em>`).join("")}</small></span>
  ${x.adj ? `<span class="adj" title="${t("Con justificante")}">${icono("clip")}</span>` : ""}<b class="cifra ${ing ? "bien" : ""}">${ing ? "+" : "−"}${dinero(x.cent)}</b></button></li>`;
}

function filtrados() {
  const mes = f.mes ?? hoy().slice(0, 7);
  const futuro = movimientos().filter(x => !x.rep).map(x => x.fecha).sort().pop() || "";
  const fin = futuro.slice(0, 7) > hoy().slice(0, 7) ? futuro.slice(0, 7) : hoy().slice(0, 7);
  const todos = mes ? ocurrencias(mes + "-01", `${mes}-${ultimoDia(mes)}`) : ocurrencias(primerMes() + "-01", `${fin}-${ultimoDia(fin)}`);
  const q = f.q.trim().toLowerCase(), min = aCent(f.min), max = aCent(f.max);
  const out = todos.filter(x =>
    (f.clase === "todos" || x.k === f.clase) && (!f.cat || `${x.k}:${categoria(x)}` === f.cat) && (!f.metodo || x.metodo === f.metodo) && (!f.tipo || x.tipo === f.tipo) &&
    (!min || x.cent >= min) && (!max || x.cent <= max) &&
    (!q || [x.concepto, x.desc, nombreCat(x), ...(x.tags || [])].join(" ").toLowerCase().includes(q)));
  const orden = { antiguo: (a, b) => a.fecha.localeCompare(b.fecha), mayor: (a, b) => b.cent - a.cent, menor: (a, b) => a.cent - b.cent, concepto: (a, b) => a.concepto.localeCompare(b.concepto) }[f.orden];
  return orden ? out.sort(orden) : out;
}
function resultados() {
  const l = filtrados(), r = totales(l), paginas = Math.max(1, Math.ceil(l.length / POR_PAGINA));
  pagina = Math.min(pagina, paginas);
  const resumen = `<p class="resumen"><span>${t("{n} movimientos", { n: l.length })}</span><span>${t("Ingresos")} <b class="cifra bien">${dinero(r.i)}</b></span><span>${t("Gastos")} <b class="cifra">${dinero(r.g)}</b></span></p>`;
  if (!l.length) return resumen + vacio("movimientos", t("Nada por aquí"), t("No hay movimientos con esos filtros."));
  return resumen + `<ul class="lista">${l.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map(filaMovimiento).join("")}</ul>` +
    (paginas > 1 ? `<nav class="paginas" aria-label="${t("Paginación")}"><button type="button" class="btn" data-a="pagina" data-n="-1" ${pagina === 1 ? "disabled" : ""}>${icono("izq")}</button><span>${t("Página {a} de {b}", { a: pagina, b: paginas })}</span><button type="button" class="btn" data-a="pagina" data-n="1" ${pagina === paginas ? "disabled" : ""}>${icono("der")}</button></nav>` : "");
}
export function vistaMovimientos() {
  const mes = f.mes ?? hoy().slice(0, 7);
  const cats = { "": t("Todas"), ...Object.fromEntries(Object.entries(CAT_GASTO).map(([k, v]) => ["g:" + k, t(v)])), ...Object.fromEntries(Object.entries(CAT_INGRESO).map(([k, v]) => ["i:" + k, `${t("Ingreso")}: ${t(v)}`])) };
  return `<div class="cabecera"><div><h1>${t("Movimientos")}</h1><p class="suave">${t("Gastos, nóminas y otros ingresos")}</p></div><div class="acciones"><button type="button" class="btn p" data-a="nuevo" data-k="g">${icono("mas")}${t("Gasto")}</button><button type="button" class="btn" data-a="nuevo" data-k="i">${icono("mas")}${t("Ingreso")}</button></div></div>
  <section class="tarjeta">
  <div class="barra-filtros"><div class="segmentos">${[["todos", "Todos"], ["g", "Gastos"], ["i", "Ingresos"]].map(([k, v]) => `<button type="button" data-a="clase" data-v="${k}" aria-pressed="${f.clase === k}">${t(v)}</button>`).join("")}</div>
  <input type="search" name="q" data-entrada="buscar" value="${esc(f.q)}" placeholder="${t("Buscar…")}" aria-label="${t("Buscar")}">
  <button type="button" class="btn" data-a="mas-filtros" aria-expanded="${abierto}">${t("Filtros")}</button></div>
  <div class="filtros" ${abierto ? "" : "hidden"} data-cambio="filtro">
    <label class="campo">${t("Mes")}<input type="month" name="mes" value="${mes}"></label>
    ${selector("cat", t("Categoría"), cats, f.cat)}
    ${selector("metodo", t("Método de pago"), { "": t("Todos"), ...traducidas(METODOS) }, f.metodo)}
    ${selector("tipo", t("Tipo de gasto"), { "": t("Todos"), ...traducidas(TIPOS) }, f.tipo)}
    ${campo("min", t("Importe mínimo"), { valor: f.min, extra: 'inputmode="decimal"' })}
    ${campo("max", t("Importe máximo"), { valor: f.max, extra: 'inputmode="decimal"' })}
    ${selector("orden", t("Ordenar por"), traducidas({ reciente: "Más recientes", antiguo: "Más antiguos", mayor: "Mayor importe", menor: "Menor importe", concepto: "Concepto" }), f.orden)}
    <div class="acciones"><button type="button" class="btn" data-a="todo-mes">${t("Todos los meses")}</button><button type="button" class="btn" data-a="limpiar">${t("Limpiar")}</button></div>
  </div>
  <div id="resultados">${resultados()}</div></section>`;
}
const refrescar = () => { const r = $("#resultados"); if (r) r.innerHTML = resultados(); };
acciones.clase = b => { f.clase = b.dataset.v; pagina = 1; S.pintar(); };
acciones["mas-filtros"] = () => { abierto = !abierto; S.pintar(); };
acciones.limpiar = () => { f = { ...limpio(), mes: null }; pagina = 1; S.pintar(); };
acciones["todo-mes"] = () => { f.mes = ""; pagina = 1; S.pintar(); };
acciones.pagina = b => { pagina += +b.dataset.n; refrescar(); };
cambios.filtro = e => { f[e.name] = e.value; pagina = 1; refrescar(); };
entradas.buscar = e => { f.q = e.value; pagina = 1; refrescar(); };

/* Formulario */
let editando = null;
export function formulario(k, id, mes) {
  if (!S.almacenOk) return;
  const orig = id ? movimientos().find(x => x.id === id) : null;
  if (id && !orig) return;
  const occ = orig ? (orig.rep ? ocurrencias(mes + "-01", `${mes}-${ultimoDia(mes)}`).find(x => x.id === id) : orig) || orig : null;
  const v = occ || { k, concepto: "", cent: 0, tipo: "variable", rep: false, fecha: hoy() };
  const ing = v.k === "i";
  editando = { orig, k: v.k, mes };
  const opcionesCat = traducidas(ing ? CAT_INGRESO : CAT_GASTO);
  const fecha = orig?.rep ? v.fecha || `${mes}-${pad(orig.dia || 1)}` : v.fecha;
  abrir(`<form id="f-mov" autocomplete="off" novalidate><h2>${t(orig ? (ing ? "Editar ingreso" : "Editar gasto") : ing ? "Nuevo ingreso" : "Nuevo gasto")}</h2>
  ${campo("cant", t("Cantidad"), { valor: aTexto(v.cent), extra: 'inputmode="decimal" placeholder="0,00" class="grande"' })}
  ${ing ? "" : `<div class="segmentos tipos" role="radiogroup" aria-label="${t("Tipo de gasto")}">${Object.entries(TIPOS).map(([x, n]) => `<label><input type="radio" name="tipo" value="${x}"${v.tipo === x ? " checked" : ""}><span>${t(n)}</span></label>`).join("")}</div>`}
  ${campo("concepto", t("Concepto"), { valor: v.concepto, extra: `maxlength="60" placeholder="${t(ing ? "Nómina" : "¿En qué?")}"` })}
  <div class="dos">${selector("cat", t("Categoría"), opcionesCat, orig ? categoria(v) : ing ? "nomina" : "otros")}${campo("fecha", t("Fecha"), { tipo: "date", valor: fecha, extra: orig?.rep ? `min="${mes}-01" max="${mes}-${ultimoDia(mes)}"` : "" })}</div>
  <details ${v.desc || v.metodo || v.tags?.length || v.adj ? "open" : ""}><summary>${t("Más detalles")}</summary>
  ${selector("metodo", t(ing ? "Forma de cobro" : "Método de pago"), { "": "—", ...traducidas(METODOS) }, v.metodo || "")}
  <label class="campo">${t("Descripción")}<textarea name="desc" maxlength="300" rows="2">${esc(v.desc || "")}</textarea></label>
  ${campo("tags", t("Etiquetas (separadas por comas)"), { valor: (v.tags || []).join(", "), extra: 'maxlength="100"' })}
  ${S.demo ? "" : v.adj ? `<div class="adjunto">${icono("clip")}<span>${esc(v.adj.nombre)}</span><button type="button" class="enlace" data-a="ver-adj">${t("Ver")}</button><label class="check"><input type="checkbox" name="quitar">${t("Quitar")}</label></div>` : `<label class="campo">${t("Justificante (foto o PDF, máx. 5 MB)")}<input type="file" name="archivo" accept="${Object.keys(TIPOS_ADJUNTO).join(",")}"></label>`}
  </details>
  ${orig?.rep ? selector("alcance", t("Se repite cada mes. ¿Dónde aplico el cambio o el borrado?"), { desde: t("De {m} en adelante", { m: mesTexto(mes) }), solo: t("Solo en {m}", { m: mesTexto(mes) }) }, "desde") : `<label class="check"><input type="checkbox" name="rep"${v.rep ? " checked" : ""}>${t("Se repite cada mes")}</label>`}
  <p class="error" id="err" role="alert" hidden></p>
  <div class="acciones"><button class="btn p crece" type="submit">${t("Guardar")}</button><button class="btn" type="button" data-a="cerrar">${t("Cancelar")}</button>${orig ? `<button class="btn peligro" type="button" data-a="eliminar" aria-label="${t("Eliminar")}">${icono("basura")}</button>` : ""}</div></form>`);
}
acciones.nuevo = b => formulario(b.dataset.k || "g");
acciones.editar = b => formulario(null, b.dataset.id, b.dataset.mes);
acciones["ver-adj"] = () => editando?.orig?.adj && verAdjunto(editando.orig.adj);

formularios["f-mov"] = async form => {
  const d = Object.fromEntries(new FormData(form)), { orig, k, mes } = editando, cent = aCent(d.cant);
  if (!cent) return fallo(t("Escribe una cantidad mayor que 0, por ejemplo 12,50."));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha || "")) return fallo(t("Elige una fecha."));
  const archivo = d.archivo?.size ? d.archivo : null;
  if (archivo && (!TIPOS_ADJUNTO[archivo.type] || archivo.size > 5242880)) return fallo(t("El justificante debe ser una imagen o un PDF de 5 MB como máximo."));
  const base = { k, cent, concepto: d.concepto.trim() || t((k === "i" ? CAT_INGRESO : CAT_GASTO)[d.cat]), cat: d.cat, metodo: d.metodo || "", desc: d.desc.trim(), tags: [...new Set(d.tags.split(",").map(x => x.trim().slice(0, 20)).filter(Boolean))].slice(0, 6) };
  if (k === "g") base.tipo = d.tipo || "variable";
  let adj = d.quitar ? null : orig?.adj || null;
  if (archivo) {
    const b = form.querySelector("button[type=submit]");
    b.disabled = true; b.classList.add("cargando");
    try { adj = await subirAdjunto(archivo); }
    catch { b.disabled = false; b.classList.remove("cargando"); return fallo(t("No se pudo subir el justificante. Comprueba la conexión.")); }
  }
  base.adj = adj;
  if (d.quitar && orig?.adj) quitarAdjunto(orig.adj.ruta);
  const dia = +d.fecha.slice(8);
  let tareas;
  if (orig?.rep) {
    const e = { ...base, dia }; delete e.k;
    if (d.alcance === "solo") tareas = [{ ...orig, exc: { ...orig.exc, [mes]: e } }];
    else {
      const antes = {}, despues = {};
      for (const [m, val] of Object.entries(orig.exc || {})) if (m !== mes) (m < mes ? antes : despues)[m] = val;
      const nuevo = { ...orig, ...base, dia, desde: mes, exc: despues };
      tareas = mes === orig.desde ? [nuevo] : [{ ...nuevo, id: nuevoId() }, { ...orig, hasta: sumaMes(mes, -1), exc: antes }];
    }
  } else {
    tareas = [{ id: orig?.id || nuevoId(), ...base, ...(d.rep ? { rep: true, desde: d.fecha.slice(0, 7), hasta: "", dia, exc: {} } : { rep: false, fecha: d.fecha }) }];
  }
  cerrar();
  tareas.forEach(guardar);
  toast(t(orig ? "Cambios guardados" : "Apuntado"));
};
acciones.eliminar = () => {
  const { orig, mes } = editando, alcance = $("#capa [name=alcance]")?.value;
  confirmar(t("Eliminar movimiento"), t(orig.rep ? (alcance === "solo" ? "Se quitará solo de este mes." : "Se quitará de este mes en adelante.") : "Esta acción no se puede deshacer."), t("Eliminar"), () => {
    if (orig.rep && alcance === "solo") guardar({ ...orig, exc: { ...orig.exc, [mes]: { omitir: true } } });
    else if (orig.rep && mes > orig.desde) guardar({ ...orig, hasta: sumaMes(mes, -1) });
    else { borrar(orig.id); if (orig.adj) quitarAdjunto(orig.adj.ruta); }
    toast(t("Eliminado"));
  });
};
