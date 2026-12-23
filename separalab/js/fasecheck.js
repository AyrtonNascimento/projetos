/* SeparaLab 360° · FaseCheck: identificação guiada de materiais, componentes, fases e processos
   Pontuação inicial de 100 pontos (seção 48), com pesos configuráveis pelo professor. */
import { $, $$, esc, embaralhar, P, salvar, pontuar, registrar, marcarTodos, aviso, ehSuperior } from "./util.js";
import { SUBST, MAT } from "./materiais.js";
import { METODOS, PROPRIEDADES, nomeMetodo } from "./metodos.js";
import { nomeFases } from "./motor.js";

export const PESOS_PADRAO = { materiais: 10, componentes: 15, nComp: 10, fases: 15, nFases: 10, classificacao: 10, propriedades: 10, processos: 10, justificativa: 10 };
export const ROTULOS_PESOS = { materiais: "Identificação dos materiais", componentes: "Identificação dos componentes", nComp: "Quantidade de componentes", fases: "Identificação das fases", nFases: "Quantidade de fases", classificacao: "Classificação do sistema (e estados físicos)", propriedades: "Identificação das propriedades", processos: "Seleção dos processos", justificativa: "Justificativa científica" };
export const pesos = () => ({ ...PESOS_PADRAO, ...(P.pesos || {}) });

const DISTRATORES_COMP = ["sódio (Na)", "cloro (Cl)", "hidrogênio (H)", "oxigênio (O)", "carbono (C)", "gelo (como substância diferente da água)", "ar acima do recipiente"];

/**
 * fasecheck(el, r, { itens, id, aoTerminar })
 *  r = resultado do motor; itens = [{mat, massa}]; id = chave da atividade (fasecheck:… ou sistema:…)
 */
