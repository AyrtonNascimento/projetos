/* RadioLab 3D · desenho das cartas digitais (V2.0). Usado pela galeria e pelo jogo.
   Carta de núcleo: a cor medida na carta original, com A e Z à esquerda do símbolo (correção C6).
   Carta de emissão: moldura na cor original e um padrão próprio (α listras, β⁻ pontos, γ ondas), para não depender só da cor. */
import { esc } from "../../geometriamolecular/js/util.js";
import { meiaVida } from "./motor.js";
import { EMISSOES, ROT, tintaSobre, serieDe } from "./baralho.js";
import { equacao, nome } from "./partida.js";
import { verso } from "./verso.js";

const pct = p => String(p).replace(".", ",") + " %";
const notaHTML = n => `<span class="ct-nota" aria-hidden="true"><sup>${n.A}${n.estado !== "fundamental" ? "m" : ""}</sup><sub>${n.Z}</sub><b>${esc(n.simbolo)}</b></span>`;

/* uma carta de núcleo; c = carta do baralho, n = nuclídeo da base */
export function cartaNucleo(D, c, { mini = false } = {}){
  const n = D.porId.get(c.id), cor = c.cor, tinta = tintaSobre(cor), s = serieDe(D, n.id), comp = c.cod.startsWith("C-");
  const modos = (n.modos || []).map(m => `${esc(ROT[m.tipo] || m.rotulo)} ${pct(m.pct)}${m.produto && D.porId.get(m.produto) ? ` → ${esc(D.porId.get(m.produto).nome)}` : ""}`);
  const rot = `Carta ${c.cod}: ${n.nome}, A ${n.A}, Z ${n.Z}${n.estavel ? ", estável" : `, meia-vida ${meiaVida(n.meiaVida)}`}${comp ? ", carta complementar digital" : ""}`;
  return `<article class="carta ct-nuc${mini ? " mini" : ""}${comp ? " comp" : ""}" style="--cc:${cor};--ct:${tinta}" aria-label="${esc(rot)}">
    <div class="ct-topo">${notaHTML(n)}${mini || !c.cod ? "" : `<span class="ct-cod">${esc(c.cod)}</span>`}</div>
    <div class="ct-nome">${esc(n.nome)}</div>
    ${mini ? `<div class="ct-mv">${n.estavel ? "estável" : esc(meiaVida(n.meiaVida))}</div><div class="ct-mm">${n.estavel ? "não decai" : (n.modos || []).map(m => esc(ROT[m.tipo] || m.rotulo)).join(" ou ")}</div>${c.cod ? `<span class="ct-cod2">${esc(c.cod)}</span>` : ""}` : `<dl class="ct-dl">
      <dt>Z (prótons)</dt><dd>${n.Z}</dd><dt>A (massa)</dt><dd>${n.A}</dd><dt>Nêutrons</dt><dd>${n.A - n.Z}</dd>
      <dt>Meia-vida</dt><dd>${n.estavel ? "estável" : esc(meiaVida(n.meiaVida))}</dd>
      <dt>Decai por</dt><dd>${n.estavel ? "não decai" : modos.join("<br>")}</dd>
      <dt>Série</dt><dd>${s ? esc(s.nome.replace("Série do ", "")) : "—"}</dd></dl>
      <p class="ct-fonte">Fonte: IAEA LiveChart (ENSDF)</p>`}
    ${comp ? `<span class="ct-tag">complementar</span>` : ""}
  </article>`;
}

/* uma carta de emissão */
export function cartaEmissao(D, em, { mini = false, cod = "" } = {}){
  const e = EMISSOES[em], [a, b] = e.exemplo.map(id => D.porId.get(id));
  const tipo = em === "gama" ? "ti" : em;
  return `<article class="carta ct-em em-${em}${mini ? " mini" : ""}" style="--cc:${e.cor}" aria-label="${esc(`Carta ${cod ? cod + ": " : ""}${e.nome}. ΔA ${e.dA}, ΔZ ${e.dZ >= 0 ? "+" : ""}${e.dZ}`)}">
    <div class="ct-padrao" aria-hidden="true"></div>
    <div class="ct-miolo">
      <div class="ct-simb" aria-hidden="true"><sup>${e.A}</sup><sub>${e.Z}</sub><b>${e.simbolo.replace("⁻", "")}</b></div>
      <div class="ct-nome">${esc(e.nome)}</div>
      ${cod ? `<span class="ct-cod">${esc(cod)}</span>` : ""}
      <p class="ct-delta"><b>ΔA ${e.dA === 0 ? "0" : e.dA}</b> · <b>ΔZ ${e.dZ > 0 ? "+" : ""}${e.dZ}</b>${mini ? "" : ` · carga ${esc(e.carga)}`}</p>
      ${mini ? "" : `<p class="ct-exp">${esc(e.explica)}</p><p class="ct-eq">${esc(equacao(a, tipo, b))}</p>`}
    </div>
  </article>`;
}

export const carta = (D, c, op = {}) => c.tipo === "emissao" ? cartaEmissao(D, c.em, { ...op, cod: c.cod }) : cartaNucleo(D, c, op);
export const versoHTML = (largura = 200) => `<div class="carta ct-verso">${verso({ largura })}</div>`;

/* o texto de uma carta, para o leitor de voz */
export function falar(D, c){
  if (c.tipo === "emissao") { const e = EMISSOES[c.em]; return `${e.nome}. Número de massa muda ${e.dA}, número atômico muda ${e.dZ}. ${e.explica}`; }
  const n = D.porId.get(c.id);
  return `${n.nome}. Número atômico ${n.Z}, número de massa ${n.A}, ${n.A - n.Z} nêutrons. ${n.estavel ? "É estável." : `Meia-vida de ${meiaVida(n.meiaVida)}. Decai por ${(n.modos || []).map(m => ({ alfa: "alfa", betaMenos: "beta menos", ti: "transição isomérica, com radiação gama", captura: "captura eletrônica", betaMais: "beta mais" }[m.tipo] || m.rotulo) + `, ${String(m.pct).replace(".", ",")} por cento`).join("; ")}.`}`;
}
export function ouvir(texto){
  if (!("speechSynthesis" in window)) return false;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = "pt-BR"; speechSynthesis.speak(u); return true;
}
export { nome };
