/* Ludo das Ligações Químicas · modo avaliação, sem tela (usado pela página, pelas turmas e pelos testes).
   O professor passa a avaliação como tarefa da turma; a referência guarda tudo: "<tema>-<nível>-<questões>-<minutos>",
   como "ionica-3-10-15" (ligação iônica, nível Intermediário, 10 questões, 15 minutos) ou "todos-0-20-0" (todos os temas
   e níveis, 20 questões, sem tempo). As questões saem do banco numa ordem fixa pela referência: toda a turma responde
   as mesmas. Vale a primeira tentativa. */
import { filtrar } from "./regras-questoes.js";

export const QTDS = [5, 10, 15, 20, 25, 30], MINUTOS = [0, 5, 10, 15, 20, 30, 40, 50];
const RE = /^([a-z]{3,20})-([0-5])-(\d{1,2})-(\d{1,2})$/;
export function lerAval(ref){
  const m = RE.exec(String(ref || "")); if (!m) return null;
  const x = { tema: m[1] === "todos" ? "" : m[1], nivel: +m[2], qtd: +m[3], min: +m[4] };
  return QTDS.includes(x.qtd) && MINUTOS.includes(x.min) ? x : null;
}
export const refAval = ({ tema = "", nivel = 0, qtd = 10, min = 0 }) => `${tema || "todos"}-${+nivel || 0}-${qtd}-${min}`;
/* sorteio com semente: mesma referência, mesmas questões, na mesma ordem */
function semente(txt){ let h = 2166136261; for (const c of txt) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296; }
export function questoesAval(ref, banco){
  const a = lerAval(ref); if (!a) return [];
  const L = filtrar(banco, { tema: a.tema, nivel: a.nivel || "" }).slice().sort((x, y) => x.id < y.id ? -1 : 1), r = semente(ref);
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  return L.slice(0, a.qtd);
}
/* nota da avaliação: porcentagem de acertos, arredondada */
export const notaAval = (certas, n) => n ? Math.round(certas / n * 100) : 0;
