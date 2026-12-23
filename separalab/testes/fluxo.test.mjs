import { fracaoDe, executar, melhorPureza } from "../js/fluxo.js";
const rec = s => s.split(",").map(p => { const [mat, q] = p.split(":"); return { mat, massa: +q }; });
let falhas = 0;
function caso(nome, mix, passos, alvos, esperaOk = true){
  const r = executar(fracaoDe(rec(mix)), passos);
  const ok = alvos.every(a => melhorPureza(r.ativas, a) >= 0.95) && r.log.every(l => l.ok);
  if (ok !== esperaOk) { falhas++; console.log("FALHA", nome, JSON.stringify(r.log.map(l => [l.met, l.ok, l.motivo || ""])), alvos.map(a => a + ":" + melhorPureza(r.ativas, a).toFixed(3))); }
}
caso("salina", "agua:100,sal:10,areia:20", ["filtracao", "evaporacao"], ["nacl", "areia"]);
caso("agua limpa", "agua:100,sal:10,areia:20", ["decantacao-sl", "destilacao-simples"], ["agua"]);
caso("agua limpa direta", "agua:100,sal:10,areia:20", ["destilacao-simples"], ["agua"]);
caso("refinaria", "hexano:50,oleo:50,agua:100,areia:20", ["filtracao", "decantacao-ll", "destilacao-simples"], ["hexano", "oleo", "agua", "areia"]);
caso("refinaria alt", "hexano:50,oleo:50,agua:100,areia:20", ["destilacao-fracionada", "decantacao-ll", "filtracao"], ["hexano", "oleo", "agua", "areia"]);
caso("reciclagem", "pet:30,pp:30,aluminio:30,ferro:30", ["separacao-magnetica", "flotacao-densidade", "catacao"], ["plastico_pet", "plastico_pp", "aluminio", "ferro"]);
caso("minerais", "ouro:5,areia:100,ferro:20", ["levigacao", "separacao-magnetica"], ["ouro", "areia", "ferro"]);
caso("minerais2", "ouro:5,areia:100,ferro:20", ["separacao-magnetica", "levigacao"], ["ouro", "areia", "ferro"]);
caso("agro", "feijao:100,pedras:20,casca:10", ["ventilacao", "catacao"], ["feijao", "pedras", "casca"]);
caso("ar", "ar:100", ["liquefacao-fracionada"], ["n2", "o2", "ar_g"]);
caso("sangue", "sangue:10", ["centrifugacao-sangue"], ["plasma", "hemacias"]);
caso("sangue generic", "sangue:10", ["centrifugacao"], ["plasma", "hemacias"]);
caso("pigmento", "pigmento:0.5,etanol:20", ["cromatografia-papel"], []);
caso("misterio fe s sal", "ferro:20,enxofre:20,sal:10", ["separacao-magnetica", "dissolucao-fracionada", "filtracao", "evaporacao"], ["ferro", "enxofre", "nacl"]);
caso("misterio agua oleo sal", "agua:100,oleo:50,sal:10", ["decantacao-ll", "destilacao-simples"], ["agua", "oleo", "nacl"]);
caso("misterio agua etanol areia", "agua:100,etanol:50,areia:20", ["filtracao", "destilacao-fracionada"], ["agua", "etanol", "areia"]);
caso("etanol simples falha", "agua:100,etanol:50", ["destilacao-simples"], ["etanol"], false);
caso("filtrar sal falha", "agua:100,sal:10", ["filtracao"], ["nacl"], false);
caso("fusao FeS falha", "ferro:20,enxofre:20", ["fusao-fracionada"], ["ferro"], false);
caso("argila filtro falha", "agua:100,argila:10", ["filtracao"], ["argila"], false);
caso("argila centrifuga", "agua:100,argila:10", ["centrifugacao"], ["argila"]);
caso("iodo+naft falha", "iodo:5,naftaleno:5", ["sublimacao"], ["iodo"], false);
caso("sal+areia", "sal:20,areia:30", ["dissolucao-fracionada", "filtracao", "evaporacao"], ["nacl", "areia"]);
console.log(falhas ? falhas + " falha(s)" : "fluxo: tudo certo");
process.exit(falhas ? 1 : 0);
