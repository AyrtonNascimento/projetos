// src/components/glossary/NuclearGlossaryModule.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  BookA,
  Hand,
  Languages,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

export interface GlossaryEntry {
  id: string;
  term: string;
  category: 'Estrutura & Isótopos' | 'Radioatividade & Dose' | 'Reações & Usinas';
  simpleSummary: string;
  technicalDefinition: string;
  everydayExample: string;
  librasNote: string;
}

export const NUCLEAR_GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    id: 'meia-vida',
    term: 'Meia-vida (T½)',
    category: 'Radioatividade & Dose',
    simpleSummary:
      'É o tempo necessário para que metade dos núcleos radioativos de uma amostra decaia.',
    technicalDefinition:
      'Intervalo de tempo característico de um radionuclídeo no qual a quantidade de núcleos instáveis N(t) e a atividade A(t) reduzem-se à metade, dado por T½ = ln(2) / λ.',
    everydayExample:
      'Se uma amostra tem 800 g e meia-vida de 4 dias, restam 400 g em 4 dias e 200 g em 8 dias.',
    librasNote:
      'Sinalização em Libras: conceito associado a METADE + TEMPO + DECAIMENTO/TRANSFORMAR. Janela de apoio pronta para vídeo ou intérprete em Libras.',
  },
  {
    id: 'becquerel',
    term: 'Becquerel (Bq)',
    category: 'Radioatividade & Dose',
    simpleSummary:
      'Mede quantos decaimentos radioativos acontecem por segundo na fonte.',
    technicalDefinition:
      'Unidade derivada do Sistema Internacional (SI) para atividade radioativa: 1 Bq = 1 desintegração nuclear por segundo (s⁻¹).',
    everydayExample:
      'Uma fonte de 500 Bq apresenta, em média, 500 decaimentos por segundo.',
    librasNote:
      'Sinalização em Libras: unidade de MEDIDA + ATIVIDADE + SEGUNDO (1 decaimento por segundo).',
  },
  {
    id: 'gray',
    term: 'Gray (Gy)',
    category: 'Radioatividade & Dose',
    simpleSummary:
      'Mede quanta energia de radiação ionizante foi absorvida por cada quilograma de material ou tecido.',
    technicalDefinition:
      'Unidade do SI para dose absorvida de radiação ionizante: 1 Gy = 1 joule de energia depositada por quilograma de matéria (J/kg).',
    everydayExample:
      'Diferencia-se do becquerel: Bq indica a taxa da fonte; Gy indica a energia absorvida por massa.',
    librasNote:
      'Sinalização em Libras: DOSE + ENERGIA + ABSORVER por QUILOGRAMA.',
  },
  {
    id: 'fusao-dt',
    term: 'Fusão Nuclear (Deutério–Trítio)',
    category: 'Reações & Usinas',
    simpleSummary:
      'União de dois núcleos leves (²H e ³H) a altíssima temperatura, formando hélio-4, um nêutron e 17,6 MeV.',
    technicalDefinition:
      'Reação nuclear leve ²H + ³H → ⁴He + n + 17,6 MeV, em que a energia cinética se reparte (~3,5 MeV no ⁴He e ~14,1 MeV no nêutron) e pode ser convertida em calor.',
    everydayExample:
      'A energia cinética das partículas aquecendo o meio pode alimentar ciclos térmicos de geração elétrica.',
    librasNote:
      'Sinalização em Libras: UNIR/JUNTAR + NÚCLEO + ENERGIA TÉRMICA.',
  },
  {
    id: 'fissao-u235',
    term: 'Fissão Nuclear (²³⁵U)',
    category: 'Reações & Usinas',
    simpleSummary:
      'Divisão de um núcleo pesado de urânio-235 após absorver um nêutron, liberando núcleos menores, nêutrons e cerca de 200 MeV.',
    technicalDefinition:
      'Processo em que a captura de um nêutron pelo ²³⁵U leva à instabilidade nuclear e à cisão em fragmentos menores com emissão de nêutrons e energia média aproximada de 200 MeV.',
    everydayExample:
      'Em reatores nucleares, o controle da reação em cadeia sustenta a produção contínua de calor.',
    librasNote:
      'Sinalização em Libras: DIVIDIR/QUEBRAR + NÚCLEO PESADO + NÊUTRON.',
  },
  {
    id: 'isotopos-hidrogenio',
    term: 'Isótopos do Hidrogênio (Prótio, Deutério e Trítio)',
    category: 'Estrutura & Isótopos',
    simpleSummary:
      'Três formas do hidrogênio (mesmo número de prótons, Z = 1), mas com 0, 1 ou 2 nêutrons no núcleo.',
    technicalDefinition:
      'Prótio (¹H, 1 próton e 0 nêutron), deutério (²H, 1 próton e 1 nêutron) e trítio (³H, 1 próton e 2 nêutrons, instável com emissão beta).',
    everydayExample:
      'Deutério e trítio são combustíveis estudados em reações de fusão termonuclear.',
    librasNote:
      'Sinalização em Libras: HIDROGÊNIO + TIPOS/ISÓTOPOS + NÊUTRONS.',
  },
  {
    id: 'gerador-vapor',
    term: 'Gerador de Vapor',
    category: 'Reações & Usinas',
    simpleSummary:
      'Equipamento que transfere calor da água aquecida do reator para produzir vapor e girar a turbina.',
    technicalDefinition:
      'Trocador de calor em usinas nucleares tipo PWR que transfere energia térmica do circuito primário para o circuito secundário sem misturar os fluidos.',
    everydayExample:
      'O vapor sob pressão movimenta as pás da turbina acoplada ao gerador elétrico.',
    librasNote:
      'Sinalização em Libras: CALOR + ÁGUA + VAPOR + TURBINA.',
  },
];

