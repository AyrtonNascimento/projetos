/* Ludo das Ligações Químicas · ferramentas comuns das turmas e da aula ao vivo: as mesmas do GeoMol e do RadioLab
   (chamada à API, avisos, diálogo, planilha), para as três telas funcionarem como nos outros projetos do GEPTEC. */
export { $, $$, esc, api, toast, msgErro, dialogo, confirmar, baixar, embaralhar } from "../../geometriamolecular/js/util.js";
export const AJ = { fonte: "Letra maior", contraste: "Contraste", brilho: "Menos brilho", cores: "Cores adaptadas", movimento: "Menos movimento", leitura: "Leitura facilitada", voz: "Leitura em voz alta", libras: "Libras", legendas: "Legendas", alvos: "Botões maiores", foco: "Foco", tempo: "Mais tempo" };
export const dataBR = s => { const [d, h] = String(s || "").split(" "); return d ? d.split("-").reverse().join("/") + (h ? ", " + h : "") : ""; };
export const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
/* texto de estudante nunca vira fórmula na planilha */
export const celCSV = s => { s = String(s ?? ""); return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
export const NIVEIS_T = { fund: "Ensino Fundamental", medio: "Ensino Médio", tecnico: "Ensino Técnico", superior: "Ensino Superior" };
