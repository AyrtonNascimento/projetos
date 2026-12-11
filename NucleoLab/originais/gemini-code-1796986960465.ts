// src/services/studentAssessmentService.ts
import { supabase } from '../lib/supabaseClient';
import {
  InteractiveQuestionItem,
  SupportedQuestionType,
} from '../components/assessments/AssessmentRunner';
import { xpService } from './xpService';

export interface PublishedAssessmentSummary {
  id: string;
  title: string;
  description: string | null;
  classId: string | null;
  className: string | null;
  timeLimitMinutes: number | null;
  questionCount: number;
  totalPoints: number;
  createdAt: string;
}

export interface LoadedAssessmentBundle {
  assessment: PublishedAssessmentSummary;
  questions: InteractiveQuestionItem[];
}

interface RawQuestionOption {
  option_key: string;
  option_text: string;
  is_correct: boolean;
  order_index: number | null;
}

interface RawQuestionRecord {
  id: string;
  question_type: string;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  topic: string;
  competency_code: string | null;
  skill_code: string | null;
  prompt: string;
  media_url: string | null;
  correct_answer_payload: unknown;
  pedagogical_justification: string;
  distractors_explanation: Record<string, string> | null;
  xp_reward: number | null;
  question_options?: RawQuestionOption[] | null;
}

interface RawAssessmentQuestionRow {
  question_id: string;
  order_index: number | null;
  points: number | null;
  questions: RawQuestionRecord | RawQuestionRecord[] | null;
}

const SUPPORTED_TYPES: Set<SupportedQuestionType> = new Set([
  'multiple_choice',
  'true_false',
  'association',
  'graph_interpretation',
  'enem_contextualized',
]);

function normalizeQuestionType(rawType: string): SupportedQuestionType {
  if (SUPPORTED_TYPES.has(rawType as SupportedQuestionType)) {
    return rawType as SupportedQuestionType;
  }
  return 'multiple_choice';
}

function buildAssociationParts(
  payload: unknown
): { leftItems: { key: string; label: string }[]; rightChoices: string[] } {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return { leftItems: [], rightChoices: [] };
  }

  const record = payload as Record<string, unknown>;
  const entries = Object.entries(record);
  const leftItems = entries.map(([key]) => ({
    key,
    label: `Coluna I — Item ${key}`,
  }));

  const uniqueRight = Array.from(
    new Set(
      entries
        .map(([, val]) => (val === undefined || val === null ? '' : String(val)))
        .filter(Boolean)
    )
  );

  return { leftItems, rightChoices: uniqueRight };
}

function buildTrueFalseStatements(
  payload: unknown,
  distractors: Record<string, string>
): { id: string; text: string }[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return [];
  }

  return Object.keys(payload as Record<string, unknown>).map((stmtId) => ({
    id: stmtId,
    text: distractors[stmtId]
      ? `Afirmativa ${stmtId}: ${distractors[stmtId]}`
      : `Avalie a afirmativa ${stmtId} referente ao tema da questão.`,
  }));
}

function mapRawToInteractiveQuestion(
  row: RawAssessmentQuestionRow,
  index: number
): InteractiveQuestionItem | null {
  const rawQ = Array.isArray(row.questions) ? row.questions[0] : row.questions;
  if (!rawQ) return null;

  const qType = normalizeQuestionType(rawQ.question_type);
  const distractors = rawQ.distractors_explanation ?? {};
  const points = typeof row.points === 'number' && row.points > 0 ? row.points : 1;
  const xpReward = typeof rawQ.xp_reward === 'number' && rawQ.xp_reward > 0 ? rawQ.xp_reward : 25;

  const sortedOptions = [...(rawQ.question_options ?? [])].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  );

  const item: InteractiveQuestionItem = {
    id: rawQ.id || row.question_id || `q-${index + 1}`,
    questionType: qType,
    difficulty: rawQ.difficulty ?? 'intermediate',
    topic: rawQ.topic || 'Física e Química Nuclear',
    competencyCode: rawQ.competency_code ?? undefined,
    skillCode: rawQ.skill_code ?? undefined,
    prompt: rawQ.prompt,
    points,
    xpReward,
    correctAnswerPayload: rawQ.correct_answer_payload,
    pedagogicalJustification:
      rawQ.pedagogical_justification ||
      'Revise os conceitos fundamentais associados ao enunciado e às unidades físicas envolvidas.',
    distractorsExplanation: distractors,
  };

  if (
    qType === 'multiple_choice' ||
    qType === 'enem_contextualized' ||
    qType === 'graph_interpretation'
  ) {
    item.options = sortedOptions.map((opt) => ({
      key: opt.option_key,
      text: opt.option_text,
    }));
  } else if (qType === 'true_false') {
    item.statements = buildTrueFalseStatements(rawQ.correct_answer_payload, distractors);
  } else if (qType === 'association') {
    const assoc = buildAssociationParts(rawQ.correct_answer_payload);
    item.leftItems = assoc.leftItems;
    item.rightChoices = assoc.rightChoices;
  }

  return item;
}

