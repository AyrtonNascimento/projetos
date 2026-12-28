/* Dados Pauling · os seis dados em 3D (kit dos jogos de dados do GEPTEC, ../../dados3d.js).
   As faces vêm de DADOS_FACES, no index.html: há uma lista só para o sorteio, os cartões e o 3D.
   Enquanto window.DADOS3D não existe (ou sem WebGL), o jogo usa os quadradinhos de sempre. */
import { kitDados } from "../../dados3d.js";

/* global DADOS_FACES, SUBLEVEL_META, rotuloFace */
const ESC = "#1b1b1b", el = id => document.getElementById(id);
const INFO = {
  1: ["Nível de energia (n)", "Em que nível (camada)?", "#3b4a63"],
  2: ["Subnível", "Qual subnível: s, p, d ou f?", "#475569"],
  3: ["Elétrons em s", "Quantos elétrons no subnível s?", SUBLEVEL_META.s.colorHex],
  4: ["Elétrons em p", "Quantos elétrons no subnível p?", SUBLEVEL_META.p.colorHex],
  5: ["Elétrons em d", "Quantos elétrons no subnível d?", SUBLEVEL_META.d.colorHex],
  6: ["Elétrons em f", "Quantos elétrons no subnível f?", SUBLEVEL_META.f.colorHex]
};
const dados = {};
for (const [n, [nome, pergunta, cor]] of Object.entries(INFO)) {
  const faces = DADOS_FACES[n].map(f => { const r = rotuloFace(f), m = SUBLEVEL_META[f]; return { r, escolha: r === "Escolha", cor: r === "Escolha" ? ESC : m ? m.colorHex : cor }; });
  dados[n] = { D: { id: "pauling" + n, titulo: "Dado 0" + n, nome, pergunta, cor, tinta: "#fff", fonte: "Inter", faces }, lugar: el(`die${n}FaceBox`), valor: el(`die${n}Value`) };
}
kitDados({ id: "dadospauling", marca: "Dados Pauling · GEPTEC/IFAL", titulo: "Dados Pauling", barra: el("d3Barra"), dados,
  legenda: () => "Termo formado: " + el("formedTermDisplay").textContent })
  .then(k => { window.DADOS3D = k; }).catch(e => console.error("Dados em 3D:", e));
