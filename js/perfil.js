// Perfil, preferencias, privacidad y datos.
import { $, esc, S, ajustes, guardarAjustes, guardar, filas, movimientos, presupuestos, objetivos, ocurrencias, valido, sincronizar, hoy, ultimoDia, primerMes, categoria, TIPOS, CAT_GASTO, CAT_INGRESO, METODOS } from "./core.js";
import { t, ponerIdioma, IDIOMAS } from "./i18n.js";
import { icono, cerrar, toast, fallo, campo, selector, dialogo, confirmar, acciones, formularios, cambios } from "./ui.js";
import { pinActivo, descargar } from "./auth.js";
import { aCent, aTexto } from "./movimientos.js";

export const FONDOS = { carretera: "Carretera", lago: "Lago", niebla: "Niebla", bosque: "Bosque", aurora: "Aurora", montanas: "Montañas", oceano: "Océano", ocaso: "Ocaso", violeta: "Violeta", noche: "Noche", grafito: "Grafito" };
export function ponerFondo(f) {
  const k = Object.hasOwn(FONDOS, f) ? f : "carretera";
  document.body.dataset.fondo = k;
  try { localStorage.setItem("hucha-fondo", k); } catch { /* sin almacenamiento */ }
}
const MONEDAS = { EUR: "Euro (€)", USD: "Dólar (US$)", GBP: "Libra (£)", CHF: "Franco suizo", MXN: "Peso mexicano", ARS: "Peso argentino", COP: "Peso colombiano" };
const zonas = () => { try { return Intl.supportedValuesOf("timeZone"); } catch { return ["Europe/Madrid", "Atlantic/Canary", "Europe/London", "America/New_York", "America/Mexico_City", "America/Bogota", "America/Argentina/Buenos_Aires"]; } };
export const avatar = (clase = "") => { const a = ajustes(), n = a.nombre || S.sesion?.email || "?"; return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a.avatar || "") ? `<img class="avatar ${clase}" src="${a.avatar}" alt="">` : `<span class="avatar ${clase}">${esc(n[0].toUpperCase())}</span>`; };

