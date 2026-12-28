/* Confere as respostas da partida contra os nomes IUPAC de dados/moleculas.json.
   Uso (da pasta placasoxigenadas): node scripts/testar-partida.mjs */
import { readFileSync } from "node:fs";
import { GABARITO, resposta, nomeMontado, conferir, certo, falta, espacos, opcoes, NADA, METAIS } from "../js/placas/partida.js";

const M = JSON.parse(readFileSync(new URL("../dados/moleculas.json", import.meta.url), "utf8")).moleculas.filter(m => m.est).sort((a, b) => a.est - b.est);
let ruins = 0, casos = 0; const erro = t => { ruins++; console.log("❌", t); };
const limpa = s => s.replace(/hidroxibenzeno/, "fenol").replace(/[\d,-]/g, ""), nums = s => [...s.matchAll(/([\d,]+)-(?:di|tri)?(metil|etil)/g)].map(x => x[1] + x[2]).join();
for (const m of M) {
  const J = resposta(m.est), g = GABARITO[m.est], nome = nomeMontado(J), S = conferir(m.est, J); casos++;
  if (!certo(S) || falta(J).length) erro(`${m.est}: a resposta não passa na própria conferência`);
  if (limpa(nome) !== limpa(m.iupac) || nums(nome) !== nums(m.iupac)) erro(`${m.est}: ${nome} ≠ ${m.iupac}`);
  if (m.nC !== g.n || m.funcoes[0] !== g.f) erro(`${m.est}: carbonos ou função não batem com o catálogo`);
  // trocar qualquer placa tem de dar erro só com dica escrita, e nunca a palavra undefined
  for (const k of espacos(J)) {
    const outras = k === "metal" ? Object.keys(METAIS) : k === "rad" ? [[], ["2-metil"], ["3-metil"], ["3-metil", "4-metil"], ["2-etil"], ["5-metil"]] : [...opcoes(k).map(p => p.id), ...(["prefixo", "infixo"].includes(k) ? [NADA] : [])];
    for (const v of outras) {
      const T = { ...J, [k]: v }, mesmo = JSON.stringify(v) === JSON.stringify(J[k]) || (g.f === "enol" && v === "t-ol"); casos++;
      if (k === "funcao" && ["sal", "ester", "eter"].includes(String(v).slice(2))) { T.metal = T.metal || "sodio"; T.lado = T.lado || "p-et"; }
      const R = conferir(m.est, T); nomeMontado(T);
      if (certo(R) !== mesmo) erro(`${m.est}: ${k}=${v} deu ${certo(R)}`);
      Object.values(R).forEach(x => { if (!x.ok && (!x.dica || /undefined|null|NaN/.test(x.dica))) erro(`${m.est}: dica ruim em ${k}: ${x.dica}`); });
    }
  }
  console.log(String(m.est).padStart(2), nome, nome === m.iupac ? "" : `(IUPAC: ${m.iupac})`);
}
console.log(ruins ? `${ruins} problema(s)` : `✅ ${M.length} estruturas e ${casos} combinações conferidas`); process.exit(ruins ? 1 : 0);
