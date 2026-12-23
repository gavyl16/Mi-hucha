// Utilidades, estado, modelo de datos y sincronización.
import { t, ponerIdioma, idioma } from "./i18n.js";

export const URL_DB = "https://hmynjafrwsdipwnolize.supabase.co";
export const CLAVE = "sb_publishable_NECjS8AWiDWDgkFSOnBJMg_WiHRkDt2"; // clave pública: la protección la dan las reglas del servidor

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pad = n => String(n).padStart(2, "0");
export const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };
export const escribirLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* almacenamiento lleno o bloqueado */ } };
const azar = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const nuevoId = (p = "m") => p + "_" + azar();

export const S = { sesion: null, cache: { uid: null, filas: {}, pend: {} }, demo: null, almacenOk: false, cargando: false, estado: "" };
export const ganchos = { pintar() {}, caducada() {}, entrar() {} };

/* Categorías */
export const CAT_GASTO = { vivienda: "Vivienda", suministros: "Suministros", alimentacion: "Alimentación", transporte: "Transporte", salud: "Salud", ocio: "Ocio", compras: "Compras", suscripciones: "Suscripciones", educacion: "Educación", otros: "Otros" };
export const CAT_INGRESO = { nomina: "Nómina", extraordinario: "Extraordinario", inversion: "Inversiones", regalo: "Regalos", otros: "Otros" };
export const TIPOS = { fijo: "Fijo", variable: "Variable", ocio: "Ocio" };
export const METODOS = { tarjeta: "Tarjeta", efectivo: "Efectivo", transferencia: "Transferencia", domiciliacion: "Domiciliación", bizum: "Bizum", otro: "Otro" };
export const COLORES = { vivienda: "#3987e5", suministros: "#2bb3c0", alimentacion: "#2fbf71", transporte: "#c98500", salud: "#e0603f", ocio: "#d55181", compras: "#8b6ce0", suscripciones: "#5a6fd8", educacion: "#9aa82b", otros: "#7d8b86", nomina: "#2fbf71", extraordinario: "#c98500", inversion: "#3987e5", regalo: "#d55181" };
const PISTAS = [["vivienda", /alquiler|hipoteca|comunidad|casa/], ["suministros", /\bluz\b|agua|\bgas\b|internet|fibra|m[oó]vil|tel[eé]fono|electric/], ["suscripciones", /suscrip|netflix|spotify|hbo|prime/], ["alimentacion", /super|compra|comida|mercado/], ["transporte", /gasolina|gasoil|coche|transporte|bus|metro|tren|taxi/], ["salud", /farmacia|m[eé]dico|dentista|seguro|gim/], ["ocio", /cena|restaurante|salida|bar\b|cine|viaje|juego|vuelo|hotel/], ["compras", /ropa|zapat|regalo/], ["educacion", /curso|libro|matr[ií]cula|colegio/]];
export function categoria(x) {
  const lista = x.k === "i" ? CAT_INGRESO : CAT_GASTO;
  if (x.cat && Object.hasOwn(lista, x.cat)) return x.cat;
  const c = String(x.concepto || "").toLowerCase();
  if (x.k === "i") return /n[oó]mina|sueldo/.test(c) ? "nomina" : /extra|devol|paga/.test(c) ? "extraordinario" : "otros";
  return (PISTAS.find(([, re]) => re.test(c)) || [x.tipo === "ocio" ? "ocio" : "otros"])[0];
}

/* Filas: lo del servidor más lo que falta por subir */
export function filas() {
  return S.demo || { ...S.cache.filas, ...S.cache.pend };
}
const vivas = prefijo => Object.entries(filas()).filter(([id, f]) => !f.borrado && id.startsWith(prefijo)).map(([id, f]) => ({ ...f.data, id }));
export const movimientos = () => vivas("m_").filter(valido);
export const presupuestos = () => vivas("p_").filter(p => p.cent > 0);
export const objetivos = () => vivas("o_").filter(o => o.cent > 0 && o.nombre);
export function ajustes() {
  const f = filas().ajustes;
  return { meta: 0, limiteOcio: 0, saldo: 0, moneda: "EUR", idioma: "es", zona: "", ...(f && !f.borrado ? f.data : {}) };
}
const esFecha = (v, re) => typeof v === "string" && re.test(v);
export const valido = x => !!x && /^m_[a-z0-9]{1,40}$/.test(x.id) && (x.k === "i" || (x.k === "g" && Object.hasOwn(TIPOS, x.tipo))) && Number.isFinite(x.cent) && (x.rep ? esFecha(x.desde, /^\d{4}-\d{2}$/) : esFecha(x.fecha, /^\d{4}-\d{2}-\d{2}$/));

