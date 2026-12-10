/* =========================================================
   Missão Geometria Molecular · narrativa, níveis, medalhas e missões diárias
   O XP é calculado e guardado no servidor (com teto diário). As conquistas e a
   narrativa ficam no progresso do aluno (GEPTEC_AUTH.progresso("geomol")).
   ========================================================= */
import { api, toast, esc, hoje } from "./util.js";

export const NIVEIS_XP = [
  [0, "Estagiário(a) do Laboratório"], [100, "Observador(a) de Elétrons"], [300, "Explorador(a) de Formas"],
  [600, "Arquiteto(a) Molecular"], [1000, "Analista VSEPR"], [1600, "Especialista em Geometria"],
  [2400, "Cientista de Estruturas"], [3500, "Mestre(a) das Moléculas"], [5000, "Lenda do Atlas Molecular"]
];
export function nivelDe(xp){
  let i = 0;
  while (i + 1 < NIVEIS_XP.length && xp >= NIVEIS_XP[i + 1][0]) i++;
  const prox = NIVEIS_XP[i + 1];
  return { n: i + 1, nome: NIVEIS_XP[i][1], base: NIVEIS_XP[i][0], prox: prox ? prox[0] : null,
           pct: prox ? Math.round(100 * (xp - NIVEIS_XP[i][0]) / (prox[0] - NIVEIS_XP[i][0])) : 100 };
}

export const MEDALHAS = [
  { id: "contato", ic: "🔭", nome: "Primeiro contato", txt: "Explorou a primeira molécula em 3D.", ok: s => s.exploradas.length >= 1 },
  { id: "colecao", ic: "🧪", nome: "Colecionador(a)", txt: "Explorou 15 moléculas diferentes.", ok: s => s.exploradas.length >= 15 },
  { id: "atlas", ic: "🗺️", nome: "Atlas completo", txt: "Explorou todas as moléculas do laboratório.", ok: (s, t) => t.moleculas && s.exploradas.length >= t.moleculas },
  { id: "repulsao", ic: "🌀", nome: "Sentiu a repulsão", txt: "Assistiu 3 animações de repulsão dos pares.", ok: s => s.animacoes >= 3 },
  { id: "cartografo", ic: "📐", nome: "Cartógrafo(a) das formas", txt: "Estudou as 12 geometrias da biblioteca.", ok: s => s.geometrias.length >= 12 },
  { id: "comparador", ic: "⚖️", nome: "Olhar comparativo", txt: "Comparou geometrias 5 vezes.", ok: s => s.comparacoes >= 5 },
  { id: "arquiteto", ic: "🏗️", nome: "Arquiteto(a) molecular", txt: "Montou 5 estruturas válidas diferentes.", ok: s => s.construidas.length >= 5 },
  { id: "expansao", ic: "💥", nome: "Além do octeto", txt: "Montou uma espécie com camada de valência expandida.", ok: s => s.expandida },
  { id: "quadrado", ic: "⬛", nome: "Quadrado perfeito", txt: "Montou uma molécula quadrado planar.", ok: s => s.formas.includes("quadrado_planar") },
  { id: "dimensao", ic: "🕶️", nome: "Nova dimensão", txt: "Abriu uma molécula em Realidade Aumentada.", ok: s => s.ra >= 1 },
  { id: "perfeito", ic: "🎯", nome: "Gabaritou", txt: "Acertou tudo num quiz com 5 questões ou mais.", ok: s => s.perfeitos >= 1 },
  { id: "maratona", ic: "🏃", nome: "Maratonista", txt: "Concluiu 10 quizzes.", ok: s => s.quizzes >= 10 },
  { id: "desafiante", ic: "🧩", nome: "Desafiante", txt: "Resolveu 5 desafios de construção.", ok: s => s.desafios >= 5 },
  { id: "equipe", ic: "🤝", nome: "Trabalho em equipe", txt: "Participou de uma sala ao vivo.", ok: s => s.salas >= 1 },
  { id: "constancia", ic: "🔥", nome: "Constância", txt: "Estudou em 3 dias seguidos.", ok: s => sequencia(s.dias) >= 3 }
];

