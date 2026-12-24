/* SeparaLab 360° · utilidades, nível de ensino, progresso e gamificação */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const embaralhar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fmt = (x, d = 1) => Number(x).toLocaleString("pt-BR", { maximumFractionDigits: d });
export const hoje = () => new Date().toISOString().slice(0, 10);
export const reduzMov = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-movimento") || !!(window.GEPTEC_A11Y && GEPTEC_A11Y.tem && GEPTEC_A11Y.tem("movimento"));
export function ler(txt){ if (window.GEPTEC_A11Y && GEPTEC_A11Y.ler) GEPTEC_A11Y.ler(txt); else if ("speechSynthesis" in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = "pt-BR"; speechSynthesis.speak(u); } }
export const botaoOuvir = (txt, rot = "🔊 Ouvir") => `<button type="button" class="bt mini ouvir" data-ler="${esc(txt)}">${rot}</button>`;
document.addEventListener("click", e => { const b = e.target.closest("[data-ler]"); if (b) ler(b.dataset.ler); });

/* ---------- nível de ensino ---------- */
export const NIVEIS = { fund: "Ensino Fundamental (anos finais)", medio: "Ensino Médio", tecnico: "Ensino Técnico", superior: "Ensino Superior" };
export const NIVEL_CURTO = { fund: "Fundamental", medio: "Médio", tecnico: "Técnico", superior: "Superior" };
/* texto conforme o nível: aceita string ou { fund, medio, tecnico, superior } (cai no mais próximo) */
export function t(x){
  if (x === null || x === undefined || typeof x !== "object" || Array.isArray(x)) return x;
  const n = P.nivel, ordem = { fund: ["fund", "medio"], medio: ["medio", "fund"], tecnico: ["tecnico", "medio"], superior: ["superior", "tecnico", "medio"] }[n] || ["medio"];
  for (const k of ordem) if (x[k] !== undefined) return x[k];
  return Object.values(x)[0];
}
export const ehSuperior = () => P.nivel === "superior";

/* ---------- progresso (salvo na conta, como nos outros projetos GEPTEC) ---------- */
export const CATEGORIAS = {
  substancias: "Substâncias puras", misturas: "Classificação de misturas", fases: "Identificação de fases", componentes: "Identificação de componentes",
  estados: "Estados físicos", curvas: "Curvas de aquecimento", propriedades: "Propriedades físicas", metodos: "Seleção de métodos de separação",
  vidrarias: "Identificação de vidrarias", montagem: "Montagem experimental", seguranca: "Segurança laboratorial", execucao: "Execução experimental",
  resultados: "Interpretação de resultados", reconstrucao: "Reconstrução conceitual"
};
export const P = { nivel: "medio", ativ: {}, reg: [], textos: {}, sistemas: [], fluxos: [], pesos: null, pesosExp: null, vistos: [] };
const obj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {}, lista = x => Array.isArray(x) ? x : [];
export function aplicarProgresso(d){
  d = obj(d); P.nivel = NIVEIS[d.nivel] ? d.nivel : (localStorage.getItem("sl_nivel") || "medio");
  P.ativ = obj(d.ativ); P.reg = lista(d.reg).slice(-2000); P.textos = obj(d.textos); P.sistemas = lista(d.sistemas); P.fluxos = lista(d.fluxos);
  P.pesos = d.pesos ? obj(d.pesos) : null; P.pesosExp = d.pesosExp ? obj(d.pesosExp) : null; P.vistos = lista(d.vistos);
  document.dispatchEvent(new Event("sl:progresso"));
}
let espera = 0;
export function salvar(){ try { localStorage.setItem("sl_local", JSON.stringify(P)); localStorage.setItem("sl_nivel", P.nivel); } catch (e) {}
  clearTimeout(espera); espera = setTimeout(() => { if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso("separalab"); }, 400); atualizarChip(); }
