/* Ludo das Ligações Químicas · painel de quem conduz a aula (Etapa 5): propor atividades, grupos, papéis da equipe, participantes e ajustes da sala.
   Adaptado de particulasradioativas/js/sala-host.js, com os conteúdos do Ludo: moléculas em 3D, módulos do Aprender, LabLigações, banco de questões e cartas. */
import { $, $$, esc, toast, confirmar, embaralhar, AJ } from "./comum.js";
import { MODULOS } from "./conteudo/modulos.js";
import { QUESTOES } from "./conteudo/questoes.js";
import { NIVEIS } from "./conteudo/regras-questoes.js";
import { CARTAS, PARTES, TEMAS } from "./cartas.js";
import { LAB } from "./turmas.js";
import { TIPOS, etq, tituloDe, DESAFIOS, PAGINAS, tituloDesafio } from "./aula-pecas.js";

const ENQUETES = [["Deu para entender?", ["Entendi bem", "Entendi em parte", "Ainda não entendi"]], ["Que ritmo prefere?", ["Mais devagar", "Está bom assim", "Pode acelerar"]], ["O que fazemos agora?", ["Mais um exemplo", "Uma questão", "Montar uma fórmula"]], ["Que ligação ainda confunde?", ["Iônica", "Covalente", "Metálica", "Forças intermoleculares"]]];
const TEMPOS = [[0, "Sem tempo"], [60, "1 minuto"], [120, "2 minutos"], [180, "3 minutos"], [300, "5 minutos"], [600, "10 minutos"]];
const ICO = { modelo: "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 6m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 20m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 7l3.500 3.500M17 7l-3.500 3.500M12 14v4", conteudo: "M5 4h14v16H5ZM8 8h8M8 12h8M8 16h5", perg: "M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500v.01", enq: "M5 20v-7M12 20V5M19 20v-10",
  formula: "M4 7h6M7 4v6M14 7h6M5 17h4M15 14v6M12 14v6M18 14v6", cartas: "M6 5h9v13H6ZM9 3h9v13", quadro: "M4 5h16v12H4ZM7 13l3-4 3 3 4-4" };
/* o banco na sala: só múltipla escolha e verdadeiro ou falso, que cabem em alternativas */
const BANCO = QUESTOES.filter(q => q.f === "me" || q.f === "vf");
const opsDe = q => q.f === "vf" ? [["Verdadeiro", q.v === true], ["Falso", q.v === false]] : embaralhar(q.a.map((t, k) => [t, k === 0]));

