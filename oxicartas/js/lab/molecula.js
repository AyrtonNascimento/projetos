/* Página da molécula: 3D com janela explicativa, estrutura 2D e ficha */
import { $, $$, esc, num, ler } from "../../../geometriamolecular/js/util.js";
import { sobreAtomo, plural } from "../../../organica/js/estrutura.js";
import { FUNCOES, funcoes } from "./funcoes.js";
import { svg2D } from "../../../organica/js/desenho2d.js";
import { props } from "./funcoes.js";
import { NIVEL, DIF, GRUPOS } from "./biblioteca.js";

let tem = null; // pergunta uma vez só e devolve a placa: contextos 3D são poucos, sobretudo no celular
export function suporta3D(){
  if (tem === null) try { const c = document.createElement("canvas"), g = c.getContext("webgl2") || c.getContext("webgl"), x = g && g.getExtension("WEBGL_lose_context"); tem = !!g; if (x) x.loseContext(); } catch (e) { tem = false; }
  return tem;
}

export const controles = () => `<div class="ctrl"><div class="seg" role="group" aria-label="Modelo">${[["bolas", "Esferas e varetas"], ["palitos", "Bastões"], ["espaco", "Espacial"], ["superficie", "Superfície"]].map(([k, t]) => `<button type="button" data-est="${k}">${t}</button>`).join("")}</div>
  <label class="tg"><input type="checkbox" data-op="grupos"> Destacar funções</label><span class="dica sem-f" role="status" data-semf></span><label class="tg"><input type="checkbox" data-op="hidrogenios"> Hidrogênios</label>
  <label class="tg"><input type="checkbox" data-op="todos"> Todos os símbolos</label><button type="button" class="btn peq" data-vista>Vista inicial</button></div>`;
export function ligarControles(raiz, visor){
  const pinta = () => {
    $$("[data-est]", raiz).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.est === visor.opcoes.estilo)));
    $$("[data-op]", raiz).forEach(i => { i.checked = i.dataset.op === "todos" ? visor.opcoes.rotulos === "todos" : visor.opcoes[i.dataset.op]; });
    const s = $("[data-semf]", raiz), m = visor.mol, nada = m && !(m.funcoes || []).some(f => f.f || f.texto);
    if (s) s.textContent = visor.opcoes.grupos && nada ? `${m.nome || "Esta molécula"} só tem carbono e hidrogênio: é um hidrocarboneto, sem grupo funcional para destacar.` : "";
  };
  $$("[data-est]", raiz).forEach(b => b.onclick = () => { visor.definir({ estilo: b.dataset.est }); pinta(); });
  $$("[data-op]", raiz).forEach(i => i.onchange = () => { visor.definir(i.dataset.op === "todos" ? { rotulos: i.checked ? "todos" : "hetero" } : { [i.dataset.op]: i.checked }); pinta(); });
  $("[data-vista]", raiz).onclick = () => { visor.pivo.rotation.set(0, 0, 0); visor.enquadrar(); };
  if (visor.mostrar && !visor._pinta) { const m0 = visor.mostrar.bind(visor); visor.mostrar = (...a) => { const r = m0(...a); pinta(); return r; }; visor._pinta = 1; } // aviso de hidrocarboneto acompanha a troca de molécula
  pinta(); return pinta;
}