/* atividade pontuada: guarda a MELHOR pontuação (refazer nunca tira pontos) e quantas tentativas */
export function pontuar(id, pontos, max, extra = {}){
  const a = P.ativ[id] || (P.ativ[id] = { p: 0, max, n: 0 });
  a.n++; a.max = max; a.ult = hoje(); a.p = Math.max(a.p, Math.round(pontos)); Object.assign(a, extra); salvar(); document.dispatchEvent(new Event("sl:pontos")); return a;
}
/* registro de aprendizagem por categoria (dashboard); fase: diag | final | pratica */
let ultResp = 0; /* avisa o mascote e os sons (no máximo um aviso a cada 0,6 s, para correções em lote) */
export const avisarResposta = ok => { const t = Date.now(); if (t - ultResp < 600) return; ultResp = t; document.dispatchEvent(new CustomEvent("sl:resposta", { detail: !!ok })); };
export function registrar(cat, acerto, fase = "pratica", ref = ""){ if (!CATEGORIAS[cat]) return; avisarResposta(acerto); P.reg.push([cat, acerto ? 1 : 0, fase, hoje(), ref]); if (P.reg.length > 2000) P.reg.splice(0, P.reg.length - 2000); salvar(); }
export const xpTotal = () => Object.values(P.ativ).reduce((s, a) => s + (a.p || 0), 0);
const LIMIARES = [0, 100, 300, 600, 1000, 1600, 2400, 3500, 5000];
const NOMES_NIVEL = ["Observador", "Aprendiz de bancada", "Separador iniciante", "Técnico de bancada", "Analista de misturas", "Especialista em fases", "Mestre da separação", "Pesquisador(a) SeparaLab", "Lenda do laboratório"];
export function nivelXp(xp = xpTotal()){ let i = 0; while (i + 1 < LIMIARES.length && xp >= LIMIARES[i + 1]) i++; return { n: i + 1, nome: NOMES_NIVEL[i], prox: LIMIARES[i + 1] ?? null, base: LIMIARES[i] }; }
export function atualizarChip(){ const c = $("#xpChip"); if (!c) return; const x = xpTotal(), n = nivelXp(x); c.hidden = false; c.innerHTML = `<b>${x}</b> XP · nível ${n.n}`; c.title = n.nome; }
/* medalhas: calculadas do progresso real */
export function medalhas(){
  const a = P.ativ, k = id => a[id] && a[id].p > 0, comeca = p => Object.keys(a).filter(id => id.startsWith(p) && a[id].p > 0).length;
  return [
    ["🧪", "Primeira mistura", "Montou e classificou um sistema no MixBuilder", comeca("fasecheck:") >= 1],
    ["🔬", "Olho de fase", "Acertou 5 FaseChecks com 80 pontos ou mais", Object.entries(a).filter(([id, v]) => id.startsWith("fasecheck:") && v.p >= 80).length >= 5],
    ["📚", "Banco completo", "Classificou os 18 sistemas do banco", comeca("sistema:") >= 18],
    ["🔥", "Destilador", "Concluiu a destilação simples guiada", k("destilacao-guiada")],
    ["🧭", "Fluxo certo", "Resolveu uma missão no SeparaFlow", comeca("missao:") >= 1],
    ["🏅", "Dez missões", "Resolveu as 10 missões", comeca("missao:") >= 10],
    ["🧠", "Quiz em dia", "Fez 3 quizzes", comeca("quiz:") >= 3],
    ["⚗️", "Cinco processos", "Concluiu 5 módulos de processo", comeca("processo:") >= 5],
    ["🌡️", "Leitor de curvas", "Interpretou as curvas de aquecimento", k("curvas")],
    ["🧩", "Matéria em foco", "Fez a atividade de fenômenos físicos e químicos", k("fenomenos")]
  ];
}

