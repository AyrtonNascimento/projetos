/* OxigenoDados 3D · investigações: as cinco do OrganiLab 3D (../../../organica/js/conteudo/investigacoes.js), para o conteúdo ser o mesmo nos dois.
   Os links "Para estudar mais" ficam só nas unidades da Jornada do Oxigênio. */
import { INVESTIGACOES as ORG } from "../../../organica/js/conteudo/investigacoes.js";
import { UNIDADES } from "./indice.js";
const tem = new Set(UNIDADES.map(u => u.id));
export const INVESTIGACOES = ORG.map(i => ({ ...i, u: i.u.filter(u => tem.has(u)) }));
