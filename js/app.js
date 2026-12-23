// Arranque, navegación y eventos.
import { $, S, ganchos, ajustes, sincronizar, leerSesion, hoy, sumaMes, nuevoId } from "./core.js";
import { t, ponerIdioma, idioma } from "./i18n.js";
import { LOGO, icono, abrir, cerrar, tip, toast, acciones, formularios, cambios, entradas } from "./ui.js";
import { arrancarSesion, bloquear } from "./auth.js";
import { vistaInicio } from "./inicio.js";
import { vistaMovimientos, formulario } from "./movimientos.js";
import { vistaPresupuestos, vistaObjetivos } from "./planes.js";
import { vistaAnalitica } from "./analitica.js";
import { vistaPerfil, ponerFondo, avatar } from "./perfil.js";

const VISTAS = { inicio: ["Inicio", vistaInicio], movimientos: ["Movimientos", vistaMovimientos], presupuestos: ["Presupuestos", vistaPresupuestos], objetivos: ["Objetivos", vistaObjetivos], analitica: ["Analítica", vistaAnalitica], perfil: ["Perfil", vistaPerfil] };
let vista = "inicio", ultimoHtml = "";

const enlaceNav = (k, texto = VISTAS[k][0]) => `<button type="button" data-a="ir" data-v="${k}" ${vista === k || (k === "presupuestos" && vista === "objetivos" && innerWidth < 1024) ? 'aria-current="page"' : ""}>${icono(k)}<span>${t(texto)}</span></button>`;
function esqueleto() {
  return `<div class="cabecera"><div class="hueso ancho"></div></div><div class="rejilla">${'<div class="tarjeta c3 hueso alto"></div>'.repeat(4)}<div class="tarjeta c8 hueso enorme"></div><div class="tarjeta c4 hueso enorme"></div></div>`;
}
function pintar(deFondo) {
  if (!S.almacenOk) return;
  const a = ajustes();
  ponerIdioma(a.idioma);
  if (a.fondo) ponerFondo(a.fondo);
  document.body.classList.toggle("ocultar", !!a.ocultar);
  /* no repintar bajo los dedos del usuario cuando llega una sincronización */
  if (deFondo && document.activeElement?.closest?.("#vista") && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  $("#lateral").innerHTML = `<div class="marca-app">${LOGO}<b>Brote</b></div><nav aria-label="${t("Secciones")}">${Object.keys(VISTAS).map(k => enlaceNav(k)).join("")}</nav><button type="button" class="btn p" data-a="nuevo" data-k="g">${icono("mas")}${t("Nuevo gasto")}</button>`;
  $("#superior").innerHTML = `<div class="marca-app">${LOGO}<div><b>Brote</b></div></div><span id="estado" role="status">${S.estado || ""}</span><button type="button" class="quien" data-a="ir" data-v="perfil" aria-label="${t("Perfil")}">${avatar()}</button>`;
  $("#inferior").innerHTML = enlaceNav("inicio") + enlaceNav("movimientos") + `<button type="button" class="anadir" data-a="anadir" aria-label="${t("Añadir")}">${icono("mas")}</button>` + enlaceNav("presupuestos", "Planes") + enlaceNav("analitica");
  const demo = S.demo ? `<div class="demo" role="status"><span>${t("Datos de ejemplo: no son tuyos y no se guardan.")}</span><button type="button" class="btn" data-a="demo-off">${t("Salir del ejemplo")}</button></div>` : "";
  const pestañas = vista === "presupuestos" || vista === "objetivos" ? `<div class="segmentos solo-movil">${["presupuestos", "objetivos"].map(k => `<button type="button" data-a="ir" data-v="${k}" aria-pressed="${vista === k}">${t(VISTAS[k][0])}</button>`).join("")}</div>` : "";
  const html = demo + (S.cargando ? esqueleto() : pestañas + VISTAS[vista][1]());
  const main = $("#vista");
  if (html === ultimoHtml && main.innerHTML) return;
  const abiertos = [...main.querySelectorAll("details")].map(d => d.open);
  main.classList.toggle("entra", main.dataset.vista !== vista);
  main.dataset.vista = vista;
  main.innerHTML = ultimoHtml = html;
  main.querySelectorAll("details").forEach((d, i) => (d.open = !!abiertos[i]));
  document.title = `${t(VISTAS[vista][0])} · Brote`;
}
ganchos.pintar = pintar;
/* al entrar no debe quedar nada de la sesión anterior */
ganchos.entrar = () => { vista = "inicio"; ultimoHtml = ""; $("#vista").innerHTML = ""; delete $("#vista").dataset.vista; };
S.pintar = () => pintar(false);

acciones.ir = b => { vista = b.dataset.v; pintar(); scrollTo(0, 0); };
acciones.anadir = () => abrir(`<h2>${t("¿Qué quieres apuntar?")}</h2><div class="elegir"><button type="button" class="btn p" data-a="nuevo" data-k="g">${icono("compras")}${t("Gasto")}</button><button type="button" class="btn" data-a="nuevo" data-k="i">${icono("nomina")}${t("Ingreso")}</button></div><button type="button" class="btn" data-a="cerrar">${t("Cancelar")}</button>`);

/* Ejemplo: vive solo en memoria */
acciones.demo = () => {
  const m = hoy().slice(0, 7), desde = sumaMes(m, -5), d = {};
  const poner = (data, p = "m") => (d[nuevoId(p)] = { data, borrado: false });
  const fijo = (k, concepto, cent) => poner({ k, concepto, cent, tipo: "fijo", rep: true, desde, hasta: "", dia: 1, exc: {} });
  fijo("i", "Nómina", 165000); fijo("g", "Alquiler", 55000); fijo("g", "Luz e internet", 9500);
  for (let n = 0; n < 6; n++) {
    const mm = sumaMes(m, n - 5);
    [["Supermercado", [230, 210, 260, 225, 240, 275][n], "variable"], ["Gasolina", [70, 80, 65, 90, 75, 85][n], "variable"], ["Cenas y salidas", [140, 190, 110, 230, 160, 180][n], "ocio"]].forEach(([concepto, eu, tipo], j) => poner({ k: "g", concepto, cent: eu * 100, tipo, rep: false, fecha: `${mm}-0${3 + j}` }));
  }
  d.p_mes_total = { data: { periodo: "mes", cent: 140000 } };
  d.p_mes_ocio = { data: { periodo: "mes", cent: 20000 } };
  d.o_ejemplo = { data: { nombre: "Viaje a Japón", cent: 250000, limite: sumaMes(m, 10) + "-01", aport: [{ f: m + "-02", cent: 60000 }] } };
  d.ajustes = { data: { ...ajustes(), nombre: ajustes().nombre } };
  S.demo = d; pintar(); scrollTo(0, 0);
};
acciones["demo-off"] = () => { S.demo = null; pintar(); };

document.addEventListener("click", e => {
  if (e.target.id === "capa") return cerrar();
  const b = e.target.closest("[data-a]");
  if (b) acciones[b.dataset.a]?.(b, e);
  tip(e);
});
document.addEventListener("submit", e => { e.preventDefault(); formularios[e.target.id]?.(e.target); });
document.addEventListener("change", e => {
  const h = e.target.closest("[data-cambio]");
  if (h) cambios[h.dataset.cambio]?.(e.target);
});
document.addEventListener("input", e => (entradas[e.target.dataset.entrada || e.target.name])?.(e.target));
document.addEventListener("pointermove", tip);
document.addEventListener("focusin", e => { const r = e.target.getBoundingClientRect?.(); if (e.target.dataset?.tip) tip({ target: e.target, clientX: r.x + r.width / 2, clientY: r.y }); });
document.addEventListener("scroll", () => ($("#tip").hidden = true), { passive: true });
document.addEventListener("keydown", e => {
  if (e.key === "Escape") cerrar();
  if (e.key === "Tab" && !$("#capa").hidden) {
    const f = [...$("#capa").querySelectorAll("button,input,select,textarea,summary")].filter(x => !x.disabled && x.offsetParent);
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});

let oculta = 0;
addEventListener("online", sincronizar);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { oculta = Date.now(); return; }
  if (oculta && Date.now() - oculta > 60000 && S.sesion) bloquear();
  sincronizar();
});
setInterval(() => { if (!document.hidden) sincronizar(); }, 20000);

ponerFondo(localStorage.getItem("hucha-fondo"));
ponerIdioma((navigator.language || "es").startsWith("en") && !leerSesion() ? "en" : "es");
arrancarSesion(leerSesion());
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

/* las apps de Android ya instaladas usan esta función con el botón Atrás */
window.cerrar = cerrar;
