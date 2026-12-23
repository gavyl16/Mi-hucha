// Panel principal.
import { esc, S, ajustes, movimientos, presupuestos, objetivos, ocurrencias, totales, rango, mover, etiquetaPeriodo, PERIODOS, hoy, sumaDias, sumaMes, mesTexto, fechaTexto, balanceA, delMes, numero, usoPresupuesto, estadoObjetivo, avisos, salud, dinero, CAT_GASTO, COLORES, primerMes } from "./core.js";
import { t } from "./i18n.js";
import { icono, progreso, vacio, acciones } from "./ui.js";
import { donut, barras, linea } from "./graficos.js";
import { filaMovimiento } from "./movimientos.js";

let periodo = { tipo: "mes", ancla: null };
const actual = () => ({ tipo: periodo.tipo, ancla: periodo.ancla || hoy() });
acciones.periodo = b => { periodo = { tipo: b.dataset.p, ancla: periodo.ancla }; S.pintar(); };
acciones["periodo-mover"] = b => { periodo = mover(actual(), +b.dataset.n); S.pintar(); };
acciones["periodo-hoy"] = () => { periodo = { tipo: periodo.tipo, ancla: null }; S.pintar(); };

export const meses = (n, fin = hoy().slice(0, 7)) => Array.from({ length: n }, (_, i) => sumaMes(fin, i - n + 1));
export function patrimonio(n) {
  return meses(n).filter(m => m >= primerMes()).map(m => ({ etiqueta: mesTexto(m, { month: "short" }), titulo: mesTexto(m), v: balanceA(m === hoy().slice(0, 7) ? hoy() : sumaDias(sumaMes(m, 1) + "-01", -1)) }));
}
export const porCategoria = r => Object.entries(r.cat).map(([k, v]) => ({ n: t(CAT_GASTO[k]), v, c: COLORES[k] }));

function cambio(ahora, antes, bueno) {
  if (!antes) return `<small class="delta">${t("sin datos anteriores")}</small>`;
  const p = (ahora - antes) / Math.abs(antes) * 100, sube = p >= 0;
  return `<small class="delta ${sube === bueno ? "bien" : "mal"}">${sube ? "▲" : "▼"} ${numero(Math.abs(p))} % ${t("vs. anterior")}</small>`;
}
function kpi(titulo, valor, pie, clase = "") {
  return `<article class="tarjeta kpi ${clase}"><span>${titulo}</span><strong class="cifra">${valor}</strong>${pie}</article>`;
}

