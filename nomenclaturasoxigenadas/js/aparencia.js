/* OxiNomes · o menu e a caixa "Aparência e som", e os números para o relatório do kit. */
import { $, $$, pref, mudar, tocar } from "./util.js"; import { P } from "./progresso.js"; import { xp, nivel, missoes } from "./xp.js"; import { MOL } from "./moleculas.js";
export function ligarAparencia(){
  $("#menuBt").onclick = () => $("#menuBt").setAttribute("aria-expanded", String($("#abas").classList.toggle("aberto")));
  const pp = $("#aparencia"), tem = $("[name=tema]", pp), pintar = () => { tem.value = pref.tema; if (tem.selectedIndex < 0) tem.selectedIndex = 0; ["som", "anima", "calma", "cheia"].forEach(k => { const i = $(`[name=${k}]`, pp); if (i) i.checked = pref[k]; }); }; pintar();
  pp.addEventListener("change", e => { const t = e.target; mudar(t.name, t.type === "checkbox" ? t.checked : t.value); if (t.name === "som" && t.checked) tocar("certa"); }); document.addEventListener("ox:pref", pintar);
  document.addEventListener("click", e => { if (pp.open && !pp.contains(e.target)) pp.open = false; }); pp.addEventListener("keydown", e => { if (e.key === "Escape") { pp.open = false; $("summary", pp).focus(); } });
}
export const estatisticas = () => { const t = xp(P), v = Object.values(P.top); return [["Nível", nivel(t).nome], ["XP", String(t)], ["Rodadas terminadas", String(P.jogos.fim)], ["Ligações entre função e nome", String(P.pts.associa || 0)], ["Perguntas certas", `${v.reduce((a, x) => a + x[0], 0)} de ${v.reduce((a, x) => a + x[1], 0)}`], ["Nomes abertos em partes", `${P.lidos.length} de ${Object.keys(MOL).length}`], ["Missões concluídas", String(missoes(P).filter(m => m.ok).length)]]; };
