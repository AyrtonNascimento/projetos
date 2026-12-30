/* Roletas do NOX · a partida: gira a roda em tela cheia, mostra a carta, recebe o NOX e guarda os elétrons. #/jogar, #/jogar/3 ou #/jogar/t.CODIGO (roleta do professor)
   As regras ficam em nox/partida.js. A partida vive na memória: dá para abrir a tabela e voltar. */
import { $, $$ } from "../../geometriamolecular/js/util.js";
import { ROLETAS, NIVEIS, TEMATICAS, TODAS_ROLETAS, roletaSVG } from "./nox/roletas.js";
import { rodaDoCodigo } from "./nox/oficina.js";
import * as R from "./nox/partida.js";
import { correcao, DISTINTAS } from "./nox/cartas.js";
import { TODAS as porId, perguntaDe as pergunta, corpoDe as htmlDe, falaCorpo, dicasDe as dicas, respostaTxt, textoDe } from "./nox/extras.js";
import { sinal } from "./nox/quimica.js";
import { calmo, comSom, definirSom, botaoSom, trilha, tocar, confete, suporta3D } from "./festa.js";
import { capturarPartida } from "./cap.js";

export const CORES = ["#5cc8ff", "#ffe100", "#aede00", "#ff8cff", "#ff9d4d", "#c9a2ff", "#7af0c8", "#ff8f8a", "#ffffff", "#c8b27a"];
export const BAU = `<svg class="bau" viewBox="0 0 48 40" aria-hidden="true"><path d="M4 18a12 12 0 0 1 12-14h16a12 12 0 0 1 12 14Z" fill="#a8621f" stroke="#3b1d05" stroke-width="2.5"/><path d="M4 18h40v18H4Z" fill="#8a4a12" stroke="#3b1d05" stroke-width="2.5"/><path d="M4 18h40" stroke="#ffd21c" stroke-width="4"/><rect x="18" y="13" width="12" height="13" rx="3" fill="#ffd21c" stroke="#3b1d05" stroke-width="2"/><text x="24" y="23" font-size="8.5" font-weight="900" text-anchor="middle" fill="#3b1d05" font-family="Arial">e⁻</text></svg>`;
const PROF = new Map(), acha = v => TODAS_ROLETAS[v] || PROF.get(v); // roletas do professor abertas por link ou guardadas na conta
let J = null, escolha = null, cfg = { modo: "individual", grupos: 3, nivel: 1, dur: "r10", pontos: "tabela", tentativas: 3, variante: "figura" };

