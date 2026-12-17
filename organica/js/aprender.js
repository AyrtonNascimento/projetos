/* Aprender: a Jornada do Carbono. Mapa dos mundos, nível, passaporte, medalhas, cientistas e o jogo "Quem fez isso?".
   #/aprender · #/aprender/medio · #/aprender/superior (o professor manda o link já com a trilha) */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { daTrilha, resumoUnidade, TRILHAS } from "./conteudo/indice.js";
import { doMundo, CIENTISTAS } from "./conteudo/cientistas.js";
import { funcoes } from "./estrutura.js";
import { svg2D } from "./desenho2d.js";
import { suporta3D } from "./molecula.js";
import { xp, nivel, NIVEIS, estrelas, totalUnidade, medalhas, mundos, PONTOS } from "./xp.js";
import { cartao, ligarCartoes, jogoQuem } from "./retrato.js";
import { calmo, definirCalmo, comSom, definirSom } from "./festa.js";

const CENA = ["cisteina", "cafeina", "etanol", "benzeno", "acetato-de-isopentila", "dissulfeto-de-dialila", "vanilina", "alanina"];
export const estrelinhas = (e, t = "") => `<span class="estr" role="img" aria-label="${e.filter(Boolean).length} de 3 estrelas${t}">${e.map(x => `<svg viewBox="0 0 24 24" class="${x ? "on" : ""}" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>`).join("")}</span>`;
/* a cadeia do estudante: um carbono por nível; os próximos ficam tracejados */
const cadeiaNivel = n => { const X = i => 16 + i * 30, Y = i => i % 2 ? 14 : 36; return `<svg class="cad-n" viewBox="0 0 302 50" role="img" aria-label="Cadeia com ${n} de ${NIVEIS.length} carbonos">${NIVEIS.slice(1).map((_, i) => `<line x1="${X(i)}" y1="${Y(i)}" x2="${X(i + 1)}" y2="${Y(i + 1)}" class="${i + 1 < n ? "on" : ""}"/>`).join("")}${NIVEIS.map((_, i) => `<circle cx="${X(i)}" cy="${Y(i)}" r="${i < n ? 9 : 6}" class="${i < n ? "on" : ""} ${i === n - 1 ? "atual" : ""}"/>`).join("")}</svg>`; };

