/* Roletas Pauling Digital · telas dos minijogos. #/minijogos, /quebra/<nível>, /corrida, /misterio/<até> */
import { $, $$, tocar, falar, confete, telaCheia } from "./util.js";
import * as A from "./atomo.js"; import * as R from "./roletas.js"; import * as M from "./mini.js";
import { PONTOS } from "./banco.js"; import { Roda } from "./roda.js"; import { questao } from "./questao.js"; import { grade } from "./tabela.js";
const SETA = { "": "", u: "↑", d: "↓", ud: "↑↓", uu: "↑↑", dd: "↓↓" }, LEIA = { "": "vazio", u: "um para cima", d: "um para baixo", ud: "par oposto", uu: "dois para cima", dd: "dois para baixo" };
const caixas = p => `<span class="cxs">${p.cx.map(x => `<i class="t-${p.t}">${SETA[x]}</i>`).join("")}</span>`, ler = p => p.cx.map(x => LEIA[x]).join(", ");
const topo = (t, p) => `<div class="cab"><p class="etapa"><a href="#/minijogos">Minijogos</a></p><h1>${t}</h1><p>${p}</p></div>`;
const seg = (nome, rot, ops, v) => `<fieldset class="seg"><legend>${rot}</legend>${Object.entries(ops).map(([k, t]) => `<label><input type="radio" name="${nome}" value="${k}" ${String(v) === k ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>`;
export function montar(el, ctx, [jogo, op]){ return jogo === "quebra" ? quebra(el, ctx, op) : jogo === "corrida" ? corrida(el, ctx) : jogo === "misterio" ? misterio(el, ctx, op) : lista(el, ctx); }

function lista(el, ctx){
  const m = ctx.P.mini, vz = (n, um, v) => n ? `${n} ${n === 1 ? um : v}` : "ainda não jogado";
  el.innerHTML = `<div class="cab"><h1>Minijogos</h1><p>Partidas curtas para treinar uma ideia de cada vez. Sem cronômetro. Dica e nova tentativa não tiram pontos.</p></div><ul class="minis">
    <li><a href="#/minijogos/quebra"><span class="mini-d" aria-hidden="true"><span class="cxs">${["↑↓", "↑", "↑"].map(x => `<i class="t-p">${x}</i>`).join("")}</span></span><b>Quebra-cabeça dos orbitais</b><span>Encaixe as peças nos subníveis. Algumas quebram a regra de Hund ou a de Pauli.</span><small>${vz(m.quebra, "montado", "montados")}</small></a></li>
    <li><a href="#/minijogos/corrida"><span class="mini-d" aria-hidden="true">${["H", "He", "Li"].map((s, i) => `<i class="casa t-s">${s}${i === 1 ? `<em>1</em>` : ""}</i>`).join("")}</span><b>Corrida dos elétrons</b><span>Gire a roleta e avance pela tabela periódica, um elétron por casa. Em disputa ou com a turma toda junta.</span><small>${vz(m.corrida, "corrida", "corridas")}</small></a></li>
    <li><a href="#/minijogos/misterio"><span class="mini-d" aria-hidden="true"><i class="casa oculta">?</i></span><b>Elemento misterioso</b><span>Abra as pistas, risque quem não serve e descubra o elemento.</span><small>${vz(m.misterio, "descoberto", "descobertos")}</small></a></li></ul>`;
}

/* ---------- quebra-cabeça ---------- */
function quebra(el, ctx, nivel){
  if (!M.NIVEIS_Q[nivel]) nivel = "facil"; let j, na, mao, dica, fim;
  const nova = () => { j = M.novoQuebra(nivel); na = j.vagas.map(() => null); mao = null; dica = 0; fim = false; desenhar(); }, peca = i => j.pecas.find(p => p.i === i);
  function desenhar(){
    el.innerHTML = topo("Quebra-cabeça dos orbitais", "Escolha uma peça e depois o lugar dela. Também dá para arrastar. Sobram peças: elas têm algum erro.") + seg("qn", "Nível", Object.fromEntries(Object.entries(M.NIVEIS_Q).map(([k, v]) => [k, v[0]])), nivel) + `<p class="mini">${M.NIVEIS_Q[nivel][1]}</p>
      <section class="quebra"><h2>Monte os orbitais do elemento ${A.elemento(j.z).nome.toLowerCase()}${j.q ? `, íon ${A.elemento(j.z).simbolo}${A.cargaTexto(j.q)}` : ""}</h2><p>Z = ${j.z}${j.q ? `, carga ${j.q > 0 ? "+" : "−"}${Math.abs(j.q)}` : ", átomo neutro"}. São ${j.e} elétrons no total${j.gas ? `; os do cerne [${j.gas}] já estão no lugar` : ""}.${j.excecao ? " Atenção: este elemento é uma exceção ao diagrama." : ""}</p>
      <div class="vagas">${j.gas ? `<div class="cerne">[${j.gas}]</div>` : ""}${j.vagas.map((v, i) => `<div class="vaga t-${v.s[1]}"><button type="button" data-v="${i}"></button><p data-m="${i}"></p></div>`).join("")}</div><h3>Peças</h3><div class="pecas"></div>
      <div class="linha"><button type="button" class="bt pri" data-ok>Conferir</button><button type="button" class="bt" data-dica>Dica</button><button type="button" class="bt sutil" data-ver>Ver a resolução</button></div><div class="q-f" role="status"></div></section>`;
    $$("[name=qn]", el).forEach(r => { r.onchange = () => { nivel = r.value; nova(); $(`[name=qn][value=${nivel}]`, el).focus(); }; }); $("[data-ok]", el).onclick = conferir;
    $("[data-dica]", el).onclick = () => { const d = M.dicasQuebra(j); $(".q-f", el).innerHTML = `<div class="fb"><p><b>Dica ${dica + 1} de ${d.length}:</b> ${d[dica]}</p></div>`; dica = (dica + 1) % d.length; };
    $("[data-ver]", el).onclick = () => { const us = new Set(); na = j.vagas.map(v => { const p = j.pecas.find(p => !us.has(p.i) && M.encaixe(p.cx, v, j).ok); us.add(p.i); return p.i; }); acabar(false); };
    pintar();
  }
  function pintar(){
    $$("[data-v]", el).forEach((b, i) => { const v = j.vagas[i], p = na[i] === null ? null : peca(na[i]); b.innerHTML = `<b>${v.s}${j.nivel === "facil" || fim ? `<sup>${v.k}</sup>` : ""}</b>${p ? caixas(p) : `<span class="vazio-v">solte aqui</span>`}`; b.classList.toggle("com", !!p); b.setAttribute("aria-label", `Lugar do ${v.s}${j.nivel === "facil" ? `, ${v.k} elétrons` : ""}: ${p ? `peça com ${ler(p)}. Tocar tira a peça` : "vazio"}`); b.disabled = fim; });
    $(".pecas", el).innerHTML = j.pecas.filter(p => !na.includes(p.i)).map(p => `<button type="button" class="peca" data-p="${p.i}" aria-pressed="${mao === p.i}" aria-label="Peça de ${p.cx.length} ${p.cx.length === 1 ? "orbital" : "orbitais"}: ${ler(p)}" ${fim ? "disabled" : ""}>${caixas(p)}</button>`).join("") || "<p>Todas as peças foram usadas.</p>";
    $$("[data-p]", el).forEach(arrastar); $$("[data-v]", el).forEach((b, i) => { b.onclick = () => tocarVaga(i); });
  }
  const limpar = i => { $(`[data-m="${i}"]`, el).textContent = ""; $(`[data-v="${i}"]`, el).parentNode.classList.remove("sim", "nao"); };
  function por(p, i){ na[i] = p; mao = null; limpar(i); pintar(); tocar("tique"); const f = $("[data-p]", el) || $("[data-ok]", el); f.focus({ preventScroll: true }); }
  function tocarVaga(i){ if (mao !== null) return por(mao, i); if (na[i] !== null) { na[i] = null; limpar(i); pintar(); $(`[data-v="${i}"]`, el).focus({ preventScroll: true }); } else $(".q-f", el).innerHTML = `<p class="fb">Escolha primeiro uma peça.</p>`; }
  function arrastar(b){ const id = +b.dataset.p; let andou = false;
    b.onclick = () => { if (andou) { andou = false; return; } mao = mao === id ? null : id; pintar(); $(`[data-p="${id}"]`, el).focus({ preventScroll: true }); };
    b.onpointerdown = e => { if (e.button) return; const x = e.clientX, y = e.clientY; let alvo = null; b.setPointerCapture(e.pointerId); const mexe = m => { if (!andou && Math.hypot(m.clientX - x, m.clientY - y) < 7) return; andou = true; b.classList.add("vai"); b.style.transform = `translate(${m.clientX - x}px,${m.clientY - y}px)`; const v = document.elementsFromPoint(m.clientX, m.clientY).find(n => n.dataset?.v !== undefined && el.contains(n)); if (v !== alvo) { alvo?.classList.remove("alvo"); v?.classList.add("alvo"); alvo = v; } }, solta = ok => { b.removeEventListener("pointermove", mexe); b.classList.remove("vai"); b.style.transform = ""; alvo?.classList.remove("alvo"); if (ok && andou && alvo) por(id, +alvo.dataset.v); else if (andou) setTimeout(() => { andou = false; }, 0); }; b.addEventListener("pointermove", mexe); b.onpointerup = () => solta(true); b.onpointercancel = () => solta(false); }; }
  function conferir(){
    if (na.every(x => x === null)) { $(".q-f", el).innerHTML = `<p class="fb">Coloque pelo menos uma peça.</p>`; return; }
    const r = j.vagas.map((v, i) => M.encaixe(na[i] === null ? null : peca(na[i]).cx, v, j)); r.forEach((x, i) => { limpar(i); $(`[data-v="${i}"]`, el).parentNode.classList.add(x.ok ? "sim" : "nao"); $(`[data-m="${i}"]`, el).textContent = x.ok ? "✓ certo" : x.msg; });
    if (r.every(x => x.ok)) return acabar(true); tocar("ainda"); const n = r.filter(x => x.ok).length; $(".q-f", el).innerHTML = `<div class="fb nao"><p><b>Ainda não.</b> ${n === 1 ? "1 lugar certo" : `${n} lugares certos`} de ${r.length}. Leia o recado de cada lugar e troque a peça.</p></div>`; ctx.resposta({ ok: false, q: { tipo: "orbitais", at: "orbitais" } });
  }
  function acabar(ok){
    fim = true; pintar(); if (ok) { tocar("certa"); confete(); ctx.P.mini.quebra++; } else j.vagas.forEach((_, i) => limpar(i));
    const sobra = j.pecas.filter(p => !na.includes(p.i)), quebra = p => { const v = j.vagas.find(v => A.capDe(v.s) === A.CAP[p.t]), r = A.conferirCaixas(p.cx, v.k); return { pauli: "dois elétrons com o mesmo spin no orbital (Pauli)", hund: "regra de Hund", conta: "conta de elétrons" }[r.tipo]; };
    $(".q-f", el).innerHTML = `<div class="fb ${ok ? "sim" : ""}"><p><b>${ok ? "Montado!" : "Resolução."}</b> ${A.htmlCurto(j.c)}${ok ? "" : ". Este quebra-cabeça não soma pontos."}</p><p>As peças que sobraram:</p><ul class="sobras">${sobra.map(p => `<li>${caixas(p)} erro: ${quebra(p)}.</li>`).join("")}</ul>${j.excecao ? `<p>Pela ordem do diagrama seria ${A.htmlCurto(A.peloDiagrama(j.z))}. <a href="#/guia/excecoes">Por que é diferente?</a></p>` : j.q ? `<p><a href="#/guia/ions">Rever como se formam os íons</a></p>` : ""}</div><div class="linha"><button type="button" class="bt pri" data-mais>Outro quebra-cabeça</button></div>`;
    $$(".quebra>.linha", el)[0].hidden = true; $("[data-mais]", el).onclick = () => { nova(); $("[data-p]", el).focus({ preventScroll: true }); }; $("[data-mais]", el).focus({ preventScroll: true }); if (ok) ctx.resposta({ ok: true, q: { tipo: "orbitais", at: "orbitais" } });
  }
  nova();
}

/* ---------- corrida ---------- */
function corrida(el, ctx){
  const cfg = ctx.cfg(); let roda = null, vivo = true; const sair = () => { roda?.destruir(); roda = null; };
  function inicio(){
    sair(); telaCheia(false);
    el.innerHTML = topo("Corrida dos elétrons", "Cada casa é um elemento: um próton e um elétron a mais que o anterior. Gire a roleta 04, veja em que elemento o peão vai parar e responda sobre ele. Acertou, avança.") + `<form class="config">${seg("jeito", "Como jogar", { disputa: "Cada grupo com o seu peão", junto: "Todos com o mesmo peão" }, "disputa")}<div class="linha"><label class="campo">Quem joga<select name="n"><option value="1">Uma pessoa</option><option value="2">Dois jogadores ou grupos</option><option value="3">Três grupos</option><option value="4">Quatro grupos</option></select></label><label class="campo">Pista<select name="fim">${Object.entries(M.PISTAS).map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label></div><button class="bt pri grande">Largar</button><p class="mini">Dá para tentar a mesma pergunta quantas vezes precisar. Quem abre a resolução fica na casa e joga de novo na próxima vez.</p></form>`;
    $("form", el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); telaCheia(true); correr(+f.get("n"), +f.get("fim"), f.get("jeito") === "junto"); };
  }
  function correr(n, fimZ, junto){
    const j = M.novaCorrida(n, fimZ, junto), nome = i => n === 1 ? "Você" : `Grupo ${i + 1}`, peoes = j.pos.length, col = c => fimZ === 18 && c > 2 ? c - 10 : c;
    el.innerHTML = `<div class="mesa corrida"><header class="mesa-h"><h1 class="sr">Corrida dos elétrons</h1><p id="cV"></p><button type="button" class="bt" data-sair>Encerrar</button></header><div class="rolavel pista-r" tabindex="0" role="region" aria-label="Pista: tabela periódica"><div class="pista p${fimZ}">${A.TABELA.slice(0, fimZ).map(e => { const p = A.posicao(e); return `<div class="casa t-${A.bloco(e.z)}" data-z="${e.z}" style="grid-row:${p.linha};grid-column:${col(p.coluna)}"><small>${e.z}</small><b>${e.simbolo}</b><span class="peoes"></span></div>`; }).join("")}</div></div>
      <div class="mesa-c"><div class="palco"><div id="cR"></div></div><div class="lado"><div id="cP"></div></div></div></div>`;
    $("[data-sair]", el).onclick = inicio; const X = R.roleta("r4"); roda = new Roda($("#cR"), R.setores("r4", cfg), { d3: true, rotulo: `Roleta ${X.n}` });
    const pista = alvo => { $$(".casa", el).forEach(c => { const z = +c.dataset.z; c.classList.toggle("alvo", z === alvo); $(".peoes", c).innerHTML = j.pos.map((p, i) => p === z ? `<em class="pe${i}">${junto ? "★" : i + 1}</em>` : "").join(""); }); const z = alvo || j.pos[M.peao(j)] || 1, c = $(`.casa[data-z="${z}"]`, el), r = $(".pista-r", el); r.scrollLeft = c.offsetLeft - r.clientWidth / 2; };
    const onde = () => j.pos.map((p, i) => `${peoes > 1 ? `${nome(i)}: ` : ""}${p ? `${A.elemento(p).simbolo} (${p})` : "largada"}`).join(" · "), P = h => { $("#cP").innerHTML = h; $("#cP").scrollIntoView({ block: "nearest" }); };
    function vez(){
      $(".mesa", el).classList.remove("pergunta"); $("#cV").innerHTML = `${n > 1 ? `Vez do <b>${nome(j.vez % n)}</b>. ` : ""}${onde()}`; pista();
      const pedir = recado => { P(`<h2>${n > 1 ? `${nome(j.vez % n)}, gire a roleta` : "Gire a roleta"}</h2><p>${recado || `Ela diz quantas casas ${junto && n > 1 ? "o peão da turma" : "o seu peão"} pode andar.`}</p><button type="button" class="bt pri grande" data-g>Girar</button>`); const b = $("[data-g]", el); b.focus({ preventScroll: true }); const vai = async () => { if (b.disabled) return; b.disabled = true; b.textContent = "Girando…"; const r = R.sortear("r4", cfg), meu = roda; await meu.girar(r.x); if (!vivo || meu !== roda) return; $("#cR").onclick = null; tocar("para"); falar(R.rotulo("r4", r.s.v)); if (r.s.v === R.GIRE) return pedir("<b>Gire novamente.</b> A seta parou no setor especial."); perguntar(r.s.v); }; b.onclick = vai; $("#cR").onclick = vai; }; pedir();
    }
    function perguntar(passos){
      const de = j.pos[M.peao(j)], z = M.destino(j, passos), q = M.perguntaCasa(z), e = A.elemento(z); pista(z); $(".mesa", el).classList.add("pergunta"); const dito = q.tipo === "elemento";
      P(`<p class="etapa">Saiu ${passos}: ${de ? `do ${A.elemento(de).simbolo} (${de})` : "da largada"} para a casa ${z}${dito ? "" : `, ${e.nome.toLowerCase()}`}.</p><div data-q></div>`); if (dito) $(`.casa[data-z="${z}"] b`, el).textContent = "?"; let andou = 0;
      questao($("[data-q]", el), { ...q, un: "XP" }, { seguir: "Continuar", aoFim: r => { if (dito) $(`.casa[data-z="${z}"] b`, el).textContent = e.simbolo; if (r.ok) { andou = z; j.pos[M.peao(j)] = z; pista(); } ctx.resposta(r); }, aoSeguir: () => M.fecharVez(j, andou) ? chegada() : vez() });
    }
    function chegada(){
      const g = M.vencedores(j); sair(); telaCheia(false); ctx.P.mini.corrida++; ctx.salvar(); confete(); tocar("festa"); const f = A.elemento(fimZ);
      el.innerHTML = `<div class="cab"><h1>${junto && n > 1 ? "A turma chegou junta!" : n === 1 ? "Você chegou!" : g.length > 1 ? `Chegaram juntos: ${g.map(nome).join(" e ")}` : `${nome(g[0])} chegou primeiro`}</h1><p>A corrida terminou no ${f.nome.toLowerCase()}, ${A.htmlCurto(A.fundamental(fimZ))}, um gás nobre: os subníveis s e p do último nível estão cheios.</p></div>${peoes > 1 ? `<ul class="fim">${j.pos.map((p, i) => `<li><b>${nome(i)}</b><span>casa ${p}${p ? `, ${A.elemento(p).nome.toLowerCase()}` : ""}</span></li>`).join("")}</ul>` : `<p>Foram ${j.vez} ${j.vez === 1 ? "jogada" : "jogadas"}.</p>`}<div class="linha"><button type="button" class="bt pri" data-de>Correr de novo</button><a class="bt" href="#/minijogos">Outros minijogos</a></div>`; $("[data-de]", el).onclick = inicio; $("[data-de]", el).focus({ preventScroll: true });
    }
    vez();
  }
  inicio(); return { desmontar(){ vivo = false; sair(); telaCheia(false); } };
}

/* ---------- elemento misterioso ---------- */
function misterio(el, ctx, ate){
  let max = M.FAIXAS[ate] ? +ate : 54, z, ab, pal, fim, so; const feitos = [];
  function nova(){
    z = M.sortearElemento(max, feitos.length < 15 ? feitos : []); ab = 1; pal = []; fim = false; so = false;
    el.innerHTML = topo("Elemento misterioso", "Leia as pistas e toque no elemento da tabela que você acha que é. Palpite errado não tira pontos: ele volta com uma comparação.") + seg("mx", "Elementos", { 20: "1 a 20", 54: "1 a 54", 118: "1 a 118" }, max) + `<div class="mist"><section><h2>Pistas</h2><ol class="pistas"></ol><p id="mN" role="status"></p><div class="linha"><button type="button" class="bt pri" data-pista>Abrir outra pista</button><button type="button" class="bt" data-so aria-pressed="false">Mostrar só quem serve</button><button type="button" class="bt sutil" data-ver>Ver a resposta</button></div></section><div class="q-f" role="status" tabindex="-1"></div></div>${grade([])}`;
    $$(".el", el).forEach(b => { b.hidden = +b.dataset.z > max; }); $$(".ser", el).forEach(s => { s.hidden = max < 118; });
    $$("[name=mx]", el).forEach(r => { r.onchange = () => { max = +r.value; nova(); $(`[name=mx][value="${max}"]`, el).focus(); }; });
    $("[data-pista]", el).onclick = () => { ab++; pintar(); }; $("[data-so]", el).onclick = () => { so = !so; pintar(); }; $("[data-ver]", el).onclick = () => acabar(false);
    $(".tabela", el).onclick = e => { const b = e.target.closest(".el"); if (!b || fim) return; const p = +b.dataset.z; if (p === z) return acabar(true); if (!pal.includes(p)) pal.push(p); tocar("ainda"); pintar(); const f = $(".q-f", el); f.innerHTML = `<div class="fb nao"><p><b>Ainda não.</b> ${M.comparar(z, p, ab)}</p></div>`; f.scrollIntoView({ block: "nearest" }); }; pintar();
  }
  function pintar(){
    const s = M.servem(z, ab, max); $(".pistas", el).innerHTML = Array.from({ length: ab }, (_, i) => `<li>${M.pistaDe(z, i)}</li>`).join(""); $("#mN").textContent = s.length === 1 ? "Só um elemento combina com todas as pistas." : `${s.length} elementos combinam com as pistas abertas.`; const b = $("[data-pista]", el); b.disabled = ab >= 5 || fim; if (ab >= 5) b.textContent = "Todas as pistas abertas"; const q = $("[data-so]", el); q.setAttribute("aria-pressed", String(so)); q.textContent = so ? "Mostrar todos" : "Mostrar só quem serve";
    $$(".el", el).forEach(e => { const n = +e.dataset.z; e.classList.toggle("fora", (so && !s.includes(n)) || pal.includes(n)); e.setAttribute("aria-pressed", String(fim && n === z)); if (pal.includes(n)) e.setAttribute("aria-label", `${A.elemento(n).nome}: já tentado`); });
  }
  function acabar(ok){
    fim = true; const n = ab; ab = 5; so = false; pintar(); feitos.push(z); const e = A.elemento(z); if (ok) { tocar("certa"); confete(); ctx.P.mini.misterio++; }
    $(".q-f", el).innerHTML = `<div class="fb ${ok ? "sim" : ""}"><p><b>${ok ? "Descoberto!" : "Era este."}</b> ${e.nome} (${e.simbolo}), Z = ${z}: ${A.htmlCurto(A.fundamental(z))}.</p><p>${ok ? `Você usou ${n} ${n === 1 ? "pista" : "pistas"} e ${pal.length + 1} ${pal.length ? "palpites" : "palpite"}. ` : "Esta rodada não soma pontos. "}<a href="#/tabela/${z}">Ver a ficha</a></p></div><div class="linha"><button type="button" class="bt pri" data-mais>Outro elemento</button></div>`; $("[data-ver]", el).hidden = true; $("[data-mais]", el).onclick = nova; $(".q-f", el).scrollIntoView({ block: "nearest" }); $("[data-mais]", el).focus({ preventScroll: true }); ctx.resposta({ ok, q: { tipo: "elemento", at: "elem", z } });
  }
  nova();
}
