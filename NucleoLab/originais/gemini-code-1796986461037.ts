// Trecho atualizado para integrar QuestionBuilderForm em TeacherPortalContainer e AdminPortalContainer no src/App.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Search, Trash2 } from 'lucide-react';
import { supabase, ProfileRecord } from './lib/supabaseClient';
import {
  QuestionBuilderForm,
  EditableQuestionData,
  TrackOption,
} from './components/assessments/QuestionBuilderForm';
import {
  TeacherDashboard,
  ClassSummary,
  TopicDifficultyMetric,
  BankQuestionItem,
} from './components/dashboards/TeacherDashboard';
import {
  AdminDashboard,
  ManagedUserRow,
  SimulatorToggleRow,
  AuditLogRow,
} from './components/dashboards/AdminDashboard';
import { UserRole } from './types/accessibility';

interface QuestionBankManagerProps {
  authorId: string;
  onBankUpdated?: () => Promise<void> | void;
}

export const QuestionBankManager: React.FC<QuestionBankManagerProps> = ({
  authorId,
  onBankUpdated,
}) => {
  const [tracksList, setTracksList] = useState<TrackOption[]>([]);
  const [items, setItems] = useState<
    {
      id: string;
      topic: string;
      question_type: string;
      difficulty: string;
      prompt: string;
    }[]
  >([]);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [questionToEdit, setQuestionToEdit] = useState<EditableQuestionData | null>(null);
  const [loadingEdit, setLoadingEdit] = useState<boolean>(false);

  const loadBankAndTracks = useCallback(async () => {
    const [tracksRes, questionsRes] = await Promise.all([
      supabase.from('tracks').select('id, order_index, title').order('order_index'),
      supabase
        .from('questions')
        .select('id, topic, question_type, difficulty, prompt')
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    setTracksList((tracksRes.data ?? []) as TrackOption[]);
    setItems(questionsRes.data ?? []);
  }, []);

  useEffect(() => {
    loadBankAndTracks();
  }, [loadBankAndTracks]);

  const handleEditQuestion = async (questionId: string) => {
    setLoadingEdit(true);
    try {
      const [qRes, optRes] = await Promise.all([
        supabase.from('questions').select('*').eq('id', questionId).single(),
        supabase
          .from('question_options')
          .select('option_key, option_text, is_correct')
          .eq('question_id', questionId)
          .order('order_index'),
      ]);

      if (qRes.data) {
        setQuestionToEdit({
          ...(qRes.data as EditableQuestionData),
          options: optRes.data ?? [],
        });
      }
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    const confirmed = window.confirm(
      'Deseja realmente excluir esta questão do banco do NUCLEO LAB?'
    );
    if (!confirmed) return;

    await supabase.from('question_options').delete().eq('question_id', questionId);
    await supabase.from('questions').delete().eq('id', questionId);
    await supabase.from('audit_logs').insert({
      actor_id: authorId,
      action: 'delete_question',
      entity_type: 'questions',
      entity_id: questionId,
      metadata: {},
    });

    if (questionToEdit?.id === questionId) {
      setQuestionToEdit(null);
    }
    await loadBankAndTracks();
    await onBankUpdated?.();
  };

  const filteredItems = items.filter((q) => {
    const term = searchFilter.trim().toLowerCase();
    if (!term) return true;
    return (
      q.topic.toLowerCase().includes(term) ||
      q.prompt.toLowerCase().includes(term) ||
      q.question_type.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-8">
      <QuestionBuilderForm
        authorId={authorId}
        tracks={tracksList}
        editingQuestion={questionToEdit}
        onSaved={async () => {
          setQuestionToEdit(null);
          await loadBankAndTracks();
          await onBankUpdated?.();
        }}
        onCancelEdit={() => setQuestionToEdit(null)}
      />

      {/* Listagem do Banco de Questões com Edição e Exclusão */}
      <section
        aria-labelledby="bank-list-heading"
        className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="bank-list-heading" className="text-lg font-bold text-white">
            Questões Cadastradas ({filteredItems.length})
          </h3>

          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 text-cyan-300 absolute left-3 top-3" aria-hidden="true" />
            <input
              type="search"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filtrar por assunto ou enunciado..."
              className="w-full rounded-xl bg-[#071326] border border-cyan-400/30 pl-9 pr-3 py-2 text-xs sm:text-sm text-white"
            />
          </div>
        </div>

        {loadingEdit && (
          <p role="status" className="text-xs text-orange-300">
            Carregando dados da questão para edição...
          </p>
        )}

        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          {filteredItems.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-cyan-400/20 bg-[#071326] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="text-xs font-bold text-cyan-300">
                  {q.topic} • {q.question_type} • {q.difficulty}
                </span>
                <p className="text-sm text-slate-100 line-clamp-2">{q.prompt}</p>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => handleEditQuestion(q.id)}
                  className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 text-xs font-bold text-cyan-200 hover:border-orange-400"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-950/50 px-3 py-1.5 text-xs font-bold text-rose-200 hover:border-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const TeacherPortalContainer: React.FC<{ profile: ProfileRecord }> = ({ profile }) => {
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [questions, setQuestions] = useState<BankQuestionItem[]>([]);

  const loadTeacherData = useCallback(async () => {
    const [clsRes, qRes] = await Promise.all([
      supabase.from('classes').select('id, name, invite_code').eq('teacher_id', profile.id),
      supabase.from('questions').select('id, topic, difficulty, prompt').limit(50),
    ]);

    setClasses(
      (clsRes.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        inviteCode: c.invite_code,
        studentsCount: 0,
        avgCompletionPercent: 0,
        avgScorePercent: 0,
      }))
    );

    setQuestions(
      (qRes.data ?? []).map((q) => ({
        id: q.id,
        topic: q.topic,
        difficulty: q.difficulty,
        prompt: q.prompt,
      }))
    );
  }, [profile.id]);

  useEffect(() => {
    loadTeacherData();
  }, [loadTeacherData]);

  const handleCreateClass = async ({ name, description }: { name: string; description: string }) => {
    const inviteCode = `NL-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const { error } = await supabase.from('classes').insert({
      teacher_id: profile.id,
      name,
      description,
      invite_code: inviteCode,
    });
    if (error) throw new Error(error.message);
    await loadTeacherData();
  };

  const handleCreateAssessment = async (payload: {
    title: string;
    classId: string;
    questionIds: string[];
    timeLimitMinutes: number | null;
  }) => {
    const { data: created, error } = await supabase
      .from('assessments')
      .insert({
        title: payload.title,
        created_by: profile.id,
        class_id: payload.classId || null,
        time_limit_minutes: payload.timeLimitMinutes,
      })
      .select('id')
      .single();

    if (error) throw new Error(error.message);

    if (created && payload.questionIds.length > 0) {
      await supabase.from('assessment_questions').insert(
        payload.questionIds.map((qid, idx) => ({
          assessment_id: created.id,
          question_id: qid,
          order_index: idx + 1,
          points: 1,
        }))
      );
    }
  };

  const topicDifficulties: TopicDifficultyMetric[] = [
    { topic: 'Cálculo de Meia-Vida Exponencial', errorRatePercent: 34, studentsStruggling: 6 },
    { topic: 'Distinção entre Bq (Atividade) e Gy (Dose)', errorRatePercent: 28, studentsStruggling: 4 },
  ];

  return (
    <div className="space-y-10">
      <TeacherDashboard
        teacherName={profile.full_name}
        classes={classes}
        topicDifficulties={topicDifficulties}
        availableQuestions={questions}
        onCreateClass={handleCreateClass}
        onCreateAssessment={handleCreateAssessment}
      />

      <QuestionBankManager authorId={profile.id} onBankUpdated={loadTeacherData} />
    </div>
  );
};

export const AdminPortalContainer: React.FC<{ profile: ProfileRecord }> = ({ profile }) => {
  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [simulators, setSimulators] = useState<SimulatorToggleRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const loadAdminData = useCallback(async () => {
    const [usersRes, simsRes, logsRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, full_name, role, school_name, xp_total')
        .order('created_at', { ascending: false }),
      supabase
        .from('simulators')
        .select('slug, name, is_enabled, supports_ar, supports_vr')
        .order('name'),
      supabase
        .from('audit_logs')
        .select('id, action, entity_type, created_at, metadata')
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    setUsers(
      (usersRes.data ?? []).map((u) => ({
        id: u.id,
        fullName: u.full_name,
        role: u.role as UserRole,
        schoolName: u.school_name ?? undefined,
        xpTotal: u.xp_total ?? 0,
      }))
    );

    setSimulators(
      (simsRes.data ?? []).map((s) => ({
        slug: s.slug,
        name: s.name,
        isEnabled: s.is_enabled,
        supportsAr: s.supports_ar,
        supportsVr: s.supports_vr,
      }))
    );

    setAuditLogs(
      (logsRes.data ?? []).map((l) => ({
        id: l.id,
        action: l.action,
        entityType: l.entity_type,
        createdAt: new Date(l.created_at).toLocaleString('pt-BR'),
        details: JSON.stringify(l.metadata ?? {}),
      }))
    );
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleChangeUserRole = async (userId: string, newRole: UserRole) => {
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    await loadAdminData();
  };

  const handleToggleSimulator = async (slug: string, enabled: boolean) => {
    await supabase.from('simulators').update({ is_enabled: enabled }).eq('slug', slug);
    await loadAdminData();
  };

  return (
    <div className="space-y-10">
      <AdminDashboard
        currentUserRole={profile.role}
        users={users}
        simulators={simulators}
        auditLogs={auditLogs}
        onChangeUserRole={handleChangeUserRole}
        onToggleSimulator={handleToggleSimulator}
      />

      <QuestionBankManager authorId={profile.id} onBankUpdated={loadAdminData} />
    </div>
  );
};