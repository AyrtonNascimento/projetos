/* OxigenoDados 3D · Oxigenados no Mundo Real: os temas do OrganiLab 3D (../../../organica/js/conteudo/mundo.js) em que as funções oxigenadas são o centro.
   Os quatro temas que giram em torno de outras funções (limpeza, agricultura, biotecnologia e meio ambiente) entram no fim, marcados
   como revisão e aprofundamento (rev: true): retomam conteúdos de outras aulas, com o oxigênio aparecendo ao lado.
   Os links "Para estudar mais" ficam só nas unidades da Jornada do Oxigênio. */
import { TEMAS as ORG } from "../../../organica/js/conteudo/mundo.js";
import { UNIDADES } from "./indice.js";
const tem = new Set(UNIDADES.map(u => u.id));
const ESCOLHA = ["alimentos", "medicamentos", "cosmeticos", "perfumes", "combustiveis", "biocombustiveis", "agroindustria", "sucroenergetica", "polimeros"], REVISAO = ["limpeza", "agricultura", "biotecnologia", "ambiente"];
const pega = (id, rev) => { const t = ORG.find(x => x.id === id); return { ...t, rev, u: t.u.filter(u => tem.has(u)) }; };
export const TEMAS = [...ESCOLHA.map(id => pega(id, false)), ...REVISAO.map(id => pega(id, true))];
