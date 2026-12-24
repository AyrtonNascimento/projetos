/* A lista leve (cenasids.js) precisa ter exatamente as cenas do CENA_DE (cenas3d.js).
   Roda no Node: o "three" do mapa de importação é apontado para a cópia do LABQUIM. */
import { register } from "node:module";
import { pathToFileURL } from "node:url";
const THREE = pathToFileURL(new URL("../../vidrariasequipamentos/lib/three/three.module.min.js", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")).href;
register("data:text/javascript," + encodeURIComponent(`export async function resolve(s, c, n){ return s === "three" ? { url: ${JSON.stringify(THREE)}, shortCircuit: true } : n(s, c); }`), import.meta.url);
const { CENA_DE } = await import("../js/cenas3d.js");
const { CENAS } = await import("../js/cenasids.js");
const a = Object.keys(CENA_DE).sort(), b = [...CENAS].sort();
const falta = a.filter(x => !CENAS.has(x)), sobra = b.filter(x => !CENA_DE[x]);
if (falta.length || sobra.length) { console.error("cenasids.js desatualizado. Falta:", falta, "Sobra:", sobra); process.exit(1); }
console.log(`cenas: ${a.length} OK`);