export function montar(el, ctx, [nivelUrl]){
  const P = ctx.progresso.dados, fala = t => { if (ctx.mago) ctx.mago.dizer(t); }; let vivo = true, cena = null, relogio = 0, ocupado = false, angulo = 0, soltar = null, soltaSom = () => {}, parou = "";
  let recado = ""; const recebe = c => { const x = rodaDoCodigo(c); PROF.set(x.id, x); return x.id; };
  P.minhas.forEach(m => { try { recebe(m[1]); } catch (e) { /* código antigo: não entra na lista */ } });
  if (/^t\./.test(nivelUrl || "")) try { nivelUrl = recebe(nivelUrl); } catch (e) { recado = `${e.message} Peça o link de novo a quem o enviou, ou escolha uma roleta abaixo.`; }
  if (acha(nivelUrl) && (!J || J.fim)) cfg.nivel = acha(nivelUrl).id; if (!acha(cfg.nivel)) cfg.nivel = 1;
  el.innerHTML = `<div class="cab"><h1>Gire a roleta</h1><p>Descubra o número de oxidação (NOX) e guarde elétrons no baú.</p></div><div class="cap-jogo" id="pjCap"></div><div id="pj"></div>`;
  const C = $("#pj", el), so = () => J.cfg.quem === 1, time = i => J.cfg.modo === "dupla" ? `Jogador ${i + 1}` : `Grupo ${"ABCDEFGHIJ"[i]}`, eletrons = n => `${n} ${Math.abs(n) === 1 ? "elétron" : "elétrons"}`;
  const cap = capturarPartida($("#pjCap"), olhar, () => "roletas-do-nox-partida");
  J && !J.fim ? mesa() : abertura();
  /* o que está na tela, para a foto e a gravação do administrador */
  function olhar(){
    if (!J) return null; const solo = J.cfg.quem === 1, nm = i => J.cfg.modo === "dupla" ? `Jogador ${i + 1}` : `Grupo ${"ABCDEFGHIJ"[i]}`, placar = J.times.map((t, i) => `${solo ? "Baú" : nm(i)}: ${t.e} e⁻`).join("   ");
    if (J.fim) return { titulo: "Resultado", placar: "", fim: R.classificar(J).slice(0, 6).map(t => `${solo ? "" : nm(t.i) + ": "}${t.e} elétrons, ${t.certas} ${t.certas === 1 ? "acerto" : "acertos"}`) };
    const c = ocupado ? null : J.carta, fim = J.fase === "acabou"; return { cena, titulo: ocupado ? parou || "Girando…" : J.R.nome, placar, carta: c && { cor: c.cor, pergunta: pergunta(c), texto: textoDe(c), linhas: fim ? [`Resposta: ${respostaTxt(c, c.certa)}`, ...c.conta.passos.slice(-3)] : c.A || (c.onde ? [c.onde] : []) } };
  }

  function abertura(){
    J = null; trilha("menu"); soltaSom(); const radio = (nome, v, t, d, on) => `<label><input type="radio" name="${nome}" value="${v}" ${on ? "checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`, op = (L, v) => L.map(([a, t]) => `<option value="${a}" ${String(a) === String(v) ? "selected" : ""}>${t}</option>`).join("");
    const doProf = PROF.size ? `<fieldset class="pj-modos pj-tem pj-prof"><legend>Roletas do professor</legend>${[...PROF.values()].map(x => `<label style="--c:${x.cor}"><input type="radio" name="nivel" value="${x.id}" ${x.id === cfg.nivel ? "checked" : ""}><span><b>${x.nome}</b><small>${x.quem}</small></span></label>`).join("")}</fieldset>` : "";
    C.innerHTML = `${recado ? `<p class="estado erro" role="alert">${recado}</p>` : ""}<form class="painel pj-ini" id="pjF0">${doProf}<fieldset class="pj-modos pj-rod"><legend>Roletas do jogo original</legend>${Object.values(ROLETAS).map(x => `<label><input type="radio" name="nivel" value="${x.id}" ${x.id === cfg.nivel ? "checked" : ""}><span>${roletaSVG(x)}<b>${x.nome}</b><small>${x.quem}</small></span></label>`).join("")}</fieldset>
      ${[["Níveis avançados", NIVEIS], ["Roletas temáticas", TEMATICAS]].map(([t, L]) => `<fieldset class="pj-modos pj-tem"><legend>${t}</legend>${L.map(x => `<label style="--c:${x.cor}"><input type="radio" name="nivel" value="${x.id}" ${x.id === cfg.nivel ? "checked" : ""}><span><b>${x.nome}</b><small>${x.quem}</small></span></label>`).join("")}</fieldset>`).join("")}
      <fieldset class="pj-modos"><legend>Como vão jogar?</legend>${[["individual", "Individual", "Uma pessoa, no seu ritmo."], ["dupla", "Dupla", "Dois jogadores, um de cada vez."], ["grupos", "Grupos", "De 2 a 10 grupos, um de cada vez."]].map(([v, t, d]) => radio("modo", v, t, d, v === cfg.modo)).join("")}</fieldset>
      <div class="pj-op"><label class="campo" id="pjNg">Número de grupos<select name="grupos">${op([2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => [i, i]), cfg.grupos)}</select></label>
        <label class="campo">A partida termina<select name="dur">${op([["r5", "depois de 5 rodadas"], ["r10", "depois de 10 rodadas"], ["r15", "depois de 15 rodadas"], ["m100", "com 100 elétrons no baú"], ["m200", "com 200 elétrons no baú"]], cfg.dur)}</select></label></div>
      <label class="pj-som"><input type="checkbox" name="som" ${comSom() ? "checked" : ""}> Jogar com som e música</label>
      <details class="pj-reg"><summary>Mudar as regras</summary><div class="pj-op"><label class="campo">Elétrons por acerto<select name="pontos">${op(Object.entries(R.PONTOS).map(([k, v]) => [k, v.nome]), cfg.pontos)}</select></label>
        <label class="campo">Tentativas por pergunta<select name="tentativas">${op([[1, "uma"], [3, "três"]], cfg.tentativas)}</select></label>
        <label class="campo" id="pjVa">Divisões da Roleta 3<select name="variante">${op([["figura", "um 3x e dois BOOM (figura)"], ["lista", "dois 3x e um BOOM (lista)"]], cfg.variante)}</select></label></div></details>
      <p class="linha"><button class="btn pri gr">Começar a partida</button><a class="btn" href="#/sala">Jogar com a turma, ao vivo</a><a class="btn" href="#/professor/roleta">Criar uma roleta</a></p>
      <details class="pj-reg"><summary>Como se joga</summary><ul class="pj-leg"><li><b>?</b> Pergunta verde ou vermelha: a mais simples.</li><li><b>2x</b> Pergunta azul: vale o dobro.</li><li><b>3x</b> Pergunta roxa: vale o triplo.</li><li><b>Passa a vez</b> e <b>BOOM!</b> A vez acaba sem pergunta.</li><li><b>Gire novamente</b> Mais um giro. Se cair nela outra vez, a vez acaba.</li></ul>
      <p class="dica">Os elétrons do baú são os pontos do jogo. Eles não medem a carga de uma substância. O baú nunca fica com menos de zero.</p></details></form>`;
    const F = $("#pjF0"), ve = () => { $("#pjNg").hidden = F.modo.value !== "grupos"; $("#pjVa").hidden = F.nivel.value !== "3"; }; ve();
    $$("input,select", F).forEach(x => { x.onchange = () => { if (x.name === "modo") F.tentativas.value = F.modo.value === "individual" ? 3 : 1; if (x.name === "som") definirSom(x.checked); ve(); }; });
    const sinc = () => { F.som.checked = comSom(); }; document.addEventListener("nox:som", sinc); soltaSom = () => document.removeEventListener("nox:som", sinc);
    F.onsubmit = e => { e.preventDefault(); cfg = { modo: F.modo.value, grupos: +F.grupos.value, nivel: acha(F.nivel.value).id, dur: F.dur.value, pontos: F.pontos.value, tentativas: +F.tentativas.value, variante: F.variante.value };
      const minha = PROF.get(cfg.nivel); if (minha) Object.values(minha.montes).flat().forEach(c => { if (c.propria) porId.set(c.id, c); });
      J = R.nova({ R: minha, modo: cfg.modo, quem: { individual: 1, dupla: 2 }[cfg.modo] || cfg.grupos, nivel: cfg.nivel, fim: cfg.dur[0] === "r" ? "rodadas" : "meta", total: +cfg.dur.slice(1), pontos: cfg.pontos, tentativas: cfg.tentativas, variante: cfg.variante });
      mesa(); C.scrollIntoView({ block: "start" }); $("#pjGira").focus({ preventScroll: true }); fala(so() ? "Aperte Girar e veja onde a seta para." : `${time(0)} começa. Aperte Girar!`); };
  }

  function mesa(){
    trilha("jogo"); soltaSom();
    C.innerHTML = `<div class="pj-barra"><p class="pj-vez" id="pjVez"></p><p class="linha"><button type="button" class="btn peq som-m" id="pjSom"></button>${document.fullscreenEnabled ? `<button type="button" class="btn peq" id="pjT">Tela cheia</button>` : ""}<button type="button" class="btn peq" id="pjE">Encerrar</button></p></div>
      <ul class="pj-pl" id="pjPl" aria-label="Baús de elétrons"></ul>
      <div class="pj-g" id="pjG"><section class="roda" id="pjRoda" aria-label="Roleta"><p class="roda-t" id="pjRt"></p><div class="roda-c" id="pjRc">${roletaSVG(J.R)}</div><p class="linha roda-b"><button type="button" class="btn pri gr" id="pjGira">Girar</button><button type="button" class="btn gr" id="pjSeg" hidden>Continuar</button></p></section>
      <div class="pj-d" id="pjD"></div></div><p class="sr" role="status" id="pjR"></p>`;
    soltaSom = botaoSom($("#pjSom"));
    if ($("#pjT")) $("#pjT").onclick = () => document.fullscreenElement ? document.exitFullscreen() : C.requestFullscreen().catch(() => {});
    $("#pjE").onclick = placar; $("#pjGira").onclick = giro; $("#pjSeg").onclick = () => soltar && soltar();
    if (suporta3D()) import("./cena3d.js").then(({ Cena }) => { if (!vivo || !J || !$("#pjRc") || ocupado) return; const c = $("#pjRc"); c.innerHTML = ""; cena = new Cena(c, { quem: "roda", R: J.R, rotulo: `${J.R.nome}: roda com ${J.R.setores.map(s => s.fala.toLowerCase()).join(", ")}.` }); }).catch(e => { console.error(e); if ($("#pjRc")) $("#pjRc").innerHTML = roletaSVG(J.R); });
    pinta();
  }
  /* placar, vez e a coluna da carta, conforme a fase */
  function pinta(){
    const { fim, total } = J.cfg; $("#pjVez").innerHTML = `${so() ? "" : `<i style="background:${CORES[J.vez]}"></i>Vez: <b>${time(J.vez)}</b> · `}Rodada ${J.rodada}${fim === "rodadas" ? ` de ${total}` : ` · meta: ${total} elétrons`}`;
    $("#pjPl").innerHTML = J.times.map((t, i) => `<li ${!so() && i === J.vez ? `aria-current="true"` : ""}>${so() ? "" : `<i style="background:${CORES[i]}"></i>${time(i)}`}${BAU}<b>${t.e}<span class="sr"> elétrons</span><span aria-hidden="true"> e⁻</span></b></li>`).join("");
    $("#pjRt").textContent = J.R.nome; const D = $("#pjD"), comCarta = !!J.carta; $("#pjG").classList.toggle("carta-on", comCarta); $("#pjGira").hidden = J.fase !== "girar"; $("#pjGira").textContent = J.regiro ? "Girar de novo" : "Girar";
    if (J.fase === "pergunta") questao(D); else if (J.fase === "acabou") fimDaVez(D); else D.innerHTML = J.regiro ? `<div class="painel pj-av"><h2>Gire novamente</h2><p>Você ganhou mais um giro. Se cair aqui outra vez, a vez acaba.</p></div>` : "";
  }

  async function giro(){
    if (ocupado || J.fase !== "girar") return; ocupado = true; const r = R.girar(J), box = $("#pjRoda"), bt = $("#pjGira"), seg = $("#pjSeg"), rt = $("#pjRt"); bt.hidden = true; rt.textContent = "Girando…"; parou = ""; if (!calmo()) tocar("gira");
    // a roda ocupa a tela inteira enquanto gira
    const cheia = !calmo(); if (cheia) { box.classList.add("cheia"); document.body.classList.add("sem-rola"); }
    if (cena) await cena.girar(r.i, () => tocar("tique"));
    else { const a = 360 / J.R.setores.length, d = $(".disco", box), alvo = ((-r.i * a) % 360 + 360) % 360; angulo += (cheia ? 1800 : 0) + (alvo - (angulo % 360) + 360) % 360; d.style.transition = cheia ? "transform 4s cubic-bezier(.12,.72,.18,1)" : "none"; d.style.transform = `rotate(${angulo}deg)`; if (cheia) await new Promise(f => setTimeout(f, 4050)); }
    if (!vivo || !J) return; const t = r.setor.tipo; tocar(r.setor.baralho ? "carta" : t); parou = `Parou em: ${r.setor.fala}`; rt.innerHTML = `Parou em: <b>${r.setor.fala}</b>`; diz(`A roleta parou em ${r.setor.fala}.`);
    if (cheia) { box.classList.add("parou", "p-" + t); seg.hidden = false; seg.focus({ preventScroll: true }); await new Promise(f => { soltar = f; relogio = setTimeout(f, 2200); }); clearTimeout(relogio); soltar = null; }
    if (!vivo || !J) return; seg.hidden = true; box.className = "roda"; document.body.classList.remove("sem-rola"); ocupado = false; escolha = null; pinta(); foca();
    if (J.fase === "pergunta") fala(J.carta.A ? "Leia com calma: a carta traz tudo de que você precisa." : J.carta.partes.length > 1 ? "Comece pelos elementos que têm regra fixa." : "Olhe se há carga na fórmula."); else if (J.fase === "girar") fala("Mais um giro! Boa sorte."); else fala(t === "boom" ? "BOOM! Acontece até com magos." : "Respire: na próxima rodada tem mais.");
  }
  const foca = () => { const b = $("#pjD [data-foco]") || $("#pjGira"); if (b && !b.hidden) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest", behavior: calmo() ? "auto" : "smooth" }); } }, diz = t => { const r = $("#pjR"); if (r) r.textContent = t; };
  const carta = (c, extra = "") => `<div class="ct ct-${c.cor}"><p>${pergunta(c)}</p><div class="fg${c.A ? " tx" : ""}" aria-hidden="true">${htmlDe(c)}</div><span class="sr">${falaCorpo(c)}.</span>${c.onde ? `<small class="ct-o">${c.onde}</small>` : ""}${extra}</div>`;

  function questao(D){
    const c = J.carta, d = dicas(c), P0 = R.PONTOS[J.cfg.pontos], v = escolha;
    D.innerHTML = `<div class="qx" data-foco tabindex="-1">${carta(c)}<div class="painel qx-r"><p class="qx-v">Vale <b>${eletrons(R.valor(J, c))}</b>. Errar tira ${P0.errado}.${R.tentativas(J, c) > 1 ? ` Tentativa ${J.erros + 1} de ${R.tentativas(J, c)}.` : ""}</p>
      ${J.erros ? `<p class="estado erro" role="status">Ainda não. Leia a dica e tente de novo.</p>` : ""}
      ${J.dicas ? `<ul class="qx-d" aria-label="Dicas de Reducery">${d.slice(0, J.dicas).map(t => `<li>${t}</li>`).join("")}</ul>` : ""}
      ${c.A ? `<div class="esc" role="group" aria-label="Escolha uma resposta">${c.A.map((t, i) => `<button type="button" data-n="${i}" aria-pressed="${v === i}" ${J.usadas.includes(i) ? "disabled" : ""}>${t}</button>`).join("")}</div>` : `<div class="nox" role="group" aria-label="Escolha o sinal e o número">${Array.from({ length: 15 }, (_, i) => i - 7).map(n => `<button type="button" data-n="${n}" aria-pressed="${v === n}" aria-label="${n > 0 ? "mais " : n < 0 ? "menos " : ""}${Math.abs(n)}">${sinal(n)}</button>`).join("")}</div>`}
      <p class="linha pj-a"><button type="button" class="btn pri gr" id="qC" ${v === null ? "disabled" : ""}>Concluir${v === null || c.A ? "" : ` com ${sinal(v)}`}</button>${v === null ? "" : c.A ? "" : `<button type="button" class="btn" id="qA">Apagar</button>`}${J.dicas < 3 ? `<button type="button" class="btn" id="qD">Pedir uma dica (${J.dicas + 1} de 3)</button>` : ""}<a class="btn" href="#/tabela">Tabela do NOX</a></p></div></div>`;
    const volta = s => { questao(D); const b = $(s); if (b) b.focus({ preventScroll: true }); };
    $$("[data-n]", D).forEach(b => b.onclick = () => { escolha = +b.dataset.n; volta(`[data-n="${escolha}"]`); });
    $("#qC").onclick = responde; if ($("#qA")) $("#qA").onclick = () => { escolha = null; volta('[data-n="0"]'); };
    if ($("#qD")) $("#qD").onclick = () => { J.dicas++; diz(d[J.dicas - 1]); fala("Uma dica para você."); volta(J.dicas < 3 ? "#qD" : "[data-n]:not(:disabled)"); };
  }
  function responde(){
    const c = J.carta, x = R.responder(J, escolha); if (!x) return;
    if (!x.acabou) { J.dicas = Math.min(3, J.dicas + 1); escolha = null; tocar("errada"); document.dispatchEvent(new CustomEvent("nox:resposta", { detail: false })); pinta(); foca(); diz(`Ainda não. ${dicas(c)[J.dicas - 1]}`); return; }
    J.ultima = { ...x, resposta: escolha }; if (x.ok) P.partidas.c++; if (x.ok && !c.propria) { const L = DISTINTAS.includes(c.chave) ? P.cartas : P.extras; if (!L.includes(c.chave)) L.push(c.chave); } x.ok ? confete(40) : P.partidas.e++;
    tocar(x.ok ? "certa" : "errada"); document.dispatchEvent(new CustomEvent("nox:resposta", { detail: x.ok })); ctx.progresso.salvar(); pinta(); foca(); diz(`${x.ok ? "Certo" : "Não foi desta vez"}. A resposta é ${respostaTxt(c, c.certa)}.`);
  }
  function fimDaVez(D){
    const c = J.carta, ult = so() ? "Próxima rodada" : `Passar para ${time((J.vez + 1) % J.cfg.quem)}`, acabaJa = J.cfg.fim === "rodadas" && J.rodada >= J.cfg.total && J.vez === J.cfg.quem - 1, bt = `<p class="linha pj-a"><button type="button" class="btn pri gr" id="qP">${acabaJa ? "Ver o resultado" : ult}</button></p>`;
    if (!c) { const boom = J.setor.tipo === "boom"; D.innerHTML = `<div class="painel pj-av ${boom ? "boom" : ""}" data-foco tabindex="-1"><h2>${boom ? "BOOM!" : J.setor.tipo === "gire" ? "Gire novamente, pela segunda vez" : "Passa a vez"}</h2><p>${so() ? "Esta rodada acabou sem pergunta. Os elétrons do baú continuam lá." : `A vez de ${time(J.vez)} acabou sem pergunta. Os elétrons do baú continuam lá.`}</p>${bt}</div>`; }
    else { const u = J.ultima; D.innerHTML = `<div class="qx" data-foco tabindex="-1">${carta(c, `<p class="ct-r">Resposta: <b${c.A ? ' class="tx"' : ""}>${respostaTxt(c, c.certa)}</b></p>`)}<div class="painel qx-r"><h2 class="${u.ok ? "certo" : "errado"}">${u.ok ? `Certo! +${eletrons(u.delta)}` : `Não foi desta vez${u.delta ? `: −${eletrons(-u.delta)}` : ""}`}</h2>${u.ok ? "" : `<p>Você respondeu: ${respostaTxt(c, u.resposta)}.</p>`}
      <h3>Resolução</h3><ol class="passos">${c.conta.passos.map(p => `<li>${p}</li>`).join("")}</ol>${c.conta.nota ? `<p>${c.conta.nota}</p>` : ""}${c.corrigida ? `<p class="dica">Carta corrigida. ${correcao(c)}</p>` : ""}${bt}</div></div>`; }
    $("#qP").onclick = () => { R.proxima(J); if (J.fim) return placar(true); pinta(); $("#pjGira").focus({ preventScroll: true }); $("#pjRoda").scrollIntoView({ block: "nearest", behavior: calmo() ? "auto" : "smooth" }); if (!so()) { fala(`Vez: ${time(J.vez)}. Aperte Girar!`); diz(`Vez: ${time(J.vez)}`); } };
  }

  function solta3D(){ if (cena) { const c = cena; cena = null; c.destruir(); } }
  function placar(completa){
    clearTimeout(relogio); document.body.classList.remove("sem-rola"); solta3D(); ocupado = false; if (document.fullscreenElement) document.exitFullscreen(); trilha("menu"); soltaSom(); const G = J, L = R.classificar(G), max = L[0].e, lid = L.filter(t => t.e === max && t.certas === L[0].certas), nome = i => G.cfg.modo === "dupla" ? `Jogador ${i + 1}` : `Grupo ${"ABCDEFGHIJ"[i]}`, solo = G.cfg.quem === 1;
    if (completa === true) { P.partidas.j++; if (TODAS_ROLETAS[G.cfg.nivel] && !P.niveis.includes(G.cfg.nivel)) P.niveis.push(G.cfg.nivel); } P.melhor = Math.max(P.melhor, max); ctx.progresso.salvar(); G.fim = true;
    const QUE = { gire: "Gire novamente", gire2: "Gire novamente, de novo: perdeu a vez", passa: "Passa a vez", boom: "BOOM!" }, rev = [...new Set(G.historico.filter(h => h.que === "errada").map(h => porId.get(h.carta).chave))].map(k => [...porId.values()].find(c => c.chave === k));
    C.innerHTML = `<section class="painel pj-ini" data-foco tabindex="-1" id="pjFim"><h2>Resultado</h2>${solo ? `<p class="pj-res">${BAU} ${eletrons(max)}</p><p>${L[0].certas} ${L[0].certas === 1 ? "acerto" : "acertos"} e ${L[0].erradas} ${L[0].erradas === 1 ? "erro" : "erros"}.</p>` : `<p class="pj-res">${!max && !L[0].certas ? "Nenhum elétron no baú desta vez." : lid.length > 1 ? `Empate: ${lid.map(t => nome(t.i)).join(", ")}` : `${nome(L[0].i)} guardou mais elétrons`}</p><ol class="pj-rk">${L.map(t => `<li><i style="background:${CORES[t.i]}"></i><span>${nome(t.i)}<small>${t.certas} ${t.certas === 1 ? "acerto" : "acertos"}, ${t.erradas} ${t.erradas === 1 ? "erro" : "erros"}</small></span><b>${t.e} e⁻</b></li>`).join("")}</ol>`}
      ${rev.length ? `<h3>Para rever</h3><ul class="rev">${rev.map(c => `<li${c.A ? ' class="tx"' : ""}>${htmlDe(c)}<small>${c.A ? c.q + " " : c.partes.length > 1 ? c.el + " " : ""}${respostaTxt(c, c.certa)}</small></li>`).join("")}</ul>` : ""}
      ${G.historico.length ? `<details><summary>Histórico dos giros (${G.historico.length})</summary><ol class="pj-h">${G.historico.map(h => { const c = h.carta && porId.get(h.carta); return `<li>Rodada ${h.rodada}${solo ? "" : `, ${nome(h.time)}`}: ${c ? `${htmlDe(c)}, ${h.que === "certa" ? "acertou" : `respondeu ${respostaTxt(c, h.resposta)}; o certo é ${respostaTxt(c, c.certa)}`} (${h.delta > 0 ? "+" : h.delta < 0 ? "−" : ""}${Math.abs(h.delta)})` : QUE[h.que]}</li>`; }).join("")}</ol></details>` : ""}
      <p class="linha"><button type="button" class="btn pri gr" id="pjO">Nova partida</button><a class="btn" href="#/${G.cfg.nivel === "redox" ? "aprender/4" : G.cfg.nivel === "pilha" ? "aprender/5" : !ROLETAS[G.cfg.nivel] ? "aprender/3" : "cartas"}">${ROLETAS[G.cfg.nivel] ? "Estudar as cartas" : "Estudar o assunto"}</a>${botaoNota()}</p></section>`;
    ligarNotas(C, ctx); $("#pjO").onclick = () => { abertura(); $("#pjF0 input:checked").focus(); }; $("#pjFim").focus({ preventScroll: true }); C.scrollIntoView({ block: "start" }); if (completa === true) { tocar("fim"); confete(); } fala(completa === true ? "Fim da partida! Veja o que vale a pena rever." : "Partida encerrada. Volte quando quiser.");
  }
  const tela = () => { const b = $("#pjT"); if (b) b.textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia"; }, tecla = e => { if (e.key === "Escape" && soltar) soltar(); }; document.addEventListener("fullscreenchange", tela); document.addEventListener("keydown", tecla);
  return { desmontar(){ vivo = false; cap.remover(); soltaSom(); clearTimeout(relogio); if (soltar) soltar(); solta3D(); document.body.classList.remove("sem-rola"); document.removeEventListener("fullscreenchange", tela); document.removeEventListener("keydown", tecla); if (document.fullscreenElement) document.exitFullscreen(); } };
}
