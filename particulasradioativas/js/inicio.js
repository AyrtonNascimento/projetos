/* RadioLab 3D · Início: o que já funciona, as quatro séries e o plano das dez versões. */
import { esc } from "../../geometriamolecular/js/util.js";
import { diagrama } from "./diagrama.js";
import { balanco } from "./motor.js";
import * as OFF from "./offline.js";

export const VERSOES = [
  ["V1.0", "Fundação", "base científica, motor matemático, mapa das séries e auditoria", true],
  ["V1.1", "3D, RA e RV antecipados", "o núcleo e as emissões em 3D, as séries e a carta dos nuclídeos, com RA e RV", true],
  ["V2.0", "Cartas e jogo principal", "as 80 cartas corrigidas, regras e modos básicos", true],
  ["V3.0", "Construtor Nuclear", "equações, séries, ramificações, validação dupla e o modo Detetive nuclear", true],
  ["V4.0", "Jornada e Biblioteca", "10 mundos, 60 unidades, Biblioteca e Cientistas", true],
  ["V5.0", "Modelos 3D", "quatro estilos, comparação, o Nuclídeo em 3D, Estúdio 3D e divulgação", true],
  ["V6.0", "RA, RV e cartões", "cartões com marcador, duas cartas, Quick Look e o Universo Nuclear VR (oito salas)", true],
  ["V7.0", "Laboratório e investigações", "10 experimentos, simulador de meia-vida, 8 investigações com caderno científico, 15 módulos do Mundo Real e o Desafio da meia-vida", true],
  ["V8.0", "Gamificação e questões", "XP, níveis, medalhas, passaporte, certificado e banco de questões com simulados e avaliação diagnóstica", true],
  ["V9.0", "Turmas e aula ao vivo", "turmas com tarefas, aula ao vivo com séries em grupo, cartas, núcleo em 3D e papéis da equipe, e o painel pedagógico", true],
  ["V10.0", "Consolidação e Professor", "caderno do professor com o mapa da BNCC, os 12 modos de jogo, acessibilidade conferida nas 44 páginas e a ficha no GEPTEC Valida", true]
];

export function montar(el, ctx){
  const D = ctx.D, por = D.porId, nNat = D.series.filter(s => s.natural).length;
  const card = (s) => { const b = balanco(por.get(s.inicio), por.get(s.fim)); return `<li><a class="cartao-g" href="#/series/${s.id}" style="--c:${s.natural ? "var(--ciano)" : "var(--amarelo)"}"><h3>${esc(s.nome)}</h3><p>${esc(por.get(s.inicio).nome)} → ${esc(por.get(s.fim).nome)} · família ${s.familia}</p><p><b>${b.alfa} α e ${b.betaMenos} β⁻</b> · ${s.membros.length} nuclídeos${s.natural ? "" : " · não se encontra mais na natureza"}</p></a></li>`; };
  el.innerHTML = `
  <section class="heroi">
    <div>
      <h1>RadioLab <b>3D</b></h1>
      <p class="slogan">Do núcleo instável à estabilidade: descubra, transforme e aprenda. A versão digital do jogo <b>Partículas Radioativas</b>, de Ayrton Matheus da Silva Nascimento.</p>
      <div class="linha"><a class="btn pri" href="#/jogar">▶ Jogar</a><a class="btn" href="#/cartas">🃏 As cartas</a><a class="btn" href="#/nuclideos">⚛️ Ver os radionuclídeos</a><a class="btn" href="#/series">🗺️ Mapa das séries</a></div>
      <p class="dica" style="color:#cfe0ef;margin-top:14px" data-instalar hidden></p>
    </div>
    <figure class="serie-mini" style="margin:0"><div style="background:#fff;border-radius:12px;padding:8px">${diagrama(D, "u238", { mini: true })}</div><figcaption class="sr">Série do urânio-238 no diagrama de nêutrons por prótons.</figcaption></figure>
  </section>
  <div class="cab"><h2>As quatro séries radioativas</h2><p>${nNat} séries naturais e a do neptúnio, já extinta na natureza. A conta de α e β⁻ de cada uma sai do motor; as cadeias, da base científica.</p></div>
  <ul class="cartoes-g">${D.series.map(card).join("")}</ul>
  <div class="painel" style="margin-bottom:22px">
    <h2 style="margin-bottom:8px">O que já funciona nesta versão</h2>
    <ul style="margin:0;padding-left:1.2em">
      <li><a href="#/nuclideos">Base de ${D.nuclideos.length} nuclídeos</a>, com meia-vida, modos de decaimento e ramificações tirados do IAEA LiveChart of Nuclides (dados do ENSDF), com a fonte em cada ficha.</li>
      <li>O motor do balanço nuclear: α = (A inicial − A final) ÷ 4 e β⁻ = Z final − Z inicial + 2α, com recusa de quantidades negativas ou fracionárias. Para γ, a resposta é sempre: <i>não é possível determinar com os dados fornecidos</i>.</li>
      <li>A diferença entre uma conta que fecha e uma transição que existe de verdade, mostrada na ficha de cada nuclídeo.</li>
      <li>O <a href="#/series">mapa das séries</a> no diagrama de nêutrons por prótons, com a lista em texto.</li>
      <li>O <a href="#/jogar">jogo das séries radioativas</a>, com sete modos (do tutorial à cadeia completa), cinco níveis, ajudas em três passos e o retorno que diz em que parte foi o erro. As <a href="#/regras">regras</a> são uma adaptação, porque o jogo físico não tinha regras escritas.</li>
      <li>As <a href="#/cartas">108 cartas digitais</a>: as 80 do jogo físico, já corrigidas, e 28 complementares para completar as séries, com o verso novo, a voz e o 3D.</li>
      <li>O <a href="#/universo">Universo Nuclear</a>: o núcleo de cada nuclídeo em 3D, com as emissões α, β⁻, β⁺, captura eletrônica e γ animadas, as séries e a carta dos nuclídeos em 3D, tudo com Realidade Aumentada e Realidade Virtual.</li>
    </ul>
  </div>
  <h2 style="margin-bottom:10px">As dez versões</h2>
  <p class="dica">Uma versão por vez, cada uma com o aval da coordenação. O que ainda não existe aparece no menu com a versão em que entra.</p>
  <ul class="versoes">${VERSOES.map(([v, t, d, f]) => `<li${f ? ' class="feita"' : ""}><b>${v} · ${esc(t)}${f ? " ✓" : ""}</b><span>${esc(d)}</span></li>`).join("")}</ul>`;
  /* o cabeçalho do mascote: um bloco .cab no topo, antes do herói */
  const cab = document.createElement("div"); cab.className = "cab sr-cab"; cab.innerHTML = `<p class="dica" style="margin:0">Plataforma do GEPTEC – IFAL Campus Batalha. Linhas de Pesquisa 1, 3 e 4.</p>`; el.prepend(cab);
  OFF.preencher(el.querySelector("[data-instalar]"));
}
