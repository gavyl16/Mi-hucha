// Piezas de interfaz comunes: iconos, avisos, ventanas, registro de acciones.
import { $, esc } from "./core.js";
import { t } from "./i18n.js";

export const acciones = {}, formularios = {}, cambios = {}, entradas = {};

const RUTAS = {
  inicio: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  movimientos: "M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4",
  presupuestos: "M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11M16 13h1",
  objetivos: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  analitica: "M5 20v-7M12 20V4M19 20v-11",
  perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  mas: "M12 5v14M5 12h14", izq: "M15 5l-7 7 7 7", der: "M9 5l7 7-7 7",
  ojo: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  alerta: "M12 3l10 18H2zM12 10v5M12 18h.01", ok: "M4 12l5 5L20 6",
  vivienda: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6", suministros: "M13 2L4 14h7l-1 8 9-12h-7z",
  alimentacion: "M3 4h2l2.5 11h11L21 8H6M9 20h.01M17 20h.01", transporte: "M5 17h14v-5l-2-6H7l-2 6zM5 12h14M7 20v-3M17 20v-3",
  salud: "M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z", ocio: "M4 4h16l-8 9zM12 13v7M8 20h8",
  compras: "M5 8h14l-1 13H6zM9 10V6a3 3 0 0 1 6 0v4", suscripciones: "M3 5h18v12H3zM8 21h8M10 9l5 3-5 3z",
  educacion: "M2 9l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5", otros: "M5 12h.01M12 12h.01M19 12h.01",
  nomina: "M3 8h18v12H3zM8 8V5h8v3M3 13h18", extraordinario: "M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.6-3.2-5.6 3.2 1.3-6.2L3 9.500l6.3-.7z",
  inversion: "M3 17l6-6 4 4 8-9M15 6h6v6", regalo: "M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-6 0-5-7 0 0 5-7 6 0 0 0",
  clip: "M20 11l-8.500 8.500a5 5 0 0 1-7-7L13 4a3.500 3.500 0 0 1 5 5l-8.500 8.500a2 2 0 0 1-3-3L14 7",
  candado: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4", salir: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
  descargar: "M12 4v11M7 11l5 5 5-5M4 20h16", subir: "M12 16V5M7 9l5-5 5 5M4 20h16", recargar: "M20 11a8 8 0 1 0-2 6M20 4v7h-7",
  basura: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14", editar: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", llave: "M15 9a5 5 0 1 0-4.500 5L4 20h4v-3h3l2.500-2.500A5 5 0 0 0 15 9zM16 8h.01",
  campana: "M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4"
};
export const icono = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${RUTAS[n] || RUTAS.otros}"/></svg>`;
export const LOGO = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="url(#lf)"/><ellipse cx="32" cy="50" rx="18" ry="6.5" fill="#0c6b3f"/><ellipse cx="32" cy="46" rx="18" ry="6.5" fill="url(#lm)"/><ellipse cx="32" cy="46" rx="11" ry="3.4" fill="none" stroke="#0c6b3f" stroke-width="1.4"/><path d="M32 46V27" stroke="#3ef08f" stroke-width="3.6" stroke-linecap="round"/><path d="M31 31C20 33 14 26 14 17c10-1 18 4 17 14z" fill="url(#lm)"/><path d="M33 26c0-10 7-16 18-15 0 10-7 17-18 15z" fill="#3ef08f"/></svg>`;

export function toast(texto, mal) {
  const e = $("#toast");
  e.textContent = texto; e.className = mal ? "mal" : ""; e.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (e.hidden = true), 3800);
}

let volverA = null;
export function abrir(html) {
  volverA = document.activeElement;
  const c = $("#capa");
  c.innerHTML = `<div class="ventana" role="dialog" aria-modal="true">${html}</div>`;
  c.hidden = false;
  document.body.classList.add("con-capa");
  c.querySelector("input:not([type=hidden]):not([type=file]),select,button")?.focus({ preventScroll: true });
}
export function cerrar() {
  const c = $("#capa");
  if (c.hidden) return;
  c.hidden = true; c.innerHTML = "";
  document.body.classList.remove("con-capa");
  volverA?.focus?.({ preventScroll: true });
}

export const campo = (nombre, etiqueta, { tipo = "text", valor = "", extra = "" } = {}) =>
  `<label class="campo">${etiqueta}<input name="${nombre}" type="${tipo}" value="${esc(valor)}" ${extra}></label>`;
export const selector = (nombre, etiqueta, opciones, actual) =>
  `<label class="campo">${etiqueta}<select name="${nombre}">${Object.entries(opciones).map(([k, v]) => `<option value="${esc(k)}"${k === actual ? " selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
export const traducidas = lista => Object.fromEntries(Object.entries(lista).map(([k, v]) => [k, t(v)]));
export const dialogo = (titulo, id, cuerpo, boton, { peligro, nota } = {}) =>
  abrir(`<form id="${id}" novalidate autocomplete="off"><h2>${titulo}</h2>${nota ? `<p class="suave">${nota}</p>` : ""}${cuerpo}<p class="error" id="err" role="alert" hidden></p>
  <div class="acciones"><button class="btn ${peligro ? "peligro" : "p"} crece" type="submit">${boton}</button><button class="btn" type="button" data-a="cerrar">${t("Cancelar")}</button></div></form>`);
export function fallo(texto, id = "#err") {
  const e = $(id);
  if (e) { e.textContent = texto; e.hidden = false; }
}
/* Toda eliminación pide confirmación */
let pendiente = null;
export function confirmar(titulo, texto, boton, hacer) {
  pendiente = hacer;
  dialogo(titulo, "f-confirmar", "", boton, { peligro: true, nota: texto });
}
formularios["f-confirmar"] = () => { const f = pendiente; pendiente = null; cerrar(); f?.(); };
acciones.cerrar = () => cerrar();

export const vacio = (ic, titulo, texto, boton = "") => `<div class="vacio">${icono(ic)}<h3>${titulo}</h3><p>${texto}</p>${boton}</div>`;
export const progreso = (pct, nivel, etiqueta) => `<div class="pista n${nivel}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(etiqueta)}"><i style="width:${Math.min(100, pct)}%"></i></div>`;

/* Aviso flotante de los gráficos */
export function tip(e) {
  const el = e.target.closest?.("[data-tip]"), c = $("#tip");
  if (!el) { c.hidden = true; return; }
  c.textContent = el.dataset.tip;
  c.hidden = false;
  c.style.left = Math.max(8, Math.min(e.clientX + 12, innerWidth - c.offsetWidth - 8)) + "px";
  c.style.top = Math.max(8, e.clientY - c.offsetHeight - 12) + "px";
}
