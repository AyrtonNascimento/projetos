/* Estúdio 3D · projetos que podem receber cenas e lista de substâncias (aspecto à temperatura ambiente; soluções aquosas) */
export const PROJETOS = [["labquim", "⚗️ LABQUIM", "vidrariasequipamentos"], ["geomol", "🕶️ GeoMol Quest", "geometriamolecular"], ["farm", "💊 Farm Atômico", "FarmAtomico"], ["nucleo", "☢️ NÚCLEO LAB", "NucleoLab"],
  ["auraorganica", "🌿 Aura Orgânica", "auraorganica"], ["dadospauling", "🎲 Dados de Pauling", "dadospauling"], ["roleta", "🎡 Roleta Pauling", "diagramadelinuspauling"], ["probabilidade", "🎯 Roleta da Probabilidade", "roleta"], ["organica", "🔗 OrganiLab 3D", "organica"], ["separalab", "⚗️ SeparaLab 360°", "separalab"]];
const sol = (nome, cor) => ({ nome, grupo: "Soluções e líquidos", o: { t: "peca", id: "bequer", op: { cor, nivel: 0.55 } }, cor });
const sub = (grupo, nome, forma, cor, mais = {}) => ({ nome, grupo, o: { t: "subst", forma, cor, ...mais }, cor });
export const SUBSTANCIAS = [
  sol("Água", "#d6edf5"), sol("Sulfato de cobre(II), CuSO₄", "#2f8fdc"), sol("Permanganato de potássio, KMnO₄", "#7a1470"), sol("Dicromato de potássio, K₂Cr₂O₇", "#f07a13"), sol("Cromato de potássio, K₂CrO₄", "#f4d823"),
  sol("Cloreto de níquel(II), NiCl₂", "#3fae5a"), sol("Cloreto de cobalto(II), CoCl₂", "#e0607c"), sol("Cloreto de ferro(III), FeCl₃", "#d48a1c"), sol("Tetra-aminocobre(II), [Cu(NH₃)₄]²⁺", "#1b2fa8"), sol("Solução de iodo (lugol)", "#7b3208"),
  sol("Fenolftaleína em meio básico", "#e8308f"), sol("Azul de bromotimol em meio ácido", "#f0cf2c"), sol("Azul de bromotimol em meio neutro", "#3f9f58"), sol("Azul de bromotimol em meio básico", "#1f5fc4"),
  sol("Alaranjado de metila em meio ácido", "#e2362b"), sol("Alaranjado de metila em meio básico", "#f2b01e"), sol("Leite", "#fbfaf3"), sol("Óleo vegetal", "#ecc63d"),
  sub("Sólidos em pó", "Enxofre, S", "po", "#f2d92f"), sub("Sólidos em pó", "Óxido de ferro(III), Fe₂O₃", "po", "#9b3a24"), sub("Sólidos em pó", "Óxido de cobre(II), CuO", "po", "#26262a"), sub("Sólidos em pó", "Dióxido de manganês, MnO₂", "po", "#2d2624"),
  sub("Sólidos em pó", "Carvão ativado, C", "po", "#1b1c1e"), sub("Sólidos em pó", "Carbonato de cálcio, CaCO₃", "po", "#f4f3ee"), sub("Sólidos em pó", "Bicarbonato de sódio, NaHCO₃", "po", "#fbfbf9"), sub("Sólidos em pó", "Iodeto de chumbo(II), PbI₂", "po", "#f5c80f"),
  sub("Sólidos em pó", "Sulfato de cobre(II) anidro", "po", "#e9edf0"), sub("Sólidos em pó", "Hidróxido de cobre(II), Cu(OH)₂", "po", "#5fb3d8"),
  sub("Cristais", "Cloreto de sódio, NaCl", "cristais:cubo", "#f7f9fb"), sub("Cristais", "Sulfato de cobre(II) penta-hidratado", "cristais:octa", "#1f74d8"), sub("Cristais", "Iodo, I₂", "cristais:agulha", "#3a2a4c", { opaco: true }), sub("Cristais", "Permanganato de potássio (sólido)", "cristais:agulha", "#3c1038", { opaco: true }),
  sub("Cristais", "Dicromato de potássio (sólido)", "cristais:octa", "#ee6414"), sub("Cristais", "Sacarose", "cristais:octa", "#fbfaf6"), sub("Cristais", "Alúmen de potássio", "cristais:octa", "#f1f6f8"),
  sub("Metais", "Cobre, Cu (raspas)", "metal:raspas", "#c8703c"), sub("Metais", "Zinco, Zn (grânulos)", "metal:raspas", "#a9b0b8"), sub("Metais", "Ferro, Fe (raspas)", "metal:raspas", "#6f7276"), sub("Metais", "Alumínio, Al (raspas)", "metal:raspas", "#d5d8dc"),
  sub("Metais", "Magnésio, Mg (fita)", "metal:fita", "#c3c7cb"), sub("Metais", "Mercúrio, Hg (líquido)", "metal:gota", "#d3d6da"), sub("Metais", "Ouro, Au (barra)", "metal:barra", "#f0b92c"), sub("Metais", "Prata, Ag (barra)", "metal:barra", "#dfe2e6"),
  sub("Gelo, vapor e gota", "Gelo, H₂O(s)", "gelo", "#dff1f8"), sub("Gelo, vapor e gota", "Vapor ou névoa", "vapor", "#ffffff"), sub("Gelo, vapor e gota", "Gota de água", "gota", "#8fd0ee"),
  sub("Teste de chama", "Lítio, Li⁺ (carmim)", "chama", "#d8143a"), sub("Teste de chama", "Sódio, Na⁺ (amarela)", "chama", "#ffb300"), sub("Teste de chama", "Potássio, K⁺ (violeta)", "chama", "#a45cff"), sub("Teste de chama", "Cálcio, Ca²⁺ (laranja-avermelhada)", "chama", "#ff5a1f"),
  sub("Teste de chama", "Estrôncio, Sr²⁺ (vermelha)", "chama", "#f0182d"), sub("Teste de chama", "Bário, Ba²⁺ (verde-amarelada)", "chama", "#9ad22e"), sub("Teste de chama", "Cobre, Cu²⁺ (verde)", "chama", "#12c46a"), sub("Teste de chama", "Gás butano (azul)", "chama", "#3f78ff")
];
export const FORMAS = [["cubo", "Cubo"], ["caixa", "Placa"], ["esfera", "Esfera"], ["cilindro", "Cilindro"], ["cone", "Cone"], ["piramide", "Pirâmide"], ["anel", "Anel"], ["tubo", "Tubo"], ["seta", "Seta"]];
export const MATERIAIS = [["plastico", "Plástico"], ["fosco", "Fosco"], ["metal", "Metal"], ["vidro", "Vidro"], ["porcelana", "Porcelana"], ["madeira", "Madeira"], ["luz", "Luminoso"]];
export const COM_LIQUIDO = ["bequer", "erlenmeyer", "kitassato", "balao-destilacao", "balao-fundo-chato", "balao-fundo-redondo", "balao-volumetrico", "proveta", "bureta", "pipeta-graduada", "tubo-ensaio", "conta-gotas", "agitador", "phmetro", "capela", "estante", "banho-maria"];
export const SO_COR = ["placa-petri", "pipeta-volumetrica", "pisseta"];
export const COM_VISOR = { balanca: "0.0000", phmetro: "7.00", estufa: "105.0", centrifuga: "4000", agitador: "80", "banho-maria": "60.0", capela: "0.50", micropipeta: "100" };
