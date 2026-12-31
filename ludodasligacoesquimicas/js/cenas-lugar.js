/* Ludo das Ligações Químicas · onde entram as cenas 3D (arquivo leve: a página só carrega o 3D quando há cena) */
/* onde cada cena entra nos módulos do Aprender (null = no lugar da figura, antes das seções) */
export const DO_MODULO = {
  atomo: [[null, "atomo"]], ions: [[null, "ions"]], ionica: [[null, "cristal"]], covalente: [[null, "compartilhar"]], metalica: [[null, "metal"]],
  octeto: [["Camada expandida (hipervalência)", "hiper"], ["Os limites dos modelos", "limites"]], geometria: [[null, "geometria"]], polaridade: [[null, "polaridade"]],
  intermoleculares: [[null, "agua"], ["Os tipos de interação", "interacoes"], ["No dia a dia", "diaadia"]],
  cotidiano: [["Na cozinha e na casa", "casa"], ["Saúde e biotecnologia", "saude"], ["Campo, agropecuária e agroindústria", "campo"], ["Tecnologia e meio ambiente", "tecno"]],
  avancado: [[null, "mo"], ["Teoria da ligação de valência e hibridização", "hibrido"], ["Paramagnetismo e diamagnetismo", "magnetismo"], ["Energia de ligação e modelos computacionais", "energia"]]
};
export const LAB_CENAS = ["tabela", "ions", "cristal", "lewis", "agua", "metal", "condutividade", "solucoes", "dissolucao", "solubilidade", "propriedades"];
