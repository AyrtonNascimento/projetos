/* Ludo das Ligações Químicas · regras do banco de questões, sem tela (usadas pelas páginas e pelos testes). */
import { TEMAS } from "../cartas.js";
export const NIVEIS = { 1: "Iniciante", 2: "Básico", 3: "Intermediário", 4: "Avançado", 5: "Especialista" };
export const FORMATOS = { me: "Múltipla escolha", vf: "Verdadeiro ou falso", classif: "Classificação", assoc: "Associação" };
export const TIPOS_Q = { conceito: "Conceito", contexto: "Contextualizada (estilo ENEM)", "identificar-ligacao": "Identificação de ligações", "formacao-ions": "Formação de íons", formula: "Fórmula de composto iônico",
  distribuicao: "Distribuição eletrônica", classificacao: "Classificação", "modelo-3d": "Interpretação de modelo 3D", lewis: "Estrutura de Lewis e VSEPR", calculo: "Cálculo e comparação" };
/* XP do banco (seção 16 do plano): básica 10, intermediária 20, avançada 30, uma vez por questão */
export const XP_NIVEL = n => n <= 2 ? 10 : n === 3 ? 20 : 30;
export const META = 0.7;
const mistura = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* a resposta r está certa? me: o texto da alternativa; vf: true/false; classif: índices dos grupos; assoc: o texto do par de cada item */
export function conferir(q, r){
  if (q.f === "me") return r === q.a[0];
  if (q.f === "vf") return r === q.v;
  if (q.f === "classif") return Array.isArray(r) && r.length === q.itens.length && q.itens.every((x, i) => r[i] === x[1]);
  if (q.f === "assoc") return Array.isArray(r) && r.length === q.pares.length && q.pares.every((x, i) => r[i] === x[1]);
  return false;
}
export const filtrar = (lista, { tema, nivel }) => lista.filter(q => (!tema || q.t === tema) && (!nivel || q.n === +nivel));
/* n questões: primeiro as não vistas (em ordem sorteada), depois as vistas há mais tempo */
export function escolher(lista, n, vistas = []){
  const v = new Map(vistas.map((id, i) => [id, i]));
  return [...mistura(lista.filter(q => !v.has(q.id))), ...lista.filter(q => v.has(q.id)).sort((a, b) => v.get(a.id) - v.get(b.id))].slice(0, n);
}
const txt = (x, n) => typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, n) : "";
/* questão do professor vinda do formulário ou de um arquivo: devolve a questão limpa ou null */
export function validar(x){
  if (!x || typeof x !== "object") return null;
  const t = TEMAS[x.t] ? x.t : null, n = [1, 2, 3, 4, 5].includes(+x.n) ? +x.n : null, p = txt(x.p, 400), e = txt(x.e, 800);
  if (!t || !n || p.length < 5 || !["me", "vf"].includes(x.f)) return null;
  const id = typeof x.id === "string" && /^p-[a-z0-9]{4,20}$/.test(x.id) ? x.id : "p-" + Math.random().toString(36).slice(2, 10);
  if (x.f === "vf") return typeof x.v === "boolean" ? { id, t, n, f: "vf", k: "conceito", p, v: x.v, e, o: "p" } : null;
  const a = Array.isArray(x.a) ? x.a.map(y => txt(y, 200)).filter(Boolean) : [];
  if (a.length < 2 || a.length > 6 || new Set(a).size !== a.length) return null;
  return { id, t, n, f: "me", k: "conceito", p, a, e, o: "p" };
}
/* uma questão do banco (múltipla escolha ou verdadeiro ou falso) no formato de carta da Casa de Questão.
   Nível 1 e 2 → Categoria I; 3 → II; 4 e 5 → III (as consequências do jogo de papel não mudam). */
export const NA_CQ = q => q.f === "me" || q.f === "vf";
export function paraCarta(q){
  const vf = q.f === "vf", certa = vf ? (q.v ? "Verdadeiro" : "Falso") : q.a[0];
  return { id: "Q:" + q.id, banco: true, q, parte: 6, cor: null, cat: q.n <= 2 ? 1 : q.n === 3 ? 2 : 3, tema: q.t, original: { p: "", r: "" },
    p: vf ? "Verdadeiro ou falso? " + q.p : q.p, r: certa, certa, alt: vf ? ["Verdadeiro", "Falso"] : q.a.slice(), explica: q.e, correcao: null };
}
/* a pilha de uma Casa de Questão: ids das cartas e/ou "Q:<id>" do banco */
export function pilhaCQ(cartas, banco, { cq = "cartas", cqNivel = "" } = {}){
  const Q = banco.filter(q => NA_CQ(q) && (!cqNivel || q.n <= +cqNivel)).map(q => "Q:" + q.id);
  const sorte = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  if (cq === "banco") return sorte(Q).slice(0, 60);
  if (cq === "misto") return sorte([...cartas, ...sorte(Q).slice(0, Math.max(20, cartas.length))]);
  return sorte(cartas);
}
