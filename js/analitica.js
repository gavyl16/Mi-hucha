// Estadísticas.
import { S, hoy, mesTexto, delMes, numero, ocurrencias, totales, dinero, primerMes, sumaMes, movimientos, balanceA, ultimoDia, COLORES, CAT_GASTO } from "./core.js";
import { t } from "./i18n.js";
import { icono, vacio, selector, acciones, cambios } from "./ui.js";
import { donut, barras, linea } from "./graficos.js";
import { porCategoria, patrimonio } from "./inicio.js";

let anio = null, a = null, b = null;
acciones.anio = x => { anio = String(+(anio || hoy().slice(0, 4)) + +x.dataset.n); S.pintar(); };
cambios.comparar = e => { if (e.name === "a") a = e.value; else b = e.value; S.pintar(); };

export function vistaAnalitica() {
  const y = anio || hoy().slice(0, 4), m0 = hoy().slice(0, 7);
  const cab = `<div class="cabecera"><div><h1>${t("Analítica")}</h1><p class="suave">${t("Toca o pasa el cursor por los gráficos para ver el detalle")}</p></div><div class="paso"><button type="button" data-a="anio" data-n="-1" aria-label="${t("Anterior")}">${icono("izq")}</button><span class="fecha">${y}</span><button type="button" data-a="anio" data-n="1" aria-label="${t("Siguiente")}">${icono("der")}</button></div></div>`;
  if (!movimientos().length) return cab + `<section class="tarjeta">${vacio("analitica", t("Aún no hay datos"), t("Las estadísticas aparecen al registrar movimientos."))}</section>`;
  const todos = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, "0")}`);
  const datos = todos.map(m => ({ m, ...delMes(m) }));
  const anual = totales(ocurrencias(y + "-01-01", y + "-12-31"));
  const grupos = datos.map(x => ({ ...x, etiqueta: mesTexto(x.m, { month: "narrow" }), titulo: mesTexto(x.m) }));
  let s = 0;
  const ahorro = datos.filter(x => x.m >= primerMes() && x.m <= m0).map(x => ({ etiqueta: mesTexto(x.m, { month: "short" }), titulo: mesTexto(x.m), v: (s += x.ahorro) }));

  /* comparación y tendencia */
  const opciones = Object.fromEntries(Array.from({ length: 24 }, (_, i) => sumaMes(m0, -i)).map(m => [m, mesTexto(m)]));
  const ma = a || m0, mb = b || sumaMes(m0, -1), ra = delMes(ma), rb = delMes(mb);
  const dif = (x, z, bueno) => { if (!z) return "—"; const p = (x - z) / Math.abs(z) * 100; return `<span class="${(p >= 0) === bueno ? "bien" : "mal"}">${p >= 0 ? "+" : ""}${numero(p)} %</span>`; };
  const filaC = (n, x, z, bueno) => `<tr><th scope="row">${n}</th><td class="cifra">${dinero(x)}</td><td class="cifra">${dinero(z)}</td><td>${dif(x, z, bueno)}</td></tr>`;
  const comparar = `<div class="comparar" data-cambio="comparar">${selector("a", t("Mes"), opciones, ma)}${selector("b", t("Comparar con"), opciones, mb)}</div>
  <div class="tabla"><table><thead><tr><th></th><th>${mesTexto(ma, { month: "short", year: "2-digit" })}</th><th>${mesTexto(mb, { month: "short", year: "2-digit" })}</th><th>${t("Cambio")}</th></tr></thead><tbody>${filaC(t("Ingresos"), ra.i, rb.i, true)}${filaC(t("Gastos"), ra.g, rb.g, false)}${filaC(t("Ahorro"), ra.ahorro, rb.ahorro, true)}</tbody></table></div>`;
  const media = desde => { const l = [0, 1, 2].map(i => sumaMes(m0, desde - i)).filter(m => m >= primerMes()).map(delMes); return l.length ? { i: l.reduce((z, x) => z + x.i, 0) / l.length, g: l.reduce((z, x) => z + x.g, 0) / l.length, n: l.length } : null; };
  const rec = media(-1), ant = media(-4);
  const tendencia = rec && ant ? `<ul class="tendencias">${[["Ingreso medio", rec.i, ant.i, true], ["Gasto medio", rec.g, ant.g, false], ["Ahorro medio", rec.i - rec.g, ant.i - ant.g, true]].map(([n, x, z, bueno]) => `<li><span>${t(n)}</span><b class="cifra">${dinero(Math.round(x))}</b>${dif(x, z, bueno)}</li>`).join("")}</ul><p class="suave mini">${t("Últimos 3 meses completos frente a los 3 anteriores.")}</p>` : `<p class="suave">${t("Hacen falta al menos 4 meses completos de historial.")}</p>`;

  const top = Object.entries(anual.cat).sort((x, z) => z[1] - x[1]).slice(0, 5);
  const ranking = top.length ? `<ol class="ranking">${top.map(([k, v]) => `<li><i class="chapa" style="--c:${COLORES[k]}">${icono(k)}</i><span>${t(CAT_GASTO[k])}<span class="pista"><i style="width:${v / top[0][1] * 100}%;background:${COLORES[k]}"></i></span></span><b class="cifra">${dinero(v)}</b></li>`).join("")}</ol>` : `<p class="suave">${t("No hay gastos en este periodo.")}</p>`;
  const conDatos = datos.filter(x => x.n);
  const tabla = `<div class="tabla"><table><thead><tr><th>${t("Mes")}</th><th>${t("Ingresos")}</th><th>${t("Gastos")}</th><th>${t("Ahorro")}</th></tr></thead><tbody>${conDatos.map(x => `<tr><th scope="row">${mesTexto(x.m, { month: "long" })}</th><td class="cifra">${dinero(x.i)}</td><td class="cifra">${dinero(x.g)}</td><td class="cifra ${x.ahorro < 0 ? "mal" : "bien"}">${dinero(x.ahorro)}</td></tr>`).join("")}</tbody><tfoot><tr><th scope="row">${t("Total")}</th><td class="cifra">${dinero(anual.i)}</td><td class="cifra">${dinero(anual.g)}</td><td class="cifra">${dinero(anual.ahorro)}</td></tr></tfoot></table></div>`;
  const pat = patrimonio(12);
  const caja = (titulo, cuerpo, ancho) => `<section class="tarjeta ${ancho}"><h2>${titulo}</h2>${cuerpo}</section>`;
  return cab + `<div class="rejilla">${caja(t("Ingresos y gastos"), barras(grupos), "c12")}
  ${caja(t("Ahorro acumulado del año"), ahorro.length ? linea(ahorro, t("Ahorro acumulado del año")) : `<p class="suave">${t("Todavía no hay historial.")}</p>`, "c8")}
  ${caja(t("Distribución de gastos"), donut(porCategoria(anual), anual.g, y) || `<p class="suave">${t("No hay gastos en este periodo.")}</p>`, "c4")}
  ${caja(t("Comparar meses"), comparar, "c6")}${caja(t("Categorías con mayor gasto"), ranking, "c6")}
  ${caja(t("Tendencias"), tendencia, "c6")}${caja(t("Balance anual"), conDatos.length ? tabla : `<p class="suave">${t("No hay movimientos en este periodo.")}</p>`, "c6")}
  ${pat.length ? caja(t("Evolución del patrimonio"), linea(pat, t("Evolución del patrimonio")), "c12") : ""}</div>`;
}
