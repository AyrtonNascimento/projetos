import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

const contato = import.meta.env.VITE_CONTATO_EMAIL as string | undefined

export default function Inicio() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-marinho text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-azul/40 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-turquesa/20 blur-3xl" />
        <div className="container-app relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-turquesa">
              ENEM · Vestibulares · Ciências da Natureza
            </p>
            <h1 className="text-4xl font-extrabold sm:text-5xl lg:text-6xl">
              Seu conhecimento abre caminhos.{' '}
              <span className="text-destaque">Sua aprovação começa aqui!</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/85">
              Estude com questões organizadas por série, conteúdo, competência e habilidade do ENEM,
              com resoluções detalhadas, simulados e acompanhamento do seu progresso. Começando por Química.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/cadastro" className="btn btn-destaque text-lg">Criar conta gratuita</Link>
              <a href="#como-funciona" className="btn border-2 border-white/40 text-white hover:bg-white/10">Como funciona</a>
            </div>
          </div>
          <ExemploQuestao />
        </div>
      </section>

      <Secao id="proposta" titulo="Nossa proposta" sub="Mais que um banco de questões: um ecossistema que conecta estudantes, professores e escolas.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Cartao titulo="Aprendizagem personalizada">Recomendações com base no que você já domina e no que precisa reforçar.</Cartao>
          <Cartao titulo="Avaliação de verdade">Questões ligadas à matriz oficial de competências e habilidades do ENEM.</Cartao>
          <Cartao titulo="Inteligência artificial">Tutor que ajuda a pensar, com dicas progressivas, sem só entregar a resposta.</Cartao>
          <Cartao titulo="Inclusão">Acessibilidade em todas as telas, do cadastro ao simulado.</Cartao>
        </div>
      </Secao>

      <Secao id="como-funciona" titulo="Como funciona" fundo>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ['Crie sua conta', 'Cadastro rápido, como estudante ou professor.'],
            ['Estude do seu jeito', 'Filtre por série, conteúdo, competência, habilidade ou dificuldade.'],
            ['Acompanhe sua evolução', 'Veja acertos, pontos fortes e o que revisar a seguir.'],
          ].map(([t, d], i) => (
            <li key={t} className="cartao flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaria font-titulo text-lg font-bold text-primaria-texto" aria-hidden="true">{i + 1}</span>
              <div><h3 className="text-lg font-bold">{t}</h3><p className="mt-1 text-texto-suave">{d}</p></div>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao id="estudantes" titulo="Para estudantes">
        <Lista itens={[
          'Banco de questões de Química do 1º ao 3º ano',
          'Resolução comentada em cinco etapas, com análise de todas as alternativas',
          'Listas em PDF para imprimir',
          'Simulados com cronômetro, no formato do ENEM',
          'Painel de desempenho por conteúdo, competência e habilidade',
          'Metas, conquistas e trilhas de aprendizagem',
        ]} />
      </Secao>

      <Secao id="professores" titulo="Para professores" fundo>
        <Lista itens={[
          'Turmas e convites para estudantes',
          'Questões autorais privadas, por turma ou públicas',
          'Gerador de questões por IA, sempre revisado por você antes de usar',
          'Listas, avaliações e simulados',
          'Relatórios individuais e da turma, exportáveis em PDF e planilha',
        ]} />
      </Secao>

      <Secao id="simulados" titulo="Simulados" sub="Prove o ritmo do 2º dia do ENEM antes da prova.">
        <div className="grid gap-4 md:grid-cols-3">
          <Cartao titulo="Personalizado">Você escolhe conteúdos, habilidades, número de questões e tempo.</Cartao>
          <Cartao titulo="Ciências da Natureza">45 questões de Química, Física e Biologia.</Cartao>
          <Cartao titulo="2º dia completo">90 questões, cronômetro, revisão e envio automático ao fim do tempo.</Cartao>
        </div>
        <p className="mt-5 text-sm text-texto-suave">
          As estimativas de proficiência da APROVAÊ são diagnósticas e experimentais: não são notas oficiais do INEP.
        </p>
      </Secao>

      <Secao id="acessibilidade" titulo="Acessibilidade" fundo sub="Construída seguindo a WCAG 2.2 (nível AA), o eMAG e a Lei Brasileira de Inclusão.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Cartao titulo="Visual">Ampliação de texto, alto contraste, modo escuro e compatibilidade com leitores de tela.</Cartao>
          <Cartao titulo="Motora">Navegação completa pelo teclado e botões grandes, sem depender de arrastar e soltar.</Cartao>
          <Cartao titulo="Cognitiva">Linguagem simples, instruções por etapas e opção de reduzir animações.</Cartao>
          <Cartao titulo="Auditiva">Alertas visuais e, nos vídeos, legendas e transcrições.</Cartao>
        </div>
        <p className="mt-5 text-texto-suave">Experimente agora: o botão redondo no canto inferior esquerdo abre as opções de acessibilidade.</p>
      </Secao>

      <Secao id="planos" titulo="Planos e assinaturas" sub="Comece grátis. Os valores dos planos pagos serão divulgados no lançamento.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Plano nome="Gratuito" itens={['Cadastro', 'Questões selecionadas', 'Resoluções das questões liberadas']} />
          <Plano nome="Premium Estudante" destaque itens={['Banco completo', 'PDFs e simulados', 'Relatórios', 'Tutor de IA']} />
          <Plano nome="Professor" itens={['Turmas e avaliações', 'Questões com IA', 'Listas e relatórios']} />
          <Plano nome="Institucional" itens={['Gestão de professores e turmas', 'Relatórios consolidados', 'Condições próprias']} />
        </div>
      </Secao>

      <Secao id="faq" titulo="Perguntas frequentes" fundo>
        <div className="flex flex-col gap-3">
          {[
            ['A APROVAÊ é gratuita?', 'Existe um plano gratuito com acesso a parte das questões. Os planos pagos liberam o banco completo, simulados e relatórios.'],
            ['Quais disciplinas estão disponíveis?', 'Começamos por Química. Física, Biologia, Matemática, Linguagens e Ciências Humanas serão incluídas em seguida.'],
            ['A nota do simulado é a nota do ENEM?', 'Não. As estimativas da APROVAÊ ajudam você a se planejar, mas não reproduzem a nota oficial calculada pelo INEP.'],
            ['Menores de idade podem se cadastrar?', 'Sim. Para menores de 12 anos, pedimos os dados e o consentimento de um responsável, como prevê a LGPD.'],
            ['Como meus dados são usados?', 'Apenas para o funcionamento da plataforma e para personalizar seus estudos. Veja a Política de Privacidade.'],
          ].map(([p, r]) => (
            <details key={p} className="cartao group">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                <span className="flex items-center justify-between gap-4">{p}<span aria-hidden="true" className="text-xl text-primaria group-open:rotate-45">+</span></span>
              </summary>
              <p className="mt-3 text-texto-suave">{r}</p>
            </details>
          ))}
        </div>
      </Secao>

      <Secao id="contato" titulo="Contato">
        <div className="cartao flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-lg">
            {contato
              ? <>Escolas, professores e parceiros: fale com a gente em <a className="font-semibold text-primaria underline" href={`mailto:${contato}`}>{contato}</a>.</>
              : <>Escolas, professores e parceiros: crie sua conta e fale com a equipe pelo painel.</>}
          </p>
          <Link to="/cadastro" className="btn btn-primario shrink-0">Criar conta</Link>
        </div>
      </Secao>
    </>
  )
}

