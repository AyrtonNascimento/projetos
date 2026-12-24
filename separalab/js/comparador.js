/* SeparaLab 360° · Comparador de métodos (seção 44): dois métodos lado a lado para a mesma mistura */
import { $, $$, esc, registrar, aviso } from "./util.js?v=20261224d";
import { classificar } from "./motor.js?v=20261224d";
import { MAT } from "./materiais.js?v=20261224d";
import { METODOS, PROPRIEDADES, nomeMetodo } from "./metodos.js?v=20261224d";
import { FICHAS } from "./fichas.js?v=20261224d";
import { criarVisor } from "./desenho.js?v=20261224d";
import { nomeLab } from "./lab3d.js?v=20261224d";

/* estimativas qualitativas de bancada (ordem de grandeza): tempo, eficiência, energia, custo do equipamento */
export const EST = {
  catacao: ["lento (manual)", "alta para grãos grandes", "nenhuma", "baixo"], peneiracao: ["minutos", "média a alta", "baixa", "baixo"], ventilacao: ["minutos", "média", "baixa", "baixo"],
  levigacao: ["minutos", "média", "baixa (água)", "baixo"], "separacao-magnetica": ["minutos", "alta", "nenhuma", "baixo"], flotacao: ["minutos", "média", "baixa", "baixo"],
  "flotacao-densidade": ["minutos", "alta se as densidades forem bem diferentes", "baixa", "baixo"], "dissolucao-fracionada": ["dezenas de minutos", "alta", "média (evaporar o solvente)", "baixo"],
  "sedimentacao-fracionada": ["horas", "baixa a média", "nenhuma", "baixo"], decantacao: ["minutos a horas", "média (fica um resto de líquido)", "nenhuma", "baixo"],
  "decantacao-sl": ["minutos", "média", "nenhuma", "baixo"], "decantacao-ll": ["minutos", "alta", "nenhuma", "médio"], sifonacao: ["minutos", "média", "nenhuma", "baixo"],
  filtracao: ["minutos", "alta para sólidos maiores que os poros", "nenhuma", "baixo"], "filtracao-vacuo": ["rápido", "alta", "baixa (bomba)", "médio"],
  centrifugacao: ["minutos", "alta, até para partículas finas", "média", "alto"], evaporacao: ["horas (ou dias ao sol)", "alta para o soluto; perde o solvente", "alta (ou solar)", "baixo"],
  "cristalizacao-fracionada": ["horas", "média", "média", "baixo"], "evaporacao-solvente": ["dias", "alta, cristais bem formados", "baixa", "baixo"],
  "destilacao-simples": ["dezenas de minutos", "alta para sólido dissolvido; recupera o solvente", "alta", "médio"], "destilacao-fracionada": ["horas", "alta, limitada por azeótropos", "alta", "alto"],
  "fusao-fracionada": ["dezenas de minutos", "média", "alta", "médio"], sublimacao: ["dezenas de minutos", "alta", "média", "médio"], "cromatografia-papel": ["dezenas de minutos", "alta para identificar; quantidade mínima", "nenhuma", "baixo"],
  "liquefacao-fracionada": ["contínuo (industrial)", "alta", "muito alta", "muito alto"], "centrifugacao-sangue": ["minutos", "alta", "média", "alto"],
  liofilizacao: ["um a três dias", "muito alta (1 a 4% de água residual)", "alta (frio e vácuo)", "alto"], "extracao-supercritica": ["horas", "alta (~97% da cafeína)", "alta (compressão)", "muito alto"],
  "separacao-eletrostatica": ["contínuo", "alta para grãos secos e de tamanho parecido", "média (alta tensão)", "alto"], "correntes-foucault": ["contínuo", "alta para pedaços maiores que ~5 mm", "média", "alto"],
  "separacao-ciclonica": ["contínuo", "alta acima de ~10 µm; baixa para pó muito fino", "baixa (ventilador)", "baixo a médio"], "coagulacao-floculacao": ["30 a 60 minutos", "alta para turbidez", "baixa", "baixo"],
  "peneira-molecular": ["minutos a horas (por ciclo)", "muito alta (> 99,3% de etanol)", "média (regeneração)", "alto"], crioconcentracao: ["horas", "média a alta", "média (refrigeração)", "médio a alto"]
};
const MISTURAS = [
  ["Água + areia", "agua:100,areia:30"], ["Água + sal dissolvido", "agua:100,sal:10"], ["Água + óleo", "agua:100,oleo:50"], ["Ferro + enxofre (pós)", "ferro:20,enxofre:20"],
  ["Água + etanol", "agua:100,etanol:50"], ["Água + argila (turva)", "agua:100,argila:10"], ["Feijão + pedras", "feijao:100,pedras:20"], ["Sal + areia (secos)", "sal:20,areia:30"]
];
const receita = s => s.split(",").map(p => { const [mat, q] = p.split(":"); return { mat, massa: +q }; });

