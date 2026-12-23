// Presupuestos y objetivos de ahorro.
import { esc, S, presupuestos, objetivos, usoPresupuesto, estadoObjetivo, guardar, borrar, nuevoId, hoy, sumaMes, mesTexto, fechaTexto, dinero, CAT_GASTO, COLORES } from "./core.js";
import { t } from "./i18n.js";
import { icono, cerrar, toast, fallo, confirmar, campo, selector, traducidas, dialogo, progreso, vacio, acciones, formularios } from "./ui.js";
import { aCent, aTexto } from "./movimientos.js";

let mes = null;
const mesVisto = () => mes || hoy().slice(0, 7);
acciones["presu-mes"] = b => { mes = sumaMes(mesVisto(), +b.dataset.n); S.pintar(); };
const nombre = c => (c === "total" ? t("Presupuesto general") : t(CAT_GASTO[c] || "Otros"));
const ESTADOS = ["En orden", "Atención: más del 70 %", "Cuidado: más del 90 %", "Presupuesto agotado"];

export function vistaPresupuestos() {
  const m = mesVisto(), lista = presupuestos().map(p => ({ p, u: usoPresupuesto(p, m) }));
  const tarjeta = ({ p, u }) => `<article class="tarjeta presu c6"><div class="titulo"><h3><i class="chapa" style="--c:${COLORES[u.cat] || "#2fbf71"}">${icono(u.cat === "total" ? "presupuestos" : u.cat)}</i>${nombre(u.cat)}</h3><button type="button" class="mini-btn" data-a="presu" data-id="${p.id}" aria-label="${t("Editar")}">${icono("editar")}</button></div>
  <div class="cifras"><div><small>${t("Gastado")}</small><b class="cifra">${dinero(u.gastado)}</b></div><div><small>${t(u.resto < 0 ? "Excedido" : "Restante")}</small><b class="cifra ${u.resto < 0 ? "mal" : ""}">${dinero(Math.abs(u.resto))}</b></div><div><small>${t("Límite")}</small><b class="cifra">${dinero(p.cent)}</b></div></div>
  ${progreso(u.pct, u.nivel, nombre(u.cat))}<p class="estado n${u.nivel}">${u.nivel ? icono("alerta") : icono("ok")}${Math.round(u.pct)} % · ${t(ESTADOS[u.nivel])}</p></article>`;
  const bloque = (periodo, titulo) => { const l = lista.filter(x => x.p.periodo === periodo).sort((a, b) => (b.u.cat === "total") - (a.u.cat === "total") || b.u.pct - a.u.pct); return l.length ? `<h2 class="seccion">${titulo}</h2><div class="rejilla">${l.map(tarjeta).join("")}</div>` : ""; };
  return `<div class="cabecera"><div><h1>${t("Presupuestos")}</h1><p class="suave">${t("Límites mensuales y anuales con aviso al 70, 90 y 100 %")}</p></div><div class="acciones"><div class="paso"><button type="button" data-a="presu-mes" data-n="-1" aria-label="${t("Anterior")}">${icono("izq")}</button><span class="fecha">${mesTexto(m)}</span><button type="button" data-a="presu-mes" data-n="1" aria-label="${t("Siguiente")}">${icono("der")}</button></div><button type="button" class="btn p" data-a="presu">${icono("mas")}${t("Nuevo")}</button></div></div>
  ${lista.length ? bloque("mes", t("Mensuales")) + bloque("anio", t("Anuales ({a})", { a: m.slice(0, 4) })) : `<section class="tarjeta">${vacio("presupuestos", t("Sin presupuestos"), t("Pon un límite al gasto total o a una categoría y te avisaremos."), `<button type="button" class="btn p" data-a="presu">${t("Crear presupuesto")}</button>`)}</section>`}`;
}
let editando = null;
acciones.presu = b => {
  const p = presupuestos().find(x => x.id === b.dataset.id);
  editando = p?.id || null;
  dialogo(t(p ? "Editar presupuesto" : "Nuevo presupuesto"), "f-presu",
    selector("cat", t("Categoría"), { total: t("Presupuesto general"), ...traducidas(CAT_GASTO) }, p ? p.id.split("_")[2] : "total") +
    selector("periodo", t("Periodo"), traducidas({ mes: "Mensual", anio: "Anual" }), p?.periodo || "mes") +
    campo("cant", t("Límite"), { valor: aTexto(p?.cent), extra: 'inputmode="decimal" placeholder="0,00"' }) +
    (p ? `<button type="button" class="enlace mal" data-a="presu-borrar">${t("Eliminar presupuesto")}</button>` : ""), t("Guardar"));
};
formularios["f-presu"] = form => {
  const d = Object.fromEntries(new FormData(form)), cent = aCent(d.cant), id = `p_${d.periodo}_${d.cat}`;
  if (!cent) return fallo(t("Escribe una cantidad mayor que 0, por ejemplo 12,50."));
  cerrar();
  if (editando && editando !== id) borrar(editando);
  guardar({ id, periodo: d.periodo, cent });
  toast(t("Presupuesto guardado"));
};
acciones["presu-borrar"] = () => { const id = editando; confirmar(t("Eliminar presupuesto"), t("Tus movimientos no se borran."), t("Eliminar"), () => { borrar(id); toast(t("Eliminado")); }); };