/* Narrativa: o Atlas Molecular perdeu as formas numa tempestade de elétrons. */
export const CAPITULOS = [
  { id: 1, titulo: "Chegada ao laboratório", txt: "O Atlas Molecular foi embaralhado por uma tempestade de elétrons. Explore 3 moléculas em 3D para recalibrar os instrumentos.",
    meta: s => [Math.min(3, s.exploradas.length), 3], ir: "#/laboratorio" },
  { id: 2, titulo: "Os pares invisíveis", txt: "Há forças que não aparecem na fórmula: os pares isolados. Assista à animação da repulsão para ver como eles empurram os átomos.",
    meta: s => [Math.min(1, s.animacoes), 1], ir: "#/laboratorio/h2o" },
  { id: 3, titulo: "O mapa das formas", txt: "Estude 6 geometrias na biblioteca e compare duas delas lado a lado.",
    meta: s => [Math.min(6, s.geometrias.length) + Math.min(1, s.comparacoes), 7], ir: "#/biblioteca" },
  { id: 4, titulo: "Engenharia molecular", txt: "Agora é com você: monte 3 estruturas válidas no Construtor.",
    meta: s => [Math.min(3, s.construidas.length), 3], ir: "#/construtor" },
  { id: 5, titulo: "Além da tela", txt: "Leve uma molécula para o seu espaço com a Realidade Aumentada (ou use o modo 3D, se o aparelho não tiver RA).",
    meta: s => [Math.min(1, s.ra + s.ra3d), 1], ir: "#/ra" },
  { id: 6, titulo: "Prova de campo", txt: "Mostre o que aprendeu: termine um quiz com pelo menos 70% de acertos.",
    meta: s => [Math.min(1, s.quiz70), 1], ir: "#/arena" },
  { id: 7, titulo: "Missão em equipe", txt: "Participe de uma sala ao vivo com a sua turma e ajude a restaurar o Atlas.",
    meta: s => [Math.min(1, s.salas), 1], ir: "#/salas" }
];

const MISSOES = [
  { id: "m_explorar", txt: "Explore 3 moléculas no laboratório", alvo: 3, conta: "explorar" },
  { id: "m_construir", txt: "Monte 2 estruturas válidas no Construtor", alvo: 2, conta: "construir" },
  { id: "m_quiz", txt: "Responda 5 questões na Arena", alvo: 5, conta: "questao" },
  { id: "m_acertos", txt: "Acerte 4 questões na Arena", alvo: 4, conta: "acerto" },
  { id: "m_comparar", txt: "Compare 2 geometrias na biblioteca", alvo: 2, conta: "comparar" },
  { id: "m_animacao", txt: "Assista à animação da repulsão", alvo: 1, conta: "animacao" },
  { id: "m_geometria", txt: "Estude 3 geometrias na biblioteca", alvo: 3, conta: "geometria" },
  { id: "m_desafio", txt: "Resolva 1 desafio do Construtor", alvo: 1, conta: "desafio" },
  { id: "m_3d", txt: "Veja uma molécula em RA ou na câmera", alvo: 1, conta: "ra3d" }
];