export function fasecheck(el, r, { itens, id, titulo = "FaseCheck", aoTerminar } = {}){
  const W = pesos(), totalPesos = Object.values(W).reduce((a, b) => a + b, 0) || 100;
  const nota = {}, passos = [];
  const mats = [...new Set(itens.map(i => i.mat))];
  const comps = r.componentes;
  const nomeSub = id => SUBST[id].nome;

  // 1. materiais
  passos.push(box => { const ops = embaralhar([...mats, ...embaralhar(["agua", "sal", "areia", "oleo", "etanol", "acucar", "ferro", "serragem", "gelo"].filter(m => !mats.includes(m))).slice(0, 3)]);
    marcarTodos(box, ops, mats, { titulo: "<b>1. Quais materiais foram adicionados ao sistema?</b>", nomes: ops.map(m => esc(MAT[m].nome)),
      aoConferir: f => fim("materiais", f, "misturas", f === 1 ? "Você reconheceu tudo o que foi colocado no recipiente." : "Releia a lista de materiais que você adicionou.") }); });
  // 2. componentes
  const compNomes = comps.map(nomeSub), distr = embaralhar(DISTRATORES_COMP).slice(0, 3);
  passos.push(box => marcarTodos(box, embaralhar([...compNomes, ...distr]), compNomes, {
    titulo: "<b>2. Quais são os componentes (substâncias) considerados?</b>",
    aoConferir: f => fim("componentes", f, "componentes", `Componente é cada <b>substância</b> do sistema, não cada elemento químico. ${comps.includes("agua") ? "Água e gelo são a mesma substância (H₂O). " : ""}${comps.includes("nacl") ? "O sal (NaCl) é uma substância formada por dois elementos: os elementos não contam como componentes separados. " : ""}${r.saiu.length ? "Substâncias que escaparam do recipiente aberto não fazem mais parte do sistema. " : ""}${comps.some(c => SUBST[c].simplificado) ? "Materiais como areia e óleo foram contados como um componente cada (simplificação didática)." : ""}`)
  }));
  // 3. número de componentes
  passos.push(box => numero(box, "<b>3. Quantos componentes há no sistema?</b>", r.nComp, n => fim("nComp", n === r.nComp ? 1 : 0, "componentes", `São ${r.nComp}: ${compNomes.join(", ")}.`)));
  // 4. fases
  const fasesNomes = r.fases.map(f => f.nome);
  const falsas = [];
  for (const f of r.fases) for (const [sid] of Object.entries(f.subs)) if (SUBST[sid].tipo === "soluto" && f.estado === "l") falsas.push(`${SUBST[sid].nome} sólido separado (ele está dissolvido)`);
  if (r.fases.some(f => f.emulsao)) falsas.push("Cada gotícula de óleo é uma fase diferente");
  if (!r.fases.some(f => f.estado === "g")) falsas.push("O ar acima da amostra");
  if (r.fases.length === 1 && r.nComp > 1) falsas.push(`Uma fase para cada componente (${r.nComp} fases)`);
  if (r.fases.filter(f => f.estado === "s").length >= 1 && r.fases.some(f => f.estado === "l")) falsas.push("A interface entre o sólido e o líquido");
  passos.push(box => marcarTodos(box, embaralhar([...fasesNomes, ...embaralhar(falsas).slice(0, 3)]), fasesNomes, {
    titulo: "<b>4. Quais são as fases do sistema?</b> <span class='dica'>Use o visor: toque numa fase para destacá-la.</span>",
    aoConferir: f => fim("fases", f, "fases", "Fase é cada porção fisicamente homogênea do sistema (mesmas propriedades em todos os pontos). A interface é a fronteira entre fases, não uma fase. Gotas separadas da mesma substância pertencem à mesma fase." + (r.fases.some(x => x.disperso && x.micro) ? " Há fase só visível ao microscópio: nem toda heterogeneidade se vê a olho nu." : ""))
  }));
  // 5. número de fases
  passos.push(box => numero(box, "<b>5. Quantas fases há no sistema?</b>", r.nFases, n => fim("nFases", n === r.nFases ? 1 : 0, "fases", `São ${r.nFases} fases: o sistema é ${nomeFases(r.nFases)}. Repare: ${r.nFases} fase(s) e ${r.nComp} componente(s). O número de fases não precisa ser igual ao de componentes.`)));
  // 6 + 7. classificação e estados físicos
  passos.push(box => {
    const tipos = ["Substância pura", "Mistura"], hom = ["Homogêneo", "Heterogêneo"], nf = ["monofásico", "bifásico", "trifásico", "tetrafásico", "polifásico"];
    const estados = [["s", "sólido"], ["l", "líquido"], ["g", "gasoso"]];
    box.innerHTML = `<p><b>6. Classifique o sistema</b> e <b>7. identifique os estados físicos presentes</b></p>
      <div class="cond"><label class="campo">É substância pura ou mistura?<select id="fcT"><option value="">—</option>${tipos.map(x => `<option>${x}</option>`).join("")}</select></label>
      <label class="campo">Homogêneo ou heterogêneo?<select id="fcH"><option value="">—</option>${hom.map(x => `<option>${x}</option>`).join("")}</select></label>
      <label class="campo">Pelo número de fases<select id="fcN"><option value="">—</option>${nf.map(x => `<option>${x}</option>`).join("")}</select></label></div>
      <div class="chips">${estados.map(([k, n]) => `<label class="chip"><input type="checkbox" value="${k}" class="fcE"> ${n}</label>`).join("")}</div>
      <button type="button" class="bt pri conferir">Conferir</button><div class="fb" aria-live="polite"></div>`;
    $(".conferir", box).onclick = () => {
      const okT = $("#fcT", box).value === (r.nComp === 1 ? "Substância pura" : "Mistura"), okH = $("#fcH", box).value === (r.homogeneo ? "Homogêneo" : "Heterogêneo"), okN = $("#fcN", box).value === nomeFases(r.nFases);
      const marc = $$(".fcE:checked", box).map(i => i.value).sort().join(), okE = marc === [...r.estados].sort().join();
      const f = (okT + okH + okN) / 3 * .5 + (okE ? .5 : 0);
      registrar("estados", okE);
      fim("classificacao", f, "misturas", `${okT ? "✅" : "❌"} ${r.nComp === 1 ? "Uma substância só: substância pura" : "Mais de uma substância: mistura"}. ${okH ? "✅" : "❌"} ${r.homogeneo ? "Uma fase: homogêneo" : "Mais de uma fase: heterogêneo"}. ${okN ? "✅" : "❌"} ${nomeFases(r.nFases)}. ${okE ? "✅" : "❌"} Estados presentes: ${r.estados.map(e => ({ s: "sólido", l: "líquido", g: "gasoso" })[e]).join(", ")}.${r.nComp === 1 && r.nFases > 1 ? " Uma substância pura pode formar sistema heterogêneo quando está em mais de um estado físico." : ""}`, box);
    };
  });
  // 8. justificativa: frases corretas + texto livre (o texto não é corrigido automaticamente)
  const certas = [
    r.nFases > 1 ? `Há ${r.nFases} porções com propriedades diferentes, separadas por superfícies de contato (interfaces).` : "Todo o sistema tem as mesmas propriedades em qualquer ponto: há uma fase só.",
    r.nComp > 1 ? `Há ${r.nComp} substâncias diferentes, por isso é mistura.` : "Há uma única substância, por isso não é mistura.",
    ...(r.fases.some(f => Object.keys(f.subs).some(s => SUBST[s].tipo === "soluto") && f.estado === "l") ? ["O sólido dissolvido não forma fase própria: ele faz parte da solução."] : []),
    ...(r.fases.some(f => f.disperso && f.micro) ? ["Parte da heterogeneidade só aparece ao microscópio."] : [])
  ];
  const erradas = embaralhar(["O número de fases é sempre igual ao número de componentes.", "Toda mistura é heterogênea.", "Água e gelo são substâncias diferentes.", "Cada elemento químico é um componente do sistema.", "Se a mistura parece uniforme a olho nu, ela é sempre homogênea."]).slice(0, 3);
  passos.push(box => {
    box.innerHTML = `<p><b>8. Justifique sua classificação.</b> Marque as afirmações que sustentam a sua resposta e escreva a sua justificativa.</p><div class="sub"></div>
      <label class="campo">Sua justificativa (fica salva no seu caderno; não é corrigida automaticamente)<textarea id="fcJ" maxlength="1200"></textarea></label>`;
    marcarTodos($(".sub", box), embaralhar([...certas, ...erradas]), certas, { titulo: "Afirmações", aoConferir: f => { const txt = $("#fcJ", box).value.trim(); if (txt) { P.textos[id + ":just"] = txt; salvar(); } fim("justificativa", f * (txt.length >= 20 ? 1 : .7), "reconstrucao", txt.length >= 20 ? "Justificativa registrada." : "Escreva também com as suas palavras (20 caracteres ou mais) para ganhar os pontos completos.", box); } });
  });
  // 9. processos
  const corretosM = r.metodos.map(m => m.id), outros = embaralhar(Object.keys(METODOS).filter(k => METODOS[k].papel === "principal" && !corretosM.includes(k))).slice(0, Math.max(3, 6 - corretosM.length));
  passos.push(box => {
    if (!corretosM.length) { box.innerHTML = `<p><b>9. Métodos de separação</b></p><div class="feedback info">Este sistema tem uma substância só (ou nada a separar). Não há componentes para separar. ${r.nComp === 1 && r.nFases > 1 ? "Dá para separar os estados (ex.: retirar o gelo), mas isso não separa componentes." : ""}</div><button type="button" class="bt pri conferir">Continuar</button>`; $(".conferir", box).onclick = () => fim("processos", 1, "metodos", "", box); return; }
    const ops = embaralhar([...corretosM, ...outros]);
    marcarTodos(box, ops, corretosM, { titulo: "<b>9. Quais processos de separação podem ser usados aqui?</b> (pode haver mais de um caminho certo)", nomes: ops.map(nomeMetodo),
      aoConferir: f => fim("processos", f, "metodos", r.metodos.map(m => `<b>${nomeMetodo(m.id)}</b>: ${m.porque}`).join("<br>")) });
  });
  // 10. propriedades exploradas
  const propsCertas = [...new Set(corretosM.flatMap(m => METODOS[m] ? METODOS[m].props : []))].map(p => PROPRIEDADES[p]);
  passos.push(box => {
    if (!propsCertas.length) { box.innerHTML = `<p><b>10. Propriedades exploradas</b></p><div class="feedback info">Sem processo de separação, não há propriedade a explorar.</div><button type="button" class="bt pri conferir">Concluir</button>`; $(".conferir", box).onclick = () => fim("propriedades", 1, "propriedades", "", box); return; }
    const ops = embaralhar([...propsCertas, ...embaralhar(Object.values(PROPRIEDADES).filter(p => !propsCertas.includes(p))).slice(0, 3)]);
    marcarTodos(box, ops, propsCertas, { titulo: "<b>10. Que propriedades esses processos exploram?</b>", aoConferir: f => fim("propriedades", f, "propriedades", corretosM.map(m => `${nomeMetodo(m)} → ${METODOS[m].props.map(p => PROPRIEDADES[p]).join(", ")}`).join("<br>")) });
  });

  el.innerHTML = `<div class="painel fasecheck"><h2 style="margin-top:0">🔎 ${esc(titulo)}</h2><p class="dica">10 perguntas, ${totalPesos} pontos. Errar não tira pontos: refazer vale a melhor tentativa.</p><div class="fc-passos"></div><div class="fc-total" aria-live="polite"></div></div>`;
  const cont = $(".fc-passos", el); let i = 0;
  function proximo(){
    if (i >= passos.length) return concluir();
    const box = document.createElement("div"); box.className = "fc-passo questao"; cont.appendChild(box); passos[i](box); i++;
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function fim(chave, frac, cat, exp, box){
    nota[chave] = Math.max(0, Math.min(1, frac));
    registrar(cat, frac >= .99);
    const alvo = box || cont.lastElementChild;
    const fb = document.createElement("div"); fb.className = `feedback ${frac >= .99 ? "ok" : "info"}`;
    fb.innerHTML = `<b>${Math.round(nota[chave] * W[chave])} de ${W[chave]} pontos.</b> ${exp}`; alvo.appendChild(fb);
    $$("button.conferir, button.responder", alvo).forEach(b => b.disabled = true);
    proximo();
  }
  function concluir(){
    const pts = Object.entries(nota).reduce((a, [k, f]) => a + f * W[k], 0), total = Math.round(pts / totalPesos * 100);
    const a = pontuar(id, total, 100);
    $(".fc-total", el).innerHTML = `<div class="feedback ${total >= 70 ? "ok" : "info"}"><b>Resultado: ${total} de 100.</b> Melhor resultado neste sistema: ${a.p}. ${total < 70 ? "Releia os itens em azul e tente de novo." : "Muito bem!"}${ehSuperior() && r.gibbs ? `<br>Regra das fases de Gibbs (sistema sem reação): F = C − P + 2 = ${r.gibbs.C} − ${r.gibbs.P} + 2 = <b>${r.gibbs.F}</b> grau(s) de liberdade.` : ""}</div><button type="button" class="bt refazer">↺ Refazer o FaseCheck</button>`;
    $(".refazer", el).onclick = () => fasecheck(el, r, { itens, id, titulo, aoTerminar });
    if (aoTerminar) aoTerminar(total);
  }
  proximo();
}
function numero(box, titulo, certo, cb){
  box.innerHTML = `<p>${titulo}</p><div class="linha"><input type="number" min="0" max="20" step="1" inputmode="numeric" aria-label="Quantidade"><button type="button" class="bt pri conferir">Conferir</button></div>`;
  $(".conferir", box).onclick = () => { const v = parseInt($("input", box).value, 10); if (isNaN(v)) return; cb(v); };
}

/* configuração dos pesos (professor ou estudante, guardada na conta) */
export function editorPesos(el){
  const W = pesos();
  el.innerHTML = `<details class="caixa"><summary>⚙️ Pesos do FaseCheck (configuração do professor)</summary>
    <p class="dica">Os pesos ficam salvos na sua conta e valem para os seus FaseChecks. A configuração por turma chega com o módulo de turmas (próxima etapa).</p>
    <div class="cond">${Object.entries(ROTULOS_PESOS).map(([k, n]) => `<label class="campo">${n}<input type="number" min="0" max="50" step="1" data-k="${k}" value="${W[k]}"></label>`).join("")}</div>
    <p class="soma"></p><div class="linha"><button type="button" class="bt pri salvarP">Salvar pesos</button><button type="button" class="bt padraoP">Voltar ao padrão (100 pontos)</button></div></details>`;
  const soma = () => { const s = $$("[data-k]", el).reduce((a, i) => a + (+i.value || 0), 0); $(".soma", el).textContent = `Total: ${s} pontos (o resultado é sempre convertido para 0–100).`; };
  $$("[data-k]", el).forEach(i => i.oninput = soma); soma();
  $(".salvarP", el).onclick = () => { P.pesos = Object.fromEntries($$("[data-k]", el).map(i => [i.dataset.k, Math.max(0, +i.value || 0)])); salvar(); soma(); $(".soma", el).textContent += " Salvo."; };
  $(".padraoP", el).onclick = () => { P.pesos = null; salvar(); editorPesos(el); };
}
