/* GEPTEC Publicações · mostra um "dashboard científico" (material do Studio) com gráficos acessíveis e tabela. */
import { esc } from "./base.js";
const cor = ["var(--l1)", "var(--l2)", "var(--l3)", "var(--l4)", "var(--l5)"];
const NAT = { original: "Dado da publicação", sintese: "Síntese", interpretacao: "Interpretação da equipe", sugestao: "Sugestão pedagógica", ilustracao: "Ilustração" };
function grafico(g, alt){
  const mx = Math.max(...g.valores.map(Math.abs), 1e-9), soma = g.valores.reduce((a, b) => a + b, 0), un = g.unidade === "%" ? "%" : g.unidade ? " " + g.unidade : "", f = v => Number(v).toLocaleString("pt-BR") + un;
  return `<table><caption class="sr">${esc(alt)}</caption><thead class="sr"><tr><th>Item</th><th>Valor</th></tr></thead><tbody>${g.rotulos.map((r, i) => `<tr><th scope="row" style="background:none;text-transform:none;font-size:.86rem;width:32%">${esc(r)}</th><td><span style="display:flex;align-items:center;gap:8px"><span aria-hidden="true" style="flex:0 1 ${Math.max(1, Math.abs(g.valores[i]) / mx * 75)}%;height:16px;border-radius:4px;background:${g.tipo === "setores" ? cor[i % 5] : cor[0]}"></span><b style="white-space:nowrap">${f(g.valores[i])}${g.tipo === "setores" && un !== "%" && soma ? ` <small>(${Math.round(g.valores[i] / soma * 100)}%)</small>` : ""}</b></span></td></tr>`).join("")}</tbody></table>`;
}
export function painel(cs){
  const ind = cs.filter(c => c.tipo === "indicador"), fonte = c => `<p class="pb-nota">${NAT[c.natureza] || ""}${c.pagina ? ` · p. ${esc(c.pagina)}` : ""}</p>`;
  return `${ind.length ? `<div class="pb-kpis" style="margin-bottom:12px">${ind.map(c => `<div class="kpi" style="background:var(--surface-0);box-shadow:none"><b${c.valor.length > 7 ? ' style="font-size:1.05rem"' : ""}>${esc(c.valor)}</b><span>${esc(c.titulo)}</span>${c.pagina ? `<small>p. ${esc(c.pagina)}</small>` : ""}</div>`).join("")}</div>` : ""}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:12px">${cs.filter(c => c.tipo !== "indicador").map(c => `<div style="border:1px solid var(--line);border-radius:12px;padding:12px 14px;min-width:0"><h3 style="margin-top:0">${esc(c.titulo)}</h3>${c.texto ? `<p class="pb-texto">${esc(c.texto)}</p>` : ""}${c.itens?.length ? `<${c.tipo === "fluxo" ? "ol" : "ul"}>${c.itens.map(x => `<li>${esc(x)}</li>`).join("")}</${c.tipo === "fluxo" ? "ol" : "ul"}>` : ""}${c.grafico ? grafico(c.grafico, c.alt) : ""}${fonte(c)}</div>`).join("")}</div>`;
}