function sequencia(dias){
  if (!dias.length) return 0;
  const set = new Set(dias); let n = 0; const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const novo = () => ({ v: 1, exploradas: [], geometrias: [], construidas: [], formas: [], expandida: false, animacoes: 0, comparacoes: 0,
  ra: 0, ra3d: 0, quizzes: 0, perfeitos: 0, quiz70: 0, desafios: 0, salas: 0, questoes: 0, acertos: 0, dias: [], medalhas: {}, missoes: { dia: "", cont: {}, feitas: [] }, capVisto: 0 });

export const G = {
  s: novo(),
  xp: 0,
  totais: {},
  iniciar(totais){
    this.totais = totais;
    if (window.GEPTEC_AUTH) GEPTEC_AUTH.progresso("geomol", {
      obter: () => this.s,
      aplicar: d => { this.s = Object.assign(novo(), d || {}); this.marcarDia(); this.emitir(); }
    });
  },
  definirXp(xp){ this.xp = xp; this.emitir(); },
  emitir(){ document.dispatchEvent(new CustomEvent("gm:progresso")); },
  salvar(){ if (window.GEPTEC_AUTH) GEPTEC_AUTH.salvarProgresso("geomol"); this.emitir(); },
  marcarDia(){ const d = hoje(); if (!this.s.dias.includes(d)) { this.s.dias.push(d); this.s.dias = this.s.dias.slice(-60); } },

  missoesHoje(){
    const d = hoje();
    if (this.s.missoes.dia !== d) this.s.missoes = { dia: d, cont: {}, feitas: [] };
    let h = 0; for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = [...MISSOES], out = [];
    for (let k = 0; k < 3; k++) { const i = (h >>> (k * 5)) % pool.length; out.push(pool.splice(i, 1)[0]); }
    return out.map(m => ({ ...m, feito: Math.min(m.alvo, this.s.missoes.cont[m.conta] || 0), ok: this.s.missoes.feitas.includes(m.id) }));
  },
  async xpEvento(tipo){
    try { const r = await api("evento", { tipo }); if (r.xp_ganho) this.definirXp(r.xp); return r.xp_ganho || 0; } catch (e) { return 0; }
  },

  /* Registra uma ação. Devolve nada; mostra avisos de medalhas, missões e capítulos. */
  registrar(tipo, dado = {}){
    const s = this.s;
    this.marcarDia();
    this.missoesHoje(); // garante as missões do dia
    const conta = k => { s.missoes.cont[k] = (s.missoes.cont[k] || 0) + 1; };
    let evento = null;
    if (tipo === "explorar") { if (!s.exploradas.includes(dado.id)) { s.exploradas.push(dado.id); evento = "explorar"; conta("explorar"); } }
    else if (tipo === "geometria") { if (!s.geometrias.includes(dado.id)) { s.geometrias.push(dado.id); evento = "biblioteca"; } conta("geometria"); }
    else if (tipo === "comparar") { s.comparacoes++; conta("comparar"); evento = "comparar"; }
    else if (tipo === "animacao") { s.animacoes++; conta("animacao"); evento = "animacao"; }
    else if (tipo === "construir") {
      if (!s.construidas.includes(dado.chave)) { s.construidas.push(dado.chave); s.construidas = s.construidas.slice(-200); evento = "construir"; conta("construir"); }
      if (dado.forma && !s.formas.includes(dado.forma)) s.formas.push(dado.forma);
      if (dado.expandida) s.expandida = true;
    }
    else if (tipo === "ra") { if (dado.real) { s.ra++; evento = "ra"; } else s.ra3d++; conta("ra3d"); }
    else if (tipo === "questao") { s.questoes++; conta("questao"); if (dado.acertou) { s.acertos++; conta("acerto"); } }
    else if (tipo === "quiz") { s.quizzes++; if (dado.total >= 5 && dado.acertos === dado.total) s.perfeitos++; if (dado.total && dado.acertos / dado.total >= 0.7) s.quiz70++; }
    else if (tipo === "desafio") { s.desafios++; conta("desafio"); }
    else if (tipo === "sala") { s.salas++; }
    if (evento) this.xpEvento(evento);

    // missões concluídas agora
    this.missoesHoje().forEach(m => {
      if (m.feito >= m.alvo && !s.missoes.feitas.includes(m.id)) {
        s.missoes.feitas.push(m.id);
        toast(`✅ <b>Missão diária concluída:</b> ${esc(m.txt)} <small>(+30 XP)</small>`, "ok");
        this.xpEvento("missao");
      }
    });
    // medalhas novas
    MEDALHAS.forEach(m => {
      if (!s.medalhas[m.id] && m.ok(s, this.totais)) {
        s.medalhas[m.id] = hoje();
        toast(`<span class="toast-ic">${m.ic}</span> <b>Nova conquista: ${esc(m.nome)}</b><br><small>${esc(m.txt)}</small>`, "medalha", 6000);
      }
    });
    // capítulo da narrativa concluído
    const cap = this.capituloAtual();
    if (cap.indice > s.capVisto) {
      for (let i = s.capVisto; i < cap.indice && i < CAPITULOS.length; i++) toast(`📖 <b>Capítulo ${i + 1} concluído:</b> ${esc(CAPITULOS[i].titulo)}`, "medalha", 5500);
      s.capVisto = cap.indice;
    }
    this.salvar();
  },
  capituloAtual(){
    let i = 0;
    while (i < CAPITULOS.length) { const [f, t] = CAPITULOS[i].meta(this.s); if (f < t) break; i++; }
    return { indice: i, cap: CAPITULOS[i] || null };
  }
};
