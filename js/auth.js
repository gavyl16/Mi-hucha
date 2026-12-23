// Acceso, sesión, PIN, contraseña, justificantes y eliminación de cuenta.
import { $, esc, S, pedir, token, guardarSesion, olvidarSesion, leer, escribirLocal, ajustes, guardarAjustes, ganchos, sincronizar } from "./core.js";
import { t, ponerIdioma } from "./i18n.js";
import { LOGO, icono, toast, cerrar, abrir, campo, dialogo, fallo, acciones, formularios, entradas } from "./ui.js";

const APP_URL = "https://mi-hucha-three.vercel.app/";
export const esCorreo = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
export const claveValida = v => v.length >= 8 && v.length <= 72 && /\p{L}/u.test(v) && /\d/.test(v);
const fuerza = v => Math.min(4, [v.length >= 8, v.length >= 12, /[a-z]/.test(v) && /[A-Z]/.test(v), /\d/.test(v), /[^a-zA-Z0-9]/.test(v)].filter(Boolean).length);

let modo = "entrar", tokenRecuperacion = null;
function campoClave(n, etiqueta, auto) {
  return `<label class="campo">${etiqueta}<span class="entrada"><input name="${n}" type="password" autocomplete="${auto}" maxlength="72"><button type="button" class="ojo" data-a="ver-clave" aria-label="${t("Mostrar contraseña")}">${icono("ojo")}</button></span></label>`;
}
export function pantallaEntrada(aviso = "", correo = "", bien = false) {
  cerrar();
  S.almacenOk = false;
  document.body.classList.add("sin-sesion");
  const T = { entrar: ["Inicia sesión", "Bienvenido de nuevo", "Iniciar sesión"], alta: ["Crea tu cuenta", "Empieza a ahorrar hoy", "Registrarme"], olvido: ["Recuperar contraseña", "Te enviaremos un enlace a tu correo", "Enviar enlace"], nueva: ["Nueva contraseña", "Elige una que no uses en otro sitio", "Guardar contraseña"] }[modo];
  const nueva = modo === "alta" || modo === "nueva";
  const enlace = (m, x) => `<button type="button" class="enlace" data-a="modo" data-modo="${m}">${t(x)}</button>`;
  $("#acceso").innerHTML = `<div class="acceso"><div class="marca">${LOGO}<b>Brote</b><small>${t("Tus ahorros, creciendo")}</small></div>
  <form id="f-entrar" class="tarjeta" novalidate>
  <div><h1>${t(T[0])}</h1><p class="suave">${t(T[1])}</p></div>
  ${modo === "alta" ? campo("nombre", t("Nombre"), { extra: 'autocomplete="given-name" maxlength="24"' }) : ""}
  ${modo !== "nueva" ? campo("email", t("Correo electrónico"), { tipo: "email", valor: correo, extra: 'autocomplete="username" placeholder="tu@correo.com"' }) : ""}
  ${modo !== "olvido" ? campoClave("clave", t("Contraseña"), nueva ? "new-password" : "current-password") : ""}
  ${nueva ? `<div class="fuerza" data-n="0"><i></i><i></i><i></i><i></i></div><small class="suave">${t("Mínimo 8 caracteres, con letras y números.")}</small>${campoClave("clave2", t("Repite la contraseña"), "new-password")}` : ""}
  ${modo === "entrar" ? `<div class="fila-acceso"><label class="check"><input type="checkbox" name="recordar" checked>${t("Recordarme")}</label>${enlace("olvido", "¿Olvidaste tu contraseña?")}</div>` : ""}
  <p class="${bien ? "exito" : "error"}" id="err-entrar" role="alert" ${aviso ? "" : "hidden"}>${esc(aviso)}</p>
  <button class="btn p" type="submit">${t(T[2])}</button>
  <p class="pie-acceso">${modo === "entrar" ? `${t("¿No tienes cuenta?")} ${enlace("alta", "Regístrate")}` : modo === "alta" ? `${t("¿Ya tienes cuenta?")} ${enlace("entrar", "Inicia sesión")}` : enlace("entrar", "Volver a iniciar sesión")}</p>
  </form><p class="seguro">${icono("candado")} ${t("Conexión cifrada · solo tú puedes ver tus datos")}</p></div>`;
}
acciones.modo = b => { const c = $("#f-entrar [name=email]")?.value; modo = b.dataset.modo; pantallaEntrada("", c || ""); };
acciones["ver-clave"] = b => { const i = b.previousElementSibling, ver = i.type === "password"; i.type = ver ? "text" : "password"; b.setAttribute("aria-pressed", ver); };
entradas.clave = e => { const f = $(".fuerza"); if (f) f.dataset.n = e.value ? Math.max(1, fuerza(e.value)) : 0; };

