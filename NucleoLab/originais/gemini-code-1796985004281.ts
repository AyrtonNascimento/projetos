// src/components/assessments/AssessmentRunner.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  BookOpen,
  Award,
  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  BarChart2,
} from 'lucide-react';
import { assessmentService, QuestionForGrading } from '../../services/assessmentService';
import { xpService } from '../../services/xpService';
import { useAccessibility } from '../../context/AccessibilityContext';

export type SupportedQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'association'
  | 'graph_interpretation'
  | 'enem_contextualized';

export interface InteractiveQuestionItem {
  id: string;
  questionType: SupportedQuestionType;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  topic: string;
  competencyCode?: string;
  skillCode?: string;
  prompt: string;
  points: number;
  xpReward: number;
  // Para multiple_choice / graph_interpretation / enem_contextualized
  options?: { key: string; text: string }[];
  // Para true_false
  statements?: { id: string; text: string }[];
  // Para association
  leftItems?: { key: string; label: string }[];
  rightChoices?: string[];
  // Para graph_interpretation
  chartData?: { label: string; value: number; unit: string }[];
  // Gabarito e feedback pedagógico
  correctAnswerPayload: unknown;
  pedagogicalJustification: string;
  distractorsExplanation: Record<string, string>;
}

interface AssessmentRunnerProps {
  assessmentId: string;
  assessmentTitle: string;
  studentId: string;
  questions: InteractiveQuestionItem[];
  timeLimitMinutes?: number | null;
  practiceMode?: boolean; // Quando true, mostra feedback pedagógico imediatamente após confirmar cada questão
  onCompleted?: (summary: { score: number; maxScore: number; xpEarned: number }) => void;
}

