/* SeparaLab 360° · relatórios em PDF. Monta uma página limpa (A4) e abre a impressão do navegador,
   onde a pessoa escolhe "Salvar como PDF". Sem biblioteca extra e sem enviar nada a servidor. */
import { esc, P, CATEGORIAS, NIVEIS, xpTotal, nivelXp, medalhas } from "./util.js";

const CREDITO = `Conteúdo de referência: <i>Tópico 5 – Processos de Separação de Misturas</i>, série Alquimia com o Prof. Ayrton (Prof. Dr. Ayrton Matheus da Silva Nascimento), revisado cientificamente.`;
const agora = () => new Date().toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" });
export const pctTxt = x => x == null ? "—" : Math.round(x * 100) + "%";
export const barraPdf = (x, cls = "") => `<span class="rp-barra ${cls}"><i style="width:${Math.round(Math.max(0, Math.min(1, x || 0)) * 100)}%"></i></span>`;

/* abre a impressão com o conteúdo; depois de imprimir (ou cancelar) a página volta ao normal */
let limpar = null;
export function imprimir({ titulo, subtitulo = "", corpo, arquivo = "separalab-relatorio" }){
  if (limpar) limpar();
  document.getElementById("rpFolha")?.remove();
  const f = document.createElement("div"); f.id = "rpFolha"; f.className = "rp-folha";
  f.innerHTML = `<header class="rp-cab"><div><b>SeparaLab 360°</b><span>GEPTEC · IFAL Campus Batalha</span></div><div class="rp-cab-d"><span>${esc(agora())}</span><span>Linhas de Pesquisa 1, 3, 4 e 5</span></div></header>
    <h1>${esc(titulo)}</h1>${subtitulo ? `<p class="rp-sub">${subtitulo}</p>` : ""}${corpo}
    <footer class="rp-rod"><p>${CREDITO}</p><p>Gerado pelo SeparaLab 360° (institutoidv.org/geptec/separalab). Os números vêm só dos registros reais; nada é estimado.</p></footer>`;
  document.body.appendChild(f);
  const tituloAntes = document.title; document.title = arquivo;          // vira o nome sugerido do PDF
  document.documentElement.classList.add("imprimindo");
  /* sai no afterprint; no celular o print() volta antes da prévia ficar pronta, então nada de cronômetro:
     a folha fica escondida na tela (só aparece em @media print) até imprimir, trocar de página ou gerar outro relatório */
  const fim = () => { document.documentElement.classList.remove("imprimindo"); f.remove(); document.title = tituloAntes; removeEventListener("afterprint", fim); removeEventListener("hashchange", fim); limpar = null; };
  limpar = fim;
  addEventListener("afterprint", fim); addEventListener("hashchange", fim);
  setTimeout(() => window.print(), 60);
}

/* ---------- relatório do estudante (painel de aprendizagem) ---------- */
const taxa = L => L.length ? L.reduce((s, r) => s + r[1], 0) / L.length : null;
export function relatorioEstudante(nome = "", rec = {}){
  const reg = P.reg, xp = xpTotal(), nv = nivelXp(xp);
  const porCat = Object.keys(CATEGORIAS).map(c => { const L = reg.filter(r => r[0] === c), D = L.filter(r => r[2] === "diagnostico"), F = L.filter(r => r[2] === "final");
    return { c, n: L.length, geral: taxa(L), diag: taxa(D), fim: taxa(F), nd: D.length, nf: F.length }; });
  const comDados = porCat.filter(x => x.n), dif = porCat.filter(x => x.n >= 3 && x.geral < 0.6).sort((a, b) => a.geral - b.geral);
  const ativ = Object.entries(P.ativ).sort((a, b) => String(b[1].ult || "").localeCompare(String(a[1].ult || "")));
  const med = medalhas().filter(m => m[3]);
  const corpo = `
    <section class="rp-resumo"><div><b>${xp}</b><span>XP</span></div><div><b>${nv.n}</b><span>nível (${esc(nv.nome)})</span></div><div><b>${reg.length}</b><span>respostas</span></div><div><b>${ativ.length}</b><span>atividades</span></div><div><b>${med.length}</b><span>medalhas</span></div></section>
    <h2>Desempenho por eixo</h2>
    ${comDados.length ? `<table><thead><tr><th>Eixo</th><th>Respostas</th><th>Acertos</th><th></th></tr></thead><tbody>${comDados.map(x => `<tr><td>${esc(CATEGORIAS[x.c])}</td><td>${x.n}</td><td>${pctTxt(x.geral)}</td><td class="rp-col-b">${barraPdf(x.geral)}</td></tr>`).join("")}</tbody></table>
      <p class="rp-nota">Eixos ainda sem respostas: ${esc(porCat.filter(x => !x.n).map(x => CATEGORIAS[x.c]).join(", ") || "nenhum")}.</p>` : `<p>Ainda não há respostas registradas.</p>`}
    <h2>Antes e depois da intervenção</h2>
    ${porCat.some(x => x.nd && x.nf) ? `<table><thead><tr><th>Eixo</th><th>Diagnóstica</th><th>Final</th><th>Variação</th></tr></thead><tbody>${porCat.filter(x => x.nd || x.nf).map(x => `<tr><td>${esc(CATEGORIAS[x.c])}</td>
      <td>${pctTxt(x.diag)} <span class="rp-nota">(${x.nd})</span> ${barraPdf(x.diag, "d")}</td><td>${pctTxt(x.fim)} <span class="rp-nota">(${x.nf})</span> ${barraPdf(x.fim, "f")}</td>
      <td>${x.diag != null && x.fim != null ? `${x.fim - x.diag >= 0 ? "+" : ""}${Math.round((x.fim - x.diag) * 100)} p.p.` : "—"}</td></tr>`).join("")}</tbody></table>`
      : `<p>Para comparar, é preciso fazer a avaliação diagnóstica (antes de estudar) e a final (depois). ${porCat.some(x => x.nd) ? "A diagnóstica já foi feita; falta a final." : ""}</p>`}
    <h2>Dificuldades e atividades de recuperação</h2>
    ${dif.length ? `<ul>${dif.map(x => `<li><b>${esc(CATEGORIAS[x.c])}</b>: ${pctTxt(x.geral)} de acertos em ${x.n} respostas.${rec[x.c] ? ` Sugerido: ${rec[x.c].map(r => esc(r[1])).join(", ")}.` : ""}</li>`).join("")}</ul>`
      : `<p>${comDados.length ? "Nenhum eixo abaixo de 60% de acertos (com 3 respostas ou mais)." : "As recomendações aparecem quando houver respostas suficientes."}</p>`}
    <h2>Medalhas conquistadas</h2><p>${med.length ? med.map(m => `${m[0]} ${esc(m[1])}`).join(" · ") : "Nenhuma ainda."}</p>
    ${ativ.length ? `<h2>Atividades</h2><table><thead><tr><th>Atividade</th><th>Melhor</th><th>Tentativas</th><th>Última vez</th></tr></thead><tbody>${ativ.slice(0, 80).map(([id, a]) => `<tr><td>${esc(id)}</td><td>${a.p}/${a.max}</td><td>${a.n}</td><td>${esc((a.ult || "").split("-").reverse().join("/"))}</td></tr>`).join("")}</tbody></table>` : ""}`;
  imprimir({ titulo: "Relatório de aprendizagem", subtitulo: `${nome ? `<b>${esc(nome)}</b> · ` : ""}${esc(NIVEIS[P.nivel] || "")}`, corpo, arquivo: "separalab-relatorio-de-aprendizagem" });
}
