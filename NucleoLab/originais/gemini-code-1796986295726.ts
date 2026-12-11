// src/App.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Atom, LogOut, Shield, UserCircle2 } from 'lucide-react';
import './styles/nucleo-theme.css';

import { AccessibilityProvider, useAccessibility } from './context/AccessibilityContext';
import { supabase, ProfileRecord } from './lib/supabaseClient';
import { authService } from './services/authService';
import { UserRole } from './types/accessibility';

import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { InclusiveOnboardingModal } from './components/accessibility/InclusiveOnboardingModal';
import { HomePage } from './pages/HomePage';
import { AuthScreen } from './components/auth/AuthScreen';
import {
  PedagogicalTracksModule,
  NUCLEO_LAB_TRACKS,
} from './components/tracks/PedagogicalTracksModule';
import { NuclearGlossaryModule } from './components/glossary/NuclearGlossaryModule';
import { FusionSimulator } from './components/simulators/FusionSimulator';
import { FissionAndCompareSimulator } from './components/simulators/FissionAndCompareSimulator';
import { RadioactivityAndPlantSimulator } from './components/simulators/RadioactivityAndPlantSimulator';
import { NuclearXRViewer } from './components/xr/NuclearXRViewer';
import { AssessmentRunner, InteractiveQuestionItem } from './components/assessments/AssessmentRunner';
import { AuthenticatedStudentPortal } from './components/dashboards/AuthenticatedStudentPortal';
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

const SAMPLE_ASSESSMENT_QUESTIONS: InteractiveQuestionItem[] = [
  {
    id: 'q-enem-meia-vida-01',
    questionType: 'graph_interpretation',
    difficulty: 'intermediate',
    topic: 'Radioatividade e Meia-Vida',
    competencyCode: 'CA1',
    skillCode: 'H05',
    prompt:
      'Em um laboratório de radioisótopos, a massa de uma amostra cai de 800 g (t = 0 d) para 400 g (t = 4 d), 200 g (t = 8 d) e 100 g (t = 12 d). Qual é a meia-vida e a massa restante após 20 dias?',
    points: 2.5,
    xpReward: 40,
    chartData: [
      { label: '0 dias', value: 800, unit: 'g' },
      { label: '4 dias', value: 400, unit: 'g' },
      { label: '8 dias', value: 200, unit: 'g' },
      { label: '12 dias', value: 100, unit: 'g' },
    ],
    options: [
      { key: 'A', text: 'Meia-vida de 4 dias; massa restante de 25 g.' },
      { key: 'B', text: 'Meia-vida de 4 dias; massa restante de 50 g.' },
      { key: 'C', text: 'Meia-vida de 8 dias; massa restante de 100 g.' },
      { key: 'D', text: 'Meia-vida de 2 dias; massa restante de 12,5 g.' },
    ],
    correctAnswerPayload: 'A',
    pedagogicalJustification:
      'A massa reduz-se à metade a cada 4 dias (T½ = 4 dias). Em 20 dias ocorrem 5 meias-vidas: 800 / 2⁵ = 25 g.',
    distractorsExplanation: {
      B: 'Corresponde a 4 meias-vidas (16 dias), não 20 dias.',
      C: 'Confunde 8 dias (duas meias-vidas) com o valor de T½.',
      D: 'Divide o intervalo de 4 dias por 2 sem respaldo nos dados.',
    },
  },
  {
    id: 'q-tf-radioprotecao-02',
    questionType: 'true_false',
    difficulty: 'basic',
    topic: 'Proteção Radiológica e Unidades',
    competencyCode: 'CA1',
    skillCode: 'H03',
    prompt: 'Classifique cada afirmativa sobre radioatividade e proteção radiológica como Verdadeira ou Falsa:',
    points: 2.5,
    xpReward: 35,
    statements: [
      { id: 'I', text: 'I. Becquerel (Bq) mede atividade (1 decaimento/s) e Gray (Gy) mede dose absorvida (1 J/kg).' },
      { id: 'II', text: 'II. Distância, tempo reduzido de exposição e blindagem adequada diminuem a dose recebida.' },
      { id: 'III', text: 'III. Partículas alfa atravessam chapas grossas de chumbo com mais facilidade que raios gama.' },
    ],
    correctAnswerPayload: { I: true, II: true, III: false },
    pedagogicalJustification:
      'I e II estão corretas. III é falsa porque partículas alfa são facilmente barradas até por papel, enquanto raios gama exigem blindagem densa.',
    distractorsExplanation: {
      III: 'Inverte o poder de penetração entre radiação alfa (baixa penetração) e gama (alta penetração).',
    },
  },
];