export const AssessmentRunner: React.FC<AssessmentRunnerProps> = ({
  assessmentId,
  assessmentTitle,
  studentId,
  questions,
  timeLimitMinutes = null,
  practiceMode = true,
  onCompleted,
}) => {
  const { prefs, announce } = useAccessibility();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [finalResult, setFinalResult] = useState<{
    score: number;
    maxScore: number;
    xpEarned: number;
  } | null>(null);

  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    timeLimitMinutes && !prefs.motor.disableTimers ? timeLimitMinutes * 60 : null
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex];

  // Inicia ou recupera a tentativa no Supabase
  useEffect(() => {
    let active = true;
    const initAttempt = async () => {
      try {
        const attempt = await assessmentService.startOrGetAttempt(assessmentId, studentId);
        if (active && attempt?.id) {
          setAttemptId(attempt.id);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Erro ao iniciar tentativa no banco.');
        }
      }
    };
    initAttempt();
    return () => {
      active = false;
    };
  }, [assessmentId, studentId]);

  // Cronômetro opcional (desativado automaticamente se prefs.motor.disableTimers === true)
  useEffect(() => {
    if (secondsLeft === null || isSubmitted || prefs.motor.disableTimers) return;
    if (secondsLeft <= 0) {
      handleFinishAssessment();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, isSubmitted, prefs.motor.disableTimers]);

  const isAnswerCorrect = (question: InteractiveQuestionItem, given: unknown): boolean => {
    if (given === undefined || given === null) return false;
    return JSON.stringify(given) === JSON.stringify(question.correctAnswerPayload);
  };

  const handleSelectSingleOption = async (question: InteractiveQuestionItem, optionKey: string) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [question.id]: optionKey }));
    announce(`Alternativa ${optionKey} selecionada.`);

    if (attemptId) {
      try {
        await assessmentService.saveAnswer({
          attemptId,
          questionId: question.id,
          answerPayload: optionKey,
        });
      } catch {
        // Mantém estado local e tenta novamente na submissão final
      }
    }
  };

  const handleToggleTrueFalse = async (
    question: InteractiveQuestionItem,
    statementId: string,
    value: boolean
  ) => {
    if (isSubmitted) return;
    const currentMap = (answers[question.id] as Record<string, boolean> | undefined) ?? {};
    const updatedMap = { ...currentMap, [statementId]: value };
    setAnswers((prev) => ({ ...prev, [question.id]: updatedMap }));
    announce(`Afirmativa marcada como ${value ? 'Verdadeira' : 'Falsa'}.`);

    if (attemptId) {
      try {
        await assessmentService.saveAnswer({
          attemptId,
          questionId: question.id,
          answerPayload: updatedMap,
        });
      } catch {
        // Persistido no envio final
      }
    }
  };

  const handleChangeAssociation = async (
    question: InteractiveQuestionItem,
    leftKey: string,
    selectedRight: string
  ) => {
    if (isSubmitted) return;
    const currentMap = (answers[question.id] as Record<string, string> | undefined) ?? {};
    const updatedMap = { ...currentMap, [leftKey]: selectedRight };
    setAnswers((prev) => ({ ...prev, [question.id]: updatedMap }));

    if (attemptId) {
      try {
        await assessmentService.saveAnswer({
          attemptId,
          questionId: question.id,
          answerPayload: updatedMap,
        });
      } catch {
        // Persistido no envio final
      }
    }
  };

  const handleCheckCurrentQuestion = () => {
    if (!currentQuestion) return;
    setCheckedQuestions((prev) => ({ ...prev, [currentQuestion.id]: true }));
    const correct = isAnswerCorrect(currentQuestion, answers[currentQuestion.id]);
    announce(
      correct
        ? 'Resposta correta! Confira a justificativa pedagógica abaixo.'
        : 'Resposta incorreta. Leia a justificativa pedagógica para revisar o conceito.'
    );
  };

  const handleFinishAssessment = async () => {
    if (saving || isSubmitted) return;
    setSaving(true);
    setErrorMsg(null);

    try {
      const gradingPayload: QuestionForGrading[] = questions.map((q) => ({
        id: q.id,
        question_type: q.questionType,
        correct_answer_payload: q.correctAnswerPayload,
        points: q.points,
      }));

      let score = 0;
      let maxScore = 0;

      if (attemptId) {
        const res = await assessmentService.submitAssessment({
          attemptId,
          questions: gradingPayload,
          answersByQuestionId: answers,
        });
        score = res.score;
        maxScore = res.maxScore;
      } else {
        for (const q of questions) {
          maxScore += q.points;
          if (isAnswerCorrect(q, answers[q.id])) score += q.points;
        }
      }

      const xpEarned = questions.reduce(
        (acc, q) => acc + (isAnswerCorrect(q, answers[q.id]) ? q.xpReward : Math.round(q.xpReward * 0.2)),
        0
      );

      if (xpEarned > 0) {
        await xpService.awardXp({
          userId: studentId,
          sourceType: 'question',
          sourceId: assessmentId,
          xpAmount: xpEarned,
          reason: `Conclusão da atividade: ${assessmentTitle}`,
        });
      }

      // Revela feedback de todas as questões após envio
      const allChecked: Record<string, boolean> = {};
      questions.forEach((q) => {
        allChecked[q.id] = true;
      });
      setCheckedQuestions(allChecked);
      setIsSubmitted(true);
      setFinalResult({ score, maxScore, xpEarned });
      announce(`Avaliação finalizada. Pontuação: ${score} de ${maxScore}. Você ganhou ${xpEarned} XP.`);
      onCompleted?.({ score, maxScore, xpEarned });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar respostas.');
    } finally {
      setSaving(false);
    }
  };

  const maxChartValue = useMemo(() => {
    if (!currentQuestion?.chartData?.length) return 1;
    return Math.max(...currentQuestion.chartData.map((d) => d.value), 1);
  }, [currentQuestion]);

  if (!currentQuestion) {
    return (
      <div className="rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 text-slate-200">
        Nenhuma questão disponível nesta avaliação.
      </div>
    );
  }

  const showFeedback = Boolean(checkedQuestions[currentQuestion.id] || isSubmitted);
  const currentIsCorrect = isAnswerCorrect(currentQuestion, answers[currentQuestion.id]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <section
      aria-labelledby="assessment-runner-title"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
    >
      {/* Cabeçalho e Progresso */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-cyan-400/20 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            <BookOpen className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            {currentQuestion.topic} • Questão {currentIndex + 1} de {questions.length}
          </span>
          <h1 id="assessment-runner-title" className="mt-2 text-xl sm:text-2xl font-bold text-white">
            {assessmentTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {secondsLeft !== null && !prefs.motor.disableTimers && (
            <div
              aria-label="Tempo restante"
              className="inline-flex items-center gap-1.5 rounded-xl border border-orange-400/40 bg-[#071326] px-3.5 py-2 text-xs font-bold text-orange-300"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {formatTimer(secondsLeft)}
            </div>
          )}

          {currentQuestion.competencyCode && (
            <span className="rounded-xl border border-cyan-400/25 bg-[#071326] px-3 py-2 text-xs text-cyan-200">
              {currentQuestion.competencyCode} {currentQuestion.skillCode ? `• ${currentQuestion.skillCode}` : ''}
            </span>
          )}
        </div>
      </header>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-400/50 bg-rose-950/60 p-4 text-sm text-rose-100">
          ✕ {errorMsg}
        </div>
      )}

      {/* Resultado Final após Envio */}
      {finalResult && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-400/45 bg-emerald-950/40 p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-lg font-bold text-emerald-200 flex items-center gap-2">
              <Award className="h-5 w-5 text-orange-400" aria-hidden="true" />
              Avaliação Concluída e Registrada!
            </h2>
            <p className="text-sm text-slate-100 mt-1">
              Nota obtida: <strong>{finalResult.score.toFixed(1)} / {finalResult.maxScore.toFixed(1)}</strong> • Recompensa: <strong className="text-orange-300">+{finalResult.xpEarned} XP</strong>
            </p>
          </div>
        </div>
      )}

      {/* Gráfico Acessível quando a questão for de interpretação de gráfico */}
      {currentQuestion.chartData && currentQuestion.chartData.length > 0 && (
        <div className="rounded-xl border border-cyan-400/25 bg-[#071326] p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <BarChart2 className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Dados Experimentais / Curva de Decaimento
          </div>
          <div className="space-y-2.5" role="img" aria-label="Representação em barras dos pontos do gráfico da questão">
            {currentQuestion.chartData.map((point) => {
              const widthPct = Math.round((point.value / maxChartValue) * 100);
              return (
                <div key={point.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-200">{point.label}</span>
                    <span className="font-bold text-orange-300">
                      {point.value} {point.unit}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Enunciado */}
      <article className="rounded-2xl border border-cyan-400/20 bg-[#071326] p-5 space-y-5">
        <p className="text-base leading-relaxed text-white font-medium">
          {currentQuestion.prompt}
        </p>

        {/* TIPO 1: Múltipla Escolha / ENEM / Interpretação */}
        {(currentQuestion.questionType === 'multiple_choice' ||
          currentQuestion.questionType === 'enem_contextualized' ||
          currentQuestion.questionType === 'graph_interpretation') &&
          currentQuestion.options && (
            <fieldset className="space-y-2.5">
              <legend className="sr-only">Escolha uma alternativa</legend>
              {currentQuestion.options.map((opt) => {
                const selected = answers[currentQuestion.id] === opt.key;
                return (
                  <label
                    key={opt.key}
                    className={`nl-btn-min flex items-start gap-3 rounded-xl border p-3.5 text-sm cursor-pointer transition-colors ${
                      selected
                        ? 'border-orange-400 bg-[#132d54] text-white'
                        : 'border-cyan-400/20 bg-[#0d203d] text-slate-100 hover:border-cyan-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      checked={selected}
                      disabled={isSubmitted}
                      onChange={() => handleSelectSingleOption(currentQuestion, opt.key)}
                      className="mt-1 h-4 w-4 accent-orange-500"
                    />
                    <span>
                      <strong className="text-cyan-300 mr-1.5">{opt.key})</strong>
                      {opt.text}
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

        {/* TIPO 2: Verdadeiro ou Falso */}
        {currentQuestion.questionType === 'true_false' && currentQuestion.statements && (
          <div className="space-y-3">
            {currentQuestion.statements.map((st) => {
              const currentMap = (answers[currentQuestion.id] as Record<string, boolean> | undefined) ?? {};
              const val = currentMap[st.id];
              return (
                <div
                  key={st.id}
                  className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="text-sm text-slate-100 flex-1">{st.text}</span>
                  <div className="flex gap-2" role="group" aria-label={`Classificar afirmativa ${st.id}`}>
                    <button
                      type="button"
                      disabled={isSubmitted}
                      aria-pressed={val === true}
                      onClick={() => handleToggleTrueFalse(currentQuestion, st.id, true)}
                      className={`nl-btn-min rounded-lg px-3.5 py-1.5 text-xs font-bold border ${
                        val === true
                          ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                          : 'bg-[#071326] text-slate-200 border-slate-500/40'
                      }`}
                    >
                      Verdadeiro
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitted}
                      aria-pressed={val === false}
                      onClick={() => handleToggleTrueFalse(currentQuestion, st.id, false)}
                      className={`nl-btn-min rounded-lg px-3.5 py-1.5 text-xs font-bold border ${
                        val === false
                          ? 'bg-orange-500 text-slate-950 border-orange-300'
                          : 'bg-[#071326] text-slate-200 border-slate-500/40'
                      }`}
                    >
                      Falso
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TIPO 3: Associação de Conceitos (acessível por teclado/select) */}
        {currentQuestion.questionType === 'association' &&
          currentQuestion.leftItems &&
          currentQuestion.rightChoices && (
            <div className="space-y-3">
              {currentQuestion.leftItems.map((left) => {
                const currentMap = (answers[currentQuestion.id] as Record<string, string> | undefined) ?? {};
                return (
                  <label
                    key={left.key}
                    className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-semibold text-cyan-200">
                      {left.key}. {left.label}
                    </span>
                    <select
                      disabled={isSubmitted}
                      value={currentMap[left.key] ?? ''}
                      onChange={(e) => handleChangeAssociation(currentQuestion, left.key, e.target.value)}
                      className="rounded-xl bg-[#071326] border border-cyan-400/35 px-3 py-2 text-xs sm:text-sm text-white sm:max-w-md"
                    >
                      <option value="">Selecione a correspondência...</option>
                      {currentQuestion.rightChoices!.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
          )}
      </article>

      {/* Feedback Pedagógico Construtivo */}
      {showFeedback && (
        <div
          role="region"
          aria-label="Feedback pedagógico da questão"
          className={`rounded-2xl border p-5 space-y-3 ${
            currentIsCorrect
              ? 'border-emerald-400/45 bg-emerald-950/35'
              : 'border-orange-400/45 bg-orange-950/30'
          }`}
        >
          <div className="flex items-center gap-2 text-base font-bold">
            {currentIsCorrect ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-200">Resposta Correta!</span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-orange-400" aria-hidden="true" />
                <span className="text-orange-200">Vamos revisar este conceito:</span>
              </>
            )}
          </div>

          <p className="text-sm text-slate-100">
            <strong>Justificativa científica:</strong> {currentQuestion.pedagogicalJustification}
          </p>

          {Object.keys(currentQuestion.distractorsExplanation).length > 0 && (
            <div className="pt-1 text-xs text-slate-200 space-y-1">
              <strong className="text-cyan-300 block">Análise das alternativas / pontos de atenção:</strong>
              <ul className="list-disc pl-5 space-y-1">
                {Object.entries(currentQuestion.distractorsExplanation).map(([key, explanation]) => (
                  <li key={key}>
                    <strong>{key}:</strong> {explanation}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Barra de Navegação e Ações */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-slate-400/40 bg-[#132d54] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Anterior
          </button>

          <button
            type="button"
            disabled={currentIndex === questions.length - 1}
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-slate-400/40 bg-[#132d54] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            Próxima
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {practiceMode && !isSubmitted && (
            <button
              type="button"
              disabled={answers[currentQuestion.id] === undefined}
              onClick={handleCheckCurrentQuestion}
              className="nl-btn-min rounded-xl border border-cyan-400/45 bg-[#132d54] px-4 py-2.5 text-xs font-bold text-cyan-200 hover:border-orange-400 disabled:opacity-40"
            >
              Verificar Resposta
            </button>
          )}

          {!isSubmitted && (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinishAssessment}
              className="nl-btn-min inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Registrando...' : 'Finalizar e Registrar'}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
};