export function vistaInicio() {
  const a = ajustes(), p = actual(), [desde, hasta] = rango(p), [d2, h2] = rango(mover(p, -1));
  const lista = ocurrencias(desde, hasta), r = totales(lista), antes = totales(ocurrencias(d2, h2));
  const nombre = a.nombre || (S.sesion?.email || "").split("@")[0];
  const cab = `<div class="cabecera"><div><h1>${t("Hola, {n}", { n: esc(nombre) })}</h1><p class="suave">${t("Este es el estado de tus finanzas")}</p></div>
  <div class="periodo"><div class="segmentos" role="group" aria-label="${t("Periodo")}">${Object.entries(PERIODOS).map(([k, v]) => `<button type="button" data-a="periodo" data-p="${k}" aria-pressed="${p.tipo === k}">${t(v)}</button>`).join("")}</div>
  <div class="paso"><button type="button" data-a="periodo-mover" data-n="-1" aria-label="${t("Anterior")}">${icono("izq")}</button><button type="button" class="fecha" data-a="periodo-hoy">${etiquetaPeriodo(p)}</button><button type="button" data-a="periodo-mover" data-n="1" aria-label="${t("Siguiente")}">${icono("der")}</button></div></div></div>`;
  if (!movimientos().length) {
    return cab + `<section class="tarjeta">${vacio("nomina", t("Planta tu primer brote"), t("Apunta un ingreso o un gasto y este panel se llenará solo."), `<div class="acciones centro"><button type="button" class="btn p" data-a="nuevo" data-k="i">${icono("mas")}${t("Añadir ingreso")}</button><button type="button" class="btn" data-a="nuevo" data-k="g">${icono("mas")}${t("Añadir gasto")}</button><button type="button" class="btn" data-a="demo">${t("Ver un ejemplo")}</button></div>`)}</section>`;
  }
  const corte = hasta < hoy() ? hasta : hoy();
  const balance = balanceA(corte);
  const kpis = `<div class="rejilla">${kpi(t("Balance total"), dinero(balance), `<small class="delta">${t("a {f}", { f: fechaTexto(corte) })}</small>`, "c3 principal")}${kpi(t("Ingresos"), dinero(r.i), cambio(r.i, antes.i, true), "c3")}${kpi(t("Gastos"), dinero(r.g), cambio(r.g, antes.g, false), "c3")}${kpi(t("Ahorro neto"), dinero(r.ahorro), cambio(r.ahorro, antes.ahorro, true), "c3")}</div>`;

  const av = avisos(), s = salud();
  const alertas = `<section class="tarjeta c6"><h2>${t("Alertas financieras")}</h2>${av.length ? `<ul class="alertas">${av.slice(0, 5).map(x => `<li class="${x.grave ? "grave" : ""}">${icono("alerta")}<span>${esc(x.texto)}</span></li>`).join("")}</ul>` : `<p class="todo-bien">${icono("ok")}${t("Todo en orden: no hay alertas.")}</p>`}</section>`;
  const nota = `<section class="tarjeta c6"><h2>${t("Salud financiera")}</h2>${s ? `<div class="salud"><div class="anillo" style="--p:${s.nota}"><b>${s.nota}</b><small>${t(s.texto)}</small></div><ul>${s.partes.map(x => `<li><span>${t(x.n)}</span><b>${x.v}</b>${progreso(x.p * 100, x.p >= 0.75 ? 0 : x.p >= 0.4 ? 1 : 3, t(x.n))}</li>`).join("")}</ul></div><p class="suave mini">${t("Cálculo orientativo con los últimos 3 meses.")}</p>` : `<p class="suave">${t("Hace falta al menos un ingreso y un gasto de los últimos 3 meses.")}</p>`}</section>`;

  const serie = meses(6, hasta.slice(0, 7)).map(m => ({ ...delMes(m), etiqueta: mesTexto(m, { month: "short" }), titulo: mesTexto(m) }));
  const pat = patrimonio(12);
  const graf = `<section class="tarjeta c8"><h2>${t("Ingresos y gastos")}</h2>${barras(serie)}</section>
  <section class="tarjeta c4"><h2>${t("Gastos por categoría")}</h2>${donut(porCategoria(r), r.g, t("Gastado")) || `<p class="suave">${t("No hay gastos en este periodo.")}</p>`}</section>
  <section class="tarjeta c12"><h2>${t("Evolución del patrimonio")}</h2>${pat.length ? linea(pat, t("Evolución del patrimonio")) : `<p class="suave">${t("Todavía no hay historial.")}</p>`}</section>`;

  const objs = objetivos().filter(o => !o.hecho).slice(0, 3), presu = presupuestos().map(x => usoPresupuesto(x, hoy().slice(0, 7))).sort((x, y) => y.pct - x.pct).slice(0, 3);
  const planes = `<section class="tarjeta c6"><div class="titulo"><h2>${t("Objetivos de ahorro")}</h2><button type="button" class="enlace" data-a="ir" data-v="objetivos">${t("Ver todo")}</button></div>${objs.length ? objs.map(o => { const e = estadoObjetivo(o); return `<div class="medidor"><div class="cab"><span>${esc(o.nombre)}</span><b class="cifra">${dinero(e.ahorrado)} / ${dinero(o.cent)}</b></div>${progreso(e.pct, 0, o.nombre)}</div>`; }).join("") : `<p class="suave">${t("Aún no tienes objetivos.")}</p>`}${a.meta ? `<div class="medidor"><div class="cab"><span>${t("Meta de ahorro mensual")}</span><b class="cifra">${dinero(delMes(hoy().slice(0, 7)).ahorro)} / ${dinero(a.meta)}</b></div>${progreso(Math.max(0, delMes(hoy().slice(0, 7)).ahorro / a.meta * 100), 0, t("Meta de ahorro mensual"))}</div>` : ""}</section>
  <section class="tarjeta c6"><div class="titulo"><h2>${t("Presupuestos")}</h2><button type="button" class="enlace" data-a="ir" data-v="presupuestos">${t("Ver todo")}</button></div>${presu.length ? presu.map(u => { const n = u.cat === "total" ? t("Presupuesto general") : t(CAT_GASTO[u.cat] || "Otros"); return `<div class="medidor"><div class="cab"><span>${n}</span><b class="cifra">${dinero(u.gastado)} / ${dinero(u.gastado + u.resto)}</b></div>${progreso(u.pct, u.nivel, n)}</div>`; }).join("") : `<p class="suave">${t("Aún no tienes presupuestos.")}</p>`}</section>`;
  const ultimos = `<section class="tarjeta c12"><div class="titulo"><h2>${t("Últimos movimientos")}</h2><button type="button" class="enlace" data-a="ir" data-v="movimientos">${t("Ver todo")}</button></div>${lista.length ? `<ul class="lista">${lista.slice(0, 6).map(filaMovimiento).join("")}</ul>` : `<p class="suave">${t("No hay movimientos en este periodo.")}</p>`}</section>`;
  return cab + kpis + `<div class="rejilla">${alertas}${nota}${graf}${planes}${ultimos}</div>`;
}