export const studentAssessmentService = {
  /**
   * Lista avaliações publicadas disponíveis para o estudante.
   * Quando studentId é informado, inclui avaliações vinculadas às turmas do estudante
   * e avaliações abertas sem turma específica (class_id IS NULL).
   */
  async listPublishedAssessments(
    studentId?: string | null
  ): Promise<PublishedAssessmentSummary[]> {
    let memberClassIds: string[] = [];

    if (studentId) {
      const { data: memberships } = await supabase
        .from('class_members')
        .select('class_id')
        .eq('student_id', studentId);

      memberClassIds = (memberships ?? [])
        .map((m) => m.class_id)
        .filter((id): id is string => Boolean(id));
    }

    const { data: assessmentsData, error: assessErr } = await supabase
      .from('assessments')
      .select('id, title, description, class_id, time_limit_minutes, is_published, created_at')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (assessErr) {
      throw new Error(`Erro ao carregar avaliações: ${assessErr.message}`);
    }

    const filteredAssessments = (assessmentsData ?? []).filter((a) => {
      if (!a.class_id) return true;
      if (!studentId || memberClassIds.length === 0) return true;
      return memberClassIds.includes(a.class_id);
    });

    if (filteredAssessments.length === 0) {
      return [];
    }

    const assessmentIds = filteredAssessments.map((a) => a.id);
    const classIds = Array.from(
      new Set(
        filteredAssessments
          .map((a) => a.class_id)
          .filter((cid): cid is string => Boolean(cid))
      )
    );

    const [aqRes, classesRes] = await Promise.all([
      supabase
        .from('assessment_questions')
        .select('assessment_id, points')
        .in('assessment_id', assessmentIds),
      classIds.length > 0
        ? supabase.from('classes').select('id, name').in('id', classIds)
        : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    ]);

    const classNameById = new Map<string, string>();
    for (const c of classesRes.data ?? []) {
      classNameById.set(c.id, c.name);
    }

    const statsByAssessment = new Map<string, { count: number; points: number }>();
    for (const row of aqRes.data ?? []) {
      const prev = statsByAssessment.get(row.assessment_id) ?? { count: 0, points: 0 };
      const pts = typeof row.points === 'number' && row.points > 0 ? row.points : 1;
      statsByAssessment.set(row.assessment_id, {
        count: prev.count + 1,
        points: prev.points + pts,
      });
    }

    return filteredAssessments.map((a) => {
      const stats = statsByAssessment.get(a.id) ?? { count: 0, points: 0 };
      return {
        id: a.id,
        title: a.title,
        description: a.description ?? null,
        classId: a.class_id ?? null,
        className: a.class_id ? classNameById.get(a.class_id) ?? null : null,
        timeLimitMinutes: a.time_limit_minutes ?? null,
        questionCount: stats.count,
        totalPoints: Number(stats.points.toFixed(1)),
        createdAt: a.created_at,
      };
    });
  },

  /**
   * Carrega uma avaliação específica e suas questões ordenadas com alternativas.
   */
  async loadAssessmentForRunner(assessmentId: string): Promise<LoadedAssessmentBundle> {
    const { data: assessRow, error: assessErr } = await supabase
      .from('assessments')
      .select('id, title, description, class_id, time_limit_minutes, created_at')
      .eq('id', assessmentId)
      .single();

    if (assessErr || !assessRow) {
      throw new Error(
        `Não foi possível carregar a avaliação: ${assessErr?.message ?? 'registro não encontrado'}`
      );
    }

    let className: string | null = null;
    if (assessRow.class_id) {
      const { data: clsRow } = await supabase
        .from('classes')
        .select('name')
        .eq('id', assessRow.class_id)
        .maybeSingle();
      className = clsRow?.name ?? null;
    }

    const { data: aqRows, error: aqErr } = await supabase
      .from('assessment_questions')
      .select(
        `
        question_id,
        order_index,
        points,
        questions (
          id,
          question_type,
          difficulty,
          topic,
          competency_code,
          skill_code,
          prompt,
          media_url,
          correct_answer_payload,
          pedagogical_justification,
          distractors_explanation,
          xp_reward,
          question_options (
            option_key,
            option_text,
            is_correct,
            order_index
          )
        )
      `
      )
      .eq('assessment_id', assessmentId)
      .order('order_index', { ascending: true });

    if (aqErr) {
      throw new Error(`Erro ao carregar questões da avaliação: ${aqErr.message}`);
    }

    const orderedRows = (aqRows ?? []) as unknown as RawAssessmentQuestionRow[];
    const mappedQuestions = orderedRows
      .map((row, idx) => mapRawToInteractiveQuestion(row, idx))
      .filter((q): q is InteractiveQuestionItem => q !== null);

    const totalPoints = mappedQuestions.reduce((acc, q) => acc + q.points, 0);

    return {
      assessment: {
        id: assessRow.id,
        title: assessRow.title,
        description: assessRow.description ?? null,
        classId: assessRow.class_id ?? null,
        className,
        timeLimitMinutes: assessRow.time_limit_minutes ?? null,
        questionCount: mappedQuestions.length,
        totalPoints: Number(totalPoints.toFixed(1)),
        createdAt: assessRow.created_at,
      },
      questions: mappedQuestions,
    };
  },

  /**
   * Registra bônus de XP ao concluir uma avaliação quando o estudante está autenticado.
   */
  async recordAssessmentCompletionXp(params: {
    studentId?: string | null;
    assessmentId: string;
    assessmentTitle: string;
    xpEarned: number;
  }): Promise<void> {
    if (!params.studentId || params.xpEarned <= 0) return;
    await xpService.awardXp({
      userId: params.studentId,
      sourceType: 'assessment',
      sourceId: params.assessmentId,
      xpAmount: params.xpEarned,
      reason: `Avaliação concluída: ${params.assessmentTitle}`,
    });
  },
};