export async function montar(el, ctx, [tr]){
  await ctx.estruturas(); const P = ctx.progresso.dados, tem3D = suporta3D(); let palco = null, solta = () => {}, vivo = true;
  if (TRILHAS[tr] && P.trilha !== tr) { P.trilha = tr; ctx.progresso.salvar(); }
  const L = () => daTrilha(P.trilha);
  el.innerHTML = `<div class="jor">
    <section class="jor-h"><div id="jH"></div><div class="jor-c"><div class="palco3" id="jP">${tem3D ? "" : `<div class="sem-c">${svg2D(ctx.est("cisteina").d2, { maxEsc: 2, rotulo: "Estrutura da cisteína" })}</div>`}</div>
      <div class="linha jor-b">${tem3D ? `<button type="button" class="btn peq" data-m="-1" aria-label="Molécula anterior">‹</button><span id="jN" aria-live="polite"></span><button type="button" class="btn peq" data-m="1" aria-label="Próxima molécula">›</button>` : ""}<button type="button" class="btn peq" id="jMov" aria-pressed="false">Pausar movimento</button><button type="button" class="btn peq" id="jSom" aria-pressed="false">Sons</button></div></div></section>
    <div id="jT"></div><section class="jor-p" aria-labelledby="jPt"><h2 id="jPt">Passaporte e medalhas</h2><div id="jPs"></div></section><div id="jW"></div>
    <section class="mundo quem" aria-labelledby="jQt"><h2 id="jQt">Quem fez isso?</h2><div id="jQ"><p>Leia a descoberta e aponte o cientista. São oito rodadas, sem tempo, e cada acerto do seu melhor resultado vale ${PONTOS.quem} XP.</p><button type="button" class="btn pri" id="jQi">Jogar</button></div></section>
    <p class="jor-nota">As falas dos cientistas foram escritas para a plataforma, com base na história. Não são citações. Os créditos dos retratos estão em <a href="#/sobre">Fontes</a>. Professor: para abrir já na trilha da turma, envie o endereço desta página com <b>/medio</b> ou <b>/superior</b> no final.</p></div>`;

  const topo = () => {
    const x = xp(P), n = nivel(x.total), us = L(), seg = us.find(u => !resumoUnidade(P.unidades[u.id]).feita), conc = us.filter(u => resumoUnidade(P.unidades[u.id]).feita).length;
    $("#jH").innerHTML = `<h1>Jornada do Carbono</h1><p class="jor-s">Seis mundos, ${us.length} unidades e dez cientistas. Estude, teste e monte moléculas: cada passo rende XP e faz a sua cadeia crescer.</p>
      <div class="nivel"><div class="nv-t"><b>Nível ${n.n}</b><strong>${n.nome}</strong><span>${x.total} XP</span></div>${cadeiaNivel(n.n)}<div class="xpb" role="progressbar" aria-label="Progresso até o próximo nível" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(n.frac * 100)}"><i style="width:${Math.max(2, n.frac * 100)}%"></i></div><p>${n.prox ? `Faltam ${n.falta} XP para ${n.prox}.` : "Cadeia completa: você chegou ao último nível."} ${conc} de ${us.length} unidades concluídas.</p></div>
      ${seg ? `<a class="btn pri gr" href="#/unidade/${seg.id}">${resumoUnidade(P.unidades[seg.id]).passos ? "Continuar" : "Começar"}: ${seg.t}</a>` : `<p class="jor-s"><b>Trilha concluída.</b> Busque as três estrelas em cada unidade.</p>`}
      <details class="como"><summary>Como ganhar XP</summary><ul><li>Cada passo de uma unidade: ${PONTOS.passo}. Hipótese: ${PONTOS.hip}. Reflexão escrita: ${PONTOS.refl}.</li><li>Cada resposta certa ou atividade concluída: ${PONTOS.certa}. Errar não tira pontos, e refazer mantém o seu melhor resultado.</li><li>Desafio do construtor: ${PONTOS.desafio}. Investigação: ${PONTOS.inv}. Tema do Mundo Real: ${PONTOS.tema}. Molécula explorada: ${PONTOS.vista}.</li><li>Estrelas: uma por percorrer os oito passos, outra por acertar 70% das questões e a terceira por acertar todas e escrever a reflexão.</li><li>Não há tempo, vidas nem ranking. Os pontos mostram o seu caminho, e não valem nota.</li></ul></details>`;
  };
  const trilhas = () => { $("#jT").innerHTML = `<div class="trilhas" role="group" aria-label="Trilha de estudo">${Object.entries(TRILHAS).map(([k, t]) => `<button type="button" class="trilha" data-t="${k}" aria-pressed="${P.trilha === k}"><b>${t.nome}</b><small>${t.desc}</small></button>`).join("")}</div>`;
    $$("[data-t]", el).forEach(b => b.onclick = () => { P.trilha = b.dataset.t; ctx.progresso.salvar(); if (location.hash !== "#/aprender") history.replaceState(null, "", "#/aprender"); tudo(); el.querySelector(`[data-t="${P.trilha}"]`).focus(); }); };
  const passaporte = () => {
    $("#jPs").innerHTML = `<ul class="carimbos">${mundos(P).map(m => { const ok = m.feitas === m.us.length; return `<li class="cat-${m.cat} ${ok ? "ok" : ""}"><a href="#/aprender" data-ir="${m.id}"><b>${m.n}</b><span>${m.t}<small>${ok ? "Carimbado" : `${m.feitas} de ${m.us.length}`}</small></span></a></li>`; }).join("")}</ul>
      <ul class="medalhas">${medalhas(P).map(m => `<li class="${m.ok ? "ok" : ""}"><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 2l19 11v22L24 46 5 35V13z"/>${m.ok ? `<path d="M15 24l6 7 12-14" class="v"/>` : ""}</svg><span><b>${m.t}</b><small>${m.d}${m.ok ? "" : ` (${m.v}&nbsp;de&nbsp;${m.n})`}</small></span></li>`).join("")}</ul>`;
    $$("[data-ir]", el).forEach(a => a.onclick = e => { e.preventDefault(); const s = $("#mu-" + a.dataset.ir); s.scrollIntoView({ behavior: calmo() ? "auto" : "smooth" }); s.focus({ preventScroll: true }); });
  };
  const mapa = () => {
    solta(); const seg = L().find(u => !resumoUnidade(P.unidades[u.id]).feita);
    $("#jW").innerHTML = mundos(P).map(m => `<section class="mundo cat-${m.cat}" id="mu-${m.id}" tabindex="-1" aria-labelledby="mt-${m.id}"><header><p class="mu-n">Mundo ${m.n}</p><h2 id="mt-${m.id}">${m.t}</h2><p>${m.d}</p></header>${cartao(doMundo(m.id), "Guia deste mundo")}
      <ol class="mapa">${m.us.map(u => { const r = P.unidades[u.id], s = resumoUnidade(r), x = ctx.est(u.m), pr = s.feita ? 100 : Math.round(s.passos / 8 * 100); return `<li><a href="#/unidade/${u.id}" class="no ${s.feita ? "feita" : ""} ${u === seg ? "atual" : ""}" style="--p:${pr}%"><span class="no-c">${svg2D(x.d2, { destaque: funcoes(x.d2).filter(f => f.f && (!u.f || f.f === u.f)), maxEsc: 1.7 })}</span><b>${u.t}</b><small>${s.feita ? "Concluída" : s.passos ? `${s.passos} de 8 passos` : u === seg ? "Comece por aqui" : u.r}</small>${estrelinhas(estrelas(r))}${r ? `<em>${totalUnidade(r)} XP</em>` : ""}</a></li>`; }).join("")}</ol></section>`).join("");
    solta = ligarCartoes($("#jW"), ouvido);
  };
  const ouvido = id => { if (P.sab.includes(id)) return; P.sab.push(id); ctx.progresso.salvar(); topo(); passaporte(); };
  const tudo = () => { topo(); trilhas(); passaporte(); mapa(); };
  tudo();

  $("#jQi").onclick = () => jogoQuem($("#jQ"), P.quem, ok => { if (ok > P.quem) { P.quem = ok; ctx.progresso.salvar(); topo(); } });
  const bt = () => { const m = $("#jMov"); m.setAttribute("aria-pressed", String(calmo())); m.textContent = calmo() ? "Movimento pausado" : "Pausar movimento"; $("#jSom").setAttribute("aria-pressed", String(comSom())); $("#jSom").textContent = comSom() ? "Sons ligados" : "Sons desligados"; };
  $("#jMov").onclick = () => { definirCalmo(!calmo()); bt(); }; $("#jSom").onclick = () => { definirSom(!comSom()); bt(); }; bt();
  const reage = e => palco && palco.reagir(e.type === "qo:xp" ? "certa" : e.detail ? "certa" : "errada"); document.addEventListener("qo:resposta", reage); document.addEventListener("qo:xp", reage);
  if (tem3D) import("./palco3d.js").then(({ Palco }) => { if (!vivo || !$("#jP")) return;
    let i = 0; const ver = () => { const m = ctx.est(CENA[i]); palco.mostrar(ctx.modelo(m)); $("#jN").textContent = m.nome; };
    palco = new Palco($("#jP"), { rotulo: "Cena 3D: Tetra, o mascote em forma de molécula de metano, ao lado de uma molécula que gira. Arraste para girar." }); ver(); palco.reagir("acena");
    $$("[data-m]", el).forEach(b => b.onclick = () => { i = (i + +b.dataset.m + CENA.length) % CENA.length; ver(); palco.reagir("acena"); });
  }).catch(e => { console.error(e); $("#jP").innerHTML = `<div class="sem-c">${svg2D(ctx.est("cisteina").d2, { maxEsc: 2, rotulo: "Estrutura da cisteína" })}</div>`; });
  return { desmontar(){ vivo = false; solta(); document.removeEventListener("qo:resposta", reage); document.removeEventListener("qo:xp", reage); if (palco) palco.destruir(); } };
}
export { CIENTISTAS };
