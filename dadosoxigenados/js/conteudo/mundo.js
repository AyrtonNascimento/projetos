/* OxigenoDados 3D · Oxigenados no Mundo Real: os temas do OrganiLab 3D (../../../organica/js/conteudo/mundo.js) em que as funções oxigenadas são o centro.
   Ficam de fora os temas de compostos com enxofre ou nitrogênio (limpeza, agricultura, biotecnologia) e o do benzeno (meio ambiente).
   Os links "Para estudar mais" ficam só nas unidades da Jornada do Oxigênio. */
import { TEMAS as ORG } from "../../../organica/js/conteudo/mundo.js";
import { UNIDADES } from "./indice.js";
const tem = new Set(UNIDADES.map(u => u.id));
const ESCOLHA = ["alimentos", "medicamentos", "cosmeticos", "perfumes", "combustiveis", "biocombustiveis", "agroindustria", "sucroenergetica", "polimeros"];
export const TEMAS = ESCOLHA.map(id => { const t = ORG.find(x => x.id === id); return { ...t, u: t.u.filter(u => tem.has(u)) }; });
