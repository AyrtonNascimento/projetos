/* =========================================================
   NUCLEO LAB · cálculos físicos dos simuladores (aproximações didáticas, com as hipóteses na tela)
   ========================================================= */
export const MEV_J = 1.602176634e-13;      // 1 MeV em joules
export const KWH_J = 3.6e6;                // 1 kWh em joules
export const KEV_K = 1.160452e7;           // 1 keV de temperatura ≈ 11,6 milhões de kelvins

/* ---------- radioatividade ---------- */
/* N(t) = N0 · (1/2)^(t/T½) ; A = λN, λ = ln2 / T½ (T½ em segundos → A em Bq) */
export function decaimento(N0, meiaVidaS, tS){
  const lambda = Math.LN2 / meiaVidaS;
  const N = N0 * Math.pow(0.5, tS / meiaVidaS);
  return { N, fracao: N / N0, lambda, atividadeBq: lambda * N, meiasVidas: tS / meiaVidaS };
}
export const ISOTOPOS = [
  { id: "tc99m", nome: "Tecnécio-99m", meiaVidaH: 6.0, emissao: "gama", uso: "cintilografia (diagnóstico por imagem)" },
  { id: "f18", nome: "Flúor-18", meiaVidaH: 1.83, emissao: "pósitron (β⁺) → gama", uso: "PET-CT" },
  { id: "i131", nome: "Iodo-131", meiaVidaH: 8.02 * 24, emissao: "beta e gama", uso: "tratamento da tireoide" },
  { id: "co60", nome: "Cobalto-60", meiaVidaH: 5.27 * 365.25 * 24, emissao: "beta e gama", uso: "radioterapia e irradiação de alimentos" },
  { id: "h3", nome: "Trítio (³H)", meiaVidaH: 12.32 * 365.25 * 24, emissao: "beta de baixa energia", uso: "pesquisa em fusão e traçadores" },
  { id: "c14", nome: "Carbono-14", meiaVidaH: 5730 * 365.25 * 24, emissao: "beta", uso: "datação de materiais orgânicos" }
];
/* Penetração qualitativa de cada radiação em cada barreira. */
export const BLINDAGEM = {
  alfa: { papel: [true, "Bloqueada: o núcleo de ⁴He tem carga +2 e perde energia muito rápido."], aluminio: [true, "Bloqueada."], chumbo: [true, "Bloqueada."] },
  beta: { papel: [false, "Atravessa a folha de papel."], aluminio: [true, "Bloqueada por alguns milímetros de alumínio."], chumbo: [true, "Bloqueada (em chumbo pode gerar raios X de freamento; por isso se prefere plástico ou alumínio antes)."] },
  gama: { papel: [false, "Atravessa sem atenuação relevante."], aluminio: [false, "Atravessa quase toda."], chumbo: [true, "Atenuada exponencialmente: camadas espessas de chumbo ou concreto reduzem muito a intensidade (nunca a zero)."] }
};

/* ---------- fissão ---------- */
export const NU = 2.43;                     // nêutrons médios por fissão do ²³⁵U (nêutrons térmicos)
export const E_FISSAO_MEV = 200;
/* Probabilidade de um nêutron provocar nova fissão (modelo didático):
   com moderador (água) ≈ 0,52; sem moderador ≈ 0,22 (nêutrons rápidos fissionam pouco o ²³⁵U do combustível pouco enriquecido).
   As barras de controle absorvem nêutrons: inserção x (0..1) multiplica por (1 − 0,6x). Enriquecimento ajusta em torno de 3,5%. */
export function fatorK({ moderador = true, insercao = 0, enriquecimento = 3.5 }){
  const base = moderador ? 0.52 : 0.22;
  const enr = Math.min(1.25, Math.max(0.55, 0.62 + 0.11 * enriquecimento));   // 3,5% → ≈ 1,0
  const p = base * enr * (1 - 0.6 * insercao);
  return NU * p;
}
export function regime(k){ return k < 0.995 ? "sub" : k > 1.005 ? "super" : "crit"; }
export function geracoes(k, n0 = 100, g = 12, teto = 1e9){
  const out = []; let n = n0;
  for (let i = 0; i <= g; i++) { out.push(n); n = Math.min(teto, n * k); }
  return out;
}

/* ---------- fusão D–T ---------- */
export const E_FUSAO_MEV = 17.6, E_ALFA_MEV = 3.5, E_NEUTRON_MEV = 14.1;
/* Reatividade <σv> da reação D–T (m³/s), valores de referência aproximados (Bosch & Hale, 1992), interpolados em log-log. */
const SIGMAV = [[1, 5.5e-27], [2, 2.6e-25], [5, 1.3e-23], [10, 1.1e-22], [15, 2.6e-22], [20, 4.2e-22], [30, 6.6e-22], [50, 8.5e-22], [70, 8.7e-22], [100, 8.5e-22], [200, 6.3e-22]];
export function reatividade(TkeV){
  const t = Math.max(SIGMAV[0][0], Math.min(SIGMAV[SIGMAV.length - 1][0], TkeV));
  for (let i = 1; i < SIGMAV.length; i++) {
    const [x1, y1] = SIGMAV[i - 1], [x2, y2] = SIGMAV[i];
    if (t <= x2) { const f = Math.log(t / x1) / Math.log(x2 / x1); return Math.exp(Math.log(y1) + f * Math.log(y2 / y1)); }
  }
  return SIGMAV[SIGMAV.length - 1][1];
}
/* Plasma 50% D / 50% T com densidade total n (m⁻³): taxa de reações R = nD·nT·<σv> = (n/2)²<σv>, por m³ e por segundo.
   Critério de ignição (produto triplo de Lawson para D–T): n·T·τ ≳ 3 × 10²¹ keV·s/m³. */
export const LAWSON = 3e21;
export function fusao({ TkeV, n, tau }){
  const sv = reatividade(TkeV);
  const taxa = (n / 2) * (n / 2) * sv;                       // reações / (m³·s)
  const potencia = taxa * E_FUSAO_MEV * MEV_J;               // W/m³
  const triplo = n * TkeV * tau;
  return { sv, taxa, potencia, triplo, ignicao: triplo >= LAWSON, fracaoLawson: triplo / LAWSON, TK: TkeV * KEV_K };
}
export function energiaReacoes(N, eMeV){ const J = N * eMeV * MEV_J; return { J, kWh: J / KWH_J }; }

/* ---------- usina ---------- */
/* E = P·Δt (kWh), Pt = P/η, E distribuída = E(1 − perdas). Fator de capacidade de 100% no período; mês padrão de 720 h. */
export function usina({ potenciaMW, eficiencia, horas, perdas, consumoCasa, consumoPessoa }){
  const energia = potenciaMW * 1000 * horas;                 // kWh
  const termica = potenciaMW / eficiencia;                   // MWt
  const calorRejeitado = (termica - potenciaMW) * 1000 * horas;
  const perdasKWh = energia * perdas;
  const distribuida = energia - perdasKWh;
  const meses = horas / 720;
  return { energia, termica, calorRejeitado, perdasKWh, distribuida, casas: Math.floor(distribuida / (consumoCasa * meses)), pessoas: Math.floor(distribuida / (consumoPessoa * meses)) };
}
/* Massa de ²³⁵U fissionada para gerar uma energia térmica (J): cada fissão ≈ 200 MeV; 1 mol = 235 g. */
export function massaU235(Jtermica){ const fissoes = Jtermica / (E_FISSAO_MEV * MEV_J); return fissoes / 6.02214076e23 * 235; }
