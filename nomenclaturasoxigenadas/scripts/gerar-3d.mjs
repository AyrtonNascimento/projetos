/* OxiNomes · gera dados/moleculas3d.json: a forma 3D das 28 moléculas das cartas de nome (módulos do OrganiLab, campo de força MMFF94).
   Uso: node scripts/gerar-3d.mjs   Para se a fórmula ou o tamanho de alguma ligação não bater. */
import fs from "node:fs"; import * as OCL from "../../organica/lib/openchemlib.js"; import { gerar3D } from "../../organica/js/quim3d.js"; import { formula, cadeia } from "../../organica/js/estrutura.js"; import { MOL } from "../js/moleculas.js";
const aqui = p => new URL(p, import.meta.url), erros = [], S = {}; OCL.Resources.register(JSON.parse(fs.readFileSync(aqui("../../organica/lib/openchemlib-dados.json"), "utf8")));
/* a carta não diz o isômero: o modelo mostra o E, e a janela avisa */
const FORMA = { "CCCC(C)=CC(=O)O": "CCC/C(C)=C/C(=O)O" };
for (const k in MOL) { const d = gerar3D(OCL, OCL.Molecule.fromSmiles(FORMA[k] || k), { tentativas: 6 }); if (formula(d) !== MOL[k].formula) erros.push(k + ": fórmula");
  d.ligacoes.forEach(l => { const L = Math.hypot(...d.atomos[l.a].pos.map((x, i) => x - d.atomos[l.b].pos[i])); if (L < 0.9 || L > 1.65) erros.push(`${k}: ligação de ${L.toFixed(2)} Å`); });
  S[k] = { atomos: d.atomos.map(a => ({ ...a, pos: a.pos.map(x => +x.toFixed(4)) })), ligacoes: d.ligacoes, cadeia: cadeia(d) }; }
if (erros.length) { console.error(erros.join("\n")); process.exit(1); }
fs.writeFileSync(aqui("../dados/moleculas3d.json"), JSON.stringify(S)); console.log(Object.keys(S).length, "moléculas,", (fs.statSync(aqui("../dados/moleculas3d.json")).size / 1024).toFixed(0), "KB");