/* Janela que explica o átomo ou a ligação tocada. angulosDe vem do visor.js (carregado só quando há 3D). */
export function explicador(palco, visor, angulosDe){
  const j = document.createElement("div"); j.className = "janela"; j.hidden = true; j.setAttribute("role", "status"); palco.appendChild(j);
  const fechar = () => { j.hidden = true; if (visor.sel !== null) visor.selecionar(null); };
  const abrir = (tit, html) => { j.innerHTML = `<button type="button" class="x" aria-label="Fechar explicação">×</button><h3>${tit}</h3>${html}`; j.hidden = false; $(".x", j).onclick = fechar; };
  visor.aoTocar = d => {
    if (!d) return fechar();
    const m = visor.mol;
    if (d.atomo !== undefined) {
      const a = sobreAtomo(m, d.atomo), ang = angulosDe(m, d.atomo).slice(0, 3);
      visor.selecionar(d.atomo);
      const partes = [];
      if (a.el === "C") partes.push(`${a.classe.startsWith("sem") ? "Não está ligado a outro carbono" : "Carbono " + a.classe}${a.aromatico ? ", de anel aromático" : ""}. Hibridação ${a.hibridacao}: geometria ${a.geometria}.`);
      if (a.el === "H") partes.push("Faz uma única ligação simples.");
      else partes.push((a.h ? `Ligado a ${plural(a.h, "hidrogênio")}. ` : "Sem hidrogênio ligado. ") + (ang.length ? `Ângulos no modelo: ${ang.map(x => num(x.grau, 0) + "°").join(", ")}.` : ""));
      a.funcoes.forEach(f => { if (f.f) partes.push(`Faz parte da função <b>${FUNCOES[f.f].nome.toLowerCase()}</b>. ${FUNCOES[f.f].def}`); });
      abrir(a.nome[0].toUpperCase() + a.nome.slice(1) + (a.carga ? ` (carga formal ${a.carga > 0 ? "+" : "−"}1)` : ""), partes.map(p => `<p>${p}</p>`).join(""));
    } else {
      const l = m.ligacoes[d.ligacao], A = m.atomos[l.a], B = m.atomos[l.b], dist = Math.hypot(...A.pos.map((x, k) => x - B.pos[k]));
      if (visor.sel !== null) visor.selecionar(null);
      abrir(`Ligação ${A.el}–${B.el} ${l.ordem_media ? "intermediária" : ["", "simples", "dupla", "tripla"][l.ordem]}`, `<p>Comprimento no modelo: ${num(dist, 2)} Å.</p><p>${l.ordem_media ? "Os elétrons se distribuem por igual (ressonância): a ligação fica entre a simples e a dupla."
        : ["", "Ligação sigma (σ). Em cadeias abertas, as partes podem girar em torno dela.", "Uma ligação sigma (σ) e uma pi (π): é mais curta que a simples e não gira livremente.", "Uma ligação sigma (σ) e duas pi (π): é mais curta que a dupla, e os átomos ligados ficam em linha reta."][l.ordem]}</p>`);
    }
  };
  return { fechar };
}

const temp = v => v === null ? "não informada" : v === "dec" ? "decompõe antes" : num(v, 0).replace("-", "−") + " °C";
/* carbonos da cadeia principal: nos aldeídos, ácidos, ésteres e sais, o C do grupo também conta (é o carbono 1) */
const GRUPO_C = { acido: "–COOH", sal: "–COO⁻", ester: "–COO–", aldeido: "–CHO" };
export const contagem = m => m.nC === null ? (m.cadeia[0] === "aberta" ? "veja o nome: o nome automático não cobre esta estrutura" : "a parte principal é um anel")
  : m.cadeia[0] !== "aberta" ? `anel de ${m.nC} carbonos` : `${m.nC} ${m.nC > 1 ? "carbonos" : "carbono"}${(g => g ? `, contando o do ${g}` : "")(GRUPO_C[["acido", "sal", "ester", "aldeido"].find(f => m.funcoes.includes(f))])}`;
export const linhasFicha = (m, D) => [["Fórmula molecular", m.formula], ["Massa molar", m.massa.toFixed(2).replace(".", ",") + " g/mol"], ["Cadeia", m.cadeia.join(", ")], ["Carbonos na cadeia principal", contagem(m)], ["Fusão", temp(m.pf)], ["Ebulição", temp(m.pe)], ["Em água", m.agua], ["Aplicações", m.apl.map(a => D.aplicacoes[a]).join(", ")]];

