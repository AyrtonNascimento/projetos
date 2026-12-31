/* OxigenoDados 3D · cópia de organica/js/sala-host.js, com os caminhos ajustados. Painel de quem conduz a aula: propor atividades, grupos, participantes e ajustes da sala. */
import { $, $$, esc, toast, confirmar, embaralhar } from "../../geometriamolecular/js/util.js";
import { CATEGORIAS } from "../../organica/js/estrutura.js";
import { UNIDADES, MODULOS, TRILHAS, carregarUnidade } from "./conteudo/indice.js";
import { INVESTIGACOES } from "./conteudo/investigacoes.js";
import { TEMAS } from "./conteudo/mundo.js";
import { DESAFIOS } from "../../organica/js/construtor.js";
import { TIPOS, etq, tituloDe } from "./sala-pecas.js";
import { AJ } from "./aovivo.js";

const limpo = h => { const d = new DOMParser().parseFromString(String(h || ""), "text/html"); return d.body.textContent.replace(/\s+/g, " ").trim(); };
const ENQUETES = [["Deu para entender?", ["Entendi bem", "Entendi em parte", "Ainda não entendi"]], ["Que ritmo prefere?", ["Mais devagar", "Está bom assim", "Pode acelerar"]], ["O que fazemos agora?", ["Mais um exemplo", "Uma questão", "Montar uma molécula"]]];
const TEMPOS = [[0, "Sem tempo"], [60, "1 minuto"], [120, "2 minutos"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"]];
const optU = () => MODULOS.map(m => `<optgroup label="${m.t}">${UNIDADES.filter(u => u.mod === m.id).map(u => `<option value="${u.id}">${u.t}${u.n ? " (vestibular)" : ""}</option>`).join("")}</optgroup>`).join("");
const ICO = { mol: "M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9Z", conteudo: "M5 4h14v16H5ZM8 8h8M8 12h8M8 16h5", perg: "M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.01", enq: "M5 20v-7M12 20V5M19 20v-10", montar: "M7 16l5-8 5 8M7 16v.01M12 8v.01M17 16v.01", quadro: "M4 5h16v12H4ZM7 13l3-4 3 3 4-4" };

export function painel(el, S){
  let aba = "perg", un = "alcool", Q = [];
  el.innerHTML = `<section class="painel prop" aria-labelledby="prT"><h2 id="prT">Propor uma atividade</h2><div class="prop-a" role="group" aria-label="Tipo de atividade">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-a="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${t}</button>`).join("")}</div><div id="prF"></div></section>
    <section class="painel prop"><h2>Sala</h2><div class="linha"><label class="tg"><input type="checkbox" data-k="chat"> Chat aberto</label><label class="tg"><input type="checkbox" data-k="ranking"> Mostrar os pontos à turma</label></div>
      <form id="prV" class="av-f" style="margin-top:10px"><label class="campo">Link da videochamada<input type="url" maxlength="300" placeholder="https://meet.google.com/…"></label><button class="btn">Salvar o link</button></form><p class="dica">Crie a chamada no Google Meet, Jitsi, Zoom, Teams ou Conferência Web e cole o endereço. A turma abre em outra aba. A imagem e o som ficam nesse serviço, não no OxigenoDados.</p></section>`;
  const F = $("#prF"), tempo = () => `<label class="campo">Tempo<select data-tm>${TEMPOS.map(([s, t]) => `<option value="${s}">${t}</option>`).join("")}</select></label>`, sg = () => S.E.config.grupos;
  const modo = t => `<label class="campo">Quem faz<select data-md><option value="cada">${t}</option><option value="grupo" ${sg() ? "" : "disabled"}>Cada grupo${sg() ? "" : " (forme os grupos antes)"}</option></select></label>`;
  const lancar = async (tipo, dados, titulo = "") => { const a = S.E.atv; if (a && a.fase === "aberta" && ["perg", "enq", "montar"].includes(a.tipo) && !await confirmar("Trocar de atividade?", "<p>A atividade atual ainda não foi corrigida. Se trocar agora, ela termina sem pontos.</p>", "Trocar")) return; if (await S.mandar("lancar", { tipo, titulo, dados, modo: $("[data-md]", F) ? $("[data-md]", F).value : "cada", tempo_s: $("[data-tm]", F) ? +$("[data-tm]", F).value : 0 })) $("#avP").scrollIntoView({ block: "start" }); };

  const FORMA = {
    mol(){
      F.innerHTML = `<form class="av-f"><label class="campo">Molécula<select data-s>${Object.entries({ ...CATEGORIAS, h: { nome: "Hidrocarbonetos (referência)" } }).map(([c, x]) => `<optgroup label="${x.nome}">${S.ctx.D.moleculas.filter(m => m.cat === c).map(m => `<option value="${m.id}">${esc(m.nome)}</option>`).join("")}</optgroup>`).join("")}</select></label><button class="btn pri">Apresentar em 3D</button></form><p class="dica">Depois de apresentar, você destaca as funções para todos ao mesmo tempo.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const id = $("[data-s]", F).value; lancar("mol", { id }, S.ctx.D.porId.get(id).nome); };
    },
    conteudo(){
      F.innerHTML = `<form class="av-f"><label class="campo">Conteúdo<select data-s>${MODULOS.map(m => `<optgroup label="${m.t}">${UNIDADES.filter(u => u.mod === m.id).map(u => `<option value="unidade/${u.id}">${u.t}</option>`).join("")}</optgroup>`).join("")}<optgroup label="Investigações">${INVESTIGACOES.map(i => `<option value="investigar/${i.id}">${i.t}</option>`).join("")}</optgroup><optgroup label="Mundo Real">${TEMAS.map(i => `<option value="mundo/${i.id}">${i.t}</option>`).join("")}</optgroup></select></label><label class="campo">Recado (opcional)<input type="text" maxlength="300" data-p placeholder="Leiam o passo Explorar em 5 minutos."></label><button class="btn pri">Compartilhar</button></form>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const r = $("[data-s]", F).value; lancar("conteudo", { rota: r, p: $("[data-p]", F).value }, tituloDe(r)); };
    },
    perg(){
      F.innerHTML = `<div class="av-f"><label class="campo">Questões da unidade<select data-u><option value="">Escrever a minha</option>${optU()}</select></label>${tempo()}</div><div data-q></div>`;
      const s = $("[data-u]", F); s.value = un; const ver = async () => {
        un = s.value; const q = $("[data-q]", F); if (!un) return minha(q); q.innerHTML = `<p class="dica">Carregando…</p>`; const U = await carregarUnidade(un); await S.ctx.estruturas(); if (un !== s.value || !q.isConnected) return;
        Q = U.q.filter(x => x.t !== "achar"); q.innerHTML = `<ul class="qs">${Q.map((x, i) => `<li><div><b>${esc(limpo(x.p))}</b>${x.n ? `<small>${TRILHAS[x.n].nome}</small>` : ""}${x.t === "est" ? `<small>Entre estruturas</small>` : `<details><summary>Ver alternativas e resposta</summary><ul>${x.op.map((o, k) => `<li>${esc(limpo(o))}${k ? "" : " <b>(certa)</b>"}</li>`).join("")}</ul></details>`}</div><button type="button" class="btn peq pri" data-i="${i}">Enviar</button></li>`).join("")}</ul><p class="dica">A ordem das alternativas é sorteada na hora do envio. A resposta só aparece quando você corrige.</p>`;
        $$("[data-i]", q).forEach(b => b.onclick = () => { const x = Q[+b.dataset.i], o = embaralhar(x.op.map((t, k) => [x.t === "est" ? t : limpo(t), k === 0])); lancar("perg", { p: limpo(x.p), m: x.m || "", est: x.t === "est", op: o.map(y => y[0]), certa: o.findIndex(y => y[1]), ex: limpo(x.ex) }, UNIDADES.find(u => u.id === un).t); });
      }; s.onchange = ver; ver();
    },
    enq(){
      F.innerHTML = `<div class="linha" style="margin-bottom:12px">${ENQUETES.map((e, i) => `<button type="button" class="btn peq" data-i="${i}">${e[0]}</button>`).join("")}</div><form class="av-f col"><label class="campo">Ou escreva a sua pergunta<input type="text" maxlength="300" data-p required></label>${[1, 2, 3, 4].map(i => `<label class="campo">Opção ${i}${i > 2 ? " (opcional)" : ""}<input type="text" maxlength="200" data-o ${i < 3 ? "required" : ""}></label>`).join("")}<button class="btn pri">Enviar a enquete</button></form>`;
      $$("[data-i]", F).forEach(b => b.onclick = () => { const e = ENQUETES[+b.dataset.i]; lancar("enq", { p: e[0], op: e[1] }); });
      $("form", F).onsubmit = e => { e.preventDefault(); lancar("enq", { p: $("[data-p]", F).value, op: $$("[data-o]", F).map(i => i.value.trim()).filter(Boolean) }); };
    },
    montar(){
      F.innerHTML = `<form class="av-f"><label class="campo">Desafio<select data-s><optgroup label="Desafios do construtor">${DESAFIOS.map(d => `<option value="${d.id}">${d.t}</option>`).join("")}</optgroup>${MODULOS.map(m => `<optgroup label="Das unidades: ${m.t}">${UNIDADES.filter(u => u.mod === m.id).map(u => `<option value="u-${u.id}">${u.t}</option>`).join("")}</optgroup>`).join("")}<option value="livre">Escrever a minha proposta</option></select></label>${modo("Cada pessoa")}${tempo()}<label class="campo larga" hidden>Proposta<input type="text" maxlength="300" data-p placeholder="Monte uma cetona com cinco carbonos."></label><p class="dica larga" data-x></p><button class="btn pri">Enviar o desafio</button></form>`;
      const s = $("[data-s]", F), prop = $("[data-p]", F); let D = null; const ver = async () => { const id = s.value; prop.parentElement.hidden = id !== "livre"; D = id === "livre" ? null : DESAFIOS.find(d => d.id === id) || (await carregarUnidade(id.slice(2))).desafio || null; if (s.value !== id || !s.isConnected) return; $("[data-x]", F).innerHTML = id === "livre" ? "As valências são conferidas. Se a proposta foi cumprida, você decide na correção." : D ? D.p : "Esta unidade não tem desafio de montagem. Escolha outra."; $("button.pri", F).disabled = id !== "livre" && !D; }; s.onchange = ver; ver();
      $("form", F).onsubmit = e => { e.preventDefault(); if (s.value === "livre" && prop.value.trim().length < 5) return toast("Escreva o que a turma deve montar.", "info"); lancar("montar", { d: s.value, p: D ? limpo(D.p) : prop.value }, D ? D.t : "Proposta da aula"); };
    },
    quadro(){
      F.innerHTML = `<form class="av-f"><label class="campo">O que a turma vai fazer no quadro<input type="text" maxlength="300" data-p placeholder="Escrevam exemplos de ésteres do dia a dia."></label>${modo("A turma toda, no mesmo quadro")}<button class="btn pri">Abrir o quadro</button></form>`;
      $("form", F).onsubmit = e => { e.preventDefault(); lancar("quadro", { p: $("[data-p]", F).value }); };
    }
  };
  function minha(q){
    q.innerHTML = `<form class="av-f col"><label class="campo">Pergunta<textarea rows="2" maxlength="600" data-p required></textarea></label>${[0, 1, 2, 3].map(i => `<div class="alt"><label class="tg"><input type="radio" name="prC" value="${i}" ${i ? "" : "checked"}> Certa</label><label class="campo">Alternativa ${i + 1}${i > 1 ? " (opcional)" : ""}<input type="text" maxlength="300" data-o ${i < 2 ? "required" : ""}></label></div>`).join("")}<label class="campo">Explicação, mostrada na correção<input type="text" maxlength="600" data-e></label><button class="btn pri">Enviar a pergunta</button></form>`;
    $("form", q).onsubmit = e => { e.preventDefault(); const o = $$("[data-o]", q).map(i => i.value.trim()), c = +$("[name=prC]:checked", q).value; if (!o[c]) return toast("A alternativa marcada como certa está vazia.", "info"); lancar("perg", { p: $("[data-p]", q).value, op: o.filter(Boolean), certa: o.slice(0, c).filter(Boolean).length, ex: $("[data-e]", q).value }); };
  }
  const abrir = k => { aba = k; $$("[data-a]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.a === k))); FORMA[k](); };
  $$("[data-a]", el).forEach(b => b.onclick = () => abrir(b.dataset.a));
  $$("[data-k]", el).forEach(i => i.onchange = () => S.mandar("config", { [i.dataset.k]: i.checked ? 1 : 0 }));
  $("#prV").onsubmit = async e => { e.preventDefault(); if (await S.mandar("config", { video: $("#prV input").value.trim() })) toast($("#prV input").value.trim() ? "Link enviado para a turma." : "Link retirado.", "ok"); };
  abrir(aba); $("#prV input").value = S.E.config.video; let ng = sg(), kG = "";

  /* pessoas e grupos */
  function pessoas(){
    const E = S.E, G = $("#avGe"), on = new Set(E.on || []), P = E.participantes.slice().sort((a, b) => b.mao - a.mao || a.grupo - b.grupo || a.nome.localeCompare(b.nome, "pt")), k = JSON.stringify([P, [...on].sort(), E.config.grupos]); if (k === kG || G.contains(document.activeElement) && document.activeElement.matches("select")) return; kG = k;
    const abertos = new Set($$("details[open]", G).map(d => d.dataset.p)), maos = P.filter(p => p.mao).length, foco = document.activeElement && G.contains(document.activeElement) ? document.activeElement.id : "";
    G.innerHTML = `<h2>${P.length === 1 ? "1 pessoa na sala" : P.length + " pessoas na sala"}</h2><div class="linha gr-f"><label class="sr" for="geN">Quantidade de grupos</label><select id="geN" class="ferr">${[[0, "Sem grupos"], ...[2, 3, 4, 5, 6, 7, 8].map(n => [n, n + " grupos"])].map(([n, t]) => `<option value="${n}" ${n === E.config.grupos ? "selected" : ""}>${t}</option>`).join("")}</select><button type="button" class="btn peq" id="geS">${E.config.grupos ? "Sortear de novo" : "Formar grupos"}</button>${maos ? `<button type="button" class="btn peq" id="geM">Baixar as mãos (${maos})</button>` : ""}</div>
      ${P.length ? `<ul class="pes h">${P.map(p => `<li><details data-p="${p.id}" ${abertos.has(String(p.id)) ? "open" : ""}><summary><i class="${on.has(p.id) ? "on" : ""}" title="${on.has(p.id) ? "conectado" : "sem sinal há alguns segundos"}"></i><span>${esc(p.nome)}${on.has(p.id) ? "" : `<span class="sr"> (sem sinal)</span>`}</span>${p.mao ? `<span role="img" aria-label="mão levantada">✋</span>` : ""}${p.ajustes.length || p.fator > 1 ? `<span role="img" aria-label="usa ajustes de acessibilidade">♿</span>` : ""}${etq(p.grupo)}${p.fez ? `<b class="ok" aria-label="já respondeu">✓</b>` : ""}</summary><p class="dica">${p.ac} de ${p.n} acertos, ${p.pts} pontos.${p.ajustes.length ? ` Ajustes ligados: ${p.ajustes.map(a => AJ[a] || a).join(", ")}.` : ""}${p.fator > 1 ? ` Tempo × ${String(p.fator).replace(".", ",")}.` : ""}</p><div class="linha">${E.config.grupos ? `<label class="campo">Grupo<select data-mv="${p.id}">${p.grupo ? "" : `<option value="">—</option>`}${Array.from({ length: E.config.grupos }, (_, i) => `<option value="${i + 1}" ${p.grupo === i + 1 ? "selected" : ""}>Grupo ${i + 1}</option>`).join("")}</select></label>` : ""}<button type="button" class="btn peq" data-rm="${p.id}">Retirar da sala</button></div></details></li>`).join("")}</ul>` : `<p class="dica">Ninguém entrou ainda.</p>`}`;
    if (foco && $("#" + foco)) $("#" + foco).focus();
    $("#geS").onclick = async () => { const n = +$("#geN").value || (E.config.grupos ? 0 : 2); if (!P.length) return toast("Espere a turma entrar para formar os grupos.", "info"); await S.mandar("sortear", { grupos: n }); };
    $("#geN").onchange = e => { if (E.config.grupos || +e.target.value) S.mandar("sortear", { grupos: +e.target.value }); e.target.blur(); };
    if ($("#geM")) $("#geM").onclick = () => S.mandar("maos"); $$("[data-mv]", G).forEach(s => s.onchange = () => { s.blur(); if (+s.value) S.mandar("mover", { usuario_id: +s.dataset.mv, grupo: +s.value }); });
    $$("[data-rm]", G).forEach(b => b.onclick = async () => { const p = P.find(x => x.id === +b.dataset.rm); if (await confirmar("Retirar da sala?", `<p>${esc(p.nome)} sai agora e não consegue voltar a esta aula.</p>`, "Retirar")) S.mandar("remover", { usuario_id: p.id }); });
  }
  return { presenca: pessoas, atualizar(E){ $$("[data-k]", el).forEach(i => { i.checked = E.config[i.dataset.k]; }); if (E.config.grupos !== ng) { ng = E.config.grupos; if (["montar", "quadro"].includes(aba)) abrir(aba); } pessoas(); } };
}
