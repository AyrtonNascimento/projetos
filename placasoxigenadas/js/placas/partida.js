/* PlacasLab 3D · regras da partida: as placas certas de cada estrutura do jogo, a conferência, as dicas e o nome montado.
   Regra informada pelo autor em 28/12/2026: sorteia-se uma estrutura e escolhem-se as placas (carbonos e prefixo, infixo,
   grupo funcional, terminação e radicais). Sem DOM. Conferido por scripts/testar-partida.mjs contra dados/moleculas.json. */
import { PLACAS, placaPorId, TIPOS } from "./desenho.js";

export const NADA = "nada"; // o anel já vem escrito na terminação: não usa placa de prefixo nem de infixo
/* n: carbonos da cadeia principal (ou do anel); i: infixo; f: função; lado: carbonos do outro lado do O; rad: radicais; metal */
export const GABARITO = {
  1: { n: 2, i: "an", f: "eter", lado: 2 }, 2: { n: 6, anel: 1, f: "fenol", rad: ["4-metil"] }, 3: { n: 3, i: "an", f: "alcool", rad: ["2-metil"] },
  4: { n: 2, i: "an", f: "ester", lado: 4 }, 5: { n: 2, i: "an", f: "aldeido" }, 6: { n: 4, i: "an", f: "acido" },
  7: { n: 6, i: "an", f: "cetona", rad: ["3-metil", "4-metil"] }, 8: { n: 4, i: "an", f: "cetona" }, 9: { n: 6, anel: 1, f: "eter", lado: 2 },
  10: { n: 4, i: "an", f: "alcool", rad: ["3-metil", "3-metil"] }, 11: { n: 6, anel: 1, f: "fenol", rad: ["3-etil", "4-metil"] }, 12: { n: 4, i: "an", f: "aldeido", rad: ["2-metil"] },
  13: { n: 2, i: "an", f: "ester", lado: 2 }, 14: { n: 5, i: "an", f: "acido", rad: ["3-metil", "4-metil"] }, 15: { n: 3, i: "en", f: "enol" },
  16: { n: 4, i: "an", f: "sal", metal: "potassio", rad: ["3-metil"] }, 17: { n: 6, i: "en", f: "enol" }, 18: { n: 5, i: "en", f: "sal", metal: "sodio" }
};
export const METAIS = { litio: "Lítio", sodio: "Sódio", potassio: "Potássio" };
export const RADICAIS = ["metil", "etil", "propil", "isopropil"];
const FINAL = { alcool: "ol", enol: "ol-en", fenol: "hidroxi", acido: "oico", aldeido: "al", cetona: "ona", eter: "oxi", ester: "oato", sal: "metal" };
const prefixoDe = n => PLACAS.find(p => p.tipo === "prefixo" && p.n === n).id;

/* espaços da mesa, na ordem da regra. "metal" e "lado" dependem da função que a pessoa escolheu */
export const ESPACOS = {
  carbono: ["Carbonos", "Quantos carbonos tem a cadeia principal?"], prefixo: ["Prefixo", "Qual prefixo diz esse número de carbonos?"], infixo: ["Infixo", "Que ligação há entre os carbonos?"],
  funcao: ["Função", "Qual é o grupo funcional?"], final: ["Terminação", "Como o nome termina?"], metal: ["Metal", "Qual metal entrou no lugar do H?"],
  lado: ["Outro lado", "Quantos carbonos há do outro lado do oxigênio?"], rad: ["Radicais", "Que radicais estão ligados na cadeia principal?"]
};
const fDe = J => J.funcao ? J.funcao.slice(2) : "";
export const espacos = J => ["carbono", "prefixo", "infixo", "funcao", "final", ...(fDe(J) === "sal" ? ["metal"] : []), ...(["ester", "eter"].includes(fDe(J)) ? ["lado"] : []), "rad"];
export const nova = () => ({ carbono: null, prefixo: null, infixo: null, funcao: null, final: null, metal: null, lado: null, rad: null });
export const falta = J => espacos(J).filter(k => J[k] === null);
export function resposta(est){
  const g = GABARITO[est]; return { carbono: "c-" + g.n, prefixo: g.anel ? NADA : prefixoDe(g.n), infixo: g.anel ? NADA : "i-" + g.i, funcao: "f-" + g.f, final: "t-" + FINAL[g.f], metal: g.metal || null, lado: g.lado ? prefixoDe(g.lado) : null, rad: [...(g.rad || [])] };
}