export function anotar(id, data, borrado = false) {
  const copia = JSON.parse(JSON.stringify(data));
  delete copia.id;
  if (S.demo) { S.demo[id] = { data: copia, borrado }; ganchos.pintar(); return; }
  S.cache.pend[id] = { data: copia, borrado, v: Date.now() + Math.random() };
  escribirLocal("hucha-nube", S.cache);
  ganchos.pintar();
  sincronizar();
}
export const guardar = obj => anotar(obj.id, obj);
export const borrar = id => anotar(id, filas()[id]?.data || {}, true);
export const guardarAjustes = cambios => anotar("ajustes", { ...ajustes(), ...cambios });

/* Dinero, fechas y periodos */
const local = () => (idioma() === "en" ? "en-GB" : "es-ES");
export function dinero(c) {
  return new Intl.NumberFormat(local(), { style: "currency", currency: ajustes().moneda || "EUR", useGrouping: "always" }).format((c || 0) / 100);
}
export const corto = c => new Intl.NumberFormat(local(), { notation: "compact", maximumFractionDigits: 1 }).format(c / 100);
export function hoy() {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ajustes().zona || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  } catch { return new Date().toISOString().slice(0, 10); }
}
const aFecha = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d || 1, 12)); };
const iso = d => d.toISOString().slice(0, 10);
export const sumaDias = (s, n) => { const d = aFecha(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const sumaMes = (m, n) => { const [y, x] = m.split("-").map(Number); return iso(new Date(Date.UTC(y, x - 1 + n, 1, 12))).slice(0, 7); };
export const ultimoDia = m => { const [y, x] = m.split("-").map(Number); return new Date(Date.UTC(y, x, 0)).getUTCDate(); };
export const fechaTexto = (s, o = { day: "numeric", month: "short" }) => aFecha(s).toLocaleDateString(local(), { ...o, timeZone: "UTC" });
export const mesTexto = (m, o = { month: "long", year: "numeric" }) => fechaTexto(m + "-01", o);

export const PERIODOS = { dia: "Día", semana: "Semana", mes: "Mes", trimestre: "Trimestre", anio: "Año" };
export function rango({ tipo, ancla }) {
  const m = ancla.slice(0, 7), y = ancla.slice(0, 4);
  if (tipo === "dia") return [ancla, ancla];
  if (tipo === "semana") { const d = sumaDias(ancla, -((aFecha(ancla).getUTCDay() + 6) % 7)); return [d, sumaDias(d, 6)]; }
  if (tipo === "mes") return [m + "-01", `${m}-${ultimoDia(m)}`];
  if (tipo === "trimestre") { const a = `${y}-${pad(Math.floor((+m.slice(5) - 1) / 3) * 3 + 1)}`, b = sumaMes(a, 2); return [a + "-01", `${b}-${ultimoDia(b)}`]; }
  return [y + "-01-01", y + "-12-31"];
}
export function mover({ tipo, ancla }, n) {
  if (tipo === "dia") return { tipo, ancla: sumaDias(ancla, n) };
  if (tipo === "semana") return { tipo, ancla: sumaDias(ancla, 7 * n) };
  const meses = { mes: 1, trimestre: 3, anio: 12 }[tipo];
  return { tipo, ancla: sumaMes(ancla.slice(0, 7), meses * n) + "-01" };
}
export function etiquetaPeriodo(p) {
  const [a, b] = rango(p);
  if (p.tipo === "dia") return fechaTexto(a, { day: "numeric", month: "long", year: "numeric" });
  if (p.tipo === "semana") return `${fechaTexto(a)} – ${fechaTexto(b, { day: "numeric", month: "short", year: "numeric" })}`;
  if (p.tipo === "mes") return mesTexto(a.slice(0, 7));
  if (p.tipo === "trimestre") return `T${Math.floor((+a.slice(5, 7) - 1) / 3) + 1} ${a.slice(0, 4)}`;
  return a.slice(0, 4);
}
export function primerMes() {
  return movimientos().map(x => (x.rep ? x.desde : x.fecha.slice(0, 7))).sort()[0] || hoy().slice(0, 7);
}
/* Cada apunte que cae entre dos fechas; los recurrentes se repiten una vez al mes */
export function ocurrencias(desde, hasta, lista = movimientos()) {
  const out = [];
  for (const it of lista) {
    if (!it.rep) { if (it.fecha >= desde && it.fecha <= hasta) out.push({ ...it, mes: it.fecha.slice(0, 7) }); continue; }
    for (let m = it.desde > desde.slice(0, 7) ? it.desde : desde.slice(0, 7); m <= hasta.slice(0, 7); m = sumaMes(m, 1)) {
      if (it.hasta && m > it.hasta) break;
      const e = it.exc?.[m] || {};
      if (e.omitir) continue;
      const fecha = `${m}-${pad(Math.min(e.dia || it.dia || 1, ultimoDia(m)))}`;
      if (fecha >= desde && fecha <= hasta) out.push({ ...it, ...e, fecha, mes: m });
    }
  }
  return out.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
}
export function totales(lista) {
  const r = { i: 0, g: 0, n: lista.length, fijo: 0, variable: 0, ocio: 0, cat: {} };
  for (const x of lista) {
    if (x.k === "i") { r.i += x.cent; continue; }
    r.g += x.cent; r[x.tipo] += x.cent;
    const c = categoria(x);
    r.cat[c] = (r.cat[c] || 0) + x.cent;
  }
  r.ahorro = r.i - r.g;
  return r;
}
export const ocultar = () => !!ajustes().ocultar;
export const numero = (n, d = 1) => n.toLocaleString(local(), { minimumFractionDigits: d, maximumFractionDigits: d });
export const delMes = m => totales(ocurrencias(m + "-01", `${m}-${ultimoDia(m)}`));
/* Patrimonio: saldo inicial más todo lo ingresado menos lo gastado hasta una fecha */
export function balanceA(fecha) {
  return ajustes().saldo + totales(ocurrencias("1900-01-01", fecha)).ahorro;
}

/* Presupuestos, objetivos, avisos y salud */
export function usoPresupuesto(p, mes) {
  const [a, b] = p.periodo === "anio" ? rango({ tipo: "anio", ancla: mes + "-01" }) : rango({ tipo: "mes", ancla: mes + "-01" });
  const r = totales(ocurrencias(a, b)), cat = p.id.split("_")[2];
  const gastado = cat === "total" ? r.g : r.cat[cat] || 0;
  const pct = gastado / p.cent * 100;
  return { cat, gastado, resto: p.cent - gastado, pct, nivel: pct >= 100 ? 3 : pct >= 90 ? 2 : pct >= 70 ? 1 : 0 };
}
export function estadoObjetivo(o) {
  const ahorrado = (o.aport || []).reduce((s, a) => s + a.cent, 0), resto = Math.max(0, o.cent - ahorrado);
  const h = hoy();
  const meses = o.limite ? Math.max(1, (+o.limite.slice(0, 4) - +h.slice(0, 4)) * 12 + +o.limite.slice(5, 7) - +h.slice(5, 7) + 1) : 0;
  return { ahorrado, resto, pct: Math.min(100, ahorrado / o.cent * 100), alMes: meses ? Math.ceil(resto / meses) : 0, vencido: !!o.limite && o.limite < h && resto > 0, hecho: !!o.hecho };
}
export function avisos() {
  const a = ajustes(), quiere = { presu: true, objetivos: true, gasto: true, ...a.avisos }, out = [], m = hoy().slice(0, 7), r = delMes(m);
  if (quiere.presu) for (const p of presupuestos()) {
    const u = usoPresupuesto(p, m);
    if (!u.nivel) continue;
    const nombre = u.cat === "total" ? t("Presupuesto general") : t(CAT_GASTO[u.cat] || "Otros");
    out.push({ grave: u.nivel === 3, texto: t("{n}: has usado el {p} % del presupuesto {q}", { n: nombre, p: Math.round(u.pct), q: t(p.periodo === "anio" ? "anual" : "mensual") }) });
  }
  if (quiere.gasto) {
    if (r.g > r.i && r.i > 0) out.push({ grave: true, texto: t("Este mes gastas {c} más de lo que ingresas", { c: dinero(r.g - r.i) }) });
    if (a.limiteOcio && r.ocio > a.limiteOcio) out.push({ grave: false, texto: t("Te has pasado {c} del límite de ocio", { c: dinero(r.ocio - a.limiteOcio) }) });
  }
  if (quiere.objetivos) for (const o of objetivos()) {
    const e = estadoObjetivo(o);
    if (!e.hecho && e.vencido) out.push({ grave: true, texto: t("El objetivo «{n}» ha pasado su fecha límite", { n: o.nombre }) });
    else if (!e.hecho && !e.resto) out.push({ grave: false, texto: t("Has reunido el dinero de «{n}». Márcalo como completado", { n: o.nombre }) });
  }
  return out.sort((x, y) => y.grave - x.grave);
}
export function salud() {
  const m = hoy().slice(0, 7), [ini] = rango({ tipo: "mes", ancla: sumaMes(m, -2) + "-01" });
  const r = totales(ocurrencias(ini, `${m}-${ultimoDia(m)}`));
  if (!r.i || !r.g) return null;
  const tasa = r.ahorro / r.i, fijos = r.fijo / r.i;
  const meses = Math.max(1, new Set(ocurrencias(ini, `${m}-${ultimoDia(m)}`).map(x => x.mes)).size);
  const colchon = Math.max(0, balanceA(hoy())) / (r.g / meses);
  const usos = presupuestos().map(p => usoPresupuesto(p, m));
  const partes = [
    { n: "Tasa de ahorro", v: Math.round(tasa * 100) + " %", p: Math.max(0, Math.min(1, tasa / 0.2)), max: 40 },
    { n: "Gastos fijos sobre ingresos", v: Math.round(fijos * 100) + " %", p: fijos <= 0.5 ? 1 : Math.max(0, 1 - (fijos - 0.5) / 0.3), max: 20 },
    { n: "Meses de colchón", v: numero(colchon), p: Math.min(1, colchon / 3), max: 20 }
  ];
  if (usos.length) partes.push({ n: "Presupuestos cumplidos", v: `${usos.filter(u => u.nivel < 3).length}/${usos.length}`, p: usos.filter(u => u.nivel < 3).length / usos.length, max: 20 });
  const nota = Math.round(partes.reduce((s, x) => s + x.p * x.max, 0) / partes.reduce((s, x) => s + x.max, 0) * 100);
  return { nota, partes, texto: nota >= 80 ? "Excelente" : nota >= 60 ? "Buena" : nota >= 40 ? "Mejorable" : "En riesgo" };
}

/* Red */
export async function pedir(ruta, opciones = {}, token) {
  const cabeceras = { apikey: CLAVE, ...(typeof opciones.body === "string" ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: "Bearer " + token } : {}), ...opciones.headers };
  const r = await fetch(URL_DB + ruta, { ...opciones, headers: cabeceras, signal: AbortSignal.timeout(20000) });
  if (opciones.binario && r.ok) return r.blob();
  const txt = await r.text();
  if (!r.ok) { const e = new Error(txt); e.status = r.status; throw e; }
  try { return txt ? JSON.parse(txt) : null; } catch { return txt; }
}
export function guardarSesion(d, recordar = true) {
  S.sesion = { access: d.access_token, refresh: d.refresh_token, caduca: Date.now() + d.expires_in * 1000, uid: d.user.id, email: d.user.email, recordar };
  try {
    (recordar ? sessionStorage : localStorage).removeItem("hucha-sesion");
    (recordar ? localStorage : sessionStorage).setItem("hucha-sesion", JSON.stringify(S.sesion));
  } catch { /* sin almacenamiento: la sesión dura lo que la pestaña */ }
}
export function leerSesion() {
  try { return JSON.parse(localStorage.getItem("hucha-sesion") || sessionStorage.getItem("hucha-sesion")); } catch { return null; }
}
export function olvidarSesion() {
  S.sesion = null;
  localStorage.removeItem("hucha-sesion"); sessionStorage.removeItem("hucha-sesion");
}
export async function token() {
  const s = S.sesion;
  if (s.caduca - Date.now() > 60000) return s.access;
  try {
    const d = await pedir("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh }) });
    if (S.sesion !== s) throw new Error("cambio de sesión");
    guardarSesion(d, s.recordar !== false);
  } catch (e) {
    if ([400, 401, 403].includes(e.status) && S.sesion === s) { olvidarSesion(); ganchos.caducada(); }
    throw e;
  }
  return S.sesion.access;
}

/* Sincronización: sube lo pendiente y descarga el resto */
let sincronizando = false, otraVez = false;
export async function sincronizar() {
  if (!S.sesion) return;
  if (sincronizando) { otraVez = true; return; }
  sincronizando = true;
  const uid = S.sesion.uid, sigo = () => S.sesion?.uid === uid;
  try {
    const tk = await token();
    const subir = Object.entries(S.cache.pend);
    let rechazados = 0;
    const enviar = lista => pedir("/rest/v1/movimientos?on_conflict=user_id,id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(lista.map(([id, f]) => ({ id, data: f.data, borrado: f.borrado }))) }, tk);
    const hechos = [];
    if (subir.length) {
      try { await enviar(subir); hechos.push(...subir); }
      catch (e) {
        if (e.status !== 400) throw e;
        /* una fila no válida no debe bloquear las demás */
        for (const par of subir) {
          try { await enviar([par]); hechos.push(par); }
          catch (e2) { if (e2.status !== 400) throw e2; rechazados++; delete S.cache.pend[par[0]]; }
        }
      }
      if (!sigo()) return;
      for (const [id, f] of hechos) { S.cache.filas[id] = { data: f.data, borrado: f.borrado }; if (S.cache.pend[id]?.v === f.v) delete S.cache.pend[id]; }
    }
    const nuevas = {};
    for (let desde = 0; ; desde += 1000) {
      const l = await pedir(`/rest/v1/movimientos?select=id,data,borrado&order=id&limit=1000&offset=${desde}`, {}, tk);
      l.forEach(f => (nuevas[f.id] = { data: f.data, borrado: f.borrado }));
      if (l.length < 1000) break;
    }
    if (!sigo()) return;
    S.cache.filas = nuevas;
    migrar();
    escribirLocal("hucha-nube", S.cache);
    S.estado = rechazados ? t("El servidor rechazó {n} cambios no válidos", { n: rechazados }) : "";
  } catch (e) {
    if (!sigo()) return;
    if (e.status === 401) S.sesion.caduca = 0;
    const n = Object.keys(S.cache.pend).length;
    S.estado = t(e.status ? "No se pudo sincronizar" : "Sin conexión") + (n ? " · " + t("Cambios por subir: {n}", { n }) : "");
  } finally {
    sincronizando = false;
    if (sigo()) { S.cargando = false; ponerIdioma(ajustes().idioma); ganchos.pintar(true); }
    if (otraVez) { otraVez = false; sincronizar(); }
  }
}
/* Apuntes de la primera versión de la APK, que solo estaban en el móvil */
function migrar() {
  const antiguos = leer("hucha-items", null);
  if (!antiguos) return;
  for (const it of antiguos) if (valido(it) && !S.cache.filas[it.id]) { const d = { ...it }; delete d.id; S.cache.pend[it.id] = { data: d, borrado: false, v: Math.random() }; otraVez = true; }
  escribirLocal("hucha-items-antiguo", antiguos);
  localStorage.removeItem("hucha-items"); localStorage.removeItem("hucha-ajustes");
}
