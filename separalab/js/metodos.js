/* SeparaLab 360° · registro único dos métodos de separação
   papel: principal | variacao (de "pai") | aplicacao (de "pai"). "material": está no Tópico 5 (Prof. Ayrton). */
export const PROPRIEDADES = {
  densidade: "Densidade", massa: "Massa", volume: "Volume", tamanho: "Tamanho das partículas", forma: "Forma das partículas", solubilidade: "Solubilidade",
  miscibilidade: "Miscibilidade", volatilidade: "Volatilidade", tfusao: "Temperatura de fusão", tebulicao: "Temperatura de ebulição", magnetismo: "Magnetismo",
  viscosidade: "Viscosidade", pvapor: "Pressão de vapor", afinidade: "Afinidade química", adsorcao: "Adsorção", polaridade: "Polaridade",
  superficie: "Propriedades superficiais", permeabilidade: "Permeabilidade", carga: "Carga elétrica", condutividade: "Condutividade elétrica"
};
/* [id, nome, papel, pai, propriedades, tipo de mistura, está no Tópico 5?] */
const L = [
  ["catacao", "Catação", "principal", null, ["tamanho", "forma"], "het", true],
  ["peneiracao", "Peneiração ou tamisação", "principal", null, ["tamanho"], "het", true],
  ["ventilacao", "Ventilação", "principal", null, ["densidade", "massa"], "het", true],
  ["levigacao", "Levigação", "principal", null, ["densidade"], "het", true],
  ["levigacao-garimpo", "Levigação aplicada ao garimpo", "aplicacao", "levigacao", ["densidade"], "het", true],
  ["separacao-magnetica", "Separação magnética (imantação)", "principal", null, ["magnetismo"], "het", true],
  ["flotacao", "Flotação", "principal", null, ["densidade", "superficie"], "het", true],
  ["flotacao-densidade", "Flotação por diferença de densidade", "variacao", "flotacao", ["densidade"], "het", true],
  ["flotacao-bolhas", "Flotação por bolhas de ar (por espuma)", "variacao", "flotacao", ["superficie", "afinidade"], "het", true],
  ["dissolucao-fracionada", "Dissolução fracionada", "principal", null, ["solubilidade"], "het", true],
  ["sedimentacao", "Sedimentação", "principal", null, ["densidade", "tamanho"], "het", false],
  ["sedimentacao-fracionada", "Sedimentação fracionada", "variacao", "sedimentacao", ["densidade", "tamanho"], "het", true],
  ["decantacao", "Decantação", "principal", null, ["densidade"], "het", true],
  ["decantacao-sl", "Decantação sólido-líquido", "variacao", "decantacao", ["densidade"], "het", true],
  ["decantacao-ll", "Decantação líquido-líquido (funil de separação)", "variacao", "decantacao", ["densidade", "miscibilidade"], "het", true],
  ["sifonacao", "Sifonação", "variacao", "decantacao", ["densidade"], "het", true],
  ["filtracao", "Filtração simples", "principal", null, ["tamanho", "permeabilidade"], "het", true],
  ["filtracao-vacuo", "Filtração a vácuo", "variacao", "filtracao", ["tamanho", "permeabilidade"], "het", true],
  ["centrifugacao", "Centrifugação", "principal", null, ["densidade", "tamanho"], "het", true],
  ["centrifugacao-sangue", "Centrifugação: frações do sangue", "aplicacao", "centrifugacao", ["densidade"], "het", true],
  ["prensagem", "Prensagem", "principal", null, ["permeabilidade"], "het", false],
  ["evaporacao", "Evaporação", "principal", null, ["volatilidade"], "hom", true],
  ["cristalizacao", "Cristalização", "principal", null, ["solubilidade"], "hom", false],
  ["cristalizacao-fracionada", "Cristalização fracionada", "variacao", "cristalizacao", ["solubilidade"], "hom", true],
  ["evaporacao-solvente", "Evaporação por solvente (cristalização por evaporação)", "variacao", "cristalizacao", ["solubilidade", "volatilidade"], "hom", true],
  ["recristalizacao", "Recristalização", "variacao", "cristalizacao", ["solubilidade"], "hom", false],
  ["destilacao-simples", "Destilação simples", "principal", null, ["tebulicao", "volatilidade"], "hom", true],
  ["destilacao-cachaca", "Destilação na produção de cachaça", "aplicacao", "destilacao-simples", ["tebulicao", "volatilidade"], "hom", true],
  ["destilacao-fracionada", "Destilação fracionada", "principal", null, ["tebulicao", "pvapor"], "hom", true],
  ["destilacao-petroleo", "Destilação fracionada do petróleo", "aplicacao", "destilacao-fracionada", ["tebulicao"], "hom", true],
  ["destilacao-vacuo", "Destilação a vácuo (pressão reduzida)", "variacao", "destilacao-fracionada", ["tebulicao", "pvapor"], "hom", false],
  ["destilacao-arraste", "Destilação por arraste de vapor", "variacao", "destilacao-simples", ["pvapor", "miscibilidade"], "hom", false],
  ["liquefacao-fracionada", "Liquefação fracionada (destilação criogênica do ar)", "principal", null, ["tebulicao"], "hom", true],
  ["fusao-fracionada", "Fusão fracionada", "principal", null, ["tfusao"], "het", true],
  ["sublimacao", "Sublimação fracionada", "principal", null, ["pvapor", "volatilidade"], "het", true],
  ["extracao-ll", "Extração líquido-líquido", "principal", null, ["solubilidade", "polaridade"], "hom", false],
  ["extracao-sl", "Extração sólido-líquido", "principal", null, ["solubilidade"], "het", false],
  ["soxhlet", "Extração por Soxhlet", "variacao", "extracao-sl", ["solubilidade"], "het", false],
  ["cromatografia-papel", "Cromatografia em papel", "principal", null, ["afinidade", "polaridade", "adsorcao"], "hom", true],
  ["ccd", "Cromatografia em camada delgada (CCD)", "variacao", "cromatografia-papel", ["adsorcao", "polaridade"], "hom", false],
  ["cromatografia-coluna", "Cromatografia em coluna", "variacao", "cromatografia-papel", ["adsorcao", "polaridade"], "hom", false],
  ["cg", "Cromatografia gasosa (CG)", "variacao", "cromatografia-papel", ["volatilidade", "afinidade"], "hom", false],
  ["hplc", "Cromatografia líquida de alta eficiência (HPLC)", "variacao", "cromatografia-papel", ["polaridade", "afinidade"], "hom", false],
  ["adsorcao", "Adsorção (carvão ativado)", "principal", null, ["adsorcao"], "hom", false],
  ["dialise", "Diálise", "principal", null, ["permeabilidade", "tamanho"], "hom", false],
  ["osmose-reversa", "Osmose reversa", "principal", null, ["permeabilidade"], "hom", false],
  ["ultrafiltracao", "Ultrafiltração", "variacao", "osmose-reversa", ["permeabilidade", "tamanho"], "hom", false],
  ["nanofiltracao", "Nanofiltração", "variacao", "osmose-reversa", ["permeabilidade", "carga"], "hom", false],
  ["troca-ionica", "Troca iônica", "principal", null, ["carga", "afinidade"], "hom", false],
  ["eletroforese", "Eletroforese", "principal", null, ["carga", "tamanho"], "hom", false],
  ["liofilizacao", "Liofilização (secagem por congelamento)", "aplicacao", "sublimacao", ["pvapor", "volatilidade"], "het", false],
  ["extracao-supercritica", "Extração com CO₂ supercrítico", "variacao", "extracao-sl", ["solubilidade"], "het", false],
  ["separacao-eletrostatica", "Separação eletrostática", "principal", null, ["condutividade", "carga"], "het", false],
  ["correntes-foucault", "Separação por correntes de Foucault", "principal", null, ["condutividade"], "het", false]
];
export const METODOS = Object.fromEntries(L.map(([id, nome, papel, pai, props, tipo, material]) => [id, { id, nome, papel, pai, props, tipo, material }]));
export const nomeMetodo = id => METODOS[id] ? METODOS[id].nome : id;
export const filhos = id => Object.values(METODOS).filter(m => m.pai === id);
export const propsDe = id => (METODOS[id] ? METODOS[id].props : []).map(p => PROPRIEDADES[p]);
