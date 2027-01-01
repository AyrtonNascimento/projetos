/* RadioLab 3D · banco de questões (V8.0, seção 30): temas, formatos, níveis, categorias de erro e situação de revisão. Sem DOM. */
import { ERROS as ERROS_JOGO } from "../partida.js";

export const TEMAS = [
  { id: "conceitos", t: "Conceitos fundamentais", mundo: 3 },
  { id: "estrutura", t: "Estrutura nuclear", mundo: 1 },
  { id: "emissoes", t: "Emissões radioativas", mundo: 4 },
  { id: "equacoes", t: "Equações nucleares", mundo: 5 },
  { id: "series", t: "Séries radioativas", mundo: 6 },
  { id: "meiavida", t: "Meia-vida", mundo: 7 },
  { id: "aplicacoes", t: "Aplicações", mundo: 9 },
  { id: "graficos", t: "Interpretação de gráficos", mundo: 7 },
  { id: "investigacao", t: "Investigação científica", mundo: 10 },
  { id: "protecao", t: "Proteção radiológica conceitual", mundo: 10 }
];
export const tema = id => TEMAS.find(t => t.id === id);

/* os doze formatos da seção 30 */
export const FORMATOS = {
  multipla: "Múltipla escolha", vf: "Verdadeiro ou falso", associacao: "Associação", ordenacao: "Ordenação", preenchimento: "Preenchimento",
  calculo: "Cálculo", discursiva: "Discursiva", imagem: "Interpretação de imagem", grafico: "Interpretação de gráfico",
  equacao: "Construção de equação", serie: "Montagem de série", tresd: "Atividade em 3D"
};

export const NIVEIS = [{ n: 1, t: "Iniciante" }, { n: 2, t: "Básico" }, { n: 3, t: "Intermediário" }, { n: 4, t: "Avançado" }, { n: 5, t: "Especialista" }];

/* as dez categorias de erro da seção 29 (as nove do jogo e a interpretação de meia-vida) */
export const ERROS = { ...ERROS_JOGO, meiavida: "Interpretação de meia-vida" };

/* situação de revisão de cada questão */
export const REVISAO = {
  aguardando: "Aguardando revisão da equipe",
  automatica: "Números conferidos automaticamente na base do IAEA; texto aguardando revisão da equipe"
};

/* a única habilidade da BNCC citada pelo código; as outras ficam descritas em palavras */
export const BNCC_RADIACOES = "BNCC EM13CNT103: usar o conhecimento sobre as radiações e suas origens para avaliar potencialidades e riscos das suas aplicações";
