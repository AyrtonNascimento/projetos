export const UFS: { sigla: string; nome: string; ibge: number }[] = [
  { sigla: 'AC', nome: 'Acre', ibge: 12 }, { sigla: 'AL', nome: 'Alagoas', ibge: 27 },
  { sigla: 'AP', nome: 'Amapá', ibge: 16 }, { sigla: 'AM', nome: 'Amazonas', ibge: 13 },
  { sigla: 'BA', nome: 'Bahia', ibge: 29 }, { sigla: 'CE', nome: 'Ceará', ibge: 23 },
  { sigla: 'DF', nome: 'Distrito Federal', ibge: 53 }, { sigla: 'ES', nome: 'Espírito Santo', ibge: 32 },
  { sigla: 'GO', nome: 'Goiás', ibge: 52 }, { sigla: 'MA', nome: 'Maranhão', ibge: 21 },
  { sigla: 'MT', nome: 'Mato Grosso', ibge: 51 }, { sigla: 'MS', nome: 'Mato Grosso do Sul', ibge: 50 },
  { sigla: 'MG', nome: 'Minas Gerais', ibge: 31 }, { sigla: 'PA', nome: 'Pará', ibge: 15 },
  { sigla: 'PB', nome: 'Paraíba', ibge: 25 }, { sigla: 'PR', nome: 'Paraná', ibge: 41 },
  { sigla: 'PE', nome: 'Pernambuco', ibge: 26 }, { sigla: 'PI', nome: 'Piauí', ibge: 22 },
  { sigla: 'RJ', nome: 'Rio de Janeiro', ibge: 33 }, { sigla: 'RN', nome: 'Rio Grande do Norte', ibge: 24 },
  { sigla: 'RS', nome: 'Rio Grande do Sul', ibge: 43 }, { sigla: 'RO', nome: 'Rondônia', ibge: 11 },
  { sigla: 'RR', nome: 'Roraima', ibge: 14 }, { sigla: 'SC', nome: 'Santa Catarina', ibge: 42 },
  { sigla: 'SP', nome: 'São Paulo', ibge: 35 }, { sigla: 'SE', nome: 'Sergipe', ibge: 28 },
  { sigla: 'TO', nome: 'Tocantins', ibge: 17 },
]

export interface Municipio { id: number; nome: string }

const cache = new Map<string, Municipio[]>()

/** Municípios da UF pela API pública do IBGE (sem envio de dados pessoais). */
export async function buscarMunicipios(uf: string): Promise<Municipio[]> {
  if (cache.has(uf)) return cache.get(uf)!
  const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`)
  if (!r.ok) throw new Error('IBGE indisponível')
  const dados: { id: number; nome: string }[] = await r.json()
  const lista = dados.map((m) => ({ id: m.id, nome: m.nome }))
  cache.set(uf, lista)
  return lista
}