export function vistaPerfil() {
  const a = ajustes(), correo = S.sesion?.email || "";
  const boton = (accion, ic, texto, detalle, clase = "") => `<button type="button" class="opcion ${clase}" data-a="${accion}"><i>${icono(ic)}</i><span>${texto}<small>${detalle}</small></span>${icono("der")}</button>`;
  const interruptor = (n, texto, detalle, puesto) => `<label class="opcion"><span>${texto}<small>${detalle}</small></span><input type="checkbox" class="interruptor" name="${n}" ${puesto ? "checked" : ""}></label>`;
  const av = { presu: true, objetivos: true, gasto: true, ...a.avisos };
  return `<div class="cabecera"><div><h1>${t("Perfil")}</h1><p class="suave">${t("Tu cuenta, preferencias y datos")}</p></div></div>
  <div class="rejilla">
  <section class="tarjeta ficha c4"><label class="foto" title="${t("Cambiar foto")}">${avatar("grande")}<input type="file" name="foto" accept="image/jpeg,image/png,image/webp" data-cambio="foto" hidden><em>${t("Cambiar foto")}</em></label><h2>${esc([a.nombre, a.apellidos].filter(Boolean).join(" ") || correo.split("@")[0])}</h2><p class="suave">${esc(correo)}</p>${a.avatar ? `<button type="button" class="enlace" data-a="foto-quitar">${t("Quitar foto")}</button>` : ""}</section>
  <section class="tarjeta c8"><h2>${t("Datos y preferencias")}</h2><form id="f-perfil" novalidate>
  <div class="dos">${campo("nombre", t("Nombre"), { valor: a.nombre || "", extra: 'maxlength="24" autocomplete="given-name"' })}${campo("apellidos", t("Apellidos"), { valor: a.apellidos || "", extra: 'maxlength="50" autocomplete="family-name"' })}
  ${selector("moneda", t("Moneda"), MONEDAS, a.moneda)}${selector("idioma", t("Idioma"), IDIOMAS, a.idioma)}
  ${selector("zona", t("Zona horaria"), { "": t("La de este dispositivo"), ...Object.fromEntries(zonas().map(z => [z, z.replace(/_/g, " ")])) }, a.zona)}${campo("saldo", t("Saldo inicial"), { valor: aTexto(a.saldo), extra: 'inputmode="decimal" placeholder="0,00"' })}
  ${campo("meta", t("Meta de ahorro mensual"), { valor: aTexto(a.meta), extra: 'inputmode="decimal" placeholder="200"' })}${campo("limite", t("Límite de ocio al mes"), { valor: aTexto(a.limiteOcio), extra: 'inputmode="decimal" placeholder="150"' })}</div>
  <p class="suave mini">${t("La moneda cambia el símbolo; no convierte los importes.")}</p><p class="error" id="err-perfil" role="alert" hidden></p><button class="btn p" type="submit">${t("Guardar cambios")}</button></form></section>
  <section class="tarjeta c12"><h2>${t("Fondo de la app")}</h2><div class="fondos">${Object.entries(FONDOS).map(([k, n]) => `<button type="button" data-a="fondo" data-v="${k}" aria-pressed="${document.body.dataset.fondo === k}"><i data-fondo="${k}"></i><span>${t(n)}</span></button>`).join("")}</div></section>
  <section class="tarjeta c6" data-cambio="avisos"><h2>${t("Notificaciones en la app")}</h2>${interruptor("presu", t("Presupuestos"), t("Al llegar al 70, 90 y 100 %"), av.presu)}${interruptor("gasto", t("Gastos"), t("Si gastas más de lo previsto"), av.gasto)}${interruptor("objetivos", t("Objetivos"), t("Fechas límite y metas reunidas"), av.objetivos)}</section>
  <section class="tarjeta c6"><h2>${t("Privacidad y seguridad")}</h2><div data-cambio="ocultar">${interruptor("ocultar", t("Ocultar importes"), t("Difumina las cifras en pantalla"), a.ocultar)}</div>
  ${pinActivo() ? boton("pin-quitar", "candado", t("Quitar PIN"), t("Activado en este dispositivo")) : boton("pin", "candado", t("Bloqueo con PIN"), t("Pide un PIN al abrir la app"))}
  ${boton("clave", "llave", t("Cambiar contraseña"), t("Se pide la contraseña actual"))}
  ${boton("salir", "salir", t("Cerrar sesión"), t("En este dispositivo"))}
  ${boton("salir-todo", "salir", t("Cerrar sesión en todos"), t("Si has perdido un móvil u ordenador"))}</section>
  <section class="tarjeta c12"><h2>${t("Tus datos")}</h2><div class="dos">
  ${boton("sincronizar", "recargar", t("Sincronizar ahora"), t("Se hace solo cada 20 segundos"))}
  ${boton("csv", "descargar", t("Descargar para Excel"), t("Todos los movimientos (.csv)"))}
  ${boton("copia", "descargar", t("Guardar copia"), t("Movimientos, presupuestos y objetivos"))}
  <label class="opcion"><i>${icono("subir")}</i><span>${t("Restaurar copia")}<small>${t("Añade los datos de un archivo")}</small></span><input type="file" name="copia" data-cambio="restaurar" accept=".json,application/json,*/*" hidden></label>
  ${boton("borrar-cuenta", "basura", t("Eliminar cuenta"), t("Borra todo para siempre"), "rojo")}
  </div></section></div><p class="version">Brote · ${t("versión")} 3.0</p>`;
}
formularios["f-perfil"] = form => {
  const d = Object.fromEntries(new FormData(form));
  for (const n of ["saldo", "meta", "limite"]) if (d[n].trim() && !aCent(d[n]) && !/^0([.,]0+)?$/.test(d[n].trim())) return fallo(t("Revisa las cantidades: usa números como 12,50."), "#err-perfil");
  ponerIdioma(d.idioma);
  guardarAjustes({ nombre: d.nombre.trim(), apellidos: d.apellidos.trim(), moneda: d.moneda, idioma: d.idioma, zona: d.zona, saldo: aCent(d.saldo), meta: aCent(d.meta), limiteOcio: aCent(d.limite) });
  toast(t("Cambios guardados"));
};
acciones.fondo = b => { ponerFondo(b.dataset.v); guardarAjustes({ fondo: b.dataset.v }); };
cambios.avisos = e => guardarAjustes({ avisos: { presu: true, objetivos: true, gasto: true, ...ajustes().avisos, [e.name]: e.checked } });
cambios.ocultar = e => guardarAjustes({ ocultar: e.checked });
cambios.foto = async e => {
  const file = e.files[0];
  if (!file) return;
  try {
    const img = await createImageBitmap(file), c = document.createElement("canvas"), lado = Math.min(img.width, img.height);
    c.width = c.height = 112;
    c.getContext("2d").drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 112, 112);
    const url = c.toDataURL("image/jpeg", 0.75);
    if (url.length > 14000) throw new Error("grande");
    guardarAjustes({ avatar: url }); toast(t("Foto actualizada"));
  } catch { toast(t("No se pudo usar esa imagen"), true); }
};
acciones["foto-quitar"] = () => confirmar(t("Quitar foto"), t("Se mostrará tu inicial."), t("Quitar"), () => guardarAjustes({ avatar: "" }));
acciones.sincronizar = async () => { await sincronizar(); if (!S.estado) toast(t("Todo sincronizado")); else toast(S.estado, true); };

