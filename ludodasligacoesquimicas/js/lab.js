/* Ludo das Ligações Químicas · LabLigações (Etapa 2): o laboratório virtual integrado ao jogo.
   #/lab           → as ferramentas, por grupo, com o que já foi concluído
   #/lab/<parte>   → uma ferramenta. Concluir cada uma pela primeira vez vale XP (uma vez só). */
import { esc } from "./util.js";
import * as MOL from "./labmol.js";
import * as EXP from "./labexp.js";
import { LAB_CENAS } from "./cenas-lugar.js";

export const PARTES = {
  tabela: ["Tabela periódica", "Distribuição eletrônica, camada de valência, símbolo de Lewis e o íon de cada elemento.", "Átomos e íons", "atomo", b => MOL.tabela(...b)],
  ions: ["Formar íons", "Passe elétrons do metal para o ametal e descubra a fórmula do composto iônico.", "Átomos e íons", "ions", b => MOL.ions(...b)],
  cristal: ["Montar o cristal", "Monte o retículo do NaCl e veja por que ele quebra com uma pancada.", "Átomos e íons", "ionica", b => EXP.cristal(...b)],
  lewis: ["Construtor de Lewis", "Monte 16 moléculas e íons; veja geometria, ligações σ e π e polaridade.", "Moléculas", "covalente", b => MOL.lewis(...b)],
  agua: ["Moléculas de água", "Gelo, água líquida e vapor: ligações químicas e ligações de hidrogênio.", "Moléculas", "intermoleculares", b => EXP.aguaLab(...b)],
  metal: ["Mar de elétrons", "Ligue a pilha, martele e aqueça um metal.", "Metais", "metalica", b => EXP.metal(...b)],
  condutividade: ["Condutividade dos materiais", "Cobre, grafite, sal sólido e fundido, açúcar e outros num circuito com lâmpada.", "Experimentos virtuais", "ionica", b => EXP.condutividade(...b, "condutividade")],
  solucoes: ["Condutividade das soluções", "Água destilada, com sal, com açúcar, ácidos e bases.", "Experimentos virtuais", "ionica", b => EXP.condutividade(...b, "solucoes")],
  dissolucao: ["Dissolução do sal", "Passo a passo, a água desmonta o cristal de NaCl.", "Experimentos virtuais", "intermoleculares", b => EXP.dissolucao(...b)],
  solubilidade: ["Polar e apolar", "Sal, açúcar, iodo, óleo e parafina em água e em hexano.", "Experimentos virtuais", "intermoleculares", b => EXP.solubilidade(...b)],
  propriedades: ["Comparar materiais", "Classifique 9 materiais pelo tipo de ligação e compare as propriedades.", "Experimentos virtuais", "cotidiano", b => EXP.propriedades(...b)]
};

export function montar(el, ctx, par){
  const P = ctx.P, id = par[0];
  const fim = k => { if (P.lab[k]) return; P.lab[k] = 1; P.pts.lab = (P.pts.lab || 0) + 1; ctx.salvar(); const c = el.querySelector(".lab-ok"); if (c) c.hidden = false; };
  if (!PARTES[id]) {
    const grupos = [...new Set(Object.values(PARTES).map(p => p[2]))], feitas = Object.keys(PARTES).filter(k => P.lab[k]).length;
    el.innerHTML = `<section class="pagina"><h1>LabLigações</h1>
    <p class="lead">O laboratório virtual das ligações químicas. Escolha um elemento, passe elétrons, monte moléculas e faça os experimentos. Os desenhos são representações didáticas: mostram os elétrons contados, não a posição real deles.</p>
    <div class="faixa"><p><b>${feitas} de ${Object.keys(PARTES).length} partes concluídas.</b> Cada parte concluída pela primeira vez vale XP. <a href="#/aprender">Aprender</a></p></div>
    ${grupos.map(g => `<h2>${esc(g)}</h2><ul class="lab-l">${Object.entries(PARTES).filter(([, p]) => p[2] === g).map(([k, [t, d]]) => `<li class="${P.lab[k] ? "feito" : ""}"><a href="#/lab/${k}"><b>${P.lab[k] ? "✔ " : ""}${esc(t)}</b><span>${esc(d)}</span></a></li>`).join("")}</ul>`).join("")}
    <p class="faixa">🧊 Cada ferramenta tem uma cena 3D animada logo abaixo, com Realidade Aumentada (📷 RA) e Realidade Virtual (🥽 RV).</p>
    <h2>Mais em 3D</h2><ul class="mini"><li>O <a href="#/universo">Universo das Ligações Químicas</a>, em 3D, RA e RV: o Tabuleiro Atômico, as quatro ligações e a bancada com as vidrarias do LABQUIM.</li><li>As 47 substâncias na página <a href="#/moleculas">Moléculas</a>, e os <a href="#/cartoesra">cartões de RA</a> para imprimir, com o <a href="#/ra">leitor</a>.</li></ul></section>`;
    return;
  }
  const [t, d, , mod, abrir] = PARTES[id], ks = Object.keys(PARTES), i = ks.indexOf(id), prox = ks[i + 1];
  el.innerHTML = `<section class="pagina lab"><p class="mini"><a href="#/lab">← LabLigações</a></p><h1>${esc(t)}</h1><p class="lead">${esc(d)}</p>
    <p class="faixa lab-ok" ${P.lab[id] ? "" : "hidden"}>✔ Parte concluída.${prox ? ` Próxima: <a href="#/lab/${prox}">${esc(PARTES[prox][0])}</a>.` : ""} Para estudar o conteúdo: <a href="#/aprender/${mod}">Aprender</a>.</p>
    <div class="lab-caixa"></div>${LAB_CENAS.includes(id) ? `<div class="c3d-slot lab-3d" data-c="lab-${id}"></div>` : ""}</section>`;
  const caixa = el.querySelector(".lab-caixa"), parar = abrir([caixa, fim]);
  let cena = null, vivo = true;
  if (LAB_CENAS.includes(id)) import("./cenas3d2.js").then(M => { if (!vivo) return; [cena] = M.montarSlots(el); if (cena) M.sincronizarLab(id, caixa, cena); })
    .catch(() => { const s = el.querySelector(".lab-3d"); if (s) s.innerHTML = `<p class="mini">O 3D não carregou neste aparelho.</p>`; });
  return { desmontar(){ vivo = false; if (cena) cena.destruir(); if (typeof parar === "function") parar(); } };
}