export function montar(el){
  let mix = MISTURAS[0][1], visor = null;
  el.innerHTML = `<h1>⚖️ Comparador de métodos</h1><p class="lead">Escolha uma mistura e dois métodos. O sistema mostra se cada um funciona para ela e compara propriedade, materiais, tempo, eficiência, energia, custo e segurança.</p>
    <div class="cond"><label class="campo">Mistura<select id="cmM">${MISTURAS.map(([n, r]) => `<option value="${r}">${n}</option>`).join("")}</select></label>
    <label class="campo">Método A<select id="cmA"></select></label><label class="campo">Método B<select id="cmB"></select></label></div>
    <div class="duas"><div id="cmV"></div><div id="cmS"></div></div><div class="grade dupla" id="cmT"></div><div id="cmFb"></div>`;
  const ids = Object.keys(FICHAS), opt = sel => ids.map(id => `<option value="${id}" ${id === sel ? "selected" : ""}>${esc(nomeMetodo(id))}</option>`).join("");
  $("#cmA", el).innerHTML = opt("filtracao"); $("#cmB", el).innerHTML = opt("decantacao-sl");
  visor = criarVisor($("#cmV", el), { altura: 220 });
  const card = (id, r) => { const m = METODOS[id], f = FICHAS[id], e = EST[id] || ["—", "—", "—", "—"], serve = r.metodos.find(x => x.id === id || METODOS[x.id]?.pai === id || m.pai === x.id);
    return `<div class="cartao" style="cursor:default"><b>${esc(m.nome)}</b><span class="etiqueta ${serve ? "" : "virtual"}">${serve ? "✅ serve para esta mistura" : "⛔ não indicado para esta mistura"}</span>
      ${serve ? `<span class="dica">${esc(serve.porque || "")}</span>` : `<span class="dica">${esc(f.naoUsar)}</span>`}
      <div class="tabela"><table><tbody><tr><td>Propriedade</td><td>${m.props.map(p => PROPRIEDADES[p]).join(", ")}</td></tr><tr><td>Tempo</td><td>${e[0]}</td></tr><tr><td>Eficiência</td><td>${e[1]}</td></tr><tr><td>Energia</td><td>${e[2]}</td></tr><tr><td>Custo</td><td>${e[3]}</td></tr>
      <tr><td>Materiais</td><td>${f.lab.slice(0, 6).map(x => esc(nomeLab(x))).join(", ")}${f.extra.length ? ", " + f.extra.map(esc).join(", ") : ""}</td></tr><tr><td>Segurança</td><td>${f.virtual ? "só virtual" : esc(f.cuidados[0] || "—")}</td></tr></tbody></table></div>
      <a class="bt mini" href="#/processo/${id}">Abrir o processo</a></div>`; };
  const atualizar = () => { const r = classificar({ itens: receita(mix), T: 25 }); visor.atualizar(r);
    $("#cmS", el).innerHTML = `<p class="lead">${esc(r.nome)}: ${r.nFases} fase(s), ${r.nComp} componente(s).</p><p class="dica">Métodos que o motor indica: ${r.metodos.map(x => esc(nomeMetodo(x.id))).join(", ") || "—"}.</p>`;
    const a = $("#cmA", el).value, b = $("#cmB", el).value; $("#cmT", el).innerHTML = card(a, r) + card(b, r);
    const sa = r.metodos.some(x => x.id === a || METODOS[a].pai === x.id || METODOS[x.id]?.pai === a), sb = r.metodos.some(x => x.id === b || METODOS[b].pai === x.id || METODOS[x.id]?.pai === b);
    aviso($("#cmFb", el), sa && sb ? "ok" : sa || sb ? "info" : "erro", sa && sb ? "Os dois métodos servem: compare tempo, eficiência e custo para escolher. Mais de uma resposta pode estar certa." : sa || sb ? `Só ${esc(nomeMetodo(sa ? a : b))} serve para esta mistura.` : "Nenhum dos dois serve para esta mistura. Veja os métodos indicados acima.");
    registrar("metodos", sa || sb, "pratica", "comparador"); };
  $("#cmM", el).onchange = e => { mix = e.target.value; atualizar(); }; $("#cmA", el).onchange = $("#cmB", el).onchange = atualizar;
  atualizar();
  return { desmontar(){ visor.parar(); } };
}