/* ["3-metil","4-metil"] → "3,4-dimetil"; ordem alfabética sem contar di e tri */
export function radicais(L){
  const por = {}; L.forEach(r => { const [n, t] = r.split("-"); (por[t] = por[t] || []).push(+n); });
  return Object.keys(por).sort().map(t => `${por[t].sort((a, b) => a - b).join(",")}-${["", "", "di", "tri", "tetra"][por[t].length] || ""}${t}`).join("-");
}
/* o nome que as placas formam, mesmo se estiver errado; "…" no que falta */
export function nomeMontado(J){
  const p = id => id === NADA ? "" : id ? placaPorId(id).t.toLowerCase() : "…", base = p(J.prefixo) + p(J.infixo), anel = J.prefixo === NADA, k = J.final ? J.final.slice(2) : "", R = J.rad && J.rad.length ? radicais(J.rad) : "";
  const r = base[0] === "h" && R ? R + "-" : R;
  if (k === "hidroxi") return (R ? R + "-" : "") + "hidroxibenzeno";
  if (k === "oxi") return r + p(J.lado) + "oxi" + (anel ? "benzeno" : base + "o");
  if (k === "oico") return "ácido " + r + base + "oico";
  if (k === "oato") return r + base + "oato de " + p(J.lado) + "ila";
  if (k === "metal") return r + base + "oato de " + (J.metal ? METAIS[J.metal].toLowerCase() : "…");
  return r + base + ({ ol: "ol", "ol-en": "ol", al: "al", ona: "ona" }[k] || "…");
}

const igual = (a, b) => [...a].sort().join() === [...b].sort().join();
/* confere cada espaço: { espaço: { ok, dica } }. A dica aponta para onde olhar, sem dar a resposta */
export function conferir(est, J){
  const g = GABARITO[est], C = resposta(est), S = {}, conta = { acido: " O carbono do C=O também conta.", aldeido: " O carbono do C=O também conta.", sal: " O carbono do COO também conta.", ester: " No éster, conte só o lado do C=O, com ele.", eter: g.anel ? " Aqui, o lado maior é o anel." : " No éter, conte só o lado maior.", fenol: " Aqui, conte os carbonos do anel." }[g.f] || "";
  const D = {
    carbono: () => `Conte de novo a cadeia principal.${conta}${g.rad ? " Os carbonos dos radicais ficam de fora." : ""}`,
    prefixo: () => { const p = J.prefixo !== NADA && placaPorId(J.prefixo), c = placaPorId(J.carbono); return g.anel ? "A parte principal é um anel: o nome “benzeno” já vem pronto, sem placa de prefixo." : !p ? "Esta estrutura tem cadeia aberta: ela precisa de um prefixo." : p.n !== c.n ? `${p.t} quer dizer ${p.n} ${p.n > 1 ? "carbonos" : "carbono"}, e a sua placa de carbonos é ${c.t}.` : "O prefixo acompanha o número de carbonos: conte de novo."; },
    infixo: () => g.anel ? "A parte principal é um anel: o nome “benzeno” já vem pronto, sem placa de infixo." : "Olhe só as ligações entre carbonos (a dupla do C=O não conta): simples é AN, uma dupla é EN, uma tripla é IN.",
    funcao: () => `Você escolheu ${placaPorId(J.funcao).t}. ${placaPorId(J.funcao).x} Compare com a estrutura.`,
    final: () => { const t = placaPorId(J.final); return "t-" + FINAL[fDe(J)] === J.final ? "Esta terminação combina com a função que você escolheu. Acerte a função primeiro." : `Esta terminação é de ${PLACAS.find(p => p.tipo === "funcao" && p.f === t.f).t.toLowerCase()}. Escolha a que combina com o grupo funcional.`; },
    metal: () => "Leia o símbolo do íon ao lado do COO⁻: Li é lítio, Na é sódio, K é potássio.",
    lado: () => g.f === "ester" ? "Conte os carbonos presos ao oxigênio da ligação simples, do lado que não tem o C=O." : "Conte os carbonos do lado menor do éter.",
    rad: () => { const R = g.rad || [], tipo = L => L.map(r => r.split("-")[1]); return !R.length ? "Nesta estrutura não sobra nenhum carbono fora da cadeia principal." : !J.rad.length ? "Há carbono fora da cadeia principal: ele é um radical." : J.rad.length !== R.length ? "O número de radicais não está certo. Se houver dois no mesmo carbono, ponha os dois." : !igual(tipo(J.rad), tipo(R)) ? "Conte os carbonos de cada radical: um é metil, dois é etil." : "Os radicais estão certos, mas o lugar não. Comece a contar pela ponta mais perto do grupo funcional."; }
  };
  espacos(J).forEach(k => {
    const ok = k === "rad" ? igual(J.rad, C.rad) : k === "final" && g.f === "enol" ? ["t-ol-en", "t-ol"].includes(J.final) : J[k] === C[k]; // EN + OL dá o mesmo nome com as duas placas
    S[k] = { ok, dica: ok ? "" : D[k]() };
  });
  return S;
}
export const certo = S => Object.values(S).every(x => x.ok);
/* placas oferecidas em cada espaço */
export const opcoes = k => PLACAS.filter(p => p.tipo === (k === "lado" ? "prefixo" : k));
export { TIPOS };
