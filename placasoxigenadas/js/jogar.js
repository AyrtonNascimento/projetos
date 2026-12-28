/* PlacasLab 3D · a partida: sorteia uma estrutura do jogo e o grupo escolhe as placas do nome. #/jogar
   As regras e as respostas estão em placas/partida.js. A partida fica na memória: dá para abrir a ficha e voltar. */
import { $, $$, esc } from "../../geometriamolecular/js/util.js";
import { svg2D } from "../../organica/js/desenho2d.js";
import { funcoes } from "./funcoes.js";
import { suporta3D } from "./molecula.js";
import { calmo, comSom, definirSom, tocar, confete } from "./festa.js";
import { miolo, placaPorId, placaSVG, rotulo, GRUPOS_JOGO, COR } from "./placas/desenho.js";
import * as R from "./placas/partida.js";

let jogo = null; // { modo, quem, nivel, fila, est, J, foco, tent, res, fim, pontos, vez, feitas }
const acaso = n => { const v = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(v); while (v[0] >= lim); return v[0] % n; };
/* na dupla são os jogadores 1 e 2; nos grupos, as letras A a J das placas do kit */
const sigla = i => jogo.modo === "dupla" ? String(i + 1) : GRUPOS_JOGO[i][0], time = i => (jogo.modo === "dupla" ? "jogador " : "grupo ") + sigla(i);
const mistura = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hexa = (t, cor) => `<svg class="placa" viewBox="-88 -101 176 202" aria-hidden="true">${miolo({ tipo: "extra", t }, { cor })}</svg>`;
const VAZIO = `<svg class="placa" viewBox="-88 -101 176 202" aria-hidden="true"><polygon points="0,-94 81.4,-47 81.4,47 0,94 -81.4,47 -81.4,-47" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="14 10"/><path d="M-18 0H18M0 -18V18" stroke="currentColor" stroke-width="7"/></svg>`;
const COR_RAD = "#D9C7E8", nomeRad = L => L.length ? R.radicais(L) : "nenhum radical";
/* a estrutura em palavras, sem dizer o nome (leitor de tela) */
function descreve(d){
  const EL = { C: "carbono", O: "oxigênio", Na: "sódio", K: "potássio" }, n = {}, nome = d.atomos.map(a => { n[a.el] = (n[a.el] || 0) + 1; return `${EL[a.el] || a.el} ${String.fromCharCode(64 + n[a.el])}`; });
  const solto = nome.filter((_, i) => !d.ligacoes.some(l => l.a === i || l.b === i));
  return d.ligacoes.map(l => `${nome[l.a]} e ${nome[l.b]}: ligação ${["", "simples", "dupla", "tripla"][l.ordem]}`).join("; ") + "." + (solto.length ? ` Íon separado: ${solto.join(", ")}.` : "") + " As letras só separam um átomo do outro: não são a numeração da cadeia.";
}

