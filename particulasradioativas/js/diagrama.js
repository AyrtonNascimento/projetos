/* RadioLab 3D · diagrama N × Z de uma série: cada nuclídeo é um quadrado (A e símbolo), cada decaimento é uma seta.
   α desce dois e vai dois para a esquerda (linha cheia vermelha); β⁻ sobe um e vai um para a esquerda (tracejado azul);
   TI fica no mesmo lugar (anotada). Ramificações menores que 50 % levam a porcentagem escrita na seta.
   O desenho sempre vem com a lista em texto (cadeiaTexto), porque cor e posição não podem ser a única informação. */
import { esc } from "../../geometriamolecular/js/util.js";

const COR = { alfa: "#d6332c", betaMenos: "#03658f", captura: "#6d3fc0" };
const pct = p => (p >= 1 ? String(+p.toFixed(2)) : String(p)).replace(".", ",") + " %";

export function diagrama(D, serieId, { mini = false, link = true } = {}){
  const s = D.series.find(x => x.id === serieId), por = D.porId;
  const ns = s.membros.map(id => por.get(id)).filter(n => n.estado === "fundamental" || n.id === "pa-234m");
  const Nmin = Math.min(...ns.map(n => n.N)), Nmax = Math.max(...ns.map(n => n.N)), Zmin = Math.min(...ns.map(n => n.Z)), Zmax = Math.max(...ns.map(n => n.Z));
  const C = mini ? 30 : 64, M = mini ? 8 : 46, W = (Nmax - Nmin + 1) * C + M * 2, H = (Zmax - Zmin + 1) * C + M * 2;
  /* o isômero Pa-234m fica um pouco deslocado do Pa-234 fundamental, para os dois aparecerem */
  const xy = n => { const iso = n.id === "pa-234m"; return [M + (n.N - Nmin) * C + (iso ? C * 0.5 : 0), M + (Zmax - n.Z) * C - (iso ? C * 0.5 : 0)]; };
  const centro = n => { const [x, y] = xy(n); return [x + C / 2, y + C / 2]; };
  let setas = "", rot = "";
  for (const n of ns) for (const m of n.modos) {
    const alvo = m.produto && por.get(m.produto); if (!alvo || !s.membros.includes(alvo.id) || m.tipo === "ti") continue;
    const [x1, y1] = centro(n), [x2, y2] = centro(alvo), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), r = C * 0.36;
    const a = [x1 + dx / L * r, y1 + dy / L * r], b = [x2 - dx / L * (r + 4), y2 - dy / L * (r + 4)];
    setas += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${COR[m.tipo] || "#555"}" stroke-width="${mini ? 2 : 2.6}"${m.tipo === "betaMenos" ? ' stroke-dasharray="5 4"' : ""} marker-end="url(#pt-${m.tipo})"/>`;
    if (!mini && m.pct < 50) rot += `<text x="${((a[0] + b[0]) / 2 + 6).toFixed(1)}" y="${((a[1] + b[1]) / 2 + (m.tipo === "alfa" ? 12 : -6)).toFixed(1)}" font-size="11" fill="${COR[m.tipo]}" font-weight="700">${pct(m.pct)}</text>`;
  }
  const caixas = ns.map(n => {
    const [x, y] = xy(n), w = C * (n.id === "pa-234m" ? 0.5 : 0.66), o = (C - w) / 2, fim = n.id === s.fim || n.id === s.fimEstendido, ini = n.id === s.inicio;
    const fundo = fim ? "#04704f" : ini ? "#b3211c" : "#10253B", t = mini ? "" : `<text x="${x + C / 2}" y="${y + C / 2 - 3}" text-anchor="middle" font-size="${n.id === "pa-234m" ? 9 : 11}" fill="#bfe9f8" font-weight="650">${n.A}${n.id === "pa-234m" ? "m" : ""}</text><text x="${x + C / 2}" y="${y + C / 2 + 12}" text-anchor="middle" font-size="${n.id === "pa-234m" ? 12 : 16}" fill="#fff" font-weight="800">${n.simbolo}</text>`;
    const q = `<rect x="${x + o}" y="${y + o}" width="${w}" height="${w}" rx="${mini ? 4 : 7}" fill="${fundo}"/>${t}`;
    return link && !mini ? `<a href="#/nuclideo/${n.id}" aria-label="${esc(n.nome)}">${q}</a>` : q;
  }).join("");
  const eixos = mini ? "" : `<text x="${W / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="#47566a">número de nêutrons, N →</text><text x="14" y="${H / 2}" text-anchor="middle" font-size="12" fill="#47566a" transform="rotate(-90 14 ${H / 2})">número atômico, Z →</text>`;
  const marc = ["alfa", "betaMenos", "captura"].map(t => `<marker id="pt-${t}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${mini ? 5 : 6}" markerHeight="${mini ? 5 : 6}" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${COR[t]}"/></marker>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" ${mini ? "" : `style="min-width:${Math.min(W, 760)}px"`} role="img" aria-label="${esc(s.nome)} no diagrama de nêutrons por prótons. A lista em texto vem logo abaixo."><defs>${marc}</defs>${setas}${caixas}${rot}${eixos}</svg>`;
}

/* a mesma série, em texto: cada nuclídeo com o que acontece com ele */
export function cadeiaTexto(D, serieId){
  const s = D.series.find(x => x.id === serieId), por = D.porId;
  return `<ol class="cadeia-txt">${s.membros.map(id => por.get(id)).sort((a, b) => b.A - a.A || b.Z - a.Z).map(n => `<li><a href="#/nuclideo/${n.id}">${esc(n.nome)}</a>: ${n.modos.length ? n.modos.map(m => `${m.rotulo} ${pct(m.pct)} → ${m.produto ? esc(por.get(m.produto).nome) : esc(m.produtoNotacao)}`).join("; ") : "estável"}</li>`).join("")}</ol>`;
}