/* ---------- componentes de interface ---------- */
export function aviso(el, tipo, html){ el.innerHTML = `<div class="feedback ${tipo}" role="status">${html}</div>`; }
/* questão de múltipla escolha reutilizável: devolve uma Promise com o acerto (bool) */
export function questao(el, q, { cat, fase = "pratica", ref = "", aoResponder } = {}){
  const ops = q.embaralhar === false ? q.ops.map((o, i) => [o, i]) : embaralhar(q.ops.map((o, i) => [o, i]));
  const nome = "q" + Math.random().toString(36).slice(2, 8);
  el.innerHTML = `<fieldset class="questao"><legend>${q.q}</legend>${q.fonte ? `<p class="fonte">Fonte: ${esc(q.fonte)}</p>` : ""}
    <div class="ops">${ops.map(([o, i]) => `<label class="op"><input type="radio" name="${nome}" value="${i}"> <span>${o}</span></label>`).join("")}</div>
    <button type="button" class="bt pri responder">Responder</button><div class="fb" aria-live="polite"></div></fieldset>`;
  return new Promise(res => {
    $(".responder", el).onclick = () => {
      const m = $(`input[name=${nome}]:checked`, el); if (!m) { aviso($(".fb", el), "info", "Escolha uma alternativa."); return; }
      const certo = +m.value === q.c;
      $$("input", el).forEach(i => { i.disabled = true; const lb = i.closest(".op"); if (+i.value === q.c) lb.classList.add("certa"); else if (i === m) lb.classList.add("errada"); });
      $(".responder", el).remove();
      aviso($(".fb", el), certo ? "ok" : "erro", `${certo ? "✅ Isso mesmo." : "❌ Ainda não."} ${q.exp || ""}`);
      if (cat) registrar(cat, certo, fase, ref); else avisarResposta(certo);
      if (aoResponder) aoResponder(certo); res(certo);
    };
  });
}
/* ordenar itens por toque/teclado (alternativa acessível ao arrastar) */
export function ordenar(el, itens, { titulo = "Coloque na ordem certa", aoConferir } = {}){
  let ordem = embaralhar(itens.map((x, i) => i)); if (ordem.every((x, i) => x === i) && itens.length > 1) ordem.reverse();
  const desenhar = () => {
    el.innerHTML = `<p class="dica">${titulo}. Use ▲ ▼ (ou arraste) para mover.</p><ol class="ordenar">${ordem.map((k, pos) => `<li draggable="true" data-pos="${pos}"><span>${itens[k]}</span><span class="mov"><button type="button" class="bt mini" data-sobe="${pos}" aria-label="Subir">▲</button><button type="button" class="bt mini" data-desce="${pos}" aria-label="Descer">▼</button></span></li>`).join("")}</ol><button type="button" class="bt pri conferir">Conferir ordem</button><div class="fb" aria-live="polite"></div>`;
    $$("[data-sobe]", el).forEach(b => b.onclick = () => { const p = +b.dataset.sobe; if (p > 0) { [ordem[p - 1], ordem[p]] = [ordem[p], ordem[p - 1]]; desenhar(); $(`[data-sobe="${p - 1}"]`, el)?.focus(); } });
    $$("[data-desce]", el).forEach(b => b.onclick = () => { const p = +b.dataset.desce; if (p < ordem.length - 1) { [ordem[p + 1], ordem[p]] = [ordem[p], ordem[p + 1]]; desenhar(); $(`[data-desce="${p + 1}"]`, el)?.focus(); } });
    let de = null;
    $$("li", el).forEach(li => { li.ondragstart = () => de = +li.dataset.pos; li.ondragover = e => e.preventDefault(); li.ondrop = e => { e.preventDefault(); const para = +li.dataset.pos; if (de === null || de === para) return; const [x] = ordem.splice(de, 1); ordem.splice(para, 0, x); desenhar(); }; });
    $(".conferir", el).onclick = () => {
      const certos = ordem.filter((k, i) => k === i).length, frac = certos / itens.length;
      $$("li", el).forEach((li, i) => li.classList.add(ordem[i] === i ? "certa" : "errada"));
      aviso($(".fb", el), frac === 1 ? "ok" : "erro", frac === 1 ? "✅ Ordem correta." : `${certos} de ${itens.length} na posição certa. Os itens em vermelho estão fora do lugar; tente de novo.`);
      if (aoConferir) aoConferir(frac);
    };
  };
  desenhar();
}
/* escolha múltipla (marcar todos os corretos) — pontua acertos − erros */
export function marcarTodos(el, opcoes, corretos, { titulo, aoConferir, nomes } = {}){
  const id = "m" + Math.random().toString(36).slice(2, 7);
  el.innerHTML = `<p class="dica">${titulo || "Marque todos os corretos"}</p><div class="chips">${opcoes.map((o, i) => `<label class="chip"><input type="checkbox" value="${i}" name="${id}"> ${nomes ? nomes[i] : esc(o)}</label>`).join("")}</div><button type="button" class="bt pri conferir">Conferir</button><div class="fb" aria-live="polite"></div>`;
  $(".conferir", el).onclick = () => {
    const sel = $$(`input[name=${id}]:checked`, el).map(i => opcoes[+i.value]);
    const ac = sel.filter(x => corretos.includes(x)).length, er = sel.filter(x => !corretos.includes(x)).length, falt = corretos.length - ac;
    const frac = Math.max(0, (ac - er) / corretos.length);
    $$(`input[name=${id}]`, el).forEach(i => { const o = opcoes[+i.value], lb = i.closest(".chip"); lb.classList.toggle("certa", corretos.includes(o)); lb.classList.toggle("errada", i.checked && !corretos.includes(o)); });
    aviso($(".fb", el), frac === 1 ? "ok" : "erro", frac === 1 ? "✅ Todos certos." : `${ac} certo(s), ${er} a mais, ${falt} faltando. Os verdes são os corretos.`);
    if (aoConferir) aoConferir(frac, sel);
  };
}
export function barra(frac, rot = ""){ const p = Math.round(Math.max(0, Math.min(1, frac)) * 100); return `<div class="barra" role="img" aria-label="${esc(rot)} ${p}%"><span style="width:${p}%"></span></div>`; }
export function cartao({ href, emoji, titulo, texto, selo }){ return `<a class="cartao" href="${href}"><span class="emoji" aria-hidden="true">${emoji}</span><b>${titulo}</b><span>${texto}</span>${selo ? `<em class="selo">${selo}</em>` : ""}</a>`; }
export const LABQUIM = "../vidrariasequipamentos/";

export function suporta3D(){ try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