export function montar(el, ctx){
  const D = ctx.D, P = ctx.progresso.dados, porEst = new Map(D.moleculas.filter(m => m.est).map(m => [m.est, m])); let vivo = true, visor = null, relogio = 0, modo = "linha", dest = false;
  const soltar = () => { if (visor) { visor.destruir(); visor = null; } }, fala = t => { if (ctx.mediador) ctx.mediador.dizer(t); };
  const doNivel = n => [...porEst.values()].filter(m => n === "todas" || m.nivel === n).map(m => m.est);
  el.innerHTML = `<div class="cab"><h1>Jogar com as placas</h1><p>Uma estrutura é sorteada. Escolha as placas que formam o nome dela.</p></div><div id="pj"></div>`;
  const C = $("#pj", el);
  jogo ? mesa() : abertura();

  function abertura(){
    soltar(); jogo = null; const feitas = (P.desafios || []).filter(x => /^e\d+$/.test(x)).length;
    C.innerHTML = `<section class="painel pj-ini"><h2>Como se joga</h2><ol><li>Sorteie uma estrutura do jogo.</li><li>Conte os <b>carbonos</b> e escolha o <b>prefixo</b>.</li><li>Escolha o <b>infixo</b>, pela ligação entre os carbonos.</li><li>Reconheça o <b>grupo funcional</b> e escolha a <b>terminação</b>.</li><li>Diga quais <b>radicais</b> estão ligados na cadeia principal.</li><li>Confira. Se errar, leia a dica e troque a placa.</li></ol>
      <fieldset class="pj-modos"><legend>Como vão jogar?</legend>${[["individual", "Individual", "Uma pessoa, no seu ritmo."], ["dupla", "Dupla", "Dois jogadores, um de cada vez."], ["grupos", "Grupos", "De 2 a 10 grupos, um de cada vez."]].map(([v, t, d], i) => `<label><input type="radio" name="pjQ" value="${v}" ${i ? "" : "checked"}><span><b>${t}</b><small>${d}</small></span></label>`).join("")}</fieldset>
      <div class="pj-op"><label class="campo" id="pjNg" hidden>Número de grupos<select id="pjG10">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<option>${i}</option>`).join("")}</select></label>
      <label class="campo">Estruturas<select id="pjN"><option value="todas">Todas (${doNivel("todas").length})</option><option value="medio">Ensino Médio (${doNivel("medio").length})</option><option value="superior">Mais difíceis (${doNivel("superior").length})</option></select></label></div>
      <p class="linha"><button type="button" class="btn pri gr" id="pjS">Sortear a estrutura</button></p>
      <p class="dica">Você já deu nome a ${feitas} das 18 estruturas. Cada estrutura nova vale 20 XP.</p></section>`;
    const modoJ = () => $("[name=pjQ]:checked", C).value; $$("[name=pjQ]", C).forEach(r => r.onchange = () => { $("#pjNg").hidden = modoJ() !== "grupos"; });
    $("#pjS").onclick = () => { const n = $("#pjN").value, q = { individual: 1, dupla: 2 }[modoJ()] || +$("#pjG10").value; jogo = { modo: modoJ(), quem: q, nivel: n, fila: mistura(doNivel(n)), pontos: Array(q).fill(0), vez: -1, feitas: 0 }; sortear(); };
  }

  function sortear(){
    soltar(); clearTimeout(relogio); if (!jogo.fila.length) return placar();
    Object.assign(jogo, { est: jogo.fila.shift(), J: R.nova(), foco: "carbono", tent: 0, res: null, fim: null, vez: (jogo.vez + 1) % jogo.quem }); modo = "linha"; dest = false;
    if (calmo()) return pronto();
    const L = mistura(doNivel("todas")); let k = 0; // as estruturas passam depressa; o sorteio já foi feito acima
    C.innerHTML = `<section class="painel pj-sorteio" aria-label="Sorteando"><p>Sorteando…</p><div class="d2-cx" aria-hidden="true"></div></section>`; const cx = $(".d2-cx", C);
    const passa = () => { if (!vivo) return; if (k >= 11) return pronto(); cx.innerHTML = svg2D(porEst.get(L[k]).d2, { rotulo: "" }); tocar("xp"); k++; relogio = setTimeout(passa, 70 + k * k * 1.6); }; passa();
  }
  function pronto(){ mesa(); const t = $("#pjE"); t.focus({ preventScroll: true }); C.scrollIntoView({ block: "start", behavior: "auto" }); fala(jogo.quem > 1 ? `Vez do ${time(jogo.vez)}. Conte os carbonos da cadeia principal.` : "Comece contando os carbonos da cadeia principal."); }

  /* o que aparece em cada espaço da mesa */
  function peca(k, J){
    const v = J[k]; if (v === null) return [VAZIO, "vazio"];
    if (k === "metal") return [hexa(R.METAIS[v], COR.sal), R.METAIS[v]];
    if (k === "rad") return [v.length ? hexa(R.radicais(v), COR_RAD) : hexa("-", COR.vazia), nomeRad(v)];
    if (v === R.NADA) return [hexa("-", COR.vazia), "sem placa"];
    return [placaSVG(placaPorId(v)), placaPorId(v).t];
  }
  function mesa(){
    soltar(); const g = jogo, m = porEst.get(g.est), E = R.espacos(g.J), grupo = g.quem > 1 ? GRUPOS_JOGO[g.vez] : null;
    C.innerHTML = `<div class="pj-barra"><p class="pj-vez">${grupo ? `<i style="background:${grupo[1]}"></i>Vez do <b>${time(g.vez)}</b>` : "<b>Partida</b>"} · faltam ${g.fila.length} ${g.fila.length === 1 ? "estrutura" : "estruturas"}</p>
      <p class="linha"><button type="button" class="btn peq" id="pjSom" aria-pressed="${comSom()}">Som</button>${document.fullscreenEnabled ? `<button type="button" class="btn peq" id="pjT">${document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia"}</button>` : ""}<button type="button" class="btn peq" id="pjF">Encerrar</button></p></div>
      ${g.quem > 1 ? `<ul class="pj-pl" aria-label="Placar">${g.pontos.map((p, i) => `<li ${i === g.vez ? `aria-current="true"` : ""}><i style="background:${GRUPOS_JOGO[i][1]}"></i>${g.modo === "dupla" ? "Jogador " : ""}${sigla(i)}<b>${p}</b></li>`).join("")}</ul>` : ""}
      <div class="pj-g"><section class="painel pj-e" id="pjE" tabindex="-1" aria-labelledby="pjH"><h2 id="pjH">Estrutura ${g.est}</h2><div class="d2-cx" id="pjD"></div>
        <p class="linha pj-c"><button type="button" class="btn peq" id="pjM" aria-pressed="false">Mostrar C e H</button><button type="button" class="btn peq" id="pjG" aria-pressed="false">Destacar o grupo funcional</button></p>
        <details><summary>Descrição em texto</summary><p>${descreve(m.d2)}</p></details></section>
      <div class="pj-d"><ol class="pj-m" aria-label="Placas do nome">${E.map((k, i) => { const [s, t] = peca(k, g.J), r = g.res && g.res[k]; return `<li><button type="button" data-k="${k}" class="${r ? r.ok ? "ok" : "erro" : ""}" ${g.fim ? "disabled" : ""} ${!g.fim && k === g.foco ? `aria-current="step"` : ""} aria-label="${i + 1}. ${R.ESPACOS[k][0]}: ${esc(t)}${r ? r.ok ? ", certo" : ", errado" : ""}">${s}<span>${R.ESPACOS[k][0]}${r ? r.ok ? " ✓" : " ✗" : ""}</span></button></li>`; }).join("")}</ol>
        <p class="pj-nome">Nome: <b>${esc(R.nomeMontado(g.J))}</b></p>
        <div id="pjX"></div></div></div><p class="sr" role="status" id="pjR"></p>`;
    desenha(m); $("#pjM").onclick = () => { modo = modo === "linha" ? "condensada" : "linha"; desenha(m); }; $("#pjG").onclick = () => { dest = !dest; desenha(m); };
    $("#pjSom").onclick = e => { definirSom(!comSom()); e.currentTarget.setAttribute("aria-pressed", String(comSom())); };
    if ($("#pjT")) $("#pjT").onclick = () => document.fullscreenElement ? document.exitFullscreen() : C.requestFullscreen().catch(() => {});
    $("#pjF").onclick = placar;
    $$(".pj-m button", C).forEach(b => b.onclick = () => { jogo.foco = b.dataset.k; mesa(); foca(); });
    g.fim ? final(m) : bandeja();
  }
  function desenha(m){
    $("#pjD").innerHTML = svg2D(m.d2, { modo, destaque: dest ? funcoes(m.d2).filter(f => f.f) : [], rotulo: `Estrutura ${m.est}. A descrição em texto está logo abaixo.`, maxEsc: 2.2 }); $$(".d2-dest", $("#pjD")).forEach(x => x.classList.add("on"));
    $("#pjM").setAttribute("aria-pressed", String(modo !== "linha")); $("#pjG").setAttribute("aria-pressed", String(dest));
  }
  const foca = () => { const b = $("#pjB"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest", behavior: calmo() ? "auto" : "smooth" }); } };
  /* as placas para escolher no espaço aberto */
  function bandeja(){
    const g = jogo, k = g.foco, X = $("#pjX"), r = g.res && g.res[k], falta = R.falta(g.J), n = R.espacos(g.J).indexOf(k) + 1;
    const placas = L => `<ul class="pl-g">${L.map(p => `<li><button type="button" data-v="${p.id}" aria-pressed="${g.J[k] === p.id}" aria-label="${esc(rotulo(p))}">${placaSVG(p)}</button></li>`).join("")}</ul>`;
    const corpo = k === "metal" ? `<ul class="pl-g">${Object.entries(R.METAIS).map(([id, t]) => `<li><button type="button" data-v="${id}" aria-pressed="${g.J.metal === id}" aria-label="${t}">${hexa(t, COR.sal)}</button></li>`).join("")}</ul>`
      : k === "rad" ? `<p>Escolha o carbono em que o radical está e toque no radical. Se houver mais de um, repita.</p><label class="campo pj-n">Carbono número<select id="pjP">${[1, 2, 3, 4, 5, 6].map(i => `<option ${i === (g.pos || 2) ? "selected" : ""}>${i}</option>`).join("")}</select></label>
        <ul class="pl-g">${R.RADICAIS.map(t => `<li><button type="button" data-r="${t}" aria-label="Pôr o radical ${t}">${hexa(t, COR_RAD)}</button></li>`).join("")}</ul>
        ${(g.J.rad || []).length ? `<p class="linha">${g.J.rad.map((x, i) => `<button type="button" class="btn peq" data-tira="${i}" aria-label="Tirar ${x}">${x} ×</button>`).join("")}</p>` : `<p class="linha"><button type="button" class="btn" data-sem aria-pressed="${!!g.J.rad}">Não há radicais</button></p>`}`
      : placas(R.opcoes(k)) + (k === "prefixo" || k === "infixo" ? `<p class="linha"><button type="button" class="btn" data-v="${R.NADA}" aria-pressed="${g.J[k] === R.NADA}">Sem placa: a parte principal é um anel</button></p>` : "");
    X.innerHTML = `${r && !r.ok ? `<p class="pj-dica" role="status"><b>Dica.</b> ${esc(r.dica)}</p>` : ""}<section class="painel pj-b" id="pjB" tabindex="-1" aria-labelledby="pjBt"><h3 id="pjBt">${n}. ${R.ESPACOS[k][1]}</h3>${corpo}</section>
      <p class="linha pj-a"><button type="button" class="btn pri gr" id="pjC" ${falta.length ? "disabled" : ""}>Conferir o nome</button>${g.tent ? `<button type="button" class="btn" id="pjV">Ver a resposta</button>` : ""}${falta.length ? `<span class="pj-f">${falta.length === 1 ? "Falta" : "Faltam"}: ${falta.map(x => R.ESPACOS[x][0].toLowerCase()).join(", ")}.</span>` : ""}</p>`;
    $$("[data-v]", X).forEach(b => b.onclick = () => poe(k, b.dataset.v));
    $$("[data-r]", X).forEach(b => b.onclick = () => { g.pos = +$("#pjP").value; if ((g.J.rad || []).length < 4) muda("rad", [...(g.J.rad || []), `${g.pos}-${b.dataset.r}`]); });
    $$("[data-tira]", X).forEach(b => b.onclick = () => { const L = g.J.rad.filter((_, i) => i !== +b.dataset.tira); muda("rad", L.length ? L : null); });
    if ($("[data-sem]", X)) $("[data-sem]", X).onclick = () => muda("rad", []);
    $("#pjC").onclick = confere; if ($("#pjV")) $("#pjV").onclick = revelar;
  }
  function troca(k, v){ const g = jogo; g.J[k] = v; if (g.res) delete g.res[k]; const E = R.espacos(g.J); ["metal", "lado"].forEach(x => { if (!E.includes(x)) { g.J[x] = null; if (g.res) delete g.res[x]; } }); }
  function muda(k, v){ troca(k, v); mesa(); foca(); }
  function poe(k, v){
    troca(k, v); const g = jogo, E = R.espacos(g.J), i = E.indexOf(k), resto = [...E.slice(i + 1), ...E.slice(0, i)];
    g.foco = resto.find(x => g.J[x] === null) || resto.find(x => g.res && g.res[x] && !g.res[x].ok) || k; mesa(); foca();
  }
  const diz = t => { $("#pjR").textContent = t; };
  function confere(){
    const g = jogo; g.res = R.conferir(g.est, g.J); g.tent++; const ok = R.certo(g.res), erros = Object.keys(g.res).filter(k => !g.res[k].ok);
    if (ok) { g.fim = "certo"; g.pontos[g.vez]++; g.feitas++; conta(true); } else g.foco = erros[0];
    mesa(); document.dispatchEvent(new CustomEvent("qo:resposta", { detail: ok }));
    if (ok) { fala("Isso! Cada placa no seu lugar, e a molécula ganhou um nome."); confete(50); } else { fala(erros.length === 1 ? "Quase! Só uma placa para trocar. Leia a dica." : `${erros.length} placas para rever. Comece pela dica da primeira.`); foca(); diz(`Para rever: ${erros.map(k => R.ESPACOS[k][0]).join(", ")}. ${g.res[erros[0]].dica}`); }
  }
  function revelar(){ const g = jogo; g.J = R.resposta(g.est); g.res = null; g.fim = "visto"; conta(false); mesa(); fala("Tudo bem olhar a resposta: compare placa por placa com a estrutura."); }
  function conta(ok){ const r = P.rodadas; r.j = (+r.j || 0) + 1; if (ok) { r.c = (+r.c || 0) + 1; if (!P.desafios.includes("e" + jogo.est)) P.desafios.push("e" + jogo.est); } ctx.progresso.salvar(); }

  function final(m){
    const g = jogo, nome = R.nomeMontado(g.J), num = m.iupac.replace(/^ácido /, ""), X = $("#pjX"), extra = nome === m.iupac ? "" : m.funcoes[0] === "fenol" ? "A IUPAC usa “fenol” no lugar de “hidroxibenzeno”." : /\d/.test(num) ? "Os números a mais dizem em que carbono está o grupo funcional ou a ligação dupla." : "";
    X.innerHTML = `<section class="painel pj-fim ${g.fim}" id="pjB" tabindex="-1"><h3>${g.fim === "certo" ? "Nome certo!" : "A resposta"}</h3><p class="pj-res">${esc(nome)}</p><p>Nome sistemático (IUPAC): <b>${esc(m.iupac)}</b>${m.nome.toLowerCase() !== m.iupac.toLowerCase() ? `. Nome usual: ${esc(m.nome)}` : ""}. ${extra}</p><p>${esc(m.usos)}</p>
      ${suporta3D() ? `<div class="palco"><div class="visor baixo" id="pj3"></div></div>` : ""}
      <p class="linha pj-a"><button type="button" class="btn pri gr" id="pjP2">${g.fila.length ? "Sortear outra" : "Ver o resultado"}</button><a class="btn" href="#/molecula/${m.id}">Abrir a ficha</a><a class="btn" href="#/ra/${m.id}">Ver em RA</a></p></section>`;
    $("#pjP2").onclick = sortear; foca(); diz(`${g.fim === "certo" ? "Nome certo" : "A resposta é"}: ${nome}.`);
    if (suporta3D()) import("./visor.js").then(mv => { const c = $("#pj3"); if (!vivo || !c || !jogo || jogo.est !== m.est) return; soltar(); visor = new mv.Visor(c); visor.mostrar(ctx.modelo(m)); visor.enquadrar(); }).catch(e => console.error(e));
  }
  function placar(){
    soltar(); clearTimeout(relogio); if (document.fullscreenElement) document.exitFullscreen(); const g = jogo, max = Math.max(...g.pontos), L = g.pontos.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]), lideres = L.filter(x => x[0] === max);
    C.innerHTML = `<section class="painel pj-ini" id="pjB" tabindex="-1"><h2>Resultado</h2>${g.quem > 1 ? `<p>${!max ? "Ninguém pontuou desta vez." : lideres.length > 1 ? `Empate: ${lideres.map(x => time(x[1])).join(", ")}.` : `O ${time(lideres[0][1])} acertou mais nomes.`}</p><ol class="pj-rk">${L.map(([p, i]) => `<li><i style="background:${GRUPOS_JOGO[i][1]}"></i><span class="pj-tm">${time(i)}</span><b>${p} ${p === 1 ? "ponto" : "pontos"}</b></li>`).join("")}</ol>` : `<p>Você deu nome a <b>${g.feitas}</b> ${g.feitas === 1 ? "estrutura" : "estruturas"} nesta partida.</p>`}
      <p class="linha"><button type="button" class="btn pri gr" id="pjO">Nova partida</button><a class="btn" href="#/placas">Rever as placas</a></p></section>`;
    jogo = null; $("#pjO").onclick = abertura; foca();
  }
  const cheia = () => { const b = $("#pjT"); if (b) b.textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia"; }; document.addEventListener("fullscreenchange", cheia);
  return { desmontar(){ vivo = false; clearTimeout(relogio); soltar(); document.removeEventListener("fullscreenchange", cheia); if (document.fullscreenElement) document.exitFullscreen(); } };
}
