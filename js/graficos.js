// Gráficos en 3D dibujados con SVG.
import { esc, dinero, corto, ocultar } from "./core.js";
import { t } from "./i18n.js";

const tipa = s => esc(ocultar() ? s.replace(/[\d][\d.,]*\s?(?=[€$£])|(?<=[€$£])\s?[\d.,]+/g, "•••") : s);

export function donut(partes, centro, etiqueta) {
  const total = partes.reduce((s, p) => s + p.v, 0);
  if (!total) return "";
  const vivas = partes.filter(p => p.v > 0).sort((a, b) => b.v - a.v), RX = 100, RY = 64, rx = 56, ry = 36, H = 22;
  let a = -Math.PI / 2;
  const P = (ang, x, y) => `${(x * Math.cos(ang)).toFixed(2)} ${(y * Math.sin(ang)).toFixed(2)}`;
  const trozos = vivas.map(p => {
    const f = Math.min(0.9999, p.v / total), hueco = vivas.length > 1 ? 0.014 : 0;
    const i = a + hueco, j = Math.max(i + 0.004, a + f * 2 * Math.PI - hueco), g = j - i > Math.PI ? 1 : 0;
    a += p.v / total * 2 * Math.PI;
    return { ...p, d: `M${P(i, RX, RY)}A${RX} ${RY} 0 ${g} 1 ${P(j, RX, RY)}L${P(j, rx, ry)}A${rx} ${ry} 0 ${g} 0 ${P(i, rx, ry)}Z` };
  });
  let capas = "";
  for (let z = H; z > 0; z -= 1.5) capas += `<g transform="translate(0 ${z})">${trozos.map(x => `<path d="${x.d}" style="fill:${x.c}"/>`).join("")}</g>`;
  return `<div class="queso"><div class="rueda"><svg viewBox="-106 -70 212 164" role="img" aria-label="${t("Distribución")}"><ellipse cx="0" cy="${H + 14}" rx="96" ry="52" class="sombra"/><g class="canto">${capas}</g><g class="cara">${trozos.map(x => `<path tabindex="0" d="${x.d}" style="fill:${x.c}" data-tip="${tipa(`${x.n}: ${dinero(x.v)} · ${Math.round(x.v / total * 100)} %`)}"/>`).join("")}</g></svg><div><b class="cifra">${dinero(centro)}</b><small>${etiqueta}</small></div></div>
  <ul class="leyenda">${vivas.map(p => `<li><i class="punto" style="background:${p.c}"></i><span>${p.n}<small class="cifra">${dinero(p.v)}</small></span><em>${Math.round(p.v / total * 100)} %</em></li>`).join("")}</ul></div>`;
}

function techo(v) {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  return [1, 2, 4, 6, 8, 10].map(k => k * p).find(x => x >= v);
}
function rejilla(W, min, max, y) {
  return [0, 0.25, 0.5, 0.75, 1].map(f => { const v = min + (max - min) * f; return `<line x1="52" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="guia"/><text x="46" y="${y(v) + 4}" text-anchor="end" class="cifra">${corto(v)}</text>`; }).join("");
}
function bloque(x, y, w, h, c) {
  const dx = Math.min(8, w * 0.45), dy = dx * 0.7;
  if (h <= 0) return "";
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><polygon class="lado" fill="${c}" points="${x + w},${y + h} ${x + w + dx},${y + h - dy} ${x + w + dx},${y - dy} ${x + w},${y}"/><polygon class="tapa" fill="${c}" points="${x},${y} ${x + dx},${y - dy} ${x + w + dx},${y - dy} ${x + w},${y}"/>`;
}
/* grupos: [{etiqueta, titulo, i, g}] ingresos y gastos lado a lado */
export function barras(grupos) {
  const W = 560, H = 250, base = 218, max = techo(Math.max(10000, ...grupos.map(x => Math.max(x.i, x.g))));
  const y = v => base - v / max * 190, paso = (W - 52) / grupos.length, an = Math.min(22, paso * 0.3);
  return `<div class="claves"><span><i class="punto" style="background:#2fbf71"></i>${t("Ingresos")}</span><span><i class="punto" style="background:#c98500"></i>${t("Gastos")}</span></div>
  <svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("Ingresos y gastos")}">${rejilla(W, 0, max, y)}${grupos.map((x, n) => {
    const c = 52 + paso * n + paso / 2;
    return `<g class="b3d">${bloque(c - an - 3, y(x.i), an, base - y(x.i), "#2fbf71")}${bloque(c + 3, y(x.g), an, base - y(x.g), "#c98500")}</g><text x="${c}" y="${H - 8}" text-anchor="middle">${esc(x.etiqueta)}</text>
    <rect tabindex="0" x="${c - paso / 2}" y="10" width="${paso}" height="${base - 10}" fill="transparent" data-tip="${tipa(`${x.titulo} · ${t("Ingresos")} ${dinero(x.i)} · ${t("Gastos")} ${dinero(x.g)} · ${t("Ahorro")} ${dinero(x.i - x.g)}`)}"/>`;
  }).join("")}</svg>`;
}
/* puntos: [{etiqueta, titulo, v}] */
export function linea(puntos, nombre) {
  if (puntos.length < 2) return `<p class="suave">${puntos.length ? `<b class="cifra">${dinero(puntos[0].v)}</b> · ` : ""}${t("La gráfica aparecerá cuando haya al menos dos meses.")}</p>`;
  const W = 560, H = 230, v = puntos.map(p => p.v);
  const max = techo(Math.max(10000, ...v)), min = Math.min(0, ...v) < 0 ? -techo(-Math.min(...v)) : 0;
  const y = n => 198 - (n - min) / (max - min) * 170, paso = (W - 66) / puntos.length, x = i => 52 + paso * (i + 0.5);
  const pts = v.map((n, i) => [x(i), y(n)]), d = pts.map((p, i) => `${i ? "L" : "M"}${p}`).join("");
  const cinta = pts.slice(1).map((q, i) => { const p = pts[i]; return `<polygon points="${p} ${q} ${q[0] + 10},${q[1] - 7} ${p[0] + 10},${p[1] - 7}" fill="${q[1] < p[1] ? "#7dffb8" : "#14935a"}" opacity=".7"/>`; }).join("");
  return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(nombre)}">${rejilla(W, min, max, y)}<path d="${d}L${x(v.length - 1)} ${y(min)}L${x(0)} ${y(min)}Z" fill="#3ef08f22"/><g class="relieve">${cinta}</g><path class="trazo" pathLength="1" d="${d}"/>
  ${puntos.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="url(#esfera)"/><circle tabindex="0" cx="${x(i)}" cy="${y(p.v)}" r="18" fill="transparent" data-tip="${tipa(`${p.titulo} · ${dinero(p.v)}`)}"/><text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.etiqueta)}</text>`).join("")}</svg>`;
}
