/* RadioLab 3D · Auditoria do Produto Educacional (seção 48). Só para o administrador.
   Mostra a matriz de rastreabilidade, os 13 indicadores e exporta em CSV, planilha do Excel e PDF (pela impressão). */
import { $, $$, esc, baixar } from "../../geometriamolecular/js/util.js";
import { REQUISITOS, STATUS, CAMPOS, indicadores, ATUALIZADO } from "./auditoria-dados.js";

const SIGLA = { "Em testes": "ET", "Parcialmente implementado": "PI", "Testado e aprovado": "TA", "Bloqueado por dependência": "BD", "Necessita correção": "NC" };
const celula = v => String(v ?? "");

export function montar(el, ctx){
  if (!ctx.admin()) {
    el.innerHTML = `<div class="cab"><h1>Auditoria do Produto Educacional</h1><p>Esta área é só para o administrador do GEPTEC.</p></div><p class="vazio">Acesso restrito. Se você é o administrador, entre com a sua conta.</p>`;
    return;
  }
  const ind = indicadores(REQUISITOS), conta = s => REQUISITOS.filter(r => r.status === s).length;
  el.innerHTML = `
  <div class="cab"><h1>Auditoria do Produto Educacional</h1><p>${REQUISITOS.length} requisitos das 50 seções do prompt, um por linha. Atualizada em ${ATUALIZADO.split("-").reverse().join("/")}. Os percentuais saem só destas linhas: "feito" soma Implementado, Em testes e Testado e aprovado; "aprovado" só conta o que a coordenação aprovou depois dos testes.</p></div>
  <p class="dica">${STATUS.map(s => `${esc(s)}: <b>${conta(s)}</b>`).join(" · ")}</p>
  <ul class="ind">${ind.map(i => `<li><b>${esc(i.nome)}</b><div class="barra-pct" aria-hidden="true"><i style="width:${i.pct}%"></i></div><span>${i.feitos} de ${i.total} feitos (${i.pct} %)${i.parciais ? ` · ${i.parciais} parciais` : ""}</span><span>${i.aprovados} aprovados (${i.pctAprov} %)</span></li>`).join("")}</ul>
  <div class="filtros nao-imprimir" style="grid-template-columns:1fr 1fr 1fr">
    <label class="campo">Status<select id="fSt"><option value="">Todos</option>${STATUS.map(s => `<option>${esc(s)}</option>`).join("")}</select></label>
    <label class="campo">Versão<select id="fV"><option value="">Todas</option>${[...new Set(REQUISITOS.map(r => r.versao))].map(v => `<option>${esc(v)}</option>`).join("")}</select></label>
    <label class="campo">Buscar<input type="search" id="fQ" placeholder="Texto, seção ou código"></label>
  </div>
  <div class="linha nao-imprimir" style="margin-bottom:12px"><button class="btn peq" id="xCsv">⬇️ CSV</button><button class="btn peq" id="xXls">⬇️ Excel</button><button class="btn peq" id="xPdf">🖨️ PDF (imprimir)</button><span class="dica" id="nLin" role="status"></span></div>
  <div class="tab-wrap"><table class="aud"><caption class="sr">Matriz de rastreabilidade do RadioLab 3D</caption><thead><tr>${CAMPOS.map(([, t]) => `<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody id="corpo"></tbody></table></div>`;
  let vis = REQUISITOS;
  const desenhar = () => {
    const st = $("#fSt", el).value, v = $("#fV", el).value, q = $("#fQ", el).value.trim().toLowerCase();
    vis = REQUISITOS.filter(r => (!st || r.status === st) && (!v || r.versao === v) && (!q || CAMPOS.some(([k]) => celula(r[k]).toLowerCase().includes(q))));
    $("#nLin", el).textContent = `${vis.length} de ${REQUISITOS.length} requisitos.`;
    $("#corpo", el).innerHTML = vis.map(r => `<tr>${CAMPOS.map(([k]) => `<td>${k === "status" ? `<span class="st st-${SIGLA[r.status] || "NI"}">${esc(r.status)}</span>` : k === "rota" && r.rota.startsWith("#") ? `<a href="${esc(r.rota)}">${esc(r.rota)}</a>` : esc(celula(r[k]))}</td>`).join("")}</tr>`).join("");
  };
  ["#fSt", "#fV", "#fQ"].forEach(s => $(s, el).addEventListener("input", desenhar));
  const nome = ext => `radiolab-auditoria-${ATUALIZADO}.${ext}`;
  $("#xCsv", el).onclick = () => {
    const q = v => `"${celula(v).replace(/"/g, '""')}"`;
    const csv = [CAMPOS.map(([, t]) => q(t)).join(";"), ...vis.map(r => CAMPOS.map(([k]) => q(r[k])).join(";"))].join("\r\n");
    baixar(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }), nome("csv"));
  };
  /* planilha no formato XML do Excel (abre no Excel, no LibreOffice e no Google Planilhas) */
  $("#xXls", el).onclick = () => {
    const x = v => celula(v).replace(/[<>&"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
    const linha = cs => `<Row>${cs.map(c => `<Cell><Data ss:Type="String">${x(c)}</Data></Cell>`).join("")}</Row>`;
    const xml = `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Auditoria"><Table>${linha(CAMPOS.map(([, t]) => t))}${vis.map(r => linha(CAMPOS.map(([k]) => r[k]))).join("")}</Table></Worksheet></Workbook>`;
    baixar(new Blob([xml], { type: "application/vnd.ms-excel" }), nome("xls"));
  };
  $("#xPdf", el).onclick = () => print();
  desenhar();
}
