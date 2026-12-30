/* Baralho do NOX Digital · a mesa. Escolher duas cartas, calcular o NOX, dizer a regra e formar o par.
   Tudo por toque, teclado ou arraste. O resultado da partida é separado dos XP. */
import { $, $$, tocar, falar, confete, telaCheia, semAnimar, guardado, guardar } from "./util.js";
import * as M from "./motor.js"; import { ESPECIES, doId, val, num, sinal, falaCarta, resumo, html } from "./cartas.js";
import { cartaSVG, versoSVG, fonte } from "./arte.js"; import { perguntar, justificar, resolucao } from "./pergunta.js";
const radios = (nome, L, v) => L.map(([k, t, d]) => `<label class="op-r"><input type="radio" name="${nome}" value="${k}" ${k === v ? "checked" : ""}><span><b>${t}</b><span>${d}</span></span></label>`).join("");
const opc = (L, v) => L.map(([k, t]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${t}</option>`).join("");
const QUEM = [["pares", "Formar pares", "Cartas abertas na mesa. Junte duas de mesmo NOX até o baralho acabar, sozinho ou com a turma."], ["pc", "Contra o computador", "Cada um com a sua mão. Quem formar mais pares vence. Ele não vê as suas cartas."], ["grupos", "Grupos neste aparelho", "De dois a quatro jogadores ou grupos, cada um com a sua mão e um de cada vez."]];
const MODO = [["aprender", "Aprendizagem", "Calcule o NOX e diga a regra que explica o par. Com dicas."], ["classico", "Clássico", "Só o par, como na mesa. Se não servir, o jogo explica por quê."], ["avaliar", "Avaliação", "Calcule sem dicas. As explicações vêm no relatório do fim."]];

export async function montar(el, ctx, par){
  await fonte; let vivo = true, relogio = 0; const c0 = { quem: "pares", modo: "aprender", n: 1, tam: 28, mao: 5, regra: "nf-ff", pc: "medio", tampa: true, ...guardado("partida", {}) }; if (QUEM.some(q => q[0] === par[0])) c0.quem = par[0]; if (+par[1] === 56) c0.tam = 56;
  function config(){
    telaCheia(false); el.innerHTML = `<div class="cab"><h1>Jogar</h1><p>Um par são duas cartas de mesmo NOX. Na carta de fórmula, vale o NOX do elemento dentro do quadro.</p></div><form class="config"><div class="cfg-g"><fieldset><legend>Partida</legend>${radios("quem", QUEM, c0.quem)}</fieldset><fieldset><legend>Como</legend>${radios("modo", MODO, c0.modo)}</fieldset></div>
      <div class="linha"><label class="campo">Baralho<select name="tam"><option value="16">16 cartas (rápida)</option><option value="28">28 cartas</option><option value="56">56 cartas (o original)</option></select></label><label class="campo" data-so="pares grupos">Jogadores ou grupos<select name="n">${opc([[1, "1"], [2, "2"], [3, "3"], [4, "4"]], c0.n)}</select></label><label class="campo" data-so="pc">Computador<select name="pc">${opc([["facil", "Iniciante: deixa passar pares"], ["medio", "Intermediário: forma o que aparece"], ["dificil", "Avançado: pensa no que você pode levar"]], c0.pc)}</select></label></div>
      <details><summary>Regras da mesa</summary><div class="linha"><label class="campo">Que pares valem<select name="regra">${opc([["nf-ff", "Número com fórmula e fórmula com fórmula"], ["nf", "Só número com fórmula"], ["todas", "Qualquer par, até número com número"]], c0.regra)}</select></label><label class="campo" data-so="pc grupos">Cartas na mão<select name="mao">${opc([3, 4, 5, 6].map(x => [x, x]), c0.mao)}</select></label></div><label class="ck" data-so="grupos"><input type="checkbox" name="tampa" ${c0.tampa ? "checked" : ""}> Esconder a mão ao passar o aparelho</label><p class="mini">Em todos os baralhos, cada carta tem com quem formar par. No fim, quando só restam números, eles podem formar par entre si.</p></details>
      <label class="campo pecas-c">Cargas<select name="conj">${opc([["original", "Como estão impressas"], ["revisado", "Revisadas pelo autor"]], ctx.conj())}</select></label>
      <button class="bt pri grande">Embaralhar e dar as cartas</button></form>`;
    const f = $("form", el), so = () => { const q = f.quem.value, t = $("option[value='16']", f.tam); $$("[data-so]", f).forEach(d => { d.hidden = !d.dataset.so.split(" ").includes(q); }); t.disabled = q !== "pares"; if (t.disabled && f.tam.value === "16") f.tam.value = "28"; $("option[value='1']", f.n).disabled = q === "grupos"; if (q === "grupos" && f.n.value === "1") f.n.value = "2"; }; f.tam.value = String(c0.tam); f.onchange = so; so();
    f.onsubmit = e => { e.preventDefault(); Object.assign(c0, { quem: f.quem.value, modo: f.modo.value, n: +f.n.value, tam: +f.tam.value, mao: +f.mao.value, regra: f.regra.value, pc: f.pc.value, tampa: f.tampa.checked }); guardar("partida", c0); ctx.guardarConj(f.conj.value); comecar(); };
  }
  function comecar(){
    const c = { ...c0 }, conj = ctx.conj(), pc = c.quem === "pc", junto = c.quem === "pares", N = pc ? 2 : c.n, mao = N === 4 && c.tam === 28 ? Math.min(c.mao, 5) : c.mao; telaCheia(true); scrollTo(0, 0);
    const j = M.nova({ jogo: junto ? "pares" : "mesa", n: N, tam: c.tam, mao, regra: c.regra }), sabe = Array.from({ length: N }, () => new Set()), just = new Set(), reg = []; let sel = null, ocupado = false, novas = [...j.mesa, ...j.maos.flat()], liberada = -1, avisou = 0;
    const nome = i => N === 1 ? "Você" : pc ? (i ? "Computador" : "Você") : `Grupo ${i + 1}`, minha = () => !(pc && j.vez === 1), conhece = i => sabe[junto ? 0 : i];
    el.innerHTML = `<div class="mesa"><h1 class="sr">Partida do Baralho do NOX</h1><header class="mesa-h"><p id="jV" role="status"></p><ul class="placar" id="jP"></ul><button type="button" class="bt" data-sair>Encerrar</button></header><div id="jA"></div><div class="painel-j" id="jQ" hidden></div><details class="hist"><summary>Jogadas <span id="jN"></span></summary><ol id="jH"></ol></details></div>`;
    const A = $("#jA"), Q = $("#jQ"); $("[data-sair]", el).onclick = e => { const b = e.target; if (b.dataset.certeza || !j.jogadas) return j.jogadas ? final("encerrada") : config(); b.dataset.certeza = 1; b.textContent = "Encerrar mesmo?"; setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = "Encerrar"; } }, 4000); };
    const painel = v => { A.hidden = v; Q.hidden = !v; if (v) scrollTo(0, 0); };
    const cabeca = () => { $("#jV").innerHTML = junto ? `${N > 1 ? `Vez do <b>${nome(j.vez)}</b>. ` : ""}<b>${j.pares.length}</b> ${j.pares.length === 1 ? "par formado" : "pares formados"}` : j.vez === 0 && pc ? "<b>Sua vez</b>" : `Vez do <b>${nome(j.vez)}</b>`;
      $("#jP").innerHTML = junto ? "" : j.maos.map((_, i) => { const q = j.pares.filter(p => p.quem === i).length; return `<li class="${i === j.vez && !j.fim ? "vez" : ""}">${nome(i)}: ${q} ${q === 1 ? "par" : "pares"}</li>`; }).join(""); $("#jN").textContent = `(${j.jogadas})`;
      $("#jH").innerHTML = j.historico.map(h => `<li>${N > 1 ? `<b>${nome(h.quem)}</b> ` : ""}${h.larga ? `deixou na mesa ${c.modo === "avaliar" ? "uma carta" : num(h.larga) ? sinal(val(h.larga)) : html(doId(h.larga))}.` : c.modo === "avaliar" ? "formou um par." : `formou ${resumo(doId(h.a))} com ${resumo(doId(h.b))}.`}</li>`).join(""); };

    function vez(recado = ""){
      if (!vivo) return; if (j.fim) return final(); sel = null; avisou = 0; ocupado = false; painel(false); cabeca();
      if (!minha()) return computador(recado);
      if (c.quem === "grupos" && c.tampa && liberada !== j.vez) { A.innerHTML = `${recado ? `<div class="recado" role="status">${recado}</div>` : ""}<div class="tampa"><h2>Passe o aparelho para o ${nome(j.vez)}</h2><button type="button" class="bt pri grande">Mostrar as cartas</button></div>`; const b = $(".tampa button", A); b.onclick = () => { liberada = j.vez; mesa(""); }; b.focus({ preventScroll: true }); return; }
      liberada = j.vez; mesa(recado);
    }
    const bot = (id, onde) => `<button type="button" class="carta${novas.includes(id) ? " nova" : ""}" data-c="${id}" data-onde="${onde}" ${novas.includes(id) ? `style="--i:${Math.min(novas.indexOf(id), 14)}"` : ""} aria-pressed="false" aria-label="${falaCarta(id, conj)}">${cartaSVG(doId(id), conj)}</button>`;
    const monte = () => `<div class="monte" aria-label="${j.monte.length} cartas no monte">${j.monte.length ? versoSVG() : `<span class="sem"></span>`}<span>${j.monte.length ? `${j.monte.length} no monte` : "Monte vazio"}</span></div>`;
    function mesa(recado, pensando = false){
      const m = pc ? j.maos[0] : j.maos[j.vez];
      A.innerHTML = `${recado ? `<div class="recado" role="status">${recado}</div>` : ""}<div class="tampo"><div class="abertas ${j.mesa.length > 12 ? "muitas" : ""}" id="jT" role="group" aria-label="Cartas na mesa">${j.mesa.map(id => bot(id, "mesa")).join("") || `<p class="vazio-m">A mesa está vazia.</p>`}</div>${monte()}</div>
        <p class="guia-j" id="jG" role="status"></p>${junto ? "" : `<div class="mao" role="group" aria-label="${pc ? "Sua mão" : `Mão do ${nome(j.vez)}`}">${m.map(id => bot(id, "mao")).join("")}</div>`}
        <div class="linha">${junto ? "" : `<button type="button" class="bt" data-larga disabled>Deixar na mesa</button>`}${c.modo === "aprender" ? `<button type="button" class="bt" data-mostra>Mostrar um par</button>` : ""}${junto && N > 1 ? `<button type="button" class="bt" data-passa>Passar a vez</button>` : ""}</div>`;
      novas = []; const G = $("#jG"), base = pensando ? "O computador está escolhendo…" : junto ? "Toque em duas cartas de mesmo NOX." : "Toque em uma carta da sua mão e depois na que forma par, na mesa."; G.innerHTML = base;
      const larga = $("[data-larga]", A), marcar = () => { $$(".carta", A).forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.c === sel))); if (larga) { larga.disabled = pensando || !sel; larga.textContent = "Deixar na mesa"; } avisou = 0; };
      if (pensando) { $$("button", A).forEach(b => { b.disabled = true; }); return; }
      const deixar = id => { const serve = c.modo === "aprender" && j.mesa.some(b => M.combina(id, b, M.regraAgora(j))); sel = id; if (serve && avisou !== id) { marcar(); avisou = id; G.innerHTML = "<b>Esta carta forma par com uma da mesa.</b> Se quiser deixá-la mesmo assim, toque de novo em Deixar na mesa."; larga.textContent = "Deixar mesmo assim"; larga.focus({ preventScroll: true }); return; }
        const quem = nome(j.vez); novas = M.largar(j, id) || []; tocar("para"); const n = novas[0]; novas = [id, ...novas]; vez(`<p>${quem === "Você" ? "Você" : `O ${quem}`} deixou ${c.modo === "avaliar" ? "uma carta" : num(id) ? sinal(val(id)) : html(doId(id))} na mesa${n ? " e comprou outra" : ""}.</p>`); };
      const clicar = b => { if (ocupado) return; const id = +b.dataset.c, onde = b.dataset.onde;
        if (junto) { if (sel === id) { sel = null; marcar(); G.innerHTML = base; return; } if (sel) return tentar(sel, id); sel = id; marcar(); G.innerHTML = "Agora toque na carta que tem o mesmo NOX."; return; }
        if (onde === "mao") { sel = sel === id ? null : id; marcar(); G.innerHTML = sel ? "Toque na carta da mesa que forma par ou deixe esta na mesa." : base; return; }
        if (!sel) { G.innerHTML = "Escolha primeiro uma carta da sua mão."; $(".mao .carta", A)?.focus({ preventScroll: true }); return; } tentar(sel, id); };
      $$(".carta", A).forEach(b => arrastar(b, clicar, deixar)); if (larga) larga.onclick = () => sel && deixar(sel);
      const bm = $("[data-mostra]", A); if (bm) bm.onclick = () => { const P = M.possiveis(j); if (!P.length) { G.innerHTML = junto ? "Não há par na mesa." : "Nenhuma carta da sua mão forma par agora. Deixe uma na mesa."; return; } const [a, b] = P[Math.floor(Math.random() * P.length)]; $$(".carta", A).forEach(x => x.classList.toggle("serve", [a, b].includes(+x.dataset.c))); G.innerHTML = "As duas cartas marcadas têm o mesmo NOX. Forme o par e descubra qual é."; };
      const bp = $("[data-passa]", A); if (bp) bp.onclick = () => { const q = j.vez; j.vez = (j.vez + 1) % N; vez(`<p>O ${nome(q)} passou a vez.</p>`); };
      $(junto ? "#jT .carta" : ".mao .carta", A)?.focus({ preventScroll: true });
    }
    function arrastar(b, clicar, deixar){
      let andou = false; b.onclick = () => { if (andou) { andou = false; return; } clicar(b); }; if (!junto && b.dataset.onde === "mesa") return;
      b.onpointerdown = e => { if (e.button || ocupado) return; const x = e.clientX, y = e.clientY, id = +b.dataset.c; let alvo = null;
        const mexe = m => { const dx = m.clientX - x, dy = m.clientY - y; if (!andou) { if (Math.hypot(dx, dy) < 8) return; andou = true; try { b.setPointerCapture(e.pointerId); } catch (er) { /* solto */ } b.classList.add("vai"); } b.style.transform = `translate(${dx}px,${dy}px)`; const P = document.elementsFromPoint(m.clientX, m.clientY), v = P.map(n => n.closest?.('[data-onde="mesa"]')).find(n => n && n !== b) || (!junto && P.map(n => n.closest?.(".tampo")).find(Boolean)) || null; if (v !== alvo) { alvo?.classList.remove("alvo"); v?.classList.add("alvo"); alvo = v; } };
        const solta = ok => { removeEventListener("pointermove", mexe); removeEventListener("pointerup", sobe); removeEventListener("pointercancel", cai); b.classList.remove("vai"); b.style.transform = ""; alvo?.classList.remove("alvo"); if (ok && andou && alvo) { if (alvo.dataset.c) tentar(id, +alvo.dataset.c); else deixar(id); } if (andou) setTimeout(() => { andou = false; }, 0); }, sobe = () => solta(true), cai = () => solta(false); addEventListener("pointermove", mexe); addEventListener("pointerup", sobe); addEventListener("pointercancel", cai); };
    }
    async function tentar(a, b){
      if (ocupado) return; ocupado = true; const quem = j.vez, ma = doId(a), mb = doId(b), regra = M.regraAgora(j), t = M.tipo(a, b), K = conhece(quem), contas = [];
      if (val(a) === val(b) && !M.combina(a, b, regra)) return vez(`<p><b>O NOX é igual, mas esse par não vale nesta regra.</b> ${t === "nn" ? "Uma das duas precisa ser fórmula." : "Uma das duas precisa ser número."}</p>`);
      if (c.modo !== "classico" && t !== "nn") {
        painel(true); Q.innerHTML = `<div class="duas" aria-hidden="true">${[ma, mb].map(m => cartaSVG(m, conj)).join("")}</div><div class="q-aqui"></div>`; const P = $(".q-aqui", Q), F = [ma, mb].filter(m => ESPECIES[m]), marca = m => $$(".duas .ct", Q).forEach((s, i) => s.classList.toggle("on", [ma, mb][i] === m));
        for (const k of F) { if (c.modo === "aprender" && K.has(k)) continue; marca(k); const r = await perguntar(P, k, { conj, avaliar: c.modo === "avaliar", contexto: F.length > 1 ? "As duas cartas são fórmulas. Calcule uma de cada vez." : `Calcule e compare com ${sinal(val(ESPECIES[ma] ? b : a))}.`, voltar: "Voltar à mesa" }); if (!vivo) return; if (r.voltou) return vez(); ctx.resposta(k, r.ok); contas.push(r); reg.push({ quem, k, ok: r.ok, v: r.v, tent: r.tent, viu: r.viu }); if (r.ok || r.viu) K.add(k); if (!r.ok && c.modo === "avaliar") break; }
        const j1 = c.modo === "aprender" && val(a) === val(b) && F.find(k => !just.has(k)); if (j1) { marca(j1); just.add(j1); const r = await justificar(P, j1, { contexto: "O par está certo. Falta a justificativa." }); if (!vivo) return; if (r.tent === 1) ctx.ponto("justifica"); }
      }
      if (c.modo === "avaliar" && contas.some(r => !r.ok)) { tocar("ainda"); return vez("<p><b>Esse valor não confere.</b> As cartas voltaram. Você pode tentar de novo ou escolher outras.</p>"); }
      if (val(a) !== val(b)) { tocar("ainda"); return vez(`<p><b>Não formam par.</b> ${c.modo === "avaliar" ? "Os dois valores são diferentes." : `${resumo(ma)} é diferente de ${resumo(mb)}.`} Nada se perde: escolha outras.</p>`); }
      painel(false); await sair([a, b]); if (!vivo) return; novas = M.formar(j, a, b) || []; tocar("certa"); const v = val(a); falar(`Par formado. ${v > 0 ? "Mais" : v < 0 ? "Menos" : ""} ${Math.abs(v)}`);
      const P = ctx.P; if (!P.val.includes(v)) P.val.push(v); if (t === "ff") P.ff++; ctx.ponto("par"); vez(`<p><b>Par formado!</b> ${c.modo === "avaliar" ? "" : `${resumo(ma)} com ${resumo(mb)}.`}</p>`);
    }
    const sair = ids => { if (semAnimar()) return Promise.resolve(); ids.forEach(i => $(`[data-c="${i}"]`, A)?.classList.add("sai")); return new Promise(r => setTimeout(r, 420)); };
    function computador(recado){
      mesa(recado, true); const e = M.escolher(j, c.pc), esp = semAnimar() ? 700 : 1500;
      relogio = setTimeout(async () => { if (!vivo || j.fim) return; if (e.par) { const [a, b] = e.par, ma = doId(a), mb = doId(b); await sair([b]); if (!vivo) return; M.formar(j, a, b); tocar("para"); vez(`<div class="recado-c"><span class="mini-c" aria-hidden="true">${cartaSVG(ma, conj)}${cartaSVG(mb, conj)}</span><p>O computador formou um par${c.modo === "avaliar" ? "" : `: ${resumo(ma)} com ${resumo(mb)}`}.</p></div>`); }
        else { M.largar(j, e.larga); novas = [e.larga]; tocar("para"); vez(`<p>O computador não formou par e deixou ${c.modo === "avaliar" ? "uma carta" : num(e.larga) ? sinal(val(e.larga)) : html(doId(e.larga))} na mesa.</p>`); } }, esp);
    }
    function final(como){
      clearTimeout(relogio); const f = j.fim, P = ctx.P; if (f && !j.contada) { j.contada = true; P.jogos.fim++; if (pc) P.jogos.pc++; if (c.quem === "grupos") P.jogos.grupos++; if (pc && f.venceu.length === 1 && f.venceu[0] === 0) P.jogos.venceu++; if (c.tam === 56) P.inteiro++; ctx.salvar(); }
      const v = f ? f.venceu : [], q = f ? f.q : [], t = como === "encerrada" ? "Partida encerrada" : junto ? "O baralho acabou!" : v.length > 1 ? `Empate: ${v.map(nome).join(" e ")}` : pc ? (v[0] === 0 ? "Você formou mais pares" : "O computador formou mais pares") : `${nome(v[0])} formou mais pares`;
      const S = f?.sobra || [], ex = !f ? "" : !S.length ? `Todas as cartas formaram par: ${j.pares.length} pares.` : `${j.pares.length} pares. ${S.length === 1 ? "Uma carta ficou" : `${S.length} cartas ficaram`} na mesa sem formar par.`;
      const rever = [...new Set(reg.filter(r => !r.ok || r.tent > 1).map(r => r.k))]; if (f && (junto || !pc || v[0] === 0)) { confete(); tocar("festa"); } painel(true); cabeca(); if (!f) $("#jV").textContent = "Partida encerrada."; else if (junto) $("#jV").innerHTML = `<b>${j.pares.length}</b> pares formados`; else $("#jV").textContent = "Fim da partida."; $("[data-sair]", el).hidden = true;
      Q.innerHTML = `<section class="rel"><h2 tabindex="-1">${t}</h2><p>${ex}</p>${junto || !f ? "" : `<p>${q.map((x, i) => `${nome(i)}: ${x} ${x === 1 ? "par" : "pares"}`).join(". ")}.</p>`}
        ${reg.length ? `<h3>Relatório de aprendizagem</h3>${(pc || N === 1 ? [0] : [...Array(N).keys()]).map(i => { const X = reg.filter(r => r.quem === i), d = X.filter(r => r.ok && r.tent === 1).length; return X.length ? `<p>${N > 1 && !pc ? `<b>${nome(i)}:</b> ` : ""}${d} de ${X.length} ${X.length === 1 ? "cálculo certo" : "cálculos certos"} na primeira tentativa.</p>` : ""; }).join("")}${rever.length ? `<p>Para rever:</p>${rever.map(k => `<details class="rv"><summary>${html(k)}, ${ESPECIES[k].nome}</summary>${resolucao(k)}</details>`).join("")}` : "<p>Nenhum cálculo ficou para rever.</p>"}` : c.modo === "classico" ? "<p>No modo Clássico não há cálculo. Para praticar as contas, jogue em <b>Aprendizagem</b>.</p>" : ""}
        ${j.pares.length ? `<details class="rv"><summary>Os pares desta partida</summary><ul class="pares-f">${j.pares.map(p => `<li><span aria-hidden="true">${cartaSVG(doId(p.a), conj)}${cartaSVG(doId(p.b), conj)}</span>NOX ${sinal(val(p.a))}<span class="sr">: ${falaCarta(p.a, conj)} e ${falaCarta(p.b, conj)}</span></li>`).join("")}</ul></details>` : ""}
        <div class="linha"><button type="button" class="bt pri" data-de>Jogar de novo</button><button type="button" class="bt" data-cfg>Mudar as regras</button></div></section>`;
      $("[data-de]", Q).onclick = comecar; $("[data-cfg]", Q).onclick = config; $("h2", Q).focus({ preventScroll: true });
    }
    vez(junto || N === 1 ? "" : `<p>O sorteio deu a saída ${pc ? (j.vez ? "ao computador" : "a você") : `ao ${nome(j.vez)}`}.</p>`);
    if (location.hostname === "127.0.0.1") window.BN_TESTE = { j, M, c };
  }
  config(); return { desmontar(){ vivo = false; clearTimeout(relogio); telaCheia(false); } };
}