const TracksPortalPage: React.FC<{
  profile: ProfileRecord | null;
  onProfileRefresh: () => Promise<void>;
}> = ({ profile, onProfileRefresh }) => {
  const [completedTrackIds, setCompletedTrackIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadCompleted = async () => {
      if (!profile?.id) {
        if (active) setCompletedTrackIds([]);
        return;
      }

      const validIds = new Set(NUCLEO_LAB_TRACKS.map((t) => t.id));
      const { data } = await supabase
        .from('module_progress')
        .select('module_id, completed')
        .eq('student_id', profile.id)
        .eq('completed', true);

      if (active && data) {
        const matched = data
          .map((row) => row.module_id)
          .filter((mid): mid is string => typeof mid === 'string' && validIds.has(mid));
        setCompletedTrackIds(matched);
      }
    };

    loadCompleted();
    return () => {
      active = false;
    };
  }, [profile?.id]);

  const handleTrackCompleted = async (trackId: string) => {
    setCompletedTrackIds((prev) => (prev.includes(trackId) ? prev : [...prev, trackId]));
    if (profile?.id) {
      await onProfileRefresh();
    }
  };

  return (
    <PedagogicalTracksModule
      studentId={profile?.id}
      completedTrackIds={completedTrackIds}
      onTrackCompleted={handleTrackCompleted}
    />
  );
};

const LabsHubPage: React.FC = () => (
  <div className="space-y-10">
    <FusionSimulator />
    <FissionAndCompareSimulator />
    <RadioactivityAndPlantSimulator />
  </div>
);