/* Objetivos */
export function vistaObjetivos() {
  const lista = objetivos().map(o => ({ o, e: estadoObjetivo(o) })).sort((a, b) => a.e.hecho - b.e.hecho || (a.o.limite || "9").localeCompare(b.o.limite || "9"));
  const total = lista.filter(x => !x.e.hecho).reduce((s, x) => s + x.e.ahorrado, 0);
  const tarjeta = ({ o, e }) => `<article class="tarjeta objetivo c6 ${e.hecho ? "hecho" : ""}"><div class="titulo"><h3><i class="chapa" style="--c:#2fbf71">${icono(e.hecho ? "ok" : "objetivos")}</i>${esc(o.nombre)}</h3><button type="button" class="mini-btn" data-a="objetivo" data-id="${o.id}" aria-label="${t("Editar")}">${icono("editar")}</button></div>
  <div class="cifras"><div><small>${t("Ahorrado")}</small><b class="cifra">${dinero(e.ahorrado)}</b></div><div><small>${t("Objetivo")}</small><b class="cifra">${dinero(o.cent)}</b></div><div><small>${t("Completado")}</small><b>${Math.floor(e.pct)} %</b></div></div>
  ${progreso(e.pct, 0, o.nombre)}
  <p class="suave ${e.vencido && !e.hecho ? "mal" : ""}">${e.hecho ? t("Objetivo completado") : o.limite ? (e.vencido ? t("Fecha límite pasada: {f}", { f: fechaTexto(o.limite, { day: "numeric", month: "short", year: "numeric" }) }) : t("Necesitas {c} al mes hasta el {f}", { c: `<span class="cifra">${dinero(e.alMes)}</span>`, f: fechaTexto(o.limite, { day: "numeric", month: "short", year: "numeric" }) })) : t("Sin fecha límite")}</p>
  <div class="acciones">${e.hecho ? `<button type="button" class="btn" data-a="objetivo-hecho" data-id="${o.id}">${t("Reabrir")}</button>` : `<button type="button" class="btn p" data-a="aportar" data-id="${o.id}">${icono("mas")}${t("Aportar")}</button><button type="button" class="btn" data-a="objetivo-hecho" data-id="${o.id}">${icono("ok")}${t("Completado")}</button>`}</div>
  ${(o.aport || []).length ? `<details><summary>${t("Aportaciones ({n})", { n: o.aport.length })}</summary><ul class="aportaciones">${o.aport.map((a, i) => ({ a, i })).reverse().map(({ a, i }) => `<li><span>${fechaTexto(a.f, { day: "numeric", month: "short", year: "numeric" })}</span><b class="cifra">${a.cent < 0 ? "−" : "+"}${dinero(Math.abs(a.cent))}</b><button type="button" class="mini-btn" data-a="aporte-borrar" data-id="${o.id}" data-i="${i}" aria-label="${t("Eliminar")}">${icono("basura")}</button></li>`).join("")}</ul></details>` : ""}</article>`;
  return `<div class="cabecera"><div><h1>${t("Objetivos de ahorro")}</h1><p class="suave">${lista.length ? t("Llevas {c} apartados en objetivos activos", { c: `<span class="cifra">${dinero(total)}</span>` }) : t("Ponle nombre y fecha a lo que quieres conseguir")}</p></div><button type="button" class="btn p" data-a="objetivo">${icono("mas")}${t("Nuevo objetivo")}</button></div>
  ${lista.length ? `<div class="rejilla">${lista.map(tarjeta).join("")}</div>` : `<section class="tarjeta">${vacio("objetivos", t("Sin objetivos todavía"), t("Un viaje, un colchón de emergencia, un coche…"), `<button type="button" class="btn p" data-a="objetivo">${t("Crear objetivo")}</button>`)}</section>`}`;
}
const buscar = id => objetivos().find(o => o.id === id);
acciones.objetivo = b => {
  const o = buscar(b.dataset.id);
  editando = o?.id || null;
  dialogo(t(o ? "Editar objetivo" : "Nuevo objetivo"), "f-objetivo",
    campo("nombre", t("Nombre"), { valor: o?.nombre || "", extra: 'maxlength="40"' }) +
    campo("cant", t("Cantidad objetivo"), { valor: aTexto(o?.cent), extra: 'inputmode="decimal" placeholder="0,00"' }) +
    campo("limite", t("Fecha límite (opcional)"), { tipo: "date", valor: o?.limite || "" }) +
    (o ? `<button type="button" class="enlace mal" data-a="objetivo-borrar">${t("Eliminar objetivo")}</button>` : ""), t("Guardar"));
};
formularios["f-objetivo"] = form => {
  const d = Object.fromEntries(new FormData(form)), cent = aCent(d.cant), n = d.nombre.trim();
  if (!n) return fallo(t("Ponle un nombre."));
  if (!cent) return fallo(t("Escribe una cantidad mayor que 0, por ejemplo 12,50."));
  const o = buscar(editando) || { id: nuevoId("o"), aport: [], hecho: false };
  if (d.limite && d.limite !== o.limite && d.limite < hoy()) return fallo(t("La fecha límite no puede estar en el pasado."));
  cerrar();
  guardar({ ...o, nombre: n, cent, limite: d.limite });
  toast(t("Objetivo guardado"));
};
acciones["objetivo-borrar"] = () => { const id = editando; confirmar(t("Eliminar objetivo"), t("Se borrarán también sus aportaciones."), t("Eliminar"), () => { borrar(id); toast(t("Eliminado")); }); };
acciones["objetivo-hecho"] = b => { const o = buscar(b.dataset.id); guardar({ ...o, hecho: !o.hecho }); toast(t(o.hecho ? "Objetivo reabierto" : "¡Objetivo completado!")); };
acciones.aportar = b => {
  editando = b.dataset.id;
  dialogo(t("Registrar aportación"), "f-aporte", campo("cant", t("Cantidad"), { extra: 'inputmode="decimal" placeholder="0,00"' }) + campo("fecha", t("Fecha"), { tipo: "date", valor: hoy() }) + `<label class="check"><input type="checkbox" name="retirar">${t("Es una retirada")}</label>`, t("Guardar"), { nota: t("Aparta dinero para este objetivo. No cuenta como gasto.") });
};
formularios["f-aporte"] = form => {
  const d = Object.fromEntries(new FormData(form)), cent = aCent(d.cant), o = buscar(editando);
  if (!cent) return fallo(t("Escribe una cantidad mayor que 0, por ejemplo 12,50."));
  if (!d.fecha) return fallo(t("Elige una fecha."));
  if (d.retirar && cent > estadoObjetivo(o).ahorrado) return fallo(t("No puedes retirar más de lo ahorrado."));
  if ((o.aport || []).length >= 300) return fallo(t("Este objetivo ya tiene el máximo de aportaciones."));
  cerrar();
  guardar({ ...o, aport: [...(o.aport || []), { f: d.fecha, cent: d.retirar ? -cent : cent }] });
  toast(t("Aportación registrada"));
};
acciones["aporte-borrar"] = b => { const { id, i } = b.dataset; confirmar(t("Eliminar aportación"), t("Esta acción no se puede deshacer."), t("Eliminar"), () => { const o = buscar(id); guardar({ ...o, aport: o.aport.filter((_, n) => n !== +i) }); toast(t("Eliminado")); }); };
