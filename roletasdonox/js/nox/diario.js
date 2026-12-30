/* Roletas do NOX · diário de bordo: o formato de cada anotação e a leitura do que veio da conta. Sem DOM.
   Anotação: { d: quando (ms), a: assunto, q: questão do banco ou "", x: o que descobri, e: onde errei, c: como corrigi } */
export const ASSUNTOS = [["nox", "Número de oxidação"], ["redox", "Oxidação e redução"], ["pilha", "Pilhas e eletrólise"], ["ferro", "Corrosão"], ["dia", "Dia a dia"], ["outro", "Outro assunto"]];
export const CAMPOS = [["x", "O que descobri", "Ex.: o NOX do oxigênio quase sempre é −2."], ["e", "Onde errei ou fiquei em dúvida", "Ex.: esqueci de multiplicar pelo número de átomos."], ["c", "Como corrigi", "Ex.: refiz a soma e ela deu zero."]];
export const MAX = 80, LETRAS = 600;
export const aparar = t => typeof t === "string" ? t.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, LETRAS) : "";
export const vazia = n => !CAMPOS.some(([k]) => aparar(n[k]));
export function lerDiario(L, existe = () => true){
  const vistos = new Set();
  return (Array.isArray(L) ? L : []).flatMap(n => {
    if (!n || typeof n !== "object" || !Number.isSafeInteger(n.d) || n.d <= 0 || n.d > 8e15 || vistos.has(n.d)) return []; const r = { d: n.d, a: ASSUNTOS.some(a => a[0] === n.a) ? n.a : "outro", q: typeof n.q === "string" && existe(n.q) ? n.q : "" }; for (const [k] of CAMPOS) r[k] = aparar(n[k]); if (vazia(r)) return []; vistos.add(n.d); return [r];
  }).sort((a, b) => b.d - a.d).slice(0, MAX);
}
/* o assunto do diário a partir de uma questão do banco */
export const assuntoDe = x => !x ? "nox" : x.grupo ? { redox: "redox", ferro: "ferro" }[x.grupo] || "pilha" : { redox: "redox", pilha: "pilha", dia: "dia" }[x.tema] || "nox";