formularios["f-entrar"] = async form => {
  const d = Object.fromEntries(new FormData(form)), b = form.querySelector("button[type=submit]");
  const email = String(d.email || "").trim().toLowerCase(), err = $("#err-entrar");
  const mal = x => { b.disabled = false; b.classList.remove("cargando"); err.className = "error"; err.textContent = x; err.hidden = false; };
  err.hidden = true;
  if (modo !== "nueva" && !esCorreo(email)) return mal(t("Escribe un correo válido."));
  if (modo === "entrar" && !d.clave) return mal(t("Escribe tu contraseña."));
  if ((modo === "alta" || modo === "nueva") && !claveValida(d.clave)) return mal(t("La contraseña necesita 8 caracteres como mínimo, con letras y números."));
  if ((modo === "alta" || modo === "nueva") && d.clave !== d.clave2) return mal(t("Las dos contraseñas no coinciden."));
  b.disabled = true; b.classList.add("cargando");
  const entrarCon = async recordar => guardarSesion(await pedir("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password: d.clave }) }), recordar);
  try {
    if (modo === "olvido") {
      await pedir("/auth/v1/recover?redirect_to=" + encodeURIComponent(APP_URL), { method: "POST", body: JSON.stringify({ email }) });
      modo = "entrar";
      return pantallaEntrada(t("Si el correo es el de tu cuenta, recibirás un enlace en unos minutos."), email, true);
    }
    if (modo === "nueva") {
      await pedir("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: d.clave }) }, tokenRecuperacion);
      tokenRecuperacion = null; modo = "entrar";
      return pantallaEntrada(t("Contraseña cambiada. Ya puedes iniciar sesión."), "", true);
    }
    if (modo === "alta") {
      await pedir("/functions/v1/registro", { method: "POST", body: JSON.stringify({ email, password: d.clave }) });
      modo = "entrar";
      await entrarCon(true);
      abrirSesion();
      if (d.nombre?.trim()) guardarAjustes({ nombre: d.nombre.trim() });
      return toast(t("Cuenta creada. ¡Bienvenido!"));
    }
    await entrarCon(!!d.recordar);
    abrirSesion();
  } catch (e) {
    if (e.status === 409) { modo = "entrar"; return pantallaEntrada(t("Ya hay una cuenta con ese correo. Inicia sesión."), email); }
    mal(t(!e.status ? "No hay conexión. Revisa tu internet." : e.status === 429 ? "Demasiados intentos. Espera unos minutos." : modo === "entrar" && e.status === 400 ? "Correo o contraseña incorrectos." : modo === "nueva" ? "El enlace ha caducado. Pide uno nuevo." : "No se pudo completar. Inténtalo dentro de un momento."));
  }
};

export function abrirSesion() {
  const c = leer("hucha-nube", null);
  S.cache = c && c.uid === S.sesion.uid ? c : { uid: S.sesion.uid, filas: {}, pend: {} };
  S.demo = null; S.almacenOk = true;
  S.cargando = !Object.keys(S.cache.filas).length;
  document.body.classList.remove("sin-sesion");
  $("#acceso").innerHTML = "";
  ponerIdioma(ajustes().idioma);
  ganchos.entrar();
  ganchos.pintar();
  sincronizar();
}
function limpiar() {
  olvidarSesion();
  S.cache = { uid: null, filas: {}, pend: {} }; S.demo = null;
  localStorage.removeItem("hucha-nube"); localStorage.removeItem("hucha-pin");
  modo = "entrar";
}
export async function salir(todos) {
  const s = S.sesion;
  limpiar(); pantallaEntrada();
  try { await pedir("/auth/v1/logout?scope=" + (todos ? "global" : "local"), { method: "POST" }, s.access); } catch { /* la sesión local ya está borrada */ }
}
function pedirSalida(todos) {
  const n = Object.keys(S.cache.pend).length;
  dialogo(t("Cerrar sesión"), "f-salir", `<input type="hidden" name="todos" value="${todos ? 1 : ""}">`, t("Cerrar sesión"), { peligro: true, nota: n ? t("Hay {n} cambios sin subir que se perderán.", { n }) : t(todos ? "Se cerrará en todos tus dispositivos." : "Tendrás que volver a escribir tu contraseña.") });
}
acciones.salir = () => pedirSalida(false);
acciones["salir-todo"] = () => pedirSalida(true);
formularios["f-salir"] = form => { const todos = !!new FormData(form).get("todos"); cerrar(); salir(todos); };
ganchos.caducada = () => { modo = "entrar"; pantallaEntrada(t("Tu sesión ha caducado. Vuelve a entrar.")); };

/* Contraseña */
acciones.clave = () => dialogo(t("Cambiar contraseña"), "f-clave", `<input type="text" autocomplete="username" value="${esc(S.sesion.email)}" hidden>${campo("actual", t("Contraseña actual"), { tipo: "password", extra: 'autocomplete="current-password"' })}${campo("nueva", t("Nueva contraseña"), { tipo: "password", extra: 'autocomplete="new-password"' })}${campo("nueva2", t("Repite la nueva"), { tipo: "password", extra: 'autocomplete="new-password"' })}`, t("Cambiar"));
formularios["f-clave"] = async form => {
  const d = Object.fromEntries(new FormData(form)), b = form.querySelector("button[type=submit]");
  const mal = x => { b.disabled = false; fallo(x); };
  if (!claveValida(d.nueva)) return mal(t("La contraseña necesita 8 caracteres como mínimo, con letras y números."));
  if (d.nueva !== d.nueva2) return mal(t("Las dos contraseñas no coinciden."));
  b.disabled = true;
  try {
    guardarSesion(await pedir("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: S.sesion.email, password: d.actual }) }), S.sesion.recordar !== false);
    await pedir("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: d.nueva }) }, S.sesion.access);
    cerrar(); toast(t("Contraseña cambiada"));
  } catch (e) { mal(t(e.status === 400 ? "La contraseña actual no es correcta." : !e.status ? "No hay conexión. Revisa tu internet." : "No se pudo completar. Inténtalo dentro de un momento.")); }
};

/* Eliminar la cuenta */
acciones["borrar-cuenta"] = () => dialogo(t("Eliminar cuenta"), "f-borrar-cuenta", campo("clave", t("Contraseña actual"), { tipo: "password", extra: 'autocomplete="current-password"' }) + `<label class="check"><input type="checkbox" name="seguro">${t("Entiendo que no se puede deshacer")}</label>`, t("Eliminar para siempre"), { peligro: true, nota: t("Se borrarán tu cuenta, tus movimientos, presupuestos, objetivos y justificantes.") });
formularios["f-borrar-cuenta"] = async form => {
  const d = Object.fromEntries(new FormData(form)), b = form.querySelector("button[type=submit]");
  if (!d.clave) return fallo(t("Escribe tu contraseña."));
  if (!d.seguro) return fallo(t("Marca la casilla para confirmar."));
  b.disabled = true;
  try {
    await pedir("/functions/v1/cuenta", { method: "POST", body: JSON.stringify({ password: d.clave }) }, await token());
    cerrar(); limpiar(); pantallaEntrada(t("Tu cuenta y tus datos se han eliminado."), "", true);
  } catch (e) { b.disabled = false; fallo(t(e.status === 403 ? "La contraseña actual no es correcta." : !e.status ? "No hay conexión. Revisa tu internet." : "No se pudo completar. Inténtalo dentro de un momento.")); }
};

/* Justificantes: carpeta privada de cada usuario */
export const TIPOS_ADJUNTO = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
export async function subirAdjunto(archivo) {
  const ruta = `${S.sesion.uid}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${TIPOS_ADJUNTO[archivo.type]}`;
  await pedir("/storage/v1/object/justificantes/" + ruta, { method: "POST", headers: { "Content-Type": archivo.type }, body: archivo }, await token());
  return { ruta, nombre: archivo.name.slice(0, 80), mime: archivo.type };
}
export async function quitarAdjunto(ruta) {
  try { await pedir("/storage/v1/object/justificantes", { method: "DELETE", body: JSON.stringify({ prefixes: [ruta] }) }, await token()); } catch { /* queda huérfano; se borra con la cuenta */ }
}
let urlVista = null;
export async function verAdjunto(adj) {
  try {
    const blob = await pedir("/storage/v1/object/authenticated/justificantes/" + adj.ruta, { binario: true }, await token());
    if (urlVista) URL.revokeObjectURL(urlVista);
    urlVista = URL.createObjectURL(blob);
    abrir(`<h2>${t("Justificante")}</h2>${adj.mime.startsWith("image/") ? `<img class="justificante" src="${urlVista}" alt="${esc(adj.nombre)}">` : `<p class="suave">${esc(adj.nombre)}</p>`}<div class="acciones"><button type="button" class="btn p crece" data-a="bajar-adjunto">${icono("descargar")}${t("Descargar")}</button><button type="button" class="btn" data-a="cerrar">${t("Cerrar")}</button></div>`);
    acciones["bajar-adjunto"] = () => descargar(adj.nombre, adj.mime, blob);
  } catch (e) { toast(t(!e.status ? "No hay conexión. Revisa tu internet." : "No se pudo abrir el justificante"), true); }
}
export function descargar(nombre, mime, datos) {
  const blob = datos instanceof Blob ? datos : new Blob([datos], { type: mime });
  if (window.Android) {
    if (typeof datos === "string") return window.Android.guardar(nombre, mime, datos);
    if (!window.Android.guardarBase64) return toast(t("Actualiza la app del móvil para descargar este archivo"), true);
    const l = new FileReader();
    l.onload = () => window.Android.guardarBase64(nombre, mime, String(l.result).split(",")[1]);
    return l.readAsDataURL(blob);
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* Bloqueo con PIN (solo tapa la pantalla en este dispositivo) */
async function resumir(pin, sal) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sal), iterations: 150000 }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
export const pinActivo = () => { const p = leer("hucha-pin", null); return p && S.sesion && p.uid === S.sesion.uid ? p : null; };
export function bloquear() {
  const b = $("#bloqueo");
  if (!pinActivo() || !b.hidden) return;
  cerrar();
  b.innerHTML = `<form id="f-pin" autocomplete="off">${LOGO}<h2>${t("Introduce tu PIN")}</h2><input name="pin" type="password" inputmode="numeric" maxlength="6" aria-label="PIN" autocomplete="off"><p class="error" id="err-pin" role="alert" hidden></p><button class="btn p" type="submit">${t("Desbloquear")}</button><button type="button" class="enlace" data-a="pin-olvido">${t("He olvidado el PIN")}</button></form>`;
  b.hidden = false; document.body.classList.add("bloqueada"); b.querySelector("input").focus();
}
function desbloquear() { const b = $("#bloqueo"); b.hidden = true; b.innerHTML = ""; document.body.classList.remove("bloqueada"); }
function volverAEntrar(aviso) { localStorage.removeItem("hucha-pin"); olvidarSesion(); desbloquear(); modo = "entrar"; pantallaEntrada(aviso); }
acciones["pin-olvido"] = () => volverAEntrar(t("Entra con tu contraseña y crea un PIN nuevo."));
let comprobando = false;
formularios["f-pin"] = async form => {
  if (comprobando) return;
  comprobando = true;
  const p = pinActivo();
  try {
    if (await resumir(form.pin.value, p.sal) === p.hash) { p.fallos = 0; escribirLocal("hucha-pin", p); return desbloquear(); }
    p.fallos = (p.fallos || 0) + 1; escribirLocal("hucha-pin", p);
    if (p.fallos >= 5) return volverAEntrar(t("Cinco PIN incorrectos. Entra con tu contraseña."));
    fallo(t("PIN incorrecto. Te quedan {n} intentos.", { n: 5 - p.fallos }), "#err-pin");
    form.pin.value = "";
  } finally { comprobando = false; }
};
acciones.pin = () => dialogo(t("Bloqueo con PIN"), "f-crear-pin", ["pin:PIN (4 a 6 números)", "pin2:Repite el PIN"].map(x => { const [n, e] = x.split(":"); return campo(n, t(e), { tipo: "password", extra: 'inputmode="numeric" maxlength="6" autocomplete="off"' }); }).join(""), t("Activar"), { nota: t("Se pedirá al abrir la app en este dispositivo.") });
acciones["pin-quitar"] = () => { localStorage.removeItem("hucha-pin"); toast(t("PIN quitado")); ganchos.pintar(); };
formularios["f-crear-pin"] = async form => {
  const pin = form.pin.value;
  if (!/^\d{4,6}$/.test(pin)) return fallo(t("El PIN son de 4 a 6 números."));
  if (pin !== form.pin2.value) return fallo(t("Los dos PIN no coinciden."));
  const sal = String(crypto.getRandomValues(new Uint32Array(4)));
  escribirLocal("hucha-pin", { uid: S.sesion.uid, sal, hash: await resumir(pin, sal), fallos: 0 });
  cerrar(); toast(t("PIN activado en este dispositivo")); ganchos.pintar();
};

/* Arranque: enlace de recuperación o sesión guardada */
export function arrancarSesion(sesion) {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("type") === "recovery" && h.get("access_token")) {
    tokenRecuperacion = h.get("access_token");
    history.replaceState(null, "", location.pathname);
    modo = "nueva";
    return pantallaEntrada();
  }
  if (h.get("error")) history.replaceState(null, "", location.pathname);
  if (sesion) { S.sesion = sesion; abrirSesion(); bloquear(); }
  else pantallaEntrada(h.get("error") ? t("El enlace ha caducado o no es válido.") : "");
}
