/* Roletas Pauling Digital · a partida: nível, subnível, elétrons e desafio. #/jogar */
import { $, $$, esc, tocar, falar, confete, telaCheia, semAnimar } from "./util.js";
import * as A from "./atomo.js"; import * as R from "./roletas.js"; import * as B from "./banco.js";
import { Roda } from "./roda.js"; import { questao, caixasHTML } from "./questao.js";
import { barraCaptura } from "../../captura.js?v=6";
export const MODOS = {
  classico: ["Clássico", "Os três giros e uma leitura rápida do resultado: camada, capacidade e elétrons que faltam."],
  aprendizagem: ["Aprendizagem", "Os três giros e o desafio completo, com uma dica antes de cada pergunta."],
  desafio: ["Desafio", "Os três giros e até oito perguntas, dos orbitais aos números quânticos."],
  livre: ["Prática livre", "Só girar e ver a explicação do resultado. Sem pontos."]
};
const QUEM = { 1: "Uma pessoa", 2: "Duas pessoas ou grupos", 3: "Três grupos", 4: "Quatro grupos" };

/* cartão que explica nˣ: usado também na página das roletas */
export function explicar(s, k){
  const z = A.terminaEm(s, k), t = s[1], c = A.CAP[t], d = A.hund(t, k).filter(x => x === 1).length;
  return `<div class="exp"><p class="exp-n t-${t}">${s}<sup>${k}</sup></p><ul><li>Nível ${s[0]}, camada ${A.CAMADAS[s[0] - 1]}.</li><li>Subnível ${t} (${A.NOME_COR[t]} na roleta): ${2 * A.ELE[t] + 1} ${t === "s" ? "orbital" : "orbitais"}, até ${c} elétrons. ${c - k ? `${c - k === 1 ? "Falta 1" : `Faltam ${c - k}`} para encher.` : "Está cheio."}</li><li>Orbitais: ${caixasHTML(s, k)} ${d ? `${d} ${d === 1 ? "desemparelhado" : "desemparelhados"}.` : "todos em pares."}</li>
    <li>${z ? `Pelo diagrama, o átomo neutro que termina em ${s}<sup>${k}</sup> tem ${z} elétrons: ${A.elemento(z).nome} (${A.elemento(z).simbolo}).${A.temExcecao(z) ? ` A configuração medida dele é ${A.htmlCurto(A.fundamental(z))}: é uma exceção.` : ""} Outros átomos também têm elétrons em ${s}, então ${s}<sup>${k}</sup> sozinho não identifica um elemento.` : `Nenhum elemento conhecido tem elétrons em ${s} no estado fundamental.`}</li></ul></div>`;
}
/* as perguntas da etapa 4 para um resultado */
export function perguntas(s, k, modo){
  const n = +s[0], t = s[1], z = A.terminaEm(s, k), base = [B.qNivel(n), B.qCapacidade(t), B.qFaltam(s, k)]; if (modo === "livre") return []; if (modo === "classico") return base;
  const l = [...base, B.qCaixas(s, k)];
  if (z) l.push(B.qDist(z, `Um átomo neutro termina em <b class="t-${t}">${s}${A.sob(k)}</b> no diagrama. Faça a distribuição dele. São ${z} elétrons.`), B.qElemento(z, `Esse átomo é neutro, está no estado fundamental e tem ${z} elétrons. Que elemento é?`), B.qLugar(z));
  return [...l, B.qQuant(s, k)];
}
export function montar(el, ctx){
  const cfg = ctx.cfg(); let roda = null, cap = null, vivo = true;
  const sair = () => { roda?.destruir(); roda = null; };
  function inicio(){
    sair(); telaCheia(false);
    el.innerHTML = `<div class="cab"><h1>Jogar</h1><p>Gire o nível, o subnível e os elétrons. Depois, mostre o que o resultado quer dizer.</p></div>${R.original(cfg) && !cfg.teoricos ? "" : `<p class="faixa">As regras foram mudadas neste aparelho. <a href="#/regras">Ver as regras da partida</a></p>`}
      <form class="config"><fieldset><legend>Modo</legend>${Object.entries(MODOS).map(([k, [t, d]], i) => `<label class="op-r"><input type="radio" name="modo" value="${k}" ${i === 1 ? "checked" : ""}><span><b>${t}</b>${d}</span></label>`).join("")}</fieldset>
      <div class="linha"><label class="campo">Quem joga<select name="quem">${Object.entries(QUEM).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label><label class="campo">Rodadas por jogador<select name="rod">${[1, 2, 3, 5, 10].map(x => `<option ${x === 3 ? "selected" : ""}>${x}</option>`).join("")}</select></label></div>
      <button class="bt pri grande">Começar</button><p class="mini">A partida abre em tela cheia. Som, animação e tela cheia se mudam em Aparência e som, no topo. <a href="#/regras">Regras e probabilidades</a></p></form>`;
    $("form", el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); telaCheia(true); partida(f.get("modo"), +f.get("quem"), +f.get("rod")); };
  }
  function partida(modo, quem, nRod){
    const T = Array.from({ length: quem }, (_, i) => ({ nome: quem === 1 ? "Você" : `Grupo ${i + 1}`, pts: 0, res: [] })), totalR = quem * nRod; let vez = 0;
    el.innerHTML = `<div class="mesa"><header class="mesa-h"><h1 class="sr">Partida: ${MODOS[modo][0]}</h1><p id="mVez"></p><ol class="placar" id="mPl" aria-label="Pontos"></ol><button type="button" class="bt" id="mSair">Encerrar</button></header>
      <div class="mesa-c"><div class="palco"><div id="mRoda"></div><div id="mCap"></div></div><div class="lado"><div class="visor" id="mVis" aria-hidden="true"></div><div id="mPas"></div></div></div></div>`;
    $("#mSair").onclick = () => fim();
    const placar = () => { const t = T[vez % quem]; $("#mVez").innerHTML = `Rodada ${Math.min(vez + 1, totalR)} de ${totalR}${quem > 1 ? `. Vez do <b>${t.nome}</b>` : ""}`; $("#mPl").hidden = modo === "livre" || !cfg.placar; $("#mPl").innerHTML = T.map((x, i) => `<li class="${i === vez % quem ? "vez" : ""}">${x.nome} <b>${x.pts}</b></li>`).join(""); };
    const vis = (n, t, k) => { $("#mVis").innerHTML = `<b class="${n ? "" : "falta"}">${n || "n"}</b><b class="${t ? `t-${t}` : "falta"}">${t || "ℓ"}</b><sup class="${k ? "" : "falta"}">${k || "e⁻"}</sup>`; };
    const passo = h => { $("#mPas").innerHTML = h; $("#mPas").scrollIntoView({ block: "nearest", behavior: semAnimar() ? "auto" : "smooth" }); };
    /* mostra a roleta, espera o giro e devolve o valor. "Gire novamente" volta sozinho para o botão. */
    const girar = (id, titulo) => new Promise(ok => { const X = R.roleta(id), l = R.setores(id, cfg); if (roda) roda.trocar(l, `Roleta ${X.n}: ${X.nome}`); else { roda = new Roda($("#mRoda"), l, { d3: true, rotulo: `Roleta ${X.n}: ${X.nome}` }); roda.pronta.then(() => { if (vivo && roda?.T && !cap) cap = barraCaptura($("#mCap"), () => roda?.T ? { canvas: roda.renderer.domElement, renderer: roda.renderer, camera: roda.camera, fundo: ["#ffffff", "#dfe6ec"] } : null, "roletas-pauling", { marca: "Roletas Pauling Digital · GEPTEC/IFAL" }); }); }
      const pede = aviso => { passo(`<p class="etapa">Roleta ${X.n} de 6</p><h2>${titulo}</h2>${aviso || `<p>${X.sobre}</p>`}<button type="button" class="bt pri grande" data-g>Girar</button>`); const b = $("[data-g]", el); b.focus({ preventScroll: true });
        const vai = async () => { if (b.disabled) return; b.disabled = true; b.textContent = "Girando…"; const r = R.sortear(id, cfg), meu = roda; await meu.girar(r.x); if (!vivo || meu !== roda) return; tocar("para"); falar(R.rotulo(id, r.s.v)); $("#mRoda").onclick = null; if (r.s.v === R.GIRE) return pede(`<p class="faixa" role="status"><b>Gire novamente.</b> A seta parou no setor especial. Não vale nada contra você: é só girar outra vez.</p>`); ok(r.s.v); };
        b.onclick = vai; $("#mRoda").onclick = vai; }; pede(); });
    async function rodada(){
      placar(); vis(); const n = await girar("r1", "Gire o nível de energia"); if (!vivo) return; vis(n); let t, recado = "";
      for (;;) { t = await girar("r2", `Nível ${n}, camada ${A.CAMADAS[n - 1]}. Agora, o subnível`); if (!vivo) return; const s = A.situacao(n, t); if (s === "existe" || (s === "teorico" && cfg.teoricos)) break;
        vis(n, t); recado = s === "impossivel" ? `<h2>${n}${t} não existe</h2><p>No nível ${n}, só cabem subníveis com ℓ menor que ${n}: ${[...A.TEORICOS[n]].map(x => `<b class="t-${x}">${x}</b>`).join(", ")}. O ${t} tem ℓ = ${A.ELE[t]}, então só aparece a partir do nível ${A.ELE[t] + 1}.</p>` : `<h2>${n}${t} fica fora do jogo</h2><p>Na teoria, o subnível ${n}${t} existe, porque ℓ = ${A.ELE[t]} é menor que ${n}. Mas nenhum dos 118 elementos tem elétrons nele no estado fundamental. Por isso a roleta 01 não pinta o ${n} de ${A.NOME_COR[t]}.</p>`;
        await new Promise(ok => { passo(`<div role="status">${recado}<p>Gire o subnível outra vez. Você não perde a vez nem pontos.</p></div><button type="button" class="bt pri grande" data-outro>Girar outro subnível</button>`); $("[data-outro]", el).onclick = ok; $("[data-outro]", el).focus({ preventScroll: true }); }); if (!vivo) return; vis(n); }
      vis(n, t); const X = R.daSub(t), k = await girar(X.id, `${n}${t} é possível. Quantos elétrons?`); if (!vivo) return; vis(n, t, k);
      const s = n + t, qs = perguntas(s, k, modo), eu = T[vez % quem]; let i = 0;
      const proxima = () => { if (!vivo) return; $(".mesa", el).classList.toggle("pergunta", i < qs.length); if (i < qs.length) { const q = { ...qs[i], xp: cfg.pontos[qs[i].at], un: "pontos" }; passo(`<p class="etapa">Pergunta ${i + 1} de ${qs.length}</p><div data-q></div>`); $("#mPas").querySelector(".etapa").scrollIntoView({ block: "nearest" }); i++;
          questao($("[data-q]", el), q, { aprender: modo === "aprendizagem", aoFim: r => { if (r.ok) eu.pts += q.xp; eu.res.push([q.tipo, r.ok]); placar(); ctx.resposta(r); }, aoSeguir: proxima }); return; }
        if (modo !== "livre") { ctx.P.rod++; ctx.P.subs[t] = (ctx.P.subs[t] || 0) + 1; ctx.salvar(); } vez++; const acabou = vez >= totalR;
        passo(`<h2>Resultado: ${s}<sup>${k}</sup></h2>${explicar(s, k)}<button type="button" class="bt pri grande" data-n>${acabou ? "Ver o fim da partida" : "Próxima rodada"}</button>`); $("[data-n]", el).onclick = acabou ? fim : rodada; $("[data-n]", el).focus({ preventScroll: true }); }; proxima();
    }
    function fim(){
      sair(); cap = null; telaCheia(false); const max = Math.max(...T.map(t => t.pts)), L = T.filter(t => t.pts === max), rever = [...new Set(T.flatMap(t => t.res.filter(r => !r[1]).map(r => r[0] === "faltam" ? "capacidade" : r[0])))];
      el.innerHTML = `<div class="cab"><h1>${modo === "livre" || !cfg.placar || quem === 1 ? "Fim da partida" : max === 0 ? "Fim da partida" : L.length > 1 ? "Empate!" : `${L[0].nome} fez mais pontos`}</h1></div>${modo === "livre" || !cfg.placar ? "" : `<ul class="fim">${T.map(t => `<li><b>${t.nome}</b><span>${t.pts} pontos</span><span>${t.res.filter(r => r[1]).length} de ${t.res.length} respostas certas</span></li>`).join("")}</ul>`}
        ${rever.length ? `<p>Vale treinar de novo: ${rever.map(r => `<a href="#/desafios/${r}">${B.TIPOS[r]?.[0] || r}</a>`).join(", ")}.</p>` : ""}<div class="linha"><button type="button" class="bt pri" data-de>Jogar de novo</button><a class="bt" href="#/desafios">Ir aos desafios</a></div>`;
      if (max > 0) confete(); $("[data-de]", el).onclick = inicio;
    }
    rodada();
  }
  inicio(); return { desmontar(){ vivo = false; sair(); telaCheia(false); } };
}