const TeacherPortalContainer: React.FC<{ profile: ProfileRecord }> = ({ profile }) => {
  const [classes, setClasses] = useState<ClassSummary[]>([]);
  const [questions, setQuestions] = useState<BankQuestionItem[]>([]);

  const loadTeacherData = useCallback(async () => {
    const [clsRes, qRes] = await Promise.all([
      supabase.from('classes').select('id, name, invite_code').eq('teacher_id', profile.id),
      supabase.from('questions').select('id, topic, difficulty, prompt').limit(30),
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
    <TeacherDashboard
      teacherName={profile.full_name}
      classes={classes}
      topicDifficulties={topicDifficulties}
      availableQuestions={questions}
      onCreateClass={handleCreateClass}
      onCreateAssessment={handleCreateAssessment}
    />
  );
};

const AdminPortalContainer: React.FC<{ profile: ProfileRecord }> = ({ profile }) => {
  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [simulators, setSimulators] = useState<SimulatorToggleRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  const loadAdminData = useCallback(async () => {
    const [usersRes, simsRes, logsRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, role, school_name, xp_total').order('created_at', { ascending: false }),
      supabase.from('simulators').select('slug, name, is_enabled, supports_ar, supports_vr').order('name'),
      supabase.from('audit_logs').select('id, action, entity_type, created_at, metadata').order('created_at', { ascending: false }).limit(20),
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
    <AdminDashboard
      currentUserRole={profile.role}
      users={users}
      simulators={simulators}
      auditLogs={auditLogs}
      onChangeUserRole={handleChangeUserRole}
      onToggleSimulator={handleToggleSimulator}
    />
  );
};

const AppShell: React.FC = () => {
  const navigate = useNavigate();
  const { updatePrefs, announce } = useAccessibility();

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [showA11yPanel, setShowA11yPanel] = useState<boolean>(false);

  const syncProfile = useCallback(async () => {
    setLoadingAuth(true);
    try {
      const current = await authService.getCurrentProfile();
      setProfile(current);
      if (current?.accessibility_prefs) {
        updatePrefs((prev) => ({
          visual: { ...prev.visual, ...current.accessibility_prefs.visual },
          auditory: { ...prev.auditory, ...current.accessibility_prefs.auditory },
          motor: { ...prev.motor, ...current.accessibility_prefs.motor },
          neuro: { ...prev.neuro, ...current.accessibility_prefs.neuro },
        }));
      }
    } catch {
      setProfile(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [updatePrefs]);

  useEffect(() => {
    syncProfile();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setProfile(null);
        setLoadingAuth(false);
      } else {
        syncProfile();
      }
    });
    return () => listener.subscription.unsubscribe();
  }, [syncProfile]);

  const handleLogout = async () => {
    await authService.signOut();
    setProfile(null);
    announce('Sessão encerrada.');
    navigate('/');
  };

  const dashboardPathByRole: Record<UserRole, string> = {
    student: '/painel-estudante',
    teacher: '/painel-professor',
    admin: '/painel-admin',
  };

  return (
    <div className="min-h-screen bg-[#071326] text-slate-50 flex flex-col">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-orange-500 focus:px-4 focus:py-2 focus:font-bold focus:text-slate-950"
      >
        Pular para o conteúdo principal
      </a>

      {/* Barra Global de Navegação */}
      <header className="sticky top-0 z-40 border-b border-cyan-400/20 bg-[#0d203d]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/30 border border-cyan-400/40">
              <Atom className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            </span>
            <span className="font-extrabold tracking-wide text-white text-base">NUCLEO LAB</span>
          </Link>

          <nav aria-label="Menu principal" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Link to="/trilhas" className="nl-btn-min inline-flex items-center px-3 rounded-lg hover:bg-[#132d54]">
              Trilhas
            </Link>
            <Link to="/laboratorios" className="nl-btn-min inline-flex items-center px-3 rounded-lg hover:bg-[#132d54]">
              Laboratórios
            </Link>
            <Link to="/xr" className="nl-btn-min inline-flex items-center px-3 rounded-lg hover:bg-[#132d54]">
              3D / AR / VR
            </Link>
            <Link to="/avaliacao-pratica" className="nl-btn-min inline-flex items-center px-3 rounded-lg hover:bg-[#132d54]">
              Questões ENEM
            </Link>
            <Link to="/glossario" className="nl-btn-min inline-flex items-center px-3 rounded-lg hover:bg-[#132d54]">
              Glossário
            </Link>

            <button
              type="button"
              onClick={() => setShowA11yPanel((v) => !v)}
              className="nl-btn-min inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-[#132d54] px-3 py-1.5 font-semibold text-cyan-200 hover:border-orange-400"
            >
              <Shield className="h-4 w-4 text-orange-400" aria-hidden="true" />
              Acessibilidade
            </button>

            {profile ? (
              <>
                <Link
                  to={dashboardPathByRole[profile.role]}
                  className="nl-btn-min inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 font-bold text-white hover:bg-blue-500"
                >
                  <UserCircle2 className="h-4 w-4 text-orange-300" aria-hidden="true" />
                  Meu Painel
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="nl-btn-min inline-flex items-center gap-1 rounded-lg border border-slate-400/40 px-3 py-1.5 font-semibold hover:border-orange-400"
                >
                  <LogOut className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  Sair
                </button>
              </>
            ) : (
              <Link
                to="/acesso"
                className="nl-btn-min inline-flex items-center rounded-lg bg-orange-500 px-4 py-1.5 font-bold text-slate-950 hover:bg-orange-400"
              >
                Entrar / Cadastrar
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main id="conteudo-principal" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 space-y-8">
        {showA11yPanel && (
          <InclusiveOnboardingModal onComplete={() => setShowA11yPanel(false)} />
        )}

        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/acesso"
            element={
              profile ? (
                <Navigate to={dashboardPathByRole[profile.role]} replace />
              ) : (
                <AuthScreen onAuthenticated={syncProfile} />
              )
            }
          />
          <Route
            path="/trilhas"
            element={<TracksPortalPage profile={profile} onProfileRefresh={syncProfile} />}
          />
          <Route path="/laboratorios" element={<LabsHubPage />} />
          <Route path="/xr" element={<NuclearXRViewer />} />
          <Route path="/glossario" element={<NuclearGlossaryModule />} />

          <Route
            path="/avaliacao-pratica"
            element={
              <AssessmentRunner
                assessmentId="simulado-aberto-enem-01"
                assessmentTitle="Simulado Contextualizado — Radioatividade e Proteção Radiológica"
                studentId={profile?.id ?? 'visitante'}
                questions={SAMPLE_ASSESSMENT_QUESTIONS}
                practiceMode={true}
              />
            }
          />

          <Route
            path="/painel-estudante"
            element={
              <ProtectedRoute profile={profile} loadingAuth={loadingAuth} allowedRoles={['student', 'admin']}>
                <AuthenticatedStudentPortal />
              </ProtectedRoute>
            }
          />

          <Route
            path="/painel-professor"
            element={
              <ProtectedRoute profile={profile} loadingAuth={loadingAuth} allowedRoles={['teacher', 'admin']}>
                {profile ? <TeacherPortalContainer profile={profile} /> : <div />}
              </ProtectedRoute>
            }
          />

          <Route
            path="/painel-admin"
            element={
              <ProtectedRoute profile={profile} loadingAuth={loadingAuth} allowedRoles={['admin']}>
                {profile ? <AdminPortalContainer profile={profile} /> : <div />}
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <AccessibilityProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AccessibilityProvider>
  );
}