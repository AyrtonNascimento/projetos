/* Peças do mapa usadas em várias abas: nó redondo com molécula e cartão de nível. */
import { funcoes } from "../../organica/js/estrutura.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { xp, nivel, NIVEIS } from "./xp.js";

export const CORES = ["ox", "n", "s", "mix", "apr"];
export const bolha = (m, so) => `<span class="no-c">${svg2D(m.d2, { destaque: funcoes(m.d2).filter(f => f.f && (!so || f.f === so)), maxEsc: 1.7 })}</span>`;
export const no = (href, m, cat, t, pct, sub = "", em = "", so = "") => `<li class="cat-${cat}"><a href="${href}" class="no ${pct === 100 ? "feita" : ""}" style="--p:${pct}%">${bolha(m, so)}<b>${t}</b>${sub ? `<small>${sub}</small>` : ""}${em ? `<em>${em}</em>` : ""}</a></li>`;
/* a cadeia do estudante: um carbono por nível; os próximos ficam tracejados */
const cadeiaNivel = n => { const X = i => 16 + i * 30, Y = i => i % 2 ? 14 : 36; return `<svg class="cad-n" viewBox="0 0 302 50" role="img" aria-label="Cadeia com ${n} de ${NIVEIS.length} carbonos">${NIVEIS.slice(1).map((_, i) => `<line x1="${X(i)}" y1="${Y(i)}" x2="${X(i + 1)}" y2="${Y(i + 1)}" class="${i + 1 < n ? "on" : ""}"/>`).join("")}${NIVEIS.map((_, i) => `<circle cx="${X(i)}" cy="${Y(i)}" r="${i < n ? 9 : 6}" class="${i < n ? "on" : ""} ${i === n - 1 ? "atual" : ""}"/>`).join("")}</svg>`; };
export function nivelHTML(P, extra = ""){
  const x = xp(P), n = nivel(x.total);
  return `<div class="nivel"><div class="nv-t"><b>Nível ${n.n}</b><strong>${n.nome}</strong><span>${x.total} XP</span></div>${cadeiaNivel(n.n)}<div class="xpb" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(n.frac * 100)}"><i style="width:${Math.max(2, n.frac * 100)}%"></i></div><p>${n.prox ? `Faltam ${n.falta} XP para ${n.prox}.` : "Cadeia completa: você chegou ao último nível."} ${extra}</p></div>`;
}
