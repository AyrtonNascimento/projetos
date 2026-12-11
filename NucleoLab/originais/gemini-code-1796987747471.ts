// src/pages/StudentAssessmentsPage.tsx
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  Clock,
  FileQuestion,
  Filter,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  studentAssessmentService,
  PublishedAssessmentSummary,
  LoadedAssessmentBundle,
} from '../services/studentAssessmentService';
import { AssessmentRunner } from '../components/assessments/AssessmentRunner';
import { StudentClassesAndInviteSection } from '../components/classes/StudentClassesAndInviteSection';
import { useAccessibility } from '../context/AccessibilityContext';

interface StudentAssessmentsPageProps {
  studentId?: string | null;
  onProfileRefresh?: () => Promise<void> | void;
}

export const StudentAssessmentsPage: React.FC<StudentAssessmentsPageProps> = ({
  studentId,
  onProfileRefresh,
}) => {
  const { announce } = useAccessibility();

  const [assessments, setAssessments] = useState<PublishedAssessmentSummary[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [practiceMode, setPracticeMode] = useState<boolean>(true);

  const [activeBundle, setActiveBundle] = useState<LoadedAssessmentBundle | null>(null);
  const [loadingAssessmentId, setLoadingAssessmentId] = useState<string | null>(null);
  const [runnerError, setRunnerError] = useState<string | null>(null);

  const loadAssessmentsList = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const list = await studentAssessmentService.listPublishedAssessments(studentId);
      setAssessments(list);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao consultar avaliações no Supabase.';
      setListError(msg);
      announce(msg);
    } finally {
      setLoadingList(false);
    }
  }, [studentId, announce]);

  useEffect(() => {
    loadAssessmentsList();
  }, [loadAssessmentsList]);

  const selectedClassName = useMemo(() => {
    if (!selectedClassId) return null;
    const match = assessments.find((a) => a.classId === selectedClassId);
    return match?.className ?? 'Turma Selecionada';
  }, [assessments, selectedClassId]);

  const filteredAssessments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assessments.filter((item) => {
      if (selectedClassId && item.classId !== selectedClassId) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q) ||
        (item.className ?? '').toLowerCase().includes(q)
      );
    });
  }, [assessments, searchTerm, selectedClassId]);

  const handleOpenAssessment = async (assessmentId: string) => {
    setLoadingAssessmentId(assessmentId);
    setRunnerError(null);
    try {
      const bundle = await studentAssessmentService.loadAssessmentForRunner(assessmentId);
      if (bundle.questions.length === 0) {
        const emptyMsg =
          'Esta avaliação ainda não possui questões vinculadas. Escolha outra atividade ou avise seu professor.';
        setRunnerError(emptyMsg);
        announce(emptyMsg);
        return;
      }
      setActiveBundle(bundle);
      announce(
        `Avaliação "${bundle.assessment.title}" carregada com ${bundle.questions.length} questões.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao abrir a avaliação selecionada.';
      setRunnerError(msg);
      announce(msg);
    } finally {
      setLoadingAssessmentId(null);
    }
  };

  const handleBackToList = () => {
    setActiveBundle(null);
    setRunnerError(null);
    announce('Retornando para a lista de avaliações publicadas.');
  };

  const handleAssessmentCompleted = async (summary: {
    score: number;
    maxScore: number;
    xpEarned: number;
  }) => {
    if (!activeBundle) return;
    try {
      await studentAssessmentService.recordAssessmentCompletionXp({
        studentId,
        assessmentId: activeBundle.assessment.id,
        assessmentTitle: activeBundle.assessment.title,
        xpEarned: summary.xpEarned,
      });
      if (studentId && onProfileRefresh) {
        await onProfileRefresh();
      }
    } catch {
      // O AssessmentRunner já registrou a pontuação da tentativa
    }
  };

  if (activeBundle) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBackToList}
            className="nl-btn-min inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-[#0d203d] px-4 py-2 text-xs sm:text-sm font-bold text-cyan-200 hover:border-orange-400"
          >
            <ArrowLeft className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Voltar às Avaliações
          </button>

          {activeBundle.assessment.className && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-[#0d203d] px-3.5 py-2 text-xs font-semibold text-cyan-200">
              <Users className="h-4 w-4 text-orange-400" aria-hidden="true" />
              Turma: {activeBundle.assessment.className}
            </span>
          )}
        </div>

        {activeBundle.assessment.description && (
          <div className="rounded-2xl border border-cyan-400/20 bg-[#0d203d]/80 px-5 py-3.5 text-sm text-slate-200">
            {activeBundle.assessment.description}
          </div>
        )}

        <AssessmentRunner
          assessmentId={activeBundle.assessment.id}
          assessmentTitle={activeBundle.assessment.title}
          studentId={studentId ?? 'visitante'}
          questions={activeBundle.questions}
          timeLimitMinutes={activeBundle.assessment.timeLimitMinutes}
          practiceMode={practiceMode}
          onCompleted={handleAssessmentCompleted}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="student-assessments-heading"
        className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
      >
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/20 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
              <ClipboardCheck className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
              Avaliações Publicadas • NUCLEO LAB
            </span>
            <h1 id="student-assessments-heading" className="mt-2 text-2xl font-bold text-white">
              Avaliações e Atividades da Turma
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Selecione uma avaliação publicada no Supabase para resolver com feedback pedagógico e registro automático.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={practiceMode}
              onClick={() => setPracticeMode((prev) => !prev)}
              className={`nl-btn-min rounded-xl border px-3.5 py-2 text-xs font-bold ${
                practiceMode
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                  : 'bg-[#132d54] text-cyan-200 border-cyan-400/35'
              }`}
            >
              {practiceMode ? 'Feedback Imediato: ATIVO' : 'Feedback ao Finalizar'}
            </button>

            <button
              type="button"
              onClick={loadAssessmentsList}
              disabled={loadingList}
              className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingList ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Atualizar
            </button>
          </div>
        </header>

        {/* Busca e Filtro Ativo por Turma */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <label htmlFor="assessment-search-input" className="sr-only">
              Buscar avaliação por título, turma ou descrição
            </label>
            <Search className="h-4 w-4 text-cyan-300 absolute left-3.5 top-3" aria-hidden="true" />
            <input
              id="assessment-search-input"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar avaliação ou turma..."
              className="w-full rounded-xl bg-[#071326] border border-cyan-400/30 pl-10 pr-4 py-2.5 text-sm text-white"
            />
          </div>

          {selectedClassId && (
            <div
              role="status"
              className="inline-flex items-center gap-2 rounded-xl border border-orange-400/50 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-orange-200"
            >
              <Filter className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
              <span>Filtro ativo: {selectedClassName}</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedClassId(null);
                  announce('Filtro de turma removido.');
                }}
                aria-label="Remover filtro de turma"
                className="ml-1 inline-flex items-center justify-center rounded-md p-0.5 text-orange-200 hover:bg-[#071326]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {listError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/50 bg-rose-950/60 p-4 text-sm text-rose-100"
          >
            ✕ {listError}
          </div>
        )}

        {runnerError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-400/50 bg-amber-950/50 p-4 text-sm text-amber-100"
          >
            {runnerError}
          </div>
        )}

        {loadingList ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-[#071326] p-6 text-sm text-cyan-200"
          >
            <Loader2 className="h-5 w-5 animate-spin text-orange-400" aria-hidden="true" />
            Buscando avaliações publicadas no Supabase...
          </div>
        ) : filteredAssessments.length === 0 ? (
          <div className="rounded-xl border border-cyan-400/20 bg-[#071326] p-6 text-sm text-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span>
              {selectedClassId
                ? 'Nenhuma avaliação encontrada para a turma filtrada no momento.'
                : 'Nenhuma avaliação publicada encontrada no momento.'}
            </span>
            {selectedClassId && (
              <button
                type="button"
                onClick={() => setSelectedClassId(null)}
                className="nl-btn-min rounded-xl border border-cyan-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400"
              >
                Ver todas as avaliações
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAssessments.map((item) => {
              const isOpening = loadingAssessmentId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-cyan-300">
                        {item.className ? `Turma: ${item.className}` : 'Avaliação Aberta'}
                      </span>
                      <span className="font-bold text-orange-300">
                        {item.totalPoints.toFixed(1)} pts
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-white">{item.title}</h2>

                    {item.description && (
                      <p className="text-xs sm:text-sm text-slate-300 line-clamp-2">
                        {item.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <FileQuestion className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                        {item.questionCount} {item.questionCount === 1 ? 'questão' : 'questões'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
                        {item.timeLimitMinutes
                          ? `${item.timeLimitMinutes} min`
                          : 'Sem limite de tempo'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isOpening}
                      onClick={() => handleOpenAssessment(item.id)}
                      className="nl-btn-min w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
                    >
                      {isOpening ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Carregando questões...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" aria-hidden="true" />
                          Iniciar Avaliação
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {studentId && (
        <StudentClassesAndInviteSection
          studentId={studentId}
          selectedClassId={selectedClassId}
          onSelectClassFilter={setSelectedClassId}
          onAssessmentsRefresh={loadAssessmentsList}
        />
      )}
    </div>
  );
};