export const NuclearGlossaryModule: React.FC = () => {
  const { prefs, setPrefKey, announce } = useAccessibility();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedEntryId, setSelectedEntryId] = useState<string>(NUCLEAR_GLOSSARY_ENTRIES[0].id);
  const [localSimpleLang, setLocalSimpleLang] = useState<boolean>(prefs.neuro.simpleLanguage);
  const [librasOpen, setLibrasOpen] = useState<boolean>(prefs.auditory.librasWidget);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const useSimpleLanguage = prefs.neuro.simpleLanguage || localSimpleLang;

  const ttsSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return NUCLEAR_GLOSSARY_ENTRIES.filter((entry) => {
      const matchesCategory = selectedCategory === 'all' || entry.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.simpleSummary.toLowerCase().includes(q) ||
        entry.technicalDefinition.toLowerCase().includes(q) ||
        entry.everydayExample.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const activeEntry = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedEntryId) ??
      filteredEntries[0] ??
      NUCLEAR_GLOSSARY_ENTRIES[0]
    );
  }, [filteredEntries, selectedEntryId]);

  useEffect(() => {
    setLibrasOpen(prefs.auditory.librasWidget);
  }, [prefs.auditory.librasWidget]);

  useEffect(() => {
    return () => {
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  const handleStopSpeech = () => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    announce('Leitura em voz alta interrompida.');
  };

  const handleSpeakEntry = (entry: GlossaryEntry) => {
    if (!ttsSupported) {
      const msg =
        'Leitura em voz alta (TTS) não disponível neste navegador. Utilize seu leitor de tela ou leia o texto em linguagem simples.';
      setTtsNotice(msg);
      announce(msg);
      return;
    }

    setTtsNotice(null);
    window.speechSynthesis.cancel();

    const bodyText = useSimpleLanguage ? entry.simpleSummary : entry.technicalDefinition;
    const utterance = new SpeechSynthesisUtterance(
      `${entry.term}. ${bodyText} Exemplo: ${entry.everydayExample}`
    );
    utterance.lang = 'pt-BR';
    utterance.rate = prefs.neuro.simpleLanguage ? 0.92 : 1.0;

    utterance.onstart = () => {
      setIsSpeaking(true);
      announce(`Lendo verbete ${entry.term}.`);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setTtsNotice('Não foi possível concluir a leitura em voz alta neste dispositivo.');
    };

    window.speechSynthesis.speak(utterance);
  };

  const handleToggleSimple = () => {
    const next = !useSimpleLanguage;
    setLocalSimpleLang(next);
    setPrefKey('neuro', 'simpleLanguage', next);
    announce(next ? 'Resumo em linguagem simples ativado.' : 'Explicação técnica ativada.');
  };

  const handleToggleLibras = () => {
    const next = !librasOpen;
    setLibrasOpen(next);
    setPrefKey('auditory', 'librasWidget', next);
    announce(next ? 'Janela de apoio em Libras aberta.' : 'Janela de apoio em Libras fechada.');
  };

  return (
    <section
      aria-labelledby="glossary-heading"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
    >
      {/* Cabeçalho e Controles de Acessibilidade */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/20 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            <BookA className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Glossário Científico • TTS • Libras • Linguagem Simples
          </span>
          <h1 id="glossary-heading" className="mt-2 text-2xl font-bold text-white">
            Glossário Nuclear Acessível — NUCLEO LAB
          </h1>
          <p className="mt-1 text-sm text-slate-200">
            Consulte termos de física e química nuclear com resumo em linguagem simples, leitura em voz alta e apoio em Libras.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={useSimpleLanguage}
            onClick={handleToggleSimple}
            className={`nl-btn-min inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border ${
              useSimpleLanguage
                ? 'bg-orange-500 text-slate-950 border-orange-300'
                : 'bg-[#132d54] text-cyan-200 border-cyan-400/40 hover:border-orange-400'
            }`}
          >
            <Languages className="h-4 w-4" aria-hidden="true" />
            {useSimpleLanguage ? 'Linguagem Simples: ON' : 'Linguagem Simples'}
          </button>

          <button
            type="button"
            aria-expanded={librasOpen}
            onClick={handleToggleLibras}
            className={`nl-btn-min inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border ${
              librasOpen
                ? 'bg-blue-600 text-white border-cyan-300'
                : 'bg-[#132d54] text-cyan-200 border-cyan-400/40 hover:border-orange-400'
            }`}
          >
            <Hand className="h-4 w-4 text-orange-300" aria-hidden="true" />
            {librasOpen ? 'Fechar Apoio Libras' : 'Apoio em Libras'}
          </button>
        </div>
      </header>

      {/* Busca e Filtro por Categoria */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <label htmlFor="glossary-search" className="block text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1.5">
            Buscar termo ou conceito
          </label>
          <div className="relative">
            <Search className="h-4 w-4 text-cyan-300 absolute left-3.5 top-3.5" aria-hidden="true" />
            <input
              id="glossary-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ex.: meia-vida, becquerel, gray, fusão, fissão..."
              className="w-full rounded-xl bg-[#071326] border border-cyan-400/30 pl-10 pr-4 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="glossary-category" className="block text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1.5">
            Categoria temática
          </label>
          <select
            id="glossary-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2.5 text-sm text-white"
          >
            <option value="all">Todas as categorias</option>
            <option value="Estrutura & Isótopos">Estrutura &amp; Isótopos</option>
            <option value="Radioatividade & Dose">Radioatividade &amp; Dose</option>
            <option value="Reações & Usinas">Reações &amp; Usinas</option>
          </select>
        </div>
      </div>

      {ttsNotice && (
        <div role="note" className="rounded-xl border border-amber-400/40 bg-amber-950/40 p-3.5 text-xs text-amber-100">
          {ttsNotice}
        </div>
      )}

      {/* Lista de Termos + Detalhe Ativo + Janela Opcional de Libras */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <nav
          aria-label="Lista de termos do glossário"
          className="lg:col-span-4 space-y-2 max-h-[420px] overflow-y-auto pr-1"
        >
          {filteredEntries.length === 0 ? (
            <p className="rounded-xl border border-cyan-400/20 bg-[#071326] p-4 text-sm text-slate-300">
              Nenhum termo encontrado para &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            filteredEntries.map((entry) => {
              const isSelected = entry.id === activeEntry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => {
                    if (isSpeaking) handleStopSpeech();
                    setSelectedEntryId(entry.id);
                    announce(`Termo selecionado: ${entry.term}.`);
                  }}
                  className={`nl-btn-min w-full rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-600 border-cyan-300 text-white'
                      : 'bg-[#071326] border-cyan-400/20 text-slate-200 hover:border-cyan-300'
                  }`}
                >
                  <span className="block text-sm font-bold">{entry.term}</span>
                  <span className="block text-xs text-cyan-200/90 mt-0.5">{entry.category}</span>
                </button>
              );
            })
          )}
        </nav>

        <article
          aria-live="polite"
          className={`${librasOpen ? 'lg:col-span-5' : 'lg:col-span-8'} rounded-2xl border border-cyan-400/25 bg-[#071326] p-6 space-y-4`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cyan-400/15 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-orange-300">
                {activeEntry.category}
              </span>
              <h2 className="mt-1 text-xl font-bold text-white">{activeEntry.term}</h2>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSpeakEntry(activeEntry)}
                className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Ouvir (TTS)
              </button>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={handleStopSpeech}
                  className="nl-btn-min inline-flex items-center gap-1 rounded-xl border border-rose-400/50 bg-rose-950/60 px-3 py-2 text-xs font-bold text-rose-100"
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Parar
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Resumo em Linguagem Simples
            </h3>
            <p className="text-sm sm:text-base text-white leading-relaxed">
              {activeEntry.simpleSummary}
            </p>
          </div>

          {!useSimpleLanguage && (
            <div className="rounded-xl border border-cyan-400/15 bg-[#0d203d]/70 p-4 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-300">
                Definição Técnica
              </h3>
              <p className="text-sm text-slate-100 leading-relaxed">
                {activeEntry.technicalDefinition}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-emerald-400/25 bg-[#0d203d]/70 p-4 space-y-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Exemplo Prático
            </h3>
            <p className="text-sm text-slate-100">{activeEntry.everydayExample}</p>
          </div>
        </article>

        {/* Janela de Apoio em Libras */}
        {librasOpen && (
          <aside
            aria-label="Janela de apoio em Libras"
            className="lg:col-span-3 rounded-2xl border-2 border-cyan-300/50 bg-[#132d54] p-5 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-cyan-300/25 pb-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-200">
                  <Hand className="h-4 w-4 text-orange-300" aria-hidden="true" />
                  Apoio em Libras
                </span>
                <button
                  type="button"
                  onClick={handleToggleLibras}
                  aria-label="Fechar janela de apoio em Libras"
                  className="nl-btn-min inline-flex items-center justify-center rounded-lg border border-slate-400/40 bg-[#071326] p-1.5 text-slate-200 hover:border-orange-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-xl border border-cyan-300/30 bg-[#071326] p-4 text-center space-y-2">
                <Hand className="h-10 w-10 text-orange-400 mx-auto" aria-hidden="true" />
                <p className="text-xs font-bold text-cyan-300">{activeEntry.term}</p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {activeEntry.librasNote}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-cyan-100/80">
              Área reservada para integração com widget/vídeo em Libras ou intérprete institucional.
            </p>
          </aside>
        )}
      </div>
    </section>
  );
};