export function painel(el, S){
  let aba = "perg", tm = "ionica", mols = null;
  el.innerHTML = `<section class="au-painel au-prop" aria-labelledby="prT"><h2 id="prT">Propor uma atividade</h2><div class="au-prop-a" role="group" aria-label="Tipo de atividade">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" data-a="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${t}</button>`).join("")}</div><div id="prF"></div></section>
    <section class="au-painel au-prop"><h2>Sala</h2><div class="linha"><label class="ck"><input type="checkbox" data-k="chat"> Chat aberto</label><label class="ck"><input type="checkbox" data-k="ranking"> Mostrar os pontos à turma</label></div>
      <div class="linha" style="margin-top:10px"><label class="ck"><input type="checkbox" id="prPa"> Papéis da equipe</label><button type="button" class="bt sec mini-bt" id="prGi">Girar os papéis</button></div>
      <p class="mini">Com grupos formados, cada pessoa recebe um papel: Leitor, Calculista das cargas, Verificador científico, Organizador das cartas ou Relator. “Girar” passa cada um para o papel seguinte.</p>
      <form id="prV" class="au-f" style="margin-top:10px"><label class="campo">Link da videochamada<input type="url" maxlength="300" placeholder="https://meet.google.com/…"></label><button class="bt sec">Salvar o link</button></form><p class="mini">Crie a chamada no Google Meet, Jitsi, Zoom, Teams ou Conferência Web e cole o endereço. A turma abre em outra aba. A imagem e o som ficam nesse serviço, não no Ludo.</p></section>`;
  const F = $("#prF"), tempo = () => `<label class="campo">Tempo<select data-tm>${TEMPOS.map(([s, t]) => `<option value="${s}">${t}</option>`).join("")}</select></label>`, sg = () => S.E.config.grupos;
  const modo = t => `<label class="campo">Quem faz<select data-md><option value="cada">${t}</option><option value="grupo" ${sg() ? "" : "disabled"}>Cada grupo${sg() ? "" : " (forme os grupos antes)"}</option></select></label>`;
  const lancar = async (tipo, dados, titulo = "") => { const a = S.E.atv; if (a && a.fase === "aberta" && ["perg", "enq", "formula"].includes(a.tipo) && !await confirmar("Trocar de atividade?", "<p>A atividade atual ainda não foi corrigida. Se trocar agora, ela termina sem pontos.</p>", "Trocar")) return; if (await S.mandar("lancar", { tipo, titulo, dados, modo: $("[data-md]", F) ? $("[data-md]", F).value : "cada", tempo_s: $("[data-tm]", F) ? +$("[data-tm]", F).value : 0 })) $("#auP").scrollIntoView({ block: "start" }); };
  const og = (t, L) => `<optgroup label="${esc(t)}">${L.map(([v, n]) => `<option value="${esc(v)}">${esc(n)}</option>`).join("")}</optgroup>`;
  const catalogo = async () => mols || (mols = await (await import("./moleculas.js")).catalogo());

  const FORMA = {
    async modelo(){
      F.innerHTML = `<p class="mini">Carregando as moléculas…</p>`; const C = await catalogo(); if (aba !== "modelo") return;
      F.innerHTML = `<form class="au-f"><label class="campo">Molécula<select data-s>${C.grupos.map(([n, ids]) => og(n, ids.filter(k => !C.todas[k].cristal).map(k => [k, `${C.todas[k].formula}${C.todas[k].nome ? " · " + C.todas[k].nome : ""}`]))).join("")}</select></label><button class="bt">Apresentar em 3D</button></form><p class="mini">Todos veem a mesma molécula e giram cada um a sua, com RA e RV nos botões da cena.</p>`;
      $("[data-s]", F).value = C.todas.h2o ? "h2o" : $("[data-s]", F).value;
      $("form", F).onsubmit = e => { e.preventDefault(); const id = $("[data-s]", F).value; lancar("modelo", { id }, C.todas[id].formula); };
    },
    async conteudo(){
      const C = await catalogo().catch(() => ({ todas: {}, grupos: [] })); if (aba !== "conteudo") return;
      F.innerHTML = `<form class="au-f"><label class="campo">Conteúdo<select data-s>${og("Aprender Ligações Químicas", MODULOS.map(m => [`aprender/${m.id}`, `${m.n}. ${m.titulo}`]))}${og("LabLigações", Object.entries(LAB).map(([k, n]) => [`lab/${k}`, n]))}${og("Moléculas em 3D", C.grupos.flatMap(([, ids]) => ids).filter(k => !C.todas[k].cristal).map(k => [`moleculas/${k}`, C.todas[k].formula]))}${og("Outras páginas", PAGINAS)}</select></label><label class="campo">Recado (opcional)<input type="text" maxlength="300" data-p placeholder="Leiam a seção e anotem uma dúvida."></label><button class="bt">Compartilhar</button></form>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const r = $("[data-s]", F).value; lancar("conteudo", { rota: r, p: $("[data-p]", F).value }, tituloDe(r, C.todas)); };
    },
    perg(){
      F.innerHTML = `<div class="au-f"><label class="campo">Questões do banco<select data-u><option value="">Escrever a minha</option>${Object.entries(TEMAS).map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join("")}</select></label>${tempo()}</div><div data-q></div>`;
      const s = $("[data-u]", F); s.value = tm; const ver = () => {
        tm = s.value; const q = $("[data-q]", F); if (!tm) return minha(q);
        const L = BANCO.filter(x => x.t === tm).sort((a, b) => a.n - b.n || a.id.localeCompare(b.id)).slice(0, 60);
        q.innerHTML = L.length ? `<ul class="au-qs">${L.map((x, i) => `<li><div><b>${esc(x.p)}</b><small>${esc(NIVEIS[x.n])} · ${x.f === "vf" ? "verdadeiro ou falso" : "múltipla escolha"}</small><details><summary>Ver a resposta</summary><p>${x.f === "vf" ? (x.v ? "Verdadeiro" : "Falso") : esc(x.a[0])}</p></details></div><button type="button" class="bt mini-bt" data-i="${i}">Enviar</button></li>`).join("")}</ul><p class="mini">A ordem das alternativas é sorteada na hora do envio (menos no verdadeiro ou falso). A resposta só aparece quando você corrige, e a correção é feita no servidor.</p>` : `<p class="mini">Nenhuma questão deste tema cabe na sala.</p>`;
        $$("[data-i]", q).forEach(b => b.onclick = () => { const x = L[+b.dataset.i], o = opsDe(x); lancar("perg", { p: x.p, op: o.map(y => y[0]), certa: o.findIndex(y => y[1]), ex: x.e || "" }, TEMAS[tm]); });
      }; s.onchange = ver; ver();
    },
    enq(){
      F.innerHTML = `<div class="linha" style="margin-bottom:12px">${ENQUETES.map((e, i) => `<button type="button" class="bt sec mini-bt" data-i="${i}">${e[0]}</button>`).join("")}</div><form class="au-f col"><label class="campo">Ou escreva a sua pergunta<input type="text" maxlength="300" data-p required></label>${[1, 2, 3, 4].map(i => `<label class="campo">Opção ${i}${i > 2 ? " (opcional)" : ""}<input type="text" maxlength="200" data-o ${i < 3 ? "required" : ""}></label>`).join("")}<button class="bt">Enviar a enquete</button></form>`;
      $$("[data-i]", F).forEach(b => b.onclick = () => { const e = ENQUETES[+b.dataset.i]; lancar("enq", { p: e[0], op: e[1] }); });
      $("form", F).onsubmit = e => { e.preventDefault(); lancar("enq", { p: $("[data-p]", F).value, op: $$("[data-o]", F).map(i => i.value.trim()).filter(Boolean) }); };
    },
    formula(){
      F.innerHTML = `<form class="au-f"><label class="campo">Composto<select data-s>${DESAFIOS.map(d => `<option value="${d.id}">${esc(tituloDesafio(d))}</option>`).join("")}</select></label>${modo("Cada pessoa")}${tempo()}<label class="campo au-larga">Recado (opcional)<input type="text" maxlength="300" data-p placeholder="O Calculista das cargas confere a soma antes de entregar."></label><button class="bt">Enviar o desafio</button></form><p class="mini">A turma escolhe quantos cátions e quantos ânions. O servidor confere se a carga total dá zero com os menores índices. Em grupo, uma pessoa por vez fica com a caneta.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const d = DESAFIOS.find(x => x.id === $("[data-s]", F).value); lancar("formula", { d: d.id, p: $("[data-p]", F).value }, d.t); };
    },
    cartas(){
      F.innerHTML = `<form class="au-f"><fieldset class="campo au-larga"><legend>De que partes do baralho</legend><div class="linha">${Object.entries(PARTES).map(([k, n]) => `<label class="ck"><input type="checkbox" data-pr="${k}" ${k === "1" || k === "2" ? "checked" : ""}> ${esc(n)}</label>`).join("")}</div></fieldset><label class="campo">Cartas para cada um<select data-qk>${[1, 2, 3, 4, 5, 6].map(n => `<option ${n === 3 ? "selected" : ""}>${n}</option>`).join("")}</select></label>${modo("Cada pessoa")}<label class="campo au-larga">O que fazer com as cartas<input type="text" maxlength="300" data-p placeholder="Leiam a carta em voz alta e respondam juntos antes de abrir a resposta."></label><button class="bt">Distribuir</button></form><p class="mini">O sorteio é feito no servidor: cada pessoa (ou grupo) vê só as próprias cartas, e elas não mudam se a página recarregar.</p>`;
      $("form", F).onsubmit = e => { e.preventDefault(); const pr = $$("[data-pr]", F).filter(c => c.checked).map(c => +c.dataset.pr), ids = CARTAS.filter(c => pr.includes(c.parte)).map(c => c.id), k = +$("[data-qk]", F).value; if (ids.length < k) return toast("Escolha pelo menos uma parte do baralho.", "info"); lancar("cartas", { ids, k, p: $("[data-p]", F).value }); };
    },
    quadro(){
      F.innerHTML = `<form class="au-f"><label class="campo">O que a turma vai fazer no quadro<input type="text" maxlength="300" data-p placeholder="Desenhem a estrutura de Lewis da água."></label>${modo("A turma toda, no mesmo quadro")}<button class="bt">Abrir o quadro</button></form>`;
      $("form", F).onsubmit = e => { e.preventDefault(); lancar("quadro", { p: $("[data-p]", F).value }); };
    }
  };
  function minha(q){
    q.innerHTML = `<form class="au-f col"><label class="campo">Pergunta<textarea rows="2" maxlength="600" data-p required></textarea></label>${[0, 1, 2, 3].map(i => `<div class="au-alt"><label class="ck"><input type="radio" name="prC" value="${i}" ${i ? "" : "checked"}> Certa</label><label class="campo">Alternativa ${i + 1}${i > 1 ? " (opcional)" : ""}<input type="text" maxlength="300" data-o ${i < 2 ? "required" : ""}></label></div>`).join("")}<label class="campo">Explicação, mostrada na correção<input type="text" maxlength="600" data-e></label><button class="bt">Enviar a pergunta</button></form>`;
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
    const E = S.E, G = $("#auGe"), on = new Set(E.on || []), P = E.participantes.slice().sort((a, b) => b.mao - a.mao || a.grupo - b.grupo || a.nome.localeCompare(b.nome, "pt")), k = JSON.stringify([P, [...on].sort(), E.config.grupos]); if (k === kG || G.contains(document.activeElement) && document.activeElement.matches("select")) return; kG = k;
    const abertos = new Set($$("details[open]", G).map(d => d.dataset.p)), maos = P.filter(p => p.mao).length, foco = document.activeElement && G.contains(document.activeElement) ? document.activeElement.id : "";
    G.innerHTML = `<h2>${P.length === 1 ? "1 pessoa na sala" : P.length + " pessoas na sala"}</h2><div class="linha au-grf"><label class="sr" for="geN">Quantidade de grupos</label><select id="geN" class="au-sel">${[[0, "Sem grupos"], ...[2, 3, 4, 5, 6, 7, 8].map(n => [n, n + " grupos"])].map(([n, t]) => `<option value="${n}" ${n === E.config.grupos ? "selected" : ""}>${t}</option>`).join("")}</select><button type="button" class="bt sec mini-bt" id="geS">${E.config.grupos ? "Sortear de novo" : "Formar grupos"}</button>${maos ? `<button type="button" class="bt sec mini-bt" id="geM">Baixar as mãos (${maos})</button>` : ""}</div>
      ${P.length ? `<ul class="au-pes h">${P.map(p => `<li><details data-p="${p.id}" ${abertos.has(String(p.id)) ? "open" : ""}><summary><i class="${on.has(p.id) ? "on" : ""}" title="${on.has(p.id) ? "conectado" : "sem sinal há alguns segundos"}"></i><span>${esc(p.nome)}${on.has(p.id) ? "" : `<span class="sr"> (sem sinal)</span>`}</span>${p.mao ? `<span role="img" aria-label="mão levantada">✋</span>` : ""}${p.ajustes.length || p.fator > 1 ? `<span role="img" aria-label="usa ajustes de acessibilidade">♿</span>` : ""}${etq(p.grupo)}${p.papel ? `<small class="au-gp">${esc(p.papel)}</small>` : ""}${p.fez ? `<b class="au-fez" aria-label="já respondeu">✓</b>` : ""}</summary><p class="mini">${p.ac} de ${p.n} acertos, ${p.pts} pontos.${p.ajustes.length ? ` Ajustes ligados: ${p.ajustes.map(a => AJ[a] || a).join(", ")}.` : ""}${p.fator > 1 ? ` Tempo × ${String(p.fator).replace(".", ",")}.` : ""}</p><div class="linha">${E.config.grupos ? `<label class="campo">Grupo<select data-mv="${p.id}">${p.grupo ? "" : `<option value="">—</option>`}${Array.from({ length: E.config.grupos }, (_, i) => `<option value="${i + 1}" ${p.grupo === i + 1 ? "selected" : ""}>Grupo ${i + 1}</option>`).join("")}</select></label>` : ""}<button type="button" class="bt sec mini-bt" data-rm="${p.id}">Retirar da sala</button></div></details></li>`).join("")}</ul>` : `<p class="mini">Ninguém entrou ainda.</p>`}`;
    if (foco && $("#" + foco)) $("#" + foco).focus();
    $("#geS").onclick = async () => { const n = +$("#geN").value || (E.config.grupos ? 0 : 2); if (!P.length) return toast("Espere a turma entrar para formar os grupos.", "info"); await S.mandar("sortear", { grupos: n }); };
    $("#geN").onchange = e => { if (E.config.grupos || +e.target.value) S.mandar("sortear", { grupos: +e.target.value }); e.target.blur(); };
    if ($("#geM")) $("#geM").onclick = () => S.mandar("maos"); $$("[data-mv]", G).forEach(s => s.onchange = () => { s.blur(); if (+s.value) S.mandar("mover", { usuario_id: +s.dataset.mv, grupo: +s.value }); });
    $$("[data-rm]", G).forEach(b => b.onclick = async () => { const p = P.find(x => x.id === +b.dataset.rm); if (await confirmar("Retirar da sala?", `<p>${esc(p.nome)} sai agora e não consegue voltar a esta aula.</p>`, "Retirar")) S.mandar("remover", { usuario_id: p.id }); });
  }
  return { presenca: pessoas, atualizar(E){ $$("[data-k]", el).forEach(i => { i.checked = E.config[i.dataset.k]; }); $("#prPa").checked = !!E.config.papeis; $("#prGi").disabled = !E.config.papeis || !E.config.grupos; if (E.config.grupos !== ng) { ng = E.config.grupos; if (["formula", "cartas", "quadro"].includes(aba)) abrir(aba); } pessoas(); } };
}
