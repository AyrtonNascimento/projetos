// src/components/assessments/QuestionBuilderForm.tsx
import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  FilePlus2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAccessibility } from '../../context/AccessibilityContext';

export type BuilderQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'association'
  | 'ordering'
  | 'essay'
  | 'graph_interpretation'
  | 'enem_contextualized';

export type BuilderDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface TrackOption {
  id: string;
  order_index: number;
  title: string;
}

export interface EditableQuestionData {
  id: string;
  track_id: string | null;
  question_type: BuilderQuestionType;
  difficulty: BuilderDifficulty;
  topic: string;
  competency_code: string | null;
  skill_code: string | null;
  prompt: string;
  media_url: string | null;
  correct_answer_payload: unknown;
  pedagogical_justification: string;
  distractors_explanation: Record<string, string>;
  xp_reward: number;
  options?: { option_key: string; option_text: string; is_correct: boolean }[];
}

interface QuestionBuilderFormProps {
  authorId: string;
  tracks?: TrackOption[];
  editingQuestion?: EditableQuestionData | null;
  onSaved?: (savedQuestionId: string) => Promise<void> | void;
  onCancelEdit?: () => void;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E'];

export const QuestionBuilderForm: React.FC<QuestionBuilderFormProps> = ({
  authorId,
  tracks = [],
  editingQuestion = null,
  onSaved,
  onCancelEdit,
}) => {
  const { announce } = useAccessibility();

  const [questionType, setQuestionType] = useState<BuilderQuestionType>('enem_contextualized');
  const [difficulty, setDifficulty] = useState<BuilderDifficulty>('intermediate');
  const [trackId, setTrackId] = useState<string>('');
  const [topic, setTopic] = useState<string>('');
  const [competencyCode, setCompetencyCode] = useState<string>('CA1');
  const [skillCode, setSkillCode] = useState<string>('H05');
  const [xpReward, setXpReward] = useState<number>(35);
  const [prompt, setPrompt] = useState<string>('');
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [pedagogicalJustification, setPedagogicalJustification] = useState<string>('');

  // Estado para Múltipla Escolha / ENEM / Gráfico
  const [mcOptions, setMcOptions] = useState<
    { key: string; text: string; distractorNote: string }[]
  >([
    { key: 'A', text: '', distractorNote: '' },
    { key: 'B', text: '', distractorNote: '' },
    { key: 'C', text: '', distractorNote: '' },
    { key: 'D', text: '', distractorNote: '' },
  ]);
  const [correctMcKey, setCorrectMcKey] = useState<string>('A');

  // Estado para Verdadeiro ou Falso
  const [tfStatements, setTfStatements] = useState<
    { id: string; text: string; isTrue: boolean; note: string }[]
  >([
    { id: 'I', text: '', isTrue: true, note: '' },
    { id: 'II', text: '', isTrue: false, note: '' },
  ]);

  // Estado para Associação
  const [assocPairs, setAssocPairs] = useState<{ key: string; left: string; right: string }[]>([
    { key: '1', left: '', right: '' },
    { key: '2', left: '', right: '' },
    { key: '3', left: '', right: '' },
  ]);

  // Estado para Ordenação
  const [orderingSteps, setOrderingSteps] = useState<string[]>(['', '', '']);

  // Estado para Discursiva
  const [essayRubric, setEssayRubric] = useState<string>('');

  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetForm = () => {
    setQuestionType('enem_contextualized');
    setDifficulty('intermediate');
    setTrackId('');
    setTopic('');
    setCompetencyCode('CA1');
    setSkillCode('H05');
    setXpReward(35);
    setPrompt('');
    setMediaUrl('');
    setPedagogicalJustification('');
    setMcOptions([
      { key: 'A', text: '', distractorNote: '' },
      { key: 'B', text: '', distractorNote: '' },
      { key: 'C', text: '', distractorNote: '' },
      { key: 'D', text: '', distractorNote: '' },
    ]);
    setCorrectMcKey('A');
    setTfStatements([
      { id: 'I', text: '', isTrue: true, note: '' },
      { id: 'II', text: '', isTrue: false, note: '' },
    ]);
    setAssocPairs([
      { key: '1', left: '', right: '' },
      { key: '2', left: '', right: '' },
      { key: '3', left: '', right: '' },
    ]);
    setOrderingSteps(['', '', '']);
    setEssayRubric('');
    setErrorMsg(null);
  };

  // Preenche o formulário quando uma questão é carregada para edição
  useEffect(() => {
    if (!editingQuestion) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setQuestionType(editingQuestion.question_type);
    setDifficulty(editingQuestion.difficulty);
    setTrackId(editingQuestion.track_id ?? '');
    setTopic(editingQuestion.topic);
    setCompetencyCode(editingQuestion.competency_code ?? '');
    setSkillCode(editingQuestion.skill_code ?? '');
    setXpReward(editingQuestion.xp_reward ?? 35);
    setPrompt(editingQuestion.prompt);
    setMediaUrl(editingQuestion.media_url ?? '');
    setPedagogicalJustification(editingQuestion.pedagogical_justification);

    const distractors = editingQuestion.distractors_explanation ?? {};

    if (
      editingQuestion.question_type === 'multiple_choice' ||
      editingQuestion.question_type === 'enem_contextualized' ||
      editingQuestion.question_type === 'graph_interpretation'
    ) {
      if (editingQuestion.options && editingQuestion.options.length > 0) {
        setMcOptions(
          editingQuestion.options.map((opt) => ({
            key: opt.option_key,
            text: opt.option_text,
            distractorNote: distractors[opt.option_key] ?? '',
          }))
        );
        const foundCorrect = editingQuestion.options.find((o) => o.is_correct);
        if (foundCorrect) setCorrectMcKey(foundCorrect.option_key);
      } else if (typeof editingQuestion.correct_answer_payload === 'string') {
        setCorrectMcKey(editingQuestion.correct_answer_payload);
      }
    } else if (
      editingQuestion.question_type === 'true_false' &&
      typeof editingQuestion.correct_answer_payload === 'object' &&
      editingQuestion.correct_answer_payload !== null
    ) {
      const payloadMap = editingQuestion.correct_answer_payload as Record<string, boolean>;
      const entries = Object.entries(payloadMap);
      if (entries.length > 0) {
        setTfStatements(
          entries.map(([id, isTrue]) => ({
            id,
            text: '',
            isTrue: Boolean(isTrue),
            note: distractors[id] ?? '',
          }))
        );
      }
    } else if (
      editingQuestion.question_type === 'association' &&
      typeof editingQuestion.correct_answer_payload === 'object' &&
      editingQuestion.correct_answer_payload !== null
    ) {
      const payloadMap = editingQuestion.correct_answer_payload as Record<string, string>;
      const entries = Object.entries(payloadMap);
      if (entries.length > 0) {
        setAssocPairs(
          entries.map(([key, right]) => ({
            key,
            left: `Item ${key}`,
            right: String(right),
          }))
        );
      }
    } else if (
      editingQuestion.question_type === 'ordering' &&
      Array.isArray(editingQuestion.correct_answer_payload)
    ) {
      setOrderingSteps(editingQuestion.correct_answer_payload.map(String));
    } else if (
      editingQuestion.question_type === 'essay' &&
      typeof editingQuestion.correct_answer_payload === 'string'
    ) {
      setEssayRubric(editingQuestion.correct_answer_payload);
    }
  }, [editingQuestion]);

  const isSingleChoiceType =
    questionType === 'multiple_choice' ||
    questionType === 'enem_contextualized' ||
    questionType === 'graph_interpretation';

  const handleAddMcOption = () => {
    if (mcOptions.length >= OPTION_KEYS.length) return;
    const nextKey = OPTION_KEYS[mcOptions.length];
    setMcOptions((prev) => [...prev, { key: nextKey, text: '', distractorNote: '' }]);
  };

  const handleRemoveMcOption = (keyToRemove: string) => {
    if (mcOptions.length <= 2) return;
    const filtered = mcOptions
      .filter((o) => o.key !== keyToRemove)
      .map((o, idx) => ({ ...o, key: OPTION_KEYS[idx] }));
    setMcOptions(filtered);
    if (!filtered.some((o) => o.key === correctMcKey)) {
      setCorrectMcKey(filtered[0].key);
    }
  };

  const moveOrderingStep = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderingSteps.length) return;
    const copy = [...orderingSteps];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, item);
    setOrderingSteps(copy);
  };

  const buildPayloadAndValidate = (): {
    correctPayload: unknown;
    distractorsMap: Record<string, string>;
  } => {
    if (!topic.trim()) throw new Error('Informe o assunto científico da questão.');
    if (!prompt.trim()) throw new Error('Informe o enunciado completo da questão.');
    if (!pedagogicalJustification.trim()) {
      throw new Error('Informe a justificativa pedagógica da resposta correta.');
    }

    const distractorsMap: Record<string, string> = {};

    if (isSingleChoiceType) {
      const filled = mcOptions.filter((o) => o.text.trim().length > 0);
      if (filled.length < 2) {
        throw new Error('Preencha pelo menos duas alternativas com texto.');
      }
      if (!filled.some((o) => o.key === correctMcKey)) {
        throw new Error('Selecione uma alternativa correta que esteja preenchida.');
      }

      for (const opt of filled) {
        if (opt.key !== correctMcKey && opt.distractorNote.trim()) {
          distractorsMap[opt.key] = opt.distractorNote.trim();
        }
      }

      return { correctPayload: correctMcKey, distractorsMap };
    }

    if (questionType === 'true_false') {
      const validStatements = tfStatements.filter((s) => s.text.trim().length > 0);
      if (validStatements.length < 2) {
        throw new Error('Adicione pelo menos duas afirmativas para Verdadeiro ou Falso.');
      }
      const answerMap: Record<string, boolean> = {};
      validStatements.forEach((st) => {
        answerMap[st.id] = st.isTrue;
        if (st.note.trim()) {
          distractorsMap[st.id] = st.note.trim();
        }
      });
      return { correctPayload: answerMap, distractorsMap };
    }

    if (questionType === 'association') {
      const validPairs = assocPairs.filter((p) => p.left.trim() && p.right.trim());
      if (validPairs.length < 2) {
        throw new Error('Preencha pelo menos dois pares de associação (Coluna I e Coluna II).');
      }
      const answerMap: Record<string, string> = {};
      validPairs.forEach((p) => {
        answerMap[p.key] = p.right.trim();
        distractorsMap[p.key] = `${p.left.trim()} → ${p.right.trim()}`;
      });
      return { correctPayload: answerMap, distractorsMap };
    }

    if (questionType === 'ordering') {
      const validSteps = orderingSteps.map((s) => s.trim()).filter(Boolean);
      if (validSteps.length < 2) {
        throw new Error('Preencha pelo menos duas etapas na ordem correta do processo.');
      }
      return { correctPayload: validSteps, distractorsMap };
    }

    if (!essayRubric.trim()) {
      throw new Error('Informe os critérios esperados para correção da questão discursiva.');
    }
    return { correctPayload: essayRubric.trim(), distractorsMap };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    let built: { correctPayload: unknown; distractorsMap: Record<string, string> };
    try {
      built = buildPayloadAndValidate();
    } catch (validationErr) {
      const msg = validationErr instanceof Error ? validationErr.message : 'Verifique os campos.';
      setErrorMsg(msg);
      announce(msg);
      return;
    }

    setSaving(true);
    try {
      const questionRow = {
        author_id: authorId,
        track_id: trackId || null,
        question_type: questionType,
        difficulty,
        topic: topic.trim(),
        competency_code: competencyCode.trim() || null,
        skill_code: skillCode.trim() || null,
        prompt: prompt.trim(),
        media_url: mediaUrl.trim() || null,
        correct_answer_payload: built.correctPayload,
        pedagogical_justification: pedagogicalJustification.trim(),
        distractors_explanation: built.distractorsMap,
        xp_reward: Math.max(5, Math.min(500, xpReward)),
        is_published: true,
      };

      let savedId = editingQuestion?.id ?? '';

      if (editingQuestion?.id) {
        const { error: updateErr } = await supabase
          .from('questions')
          .update(questionRow)
          .eq('id', editingQuestion.id);

        if (updateErr) throw new Error(`Erro ao atualizar questão: ${updateErr.message}`);

        await supabase.from('question_options').delete().eq('question_id', editingQuestion.id);
      } else {
        const { data: inserted, error: insertErr } = await supabase
          .from('questions')
          .insert(questionRow)
          .select('id')
          .single();

        if (insertErr || !inserted) {
          throw new Error(`Erro ao cadastrar questão: ${insertErr?.message ?? 'resposta vazia'}`);
        }
        savedId = inserted.id;
      }

      if (isSingleChoiceType && savedId) {
        const filledOptions = mcOptions.filter((o) => o.text.trim().length > 0);
        const { error: optErr } = await supabase.from('question_options').insert(
          filledOptions.map((opt, idx) => ({
            question_id: savedId,
            option_key: opt.key,
            option_text: opt.text.trim(),
            is_correct: opt.key === correctMcKey,
            order_index: idx + 1,
          }))
        );
        if (optErr) throw new Error(`Questão salva, mas houve erro nas alternativas: ${optErr.message}`);
      }

      await supabase.from('audit_logs').insert({
        actor_id: authorId,
        action: editingQuestion ? 'update_question' : 'create_question',
        entity_type: 'questions',
        entity_id: savedId,
        metadata: { topic: topic.trim(), question_type: questionType },
      });

      const okMsg = editingQuestion
        ? 'Questão atualizada com sucesso no banco do NUCLEO LAB.'
        : 'Nova questão cadastrada com sucesso no banco do NUCLEO LAB.';
      setSuccessMsg(okMsg);
      announce(okMsg);

      if (!editingQuestion) {
        resetForm();
      }
      await onSaved?.(savedId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Não foi possível salvar a questão.';
      setErrorMsg(msg);
      announce(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="question-builder-title"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 md:p-8 text-slate-50 space-y-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-cyan-400/20 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-300 border border-orange-400/30">
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            Banco de Questões • {editingQuestion ? 'Modo Edição' : 'Novo Item Avaliativo'}
          </span>
          <h2 id="question-builder-title" className="mt-2 text-2xl font-bold text-white">
            {editingQuestion ? 'Editar Questão Científica' : 'Cadastrar Questão no NUCLEO LAB'}
          </h2>
          <p className="mt-1 text-sm text-slate-200">
            Configure enunciado, gabarito, justificativa pedagógica, distratores e alinhamento BNCC/ENEM.
          </p>
        </div>

        <div className="flex gap-2">
          {editingQuestion && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="nl-btn-min rounded-xl border border-slate-400/40 bg-[#132d54] px-4 py-2 text-xs font-bold text-slate-100 hover:border-orange-400"
            >
              Cancelar Edição
            </button>
          )}
          <button
            type="button"
            onClick={resetForm}
            className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#132d54] px-4 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Limpar Campos
          </button>
        </div>
      </header>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-rose-400/50 bg-rose-950/60 p-4 text-sm font-semibold text-rose-100">
          ✕ {errorMsg}
        </div>
      )}

      {successMsg && (
        <div role="status" className="rounded-xl border border-emerald-400/50 bg-emerald-950/50 p-4 text-sm font-semibold text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
          {successMsg}
        </div>
      )}

      {/* Metadados Pedagógicos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
        <label className="block">
          <span className="font-semibold">Formato da questão *</span>
          <select
            value={questionType}
            onChange={(e) => setQuestionType(e.target.value as BuilderQuestionType)}
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3 py-2.5 text-white"
          >
            <option value="enem_contextualized">Contextualizada (Estilo ENEM)</option>
            <option value="multiple_choice">Múltipla Escolha</option>
            <option value="graph_interpretation">Interpretação de Gráfico</option>
            <option value="true_false">Verdadeiro ou Falso</option>
            <option value="association">Associação de Conceitos</option>
            <option value="ordering">Ordenação de Processos</option>
            <option value="essay">Questão Discursiva</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold">Nível de dificuldade</span>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as BuilderDifficulty)}
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3 py-2.5 text-white"
          >
            <option value="basic">Básico</option>
            <option value="intermediate">Intermediário</option>
            <option value="advanced">Avançado</option>
          </select>
        </label>

        <label className="block">
          <span className="font-semibold">Trilha relacionada</span>
          <select
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3 py-2.5 text-white"
          >
            <option value="">Geral / Transversal</option>
            {tracks.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.order_index}. {tr.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="font-semibold">Recompensa XP</span>
          <input
            type="number"
            min={5}
            max={500}
            step={5}
            value={xpReward}
            onChange={(e) => setXpReward(Number(e.target.value))}
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3 py-2 text-white"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <label className="block">
          <span className="font-semibold">Assunto científico *</span>
          <input
            type="text"
            required
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Ex.: Fusão D–T e Balanço Energético"
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2.5 text-white"
          />
        </label>

        <label className="block">
          <span className="font-semibold">Competência (ENEM / BNCC)</span>
          <input
            type="text"
            value={competencyCode}
            onChange={(e) => setCompetencyCode(e.target.value)}
            placeholder="Ex.: CA1 / EM13CNT106"
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2.5 text-white"
          />
        </label>

        <label className="block">
          <span className="font-semibold">Habilidade associada</span>
          <input
            type="text"
            value={skillCode}
            onChange={(e) => setSkillCode(e.target.value)}
            placeholder="Ex.: H05"
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2.5 text-white"
          />
        </label>
      </div>

      {/* Enunciado e Mídia */}
      <div className="space-y-4 text-sm">
        <label className="block">
          <span className="font-semibold">Enunciado da questão *</span>
          <textarea
            rows={4}
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Escreva a situação-problema ou questão contextualizada com rigor conceitual..."
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2.5 text-white"
          />
        </label>

        <label className="block">
          <span className="font-semibold">URL de imagem ou gráfico (opcional)</span>
          <input
            type="url"
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="https://.../grafico-decaimento.png"
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-cyan-400/30 px-3.5 py-2 text-white"
          />
        </label>
      </div>

      {/* CONSTRUTOR DINÂMICO POR FORMATO */}
      {isSingleChoiceType && (
        <fieldset className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-sm font-bold text-cyan-300">
              Alternativas e Explicação dos Distratores (marque a correta)
            </legend>
            {mcOptions.length < OPTION_KEYS.length && (
              <button
                type="button"
                onClick={handleAddMcOption}
                className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 text-xs font-bold text-cyan-200 hover:border-orange-400"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Adicionar Alternativa
              </button>
            )}
          </div>

          <div className="space-y-3">
            {mcOptions.map((opt) => {
              const isCorrect = correctMcKey === opt.key;
              return (
                <div
                  key={opt.key}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    isCorrect
                      ? 'border-emerald-400/50 bg-[#0d203d]'
                      : 'border-cyan-400/20 bg-[#0d203d]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="radio"
                        name="builder-correct-mc"
                        checked={isCorrect}
                        onChange={() => setCorrectMcKey(opt.key)}
                        className="h-4 w-4 accent-emerald-400"
                      />
                      <span className="text-cyan-300">Alternativa {opt.key}</span>
                      {isCorrect && (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-200">
                          ✓ Gabarito
                        </span>
                      )}
                    </label>

                    {mcOptions.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMcOption(opt.key)}
                        aria-label={`Remover alternativa ${opt.key}`}
                        className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remover
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={opt.text}
                    onChange={(e) =>
                      setMcOptions((prev) =>
                        prev.map((item) =>
                          item.key === opt.key ? { ...item, text: e.target.value } : item
                        )
                      )
                    }
                    placeholder={`Texto da alternativa ${opt.key}`}
                    className="w-full rounded-lg bg-[#071326] border border-cyan-400/25 px-3 py-2 text-sm text-white"
                  />

                  {!isCorrect && (
                    <input
                      type="text"
                      value={opt.distractorNote}
                      onChange={(e) =>
                        setMcOptions((prev) =>
                          prev.map((item) =>
                            item.key === opt.key
                              ? { ...item, distractorNote: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder={`Por que a alternativa ${opt.key} está incorreta? (feedback ao estudante)`}
                      className="w-full rounded-lg bg-[#071326] border border-orange-400/25 px-3 py-1.5 text-xs text-orange-100"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      )}

      {questionType === 'true_false' && (
        <fieldset className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <legend className="text-sm font-bold text-cyan-300">
              Afirmativas (Verdadeiro ou Falso)
            </legend>
            <button
              type="button"
              onClick={() =>
                setTfStatements((prev) => [
                  ...prev,
                  { id: String(prev.length + 1), text: '', isTrue: true, note: '' },
                ])
              }
              className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 text-xs font-bold text-cyan-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Nova Afirmativa
            </button>
          </div>

          {tfStatements.map((st, idx) => (
            <div key={st.id} className="rounded-xl border border-cyan-400/20 bg-[#0d203d] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-orange-300">Afirmativa {st.id}</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-pressed={st.isTrue}
                    onClick={() =>
                      setTfStatements((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, isTrue: true } : item))
                      )
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-bold border ${
                      st.isTrue
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : 'bg-[#071326] text-slate-200 border-slate-500/40'
                    }`}
                  >
                    Verdadeiro
                  </button>
                  <button
                    type="button"
                    aria-pressed={!st.isTrue}
                    onClick={() =>
                      setTfStatements((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, isTrue: false } : item))
                      )
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-bold border ${
                      !st.isTrue
                        ? 'bg-orange-500 text-slate-950 border-orange-300'
                        : 'bg-[#071326] text-slate-200 border-slate-500/40'
                    }`}
                  >
                    Falso
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={st.text}
                onChange={(e) =>
                  setTfStatements((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                  )
                }
                placeholder="Texto da afirmativa..."
                className="w-full rounded-lg bg-[#071326] border border-cyan-400/25 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={st.note}
                onChange={(e) =>
                  setTfStatements((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, note: e.target.value } : item))
                  )
                }
                placeholder="Comentário pedagógico desta afirmativa (opcional)"
                className="w-full rounded-lg bg-[#071326] border border-cyan-400/15 px-3 py-1.5 text-xs text-slate-200"
              />
            </div>
          ))}
        </fieldset>
      )}

      {questionType === 'association' && (
        <fieldset className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <legend className="text-sm font-bold text-cyan-300">
              Pares de Associação (Coluna I ↔ Coluna II)
            </legend>
            <button
              type="button"
              onClick={() =>
                setAssocPairs((prev) => [
                  ...prev,
                  { key: String(prev.length + 1), left: '', right: '' },
                ])
              }
              className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 text-xs font-bold text-cyan-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Novo Par
            </button>
          </div>

          {assocPairs.map((pair, idx) => (
            <div key={pair.key} className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl bg-[#0d203d] p-3.5 border border-cyan-400/20">
              <input
                type="text"
                value={pair.left}
                onChange={(e) =>
                  setAssocPairs((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, left: e.target.value } : item))
                  )
                }
                placeholder={`Coluna I — Item ${pair.key} (ex.: Becquerel)`}
                className="rounded-lg bg-[#071326] border border-cyan-400/25 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={pair.right}
                onChange={(e) =>
                  setAssocPairs((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, right: e.target.value } : item))
                  )
                }
                placeholder={`Coluna II — Correspondência ${pair.key}`}
                className="rounded-lg bg-[#071326] border border-orange-400/30 px-3 py-2 text-sm text-white"
              />
            </div>
          ))}
        </fieldset>
      )}

      {questionType === 'ordering' && (
        <fieldset className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <legend className="text-sm font-bold text-cyan-300">
              Etapas do Processo na Ordem Correta (1ª → última)
            </legend>
            <button
              type="button"
              onClick={() => setOrderingSteps((prev) => [...prev, ''])}
              className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 text-xs font-bold text-cyan-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Adicionar Etapa
            </button>
          </div>

          {orderingSteps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-orange-300 w-6">{idx + 1}.</span>
              <input
                type="text"
                value={step}
                onChange={(e) =>
                  setOrderingSteps((prev) => prev.map((s, i) => (i === idx ? e.target.value : s)))
                }
                placeholder={`Descreva a ${idx + 1}ª etapa`}
                className="flex-1 rounded-lg bg-[#0d203d] border border-cyan-400/25 px-3 py-2 text-sm text-white"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveOrderingStep(idx, -1)}
                aria-label={`Mover etapa ${idx + 1} para cima`}
                className="nl-btn-min rounded-lg border border-slate-500/40 bg-[#132d54] p-2 disabled:opacity-40"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={idx === orderingSteps.length - 1}
                onClick={() => moveOrderingStep(idx, 1)}
                aria-label={`Mover etapa ${idx + 1} para baixo`}
                className="nl-btn-min rounded-lg border border-slate-500/40 bg-[#132d54] p-2 disabled:opacity-40"
              >
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </fieldset>
      )}

      {questionType === 'essay' && (
        <div className="rounded-2xl border border-cyan-400/25 bg-[#071326] p-5">
          <label className="block text-sm">
            <span className="font-bold text-cyan-300">
              Espelho de Correção / Critérios Pedagógicos *
            </span>
            <textarea
              rows={3}
              value={essayRubric}
              onChange={(e) => setEssayRubric(e.target.value)}
              placeholder="Indique os conceitos físicos/químicos que o estudante deve articular na resposta..."
              className="mt-2 w-full rounded-xl bg-[#0d203d] border border-cyan-400/30 px-3.5 py-2.5 text-white"
            />
          </label>
        </div>
      )}

      {/* Justificativa Pedagógica Obrigatória */}
      <div className="text-sm">
        <label className="block">
          <span className="font-bold text-emerald-300">
            Justificativa Pedagógica da Resposta Correta *
          </span>
          <textarea
            rows={3}
            required
            value={pedagogicalJustification}
            onChange={(e) => setPedagogicalJustification(e.target.value)}
            placeholder="Explique passo a passo o raciocínio científico e as fórmulas/unidades envolvidas..."
            className="mt-1.5 w-full rounded-xl bg-[#071326] border border-emerald-400/35 px-3.5 py-2.5 text-white"
          />
        </label>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="nl-btn-min inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving
            ? 'Salvando no Supabase...'
            : editingQuestion
            ? 'Salvar Alterações da Questão'
            : 'Publicar Questão no Banco'}
        </button>
      </div>
    </form>
  );
};