acciones.csv = () => {
  if (!movimientos().length) return toast(t("Todavía no hay nada que descargar"), true);
  const fin = movimientos().filter(x => !x.rep).map(x => x.fecha.slice(0, 7)).concat(hoy().slice(0, 7)).sort().pop();
  const celda = v => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const out = [["Fecha", "Clase", "Categoría", "Concepto", "Importe", "Método", "Etiquetas", "Descripción"].map(x => t(x))];
  for (const x of ocurrencias(primerMes() + "-01", `${fin}-${ultimoDia(fin)}`).reverse()) out.push([x.fecha, t(x.k === "i" ? "Ingreso" : TIPOS[x.tipo]), t((x.k === "i" ? CAT_INGRESO : CAT_GASTO)[categoria(x)]), x.concepto, ((x.k === "i" ? 1 : -1) * x.cent / 100).toFixed(2).replace(".", ","), x.metodo ? t(METODOS[x.metodo]) : "", (x.tags || []).join(", "), x.desc || ""]);
  descargar("brote.csv", "text/csv", "\ufeff" + out.map(f => f.map(celda).join(";")).join("\r\n"));
  toast(t("Archivo generado"));
};
acciones.copia = () => {
  const extra = [...presupuestos(), ...objetivos()];
  descargar(`brote-copia-${hoy()}.json`, "application/json", JSON.stringify({ app: "mi-hucha", items: movimientos(), planes: extra, ajustes: ajustes() }));
  toast(t("Archivo generado"));
};
const planValido = p => p && Number.isFinite(p.cent) && p.cent > 0 && (/^p_(mes|anio)_[a-z]{1,20}$/.test(p.id) || (/^o_[a-z0-9]{1,40}$/.test(p.id) && typeof p.nombre === "string" && (p.aport || []).every(a => Number.isFinite(a.cent) && /^\d{4}-\d{2}-\d{2}$/.test(a.f))));
cambios.restaurar = async e => {
  let d;
  try {
    d = JSON.parse(await e.files[0].text());
    if (d.app !== "mi-hucha" || !Array.isArray(d.items) || !d.items.every(valido) || !(d.planes || []).every(planValido) || d.items.length > 20000) throw new Error();
  } catch { e.value = ""; return toast(t("Ese archivo no es una copia válida"), true); }
  e.value = "";
  confirmar(t("Restaurar copia"), t("Se añadirán {n} movimientos. Los que tengan el mismo identificador se sustituyen.", { n: d.items.length }), t("Restaurar"), () => {
    [...d.items, ...(d.planes || [])].forEach(x => guardar({ ...x, adj: undefined }));
    if (!filas().ajustes && d.ajustes) guardarAjustes({ meta: +d.ajustes.meta || 0, limiteOcio: +d.ajustes.limiteOcio || 0, saldo: +d.ajustes.saldo || 0, nombre: String(d.ajustes.nombre || "").slice(0, 24) });
    toast(t("Copia restaurada"));
  });
};
