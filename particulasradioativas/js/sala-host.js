/* RadioLab 3D · painel de quem conduz a aula (V9.0, seção 33): propor atividades, grupos, papéis da equipe, participantes e ajustes da sala.
   A parte de pessoas e grupos vem de dadosoxigenados/js/sala-host.js. */
import { $, $$, esc, toast, confirmar, embaralhar } from "../../geometriamolecular/js/util.js";
import { UNIDADES, MUNDOS } from "./jornada/indice.js";
import { EXPERIMENTOS } from "./lab/experimentos.js";
import { INVESTIGACOES } from "./lab/investigacoes.js";
import { MUNDO } from "./lab/mundoreal.js";
import { TEMAS } from "./banco/temas.js";
import { PRANCHAS, ORIGINAIS } from "./baralho.js";
import { opcoesNuclideos } from "./modelos.js";
import { TIPOS, etq, tituloDe, DESAFIOS } from "./sala-pecas.js";
import { AJ } from "./aovivo.js";

const ENQUETES = [["Deu para entender?", ["Entendi bem", "Entendi em parte", "Ainda não entendi"]], ["Que ritmo prefere?", ["Mais devagar", "Está bom assim", "Pode acelerar"]], ["O que fazemos agora?", ["Mais um exemplo", "Uma questão", "Construir uma série"]], ["Qual emissão ainda confunde?", ["α", "β⁻", "β⁺", "γ"]]];
const TEMPOS = [[0, "Sem tempo"], [60, "1 minuto"], [120, "2 minutos"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"]];
const PAGINAS = [["construtor", "Construtor Nuclear"], ["series", "Mapa das séries"], ["meiavida", "Simulador de meia-vida"], ["cartas", "As cartas"], ["regras", "Regras do jogo"], ["universo", "Universo Nuclear VR"]];
const ICO = { modelo: "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 12c0-3 3.600-5 8-5s8 2 8 5-3.600 5-8 5-8-2-8-5Z", conteudo: "M5 4h14v16H5ZM8 8h8M8 12h8M8 16h5", perg: "M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.01", enq: "M5 20v-7M12 20V5M19 20v-10",
  serie: "M4 6h4v4H4ZM10 14h4v4h-4ZM16 6h4v4h-4ZM8 8l2 6M14 16l2-6", cartas: "M6 5h9v13H6ZM9 3h9v13", quadro: "M4 5h16v12H4ZM7 13l3-4 3 3 4-4" };

export function painel(el, S){
  let aba = "perg", tm = "emissoes", Q = null;
  const D = S.ctx.D;
  el.innerHTML = `<section class="painel prop" aria-labelledby="prT"><h2 id="prT">Propor uma atividade</h2><div class="prop-a" role="group" aria-label="Tipo de atividade">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-a="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${t}</button>`).join("")}</div><div id="prF"></div></section>
    <section class="painel prop"><h2>Sala</h2><div class="linha"><label class="tg"><input type="checkbox" data-k="chat"> Chat aberto</label><label class="tg"><input type="checkbox" data-k="ranking"> Mostrar os pontos à turma</label></div>
      <div class="linha" style="margin-top:10px"><label class="tg"><input type="checkbox" id="prPa"> Papéis da equipe</label><button type="button" class="btn peq" id="prGi">Girar os papéis</button></div>
      <p class="dica">Com grupos formados, cada pessoa recebe um papel: Calculista, Organizador das cartas, Investigador, Verificador científico ou Relator. “Girar” passa cada um para o papel seguinte.</p>
      <form id="prV" class="av-f" style="margin-top:10px"><label class="campo">Link da videochamada<input type="url" maxlength="300" placeholder="https://meet.google.com/…"></label><button class="btn">Salvar o link</button></form><p class="dica">Crie a chamada no Google Meet, Jitsi, Zoom, Teams ou Conferência Web e cole o endereço. A turma abre em outra aba. A imagem e o som ficam nesse serviço, não no RadioLab.</p></section>`;
  const F = $("#prF"), tempo = () => `<label class="campo">Tempo<select data-tm>${TEMPOS.map(([s, t]) => `<option value="${s}">${t}</option>`).join("")}</select></label>`, sg = () => S.E.config.grupos;
  const modo = t => `<label class="campo">Quem faz<select data-md><option value="cada">${t}</option><option value="grupo" ${sg() ? "" : "disabled"}>Cada grupo${sg() ? "" : " (forme os grupos antes)"}</option></select></label>`;
  const lancar = async (tipo, dados, titulo = "") => { const a = S.E.atv; if (a && a.fase === "aberta" && ["perg", "enq", "serie"].includes(a.tipo) && !await confirmar("Trocar de atividade?", "<p>A atividade atual ainda não foi corrigida. Se trocar agora, ela termina sem pontos.</p>", "Trocar")) return; if (await S.mandar("lancar", { tipo, titulo, dados, modo: $("[data-md]", F) ? $("[data-md]", F).value : "cada", tempo_s: $("[data-tm]", F) ? +$("[data-tm]", F).value : 0 })) $("#avP").scrollIntoView({ block: "start" }); };

  const FORMA = {
    modelo(){
      F.innerHTML = `<form class="av-f"><label class="campo">Nuclídeo<select data-s>${opcoesNuclideos(D, "u-238")}</select></label><button class="btn pri">Apresentar em 3D</button></form><p class="dica">Todos veem o mesmo núcleo. Depois você mostra, para todos ao mesmo tempo, cada emissão que ele pode fazer.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const id = $("[data-s]", F).value; lancar("modelo", { id }, D.porId.get(id).nome); };
    },
    conteudo(){
      const og = (t, L) => `<optgroup label="${t}">${L.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join("")}</optgroup>`;
      F.innerHTML = `<form class="av-f"><label class="campo">Conteúdo<select data-s>${MUNDOS.map(m => og(`Mundo ${m.n}: ${m.t}`, [[`jornada/${m.n}`, `O mundo inteiro`], ...UNIDADES.filter(u => u.m === m.n).map(u => [`unidade/${u.id}`, u.t])])).join("")}${og("Laboratório Virtual", EXPERIMENTOS.map(x => [`laboratorio/${x.id}`, x.t]))}${og("Investigações", INVESTIGACOES.map(x => [`investigar/${x.id}`, x.t]))}${og("Mundo Real", MUNDO.map(x => [`mundoreal/${x.id}`, x.t]))}${og("Outras páginas", PAGINAS)}</select></label><label class="campo">Recado (opcional)<input type="text" maxlength="300" data-p placeholder="Façam a simulação e anotem a meia-vida."></label><button class="btn pri">Compartilhar</button></form>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const r = $("[data-s]", F).value; lancar("conteudo", { rota: r, p: $("[data-p]", F).value }, tituloDe(r, D)); };
    },
    async perg(){
      F.innerHTML = `<div class="av-f"><label class="campo">Questões do banco<select data-u><option value="">Escrever a minha</option>${TEMAS.map(t => `<option value="${t.id}">${esc(t.t)}</option>`).join("")}</select></label>${tempo()}</div><div data-q></div>`;
      const s = $("[data-u]", F); s.value = tm; const ver = async () => {
        tm = s.value; const q = $("[data-q]", F); if (!tm) return minha(q); q.innerHTML = `<p class="dica">Carregando…</p>`;
        if (!Q) { const B = await import("./banco/indice.js"); Q = B.banco(D).filter(x => (x.formato === "multipla" || x.formato === "vf") && Array.isArray(x.op) && Number.isInteger(x.c)); }
        if (tm !== s.value || !q.isConnected) return; const L = Q.filter(x => x.tema === tm).sort((a, b) => a.nivel - b.nivel).slice(0, 40);
        q.innerHTML = `<ul class="qs">${L.map((x, i) => `<li><div><b>${esc(x.enun)}</b><small>Nível ${x.nivel} · ${x.formato === "vf" ? "verdadeiro ou falso" : "múltipla escolha"}</small><details><summary>Ver alternativas e resposta</summary><ul>${x.op.map((o, k) => `<li>${esc(o)}${k === x.c ? " <b>(certa)</b>" : ""}</li>`).join("")}</ul></details></div><button type="button" class="btn peq pri" data-i="${i}">Enviar</button></li>`).join("")}</ul><p class="dica">A ordem das alternativas é sorteada na hora do envio (menos no verdadeiro ou falso). A resposta só aparece quando você corrige, e a correção é feita no servidor.</p>`;
        $$("[data-i]", q).forEach(b => b.onclick = () => { const x = L[+b.dataset.i], o = x.fixa ? x.op.map((t, k) => [t, k === x.c]) : embaralhar(x.op.map((t, k) => [t, k === x.c])); lancar("perg", { p: x.enun, op: o.map(y => y[0]), certa: o.findIndex(y => y[1]), ex: x.res || "" }, TEMAS.find(t => t.id === tm).t); });
      }; s.onchange = ver; ver();
    },
    enq(){
      F.innerHTML = `<div class="linha" style="margin-bottom:12px">${ENQUETES.map((e, i) => `<button type="button" class="btn peq" data-i="${i}">${e[0]}</button>`).join("")}</div><form class="av-f col"><label class="campo">Ou escreva a sua pergunta<input type="text" maxlength="300" data-p required></label>${[1, 2, 3, 4].map(i => `<label class="campo">Opção ${i}${i > 2 ? " (opcional)" : ""}<input type="text" maxlength="200" data-o ${i < 3 ? "required" : ""}></label>`).join("")}<button class="btn pri">Enviar a enquete</button></form>`;
      $$("[data-i]", F).forEach(b => b.onclick = () => { const e = ENQUETES[+b.dataset.i]; lancar("enq", { p: e[0], op: e[1] }); });
      $("form", F).onsubmit = e => { e.preventDefault(); lancar("enq", { p: $("[data-p]", F).value, op: $$("[data-o]", F).map(i => i.value.trim()).filter(Boolean) }); };
    },
    serie(){
      F.innerHTML = `<form class="av-f"><label class="campo">Desafio<select data-s>${DESAFIOS.map(d => `<option value="${d.id}">${esc(d.t)}</option>`).join("")}</select></label>${modo("Cada pessoa")}${tempo()}<label class="campo larga">Recado (opcional)<input type="text" maxlength="300" data-p placeholder="O Calculista confere A e Z a cada passo."></label><button class="btn pri">Enviar o desafio</button></form><p class="dica">A turma põe as emissões uma a uma. O servidor confere se a série chega ao núcleo final, pelas leis de conservação do número de massa e da carga. Em grupo, uma pessoa por vez fica com a caneta.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const d = DESAFIOS.find(x => x.id === $("[data-s]", F).value); lancar("serie", { d: d.id, p: $("[data-p]", F).value }, d.t); };
    },
    cartas(){
      F.innerHTML = `<form class="av-f"><fieldset class="campo larga"><legend>De que pranchas</legend><div class="linha">${PRANCHAS.map((p, i) => `<label class="tg"><input type="checkbox" data-pr="${p.id}" ${i ? "" : "checked"}> ${esc(p.nome)}</label>`).join("")}</div></fieldset><label class="campo">Cartas para cada um<select data-qk>${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>${modo("Cada pessoa")}<label class="campo larga">O que fazer com as cartas<input type="text" maxlength="300" data-p placeholder="Juntem as cartas do grupo na ordem da série."></label><button class="btn pri">Distribuir</button></form><p class="dica">O sorteio é feito no servidor: cada pessoa (ou grupo) vê só as próprias cartas, e elas não mudam se a página recarregar.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const pr = $$("[data-pr]", F).filter(c => c.checked).map(c => c.dataset.pr), ids = ORIGINAIS.filter(c => pr.some(p => c.cod.startsWith(p + "-"))).map(c => c.cod), k = +$("[data-qk]", F).value; if (ids.length < k) return toast("Escolha pelo menos uma prancha.", "info"); lancar("cartas", { ids, k, p: $("[data-p]", F).value }); };
    },
    quadro(){
      F.innerHTML = `<form class="av-f"><label class="campo">O que a turma vai fazer no quadro<input type="text" maxlength="300" data-p placeholder="Desenhem o caminho do U-238 até o Ra-226."></label>${modo("A turma toda, no mesmo quadro")}<button class="btn pri">Abrir o quadro</button></form>`;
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
  $("#prPa").onchange = e => { if (e.target.checked && !sg()) toast("Forme os grupos para os papéis aparecerem.", "info"); S.mandar("papeis", { ligar: e.target.checked ? 1 : 0 }); };
  $("#prGi").onclick = () => S.mandar("papeis", { girar: 1 });
  $("#prV").onsubmit = async e => { e.preventDefault(); if (await S.mandar("config", { video: $("#prV input").value.trim() })) toast($("#prV input").value.trim() ? "Link enviado para a turma." : "Link retirado.", "ok"); };
  abrir(aba); $("#prV input").value = S.E.config.video; let ng = sg(), kG = "";

  /* pessoas e grupos */
  function pessoas(){
    const E = S.E, G = $("#avGe"), on = new Set(E.on || []), P = E.participantes.slice().sort((a, b) => b.mao - a.mao || a.grupo - b.grupo || a.nome.localeCompare(b.nome, "pt")), k = JSON.stringify([P, [...on].sort(), E.config.grupos]); if (k === kG || G.contains(document.activeElement) && document.activeElement.matches("select")) return; kG = k;
    const abertos = new Set($$("details[open]", G).map(d => d.dataset.p)), maos = P.filter(p => p.mao).length, foco = document.activeElement && G.contains(document.activeElement) ? document.activeElement.id : "";
    G.innerHTML = `<h2>${P.length === 1 ? "1 pessoa na sala" : P.length + " pessoas na sala"}</h2><div class="linha gr-f"><label class="sr" for="geN">Quantidade de grupos</label><select id="geN" class="ferr">${[[0, "Sem grupos"], ...[2, 3, 4, 5, 6, 7, 8].map(n => [n, n + " grupos"])].map(([n, t]) => `<option value="${n}" ${n === E.config.grupos ? "selected" : ""}>${t}</option>`).join("")}</select><button type="button" class="btn peq" id="geS">${E.config.grupos ? "Sortear de novo" : "Formar grupos"}</button>${maos ? `<button type="button" class="btn peq" id="geM">Baixar as mãos (${maos})</button>` : ""}</div>
      ${P.length ? `<ul class="pes h">${P.map(p => `<li><details data-p="${p.id}" ${abertos.has(String(p.id)) ? "open" : ""}><summary><i class="${on.has(p.id) ? "on" : ""}" title="${on.has(p.id) ? "conectado" : "sem sinal há alguns segundos"}"></i><span>${esc(p.nome)}${on.has(p.id) ? "" : `<span class="sr"> (sem sinal)</span>`}</span>${p.mao ? `<span role="img" aria-label="mão levantada">✋</span>` : ""}${p.ajustes.length || p.fator > 1 ? `<span role="img" aria-label="usa ajustes de acessibilidade">♿</span>` : ""}${etq(p.grupo)}${p.papel ? `<small class="gr-p">${esc(p.papel)}</small>` : ""}${p.fez ? `<b class="ok" aria-label="já respondeu">✓</b>` : ""}</summary><p class="dica">${p.ac} de ${p.n} acertos, ${p.pts} pontos.${p.ajustes.length ? ` Ajustes ligados: ${p.ajustes.map(a => AJ[a] || a).join(", ")}.` : ""}${p.fator > 1 ? ` Tempo × ${String(p.fator).replace(".", ",")}.` : ""}</p><div class="linha">${E.config.grupos ? `<label class="campo">Grupo<select data-mv="${p.id}">${p.grupo ? "" : `<option value="">—</option>`}${Array.from({ length: E.config.grupos }, (_, i) => `<option value="${i + 1}" ${p.grupo === i + 1 ? "selected" : ""}>Grupo ${i + 1}</option>`).join("")}</select></label>` : ""}<button type="button" class="btn peq" data-rm="${p.id}">Retirar da sala</button></div></details></li>`).join("")}</ul>` : `<p class="dica">Ninguém entrou ainda.</p>`}`;
    if (foco && $("#" + foco)) $("#" + foco).focus();
    $("#geS").onclick = async () => { const n = +$("#geN").value || (E.config.grupos ? 0 : 2); if (!P.length) return toast("Espere a turma entrar para formar os grupos.", "info"); await S.mandar("sortear", { grupos: n }); };
    $("#geN").onchange = e => { if (E.config.grupos || +e.target.value) S.mandar("sortear", { grupos: +e.target.value }); e.target.blur(); };
    if ($("#geM")) $("#geM").onclick = () => S.mandar("maos"); $$("[data-mv]", G).forEach(s => s.onchange = () => { s.blur(); if (+s.value) S.mandar("mover", { usuario_id: +s.dataset.mv, grupo: +s.value }); });
    $$("[data-rm]", G).forEach(b => b.onclick = async () => { const p = P.find(x => x.id === +b.dataset.rm); if (await confirmar("Retirar da sala?", `<p>${esc(p.nome)} sai agora e não consegue voltar a esta aula.</p>`, "Retirar")) S.mandar("remover", { usuario_id: p.id }); });
  }
  return { presenca: pessoas, atualizar(E){ $$("[data-k]", el).forEach(i => { i.checked = E.config[i.dataset.k]; }); $("#prPa").checked = !!E.config.papeis; $("#prGi").disabled = !E.config.papeis || !E.config.grupos; if (E.config.grupos !== ng) { ng = E.config.grupos; if (["serie", "cartas", "quadro"].includes(aba)) abrir(aba); } pessoas(); } };
}
