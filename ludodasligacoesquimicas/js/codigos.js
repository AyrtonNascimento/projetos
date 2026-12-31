/* Ludo das Ligações Químicas · os marcadores de RA dos cartões impressos.
   NUNCA mude a ordem nem troque um código: há cartões impressos. Código ou molécula nova entra no fim.
   São 60 quadros de 6 × 6 (36 bits), próprios do Ludo. Cada um difere em 11 pontos ou mais dos outros, em qualquer giro,
   e em 10 ou mais dos 250 do dicionário comum (ARUCO_MIP_36h12), dos cem do OxiNomes e dos cem dos dois Azo.
   O leitor aceita no máximo 4 pontos errados: um cartão nunca passa por outro. Quem confere é scripts/testes.mjs. */
export const NOME = "LUDO", BITS = 36, CODIGOS = [
  "0xcb30fe7b5", "0x4469f4302", "0x8e5277c98", "0xa82f9fdc7", "0xf152bd978", "0x62c89f443", "0xda905d0bd", "0x4374e07dc",
  "0xc05ea814c", "0xc16cce5c8", "0x4a8ade58e", "0xe9cbe2a9a", "0xb22271198", "0x99d44eaee", "0xd9e9a7644", "0x368f666ea",
  "0xf443af641", "0xddcd581ef", "0x5e3a928be", "0x27ff20a87", "0x1ff81890f", "0x8b3a4b331", "0x5d419705f", "0xbfa3de689",
  "0x50ffc8e53", "0xbe8ad2b08", "0x98229c9e0", "0x47435e5a3", "0x7dccc838", "0x8dfa7fda", "0xaecebfa3d", "0xb6b992269",
  "0x7b7221c48", "0x7d7ce2d1d", "0x13d82550b", "0xb75748836", "0xb533a2de7", "0x36548820c", "0xea570635a", "0xf88c98c49",
  "0x266c07e7a", "0xfac17bfb4", "0xb4ac22497", "0x749329ad2", "0x3fca49df8", "0xeeacdf0aa", "0xac2276daf", "0x4a9dae10",
  "0x23a26cad7", "0x8a7a1cf54", "0x5bb578a07", "0x33b21f13c", "0x6d46098db", "0x23452db8c", "0xf20a871ff", "0x96200cfab",
  "0xb921e14ea", "0xd662f5cee", "0x16862bb25", "0x541bce0e2"
];
/* a molécula de cada marcador (o número do marcador é a posição na lista) */
export const ORDEM = ["h2", "n2", "o2", "f2", "cl2", "o3", "h2o", "nh3", "co2", "ch4", "hcl", "bf3", "pcl5", "sf6", "pf5", "sf4", "xef4", "clf3", "so2", "so3", "c2h4", "becl2", "c2h2", "ch2o", "no2", "nf3", "if5", "asf5", "ccl4", "chcl3", "ch3cl", "cis-c2h2cl2", "trans-c2h2cl2", "xef2", "n2o", "cocl2", "if3", "if7", "nh4", "no2-", "no3-", "i3-", "co3-2", "so3-2", "clo2-", "if4+", "nacl"];
export const marcadorDe = id => ORDEM.indexOf(id);