function Secao({ id, titulo, sub, fundo, children }: { id: string; titulo: string; sub?: string; fundo?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className={`scroll-mt-20 py-14 sm:py-20 ${fundo ? 'bg-superficie-2/60' : ''}`}>
      <div className="container-app">
        <h2 id={`${id}-t`} className="text-3xl font-extrabold sm:text-4xl">{titulo}</h2>
        {sub && <p className="mt-3 max-w-2xl text-lg text-texto-suave">{sub}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  )
}

function Cartao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="cartao">
      <span aria-hidden="true" className="mb-3 block h-1.5 w-10 rounded-full bg-turquesa" />
      <h3 className="text-lg font-bold">{titulo}</h3>
      <p className="mt-2 text-texto-suave">{children}</p>
    </div>
  )
}

function Lista({ itens }: { itens: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {itens.map((i) => (
        <li key={i} className="flex gap-3 rounded-xl bg-superficie p-4 ring-1 ring-borda">
          <svg width="22" height="22" viewBox="0 0 24 24" className="mt-0.5 shrink-0 text-primaria" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  )
}

function Plano({ nome, itens, destaque }: { nome: string; itens: string[]; destaque?: boolean }) {
  return (
    <div className={`cartao flex flex-col ${destaque ? 'ring-2 ring-destaque' : ''}`}>
      {destaque && <span className="mb-2 self-start rounded-full bg-destaque px-2.5 py-0.5 text-xs font-bold text-marinho">Mais completo</span>}
      <h3 className="text-xl font-bold">{nome}</h3>
      <ul className="mt-4 flex flex-1 flex-col gap-2 text-texto-suave">
        {itens.map((i) => <li key={i}>• {i}</li>)}
      </ul>
    </div>
  )
}

/** Questão autoral ilustrativa (rotulada como exemplo). */
function ExemploQuestao() {
  const alts = ['1', '3', '7', '11', '14']
  return (
    <figure className="rounded-2xl bg-superficie p-5 text-texto shadow-2xl ring-1 ring-white/20 sm:p-6">
      <figcaption className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded-full bg-superficie-2 px-2.5 py-1">Exemplo de questão</span>
        <span className="rounded-full bg-turquesa/25 px-2.5 py-1">Química · 2º ano</span>
        <span className="rounded-full bg-destaque/30 px-2.5 py-1">pH e pOH</span>
      </figcaption>
      <p className="font-medium">
        Uma solução aquosa, a 25 °C, apresenta concentração de íons H<sup>+</sup> igual a 1 × 10<sup>−3</sup> mol/L. Qual é o pH dessa solução?
      </p>
      <ul className="mt-4 flex flex-col gap-2">
        {alts.map((a, i) => (
          <li key={a} className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 ${a === '3' ? 'border-sucesso bg-sucesso/10' : 'border-borda'}`}>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-superficie-2 text-sm font-bold">{'ABCDE'[i]}</span>
            <span>{a}</span>
            {a === '3' && <span className="ml-auto text-sm font-semibold text-sucesso">Correta</span>}
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-xl bg-superficie-2 p-3 text-sm">
        <strong>Resolução:</strong> pH = −log[H<sup>+</sup>] = −log(10<sup>−3</sup>) = 3. Solução ácida, pois pH &lt; 7.
      </p>
    </figure>
  )
}