export async function montar(el, ctx, [id]){
  const m = ctx.D.porId.get(id);
  if (!m) { el.innerHTML = `<p class="vazio">Esta molécula não está no catálogo. <a href="#/moleculas">Ver todas as moléculas</a></p>`; return; }
  document.title = `${m.nome} · OxiCartas`;
  const tem3D = suporta3D(), mv = await import("./visor.js"), M = ctx.modelo(m), fs = funcoes(m.d2), pr = props(m), desc = mv.descricao(M);
  const lista = ctx.D.moleculas.filter(x => x.grupo === m.grupo), G = GRUPOS[m.grupo], k = lista.indexOf(m), ant = lista[(k - 1 + lista.length) % lista.length], prox = lista[(k + 1) % lista.length];
  el.innerHTML = `<div class="m-cab cat-${G.cor}"><div><p style="margin:0 0 6px"><a class="fn cat-${G.cor}" href="#/moleculas/${m.grupo}">${G.nome}</a>${m.carta ? ` <a class="fn cap-l" href="index.html#/cartas/${m.carta[0]}">No baralho: carta ${m.carta[0]}</a>` : ""}</p><h1>${esc(m.nome)}</h1><p class="iupac">Nome sistemático (IUPAC): <b>${esc(m.iupac)}</b>${m.nomeAuto ? "" : ` <small class="nome-m">(escrito à mão: o nome automático não cobre esta estrutura)</small>`}</p></div><div class="formula">${m.formula}</div></div>
  <div class="m-grade"><div>
    <div class="palco" id="mP">${tem3D ? `<div class="visor" id="mV"></div>` : `<div class="visor sem3d"><p>Este navegador não mostra 3D. A estrutura 2D e a descrição em texto trazem as mesmas informações.</p></div>`}</div>
    ${tem3D ? controles() + `<p class="dica">Arraste para girar, use dois dedos ou a roda do mouse para aproximar. Toque em um átomo ou em uma ligação para ler sobre ele.</p>` : ""}
    <p class="linha"><a class="btn" href="#/ra/${m.id}">Ver em RA</a><a class="btn" href="#/rv/${m.id}">Ver em RV</a><a class="btn" href="#/comparar/${m.id}">Comparar</a><a class="btn" href="#/cartoes/${m.id}">Cartão</a></p>
    <details><summary>Descrição em texto</summary><p>${esc(desc)}</p><button type="button" class="btn peq" id="mOuvir">Ouvir a descrição</button></details>
  </div><div class="ficha">
    <section class="painel"><h2>Estrutura</h2><div class="seg" role="group" aria-label="Tipo de fórmula"><button type="button" data-tipo="linha">Em linha</button><button type="button" data-tipo="condensada">Com C e H</button></div><div class="d2-cx" id="m2"></div></section>
    <section class="painel"><h2>${m.funcoes.length > 1 ? "Funções" : "Função"}</h2><div class="fs-l">${m.funcoes.map(f => { const n = fs.filter(x => x.f === f).length; return `<button type="button" class="fn cat-${FUNCOES[f].cat}" data-f="${f}" aria-pressed="false">${FUNCOES[f].nome}${n > 1 ? ` (${n})` : ""}</button>`; }).join("")}</div><p class="dica" id="mF" aria-live="polite">Toque em uma função para encontrá-la na estrutura.</p></section>
    <section class="painel"><h2>Ficha</h2><dl class="dados">${linhasFicha(m, ctx.D).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join("")}<dt>Polaridade</dt><dd>${esc(pr.polaridade)}</dd><dt>Forças entre moléculas</dt><dd>${esc(pr.forcas)}</dd>${m.outros.length ? `<dt>Outros nomes</dt><dd>${esc(m.outros.join(", "))}</dd>` : ""}<dt>Nível</dt><dd>${NIVEL[m.nivel]}, dificuldade ${DIF[m.dif].toLowerCase()}</dd></dl></section>
    <section class="painel"><h2>Onde aparece</h2><p>${esc(m.usos)}</p>${m.obs ? `<p>${esc(m.obs)}</p>` : ""}</section>
    <section class="painel seg"><h2><span aria-hidden="true">⚠️</span> Cuidados</h2><p>${esc(m.seg)}</p><p class="dica">Aviso para estudo. Não substitui a ficha de segurança do produto.</p></section>
  </div></div>
  <p class="linha" style="justify-content:space-between;margin-top:24px"><a class="btn peq" href="#/molecula/${ant.id}">← ${esc(ant.nome)}</a><a class="btn peq" href="#/molecula/${prox.id}">${esc(prox.nome)} →</a></p>`;

  let modo = "linha", foco = null, visor = null, cap = null, pinta = () => {};
  const des2 = () => { $("#m2").innerHTML = svg2D(m.d2, { modo, destaque: foco ? fs.filter(f => f.f === foco) : [], rotulo: "Fórmula estrutural. " + desc, maxEsc: 1.7 }); $$("[data-tipo]", el).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === modo))); };
  $$("[data-tipo]", el).forEach(b => b.onclick = () => { modo = b.dataset.tipo; des2(); }); des2();
  $("#mOuvir").onclick = () => ler(desc);
  if (tem3D) {
    visor = new mv.Visor($("#mV")); visor.mostrar(M); visor.enquadrar(); pinta = ligarControles(el, visor); explicador($("#mP"), visor, mv.angulosDe);
    cap = mv.capturarVisor($("#mP"), visor, () => `oxicartas-${m.id}-3d`);
  }
  $$(".ficha .fn", el).forEach(b => b.onclick = () => {
    foco = foco === b.dataset.f ? null : b.dataset.f;
    $$(".ficha .fn", el).forEach(x => x.setAttribute("aria-pressed", String(x.dataset.f === foco)));
    $("#mF").textContent = foco ? FUNCOES[foco].def : "Toque em uma função para encontrá-la na estrutura."; des2();
    if (visor) { visor.mol = foco ? { ...M, funcoes: M.funcoes.filter(x => x.f === foco) } : M; visor.definir({ grupos: !!foco }); pinta(); }
  });
  const t = setTimeout(() => ctx.progresso.marcar("vistas", m.id), 3000);
  return { desmontar(){ clearTimeout(t); if (cap) cap.remover(); if (visor) visor.destruir(); } };
}
