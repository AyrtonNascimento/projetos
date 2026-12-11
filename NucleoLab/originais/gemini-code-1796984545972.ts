// src/components/dashboards/StudentDashboard.tsx
import React, { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Compass, Sparkles, TrendingUp } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

export interface TrackProgressItem {
  trackId: string;
  orderIndex: number;
  title: string;
  completionPercent: number;
  xpEarned: number;
}

export interface QuestionHistoryItem {
  id: string;
  topic: string;
  questionType: string;
  isCorrect: boolean;
  answeredAt: string;
  recommendation: string;
}

export interface ChallengeBadgeItem {
  id: string;
  title: string;
  badgeName: string;
  unlocked: boolean;
  progressPercent: number;
}

interface StudentDashboardProps {
  studentName: string;
  schoolName?: string;
  xpTotal: number;
  levelCurrent: number;
  tracks: TrackProgressItem[];
  pendingActivities: { id: string; title: string; dueLabel: string; trackTitle: string }[];
  history: QuestionHistoryItem[];
  challenges: ChallengeBadgeItem[];
  onOpenTrack?: (trackId: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  studentName,
  schoolName = 'Ensino Médio',
  xpTotal,
  levelCurrent,
  tracks,
  pendingActivities,
  history,
  challenges,
  onOpenTrack,
}) => {
  const { prefs, announce } = useAccessibility();
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('all');

  const avgCompletion = useMemo(() => {
    if (!tracks.length) return 0;
    const sum = tracks.reduce((acc, t) => acc + t.completionPercent, 0);
    return Math.round(sum / tracks.length);
  }, [tracks]);

  const weakTopics = useMemo(() => {
    const counts = new Map<string, { total: number; wrong: number; tip: string }>();
    for (const item of history) {
      const current = counts.get(item.topic) ?? { total: 0, wrong: 0, tip: item.recommendation };
      current.total += 1;
      if (!item.isCorrect) current.wrong += 1;
      counts.set(item.topic, current);
    }
    return Array.from(counts.entries())
      .filter(([, stats]) => stats.wrong > 0)
      .map(([topic, stats]) => ({
        topic,
        accuracy: Math.round(((stats.total - stats.wrong) / stats.total) * 100),
        tip: stats.tip,
      }));
  }, [history]);

  const filteredHistory = useMemo(() => {
    if (selectedTopicFilter === 'all') return history;
    return history.filter((h) => h.topic === selectedTopicFilter);
  }, [history, selectedTopicFilter]);

  const topicsList = useMemo(
    () => Array.from(new Set(history.map((h) => h.topic))),
    [history]
  );

  return (
    <div className="space-y-8 text-slate-50">
      {/* Cabeçalho do Estudante */}
      <section
        aria-labelledby="student-header-title"
        className="rounded-2xl border border-cyan-400/30 bg-gradient-to-r from-[#0d203d] to-[#132d54] p-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
            <Sparkles className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Painel do Estudante • {schoolName}
          </span>
          <h1 id="student-header-title" className="mt-2 text-2xl font-bold text-white">
            Olá, {studentName}
          </h1>
          <p className="text-sm text-slate-200">
            {prefs.neuro.simpleLanguage
              ? 'Acompanhe seu avanço nas trilhas, faça as atividades pendentes e veja o que revisar.'
              : 'Acompanhe seu avanço conceitual nas 8 trilhas, conquistas desbloqueadas e recomendações personalizadas.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-cyan-400/30 bg-[#071326] px-4 py-3 text-center">
            <span className="block text-xs text-slate-300">Nível</span>
            <strong className="text-xl font-extrabold text-cyan-300">Nv. {levelCurrent}</strong>
          </div>
          <div className="rounded-xl border border-orange-400/30 bg-[#071326] px-4 py-3 text-center">
            <span className="block text-xs text-slate-300">Pontuação XP</span>
            <strong className="text-xl font-extrabold text-orange-300">
              {xpTotal.toLocaleString('pt-BR')} XP
            </strong>
          </div>
          <div className="rounded-xl border border-emerald-400/30 bg-[#071326] px-4 py-3 text-center">
            <span className="block text-xs text-slate-300">Progresso Geral</span>
            <strong className="text-xl font-extrabold text-emerald-300">{avgCompletion}%</strong>
          </div>
        </div>
      </section>

      {/* Trilhas e Atividades Pendentes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section
          aria-labelledby="tracks-progress-title"
          className="lg:col-span-2 rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 id="tracks-progress-title" className="text-lg font-bold text-white flex items-center gap-2">
              <Compass className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              Progresso por Trilha (1 a 8)
            </h2>
          </div>

          <ul className="space-y-3">
            {tracks.map((track) => (
              <li
                key={track.trackId}
                className="rounded-xl border border-cyan-400/15 bg-[#071326] p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {track.orderIndex}. {track.title}
                    </span>
                    <span className="text-xs font-semibold text-cyan-300">
                      {track.completionPercent}% • +{track.xpEarned} XP
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={track.completionPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Progresso em ${track.title}: ${track.completionPercent}%`}
                    className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
                  >
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-orange-400"
                      style={{ width: `${track.completionPercent}%` }}
                    />
                  </div>
                </div>

                {onOpenTrack && (
                  <button
                    type="button"
                    onClick={() => {
                      announce(`Abrindo trilha ${track.title}.`);
                      onOpenTrack(track.trackId);
                    }}
                    className="nl-btn-min rounded-lg border border-cyan-400/40 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400"
                  >
                    {track.completionPercent === 100 ? 'Revisar' : 'Continuar'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Atividades Pendentes e Recomendações */}
        <div className="space-y-6">
          <section
            aria-labelledby="pending-title"
            className="rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 space-y-3"
          >
            <h2 id="pending-title" className="text-lg font-bold text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-400" aria-hidden="true" />
              Atividades Pendentes
            </h2>
            {pendingActivities.length === 0 ? (
              <p className="text-sm text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Nenhuma atividade pendente no momento.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {pendingActivities.map((act) => (
                  <li key={act.id} className="rounded-xl border border-orange-400/25 bg-[#071326] p-3">
                    <span className="block text-sm font-bold text-white">{act.title}</span>
                    <span className="block text-xs text-cyan-300">{act.trackTitle}</span>
                    <span className="mt-1 inline-block text-xs text-orange-300">{act.dueLabel}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-labelledby="recommendations-title"
            className="rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 space-y-3"
          >
            <h2 id="recommendations-title" className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              Recomendações de Estudo
            </h2>
            {weakTopics.length === 0 ? (
              <p className="text-sm text-slate-200">
                Seu aproveitamento nas questões respondidas está consistente. Avance para o próximo desafio!
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {weakTopics.map((w) => (
                  <li key={w.topic} className="rounded-xl border border-cyan-400/20 bg-[#071326] p-3">
                    <div className="flex justify-between font-bold text-white">
                      <span>{w.topic}</span>
                      <span className="text-orange-300">Acerto: {w.accuracy}%</span>
                    </div>
                    <p className="mt-1 text-slate-200">{w.tip}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Conquistas e Medalhas */}
      <section aria-labelledby="challenges-title" className="rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 space-y-4">
        <h2 id="challenges-title" className="text-lg font-bold text-white flex items-center gap-2">
          <Award className="h-5 w-5 text-orange-400" aria-hidden="true" />
          Desafios Científicos, Medalhas e Certificados
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {challenges.map((ch) => (
            <div
              key={ch.id}
              className={`rounded-xl border p-4 ${
                ch.unlocked
                  ? 'border-orange-400/50 bg-[#132d54]'
                  : 'border-slate-600/40 bg-[#071326]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  {ch.unlocked ? '✓ Conquistado' : `Em andamento (${ch.progressPercent}%)`}
                </span>
                <span className="text-xs font-semibold text-orange-300">{ch.badgeName}</span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-white">{ch.title}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* Histórico de Questões */}
      <section aria-labelledby="history-title" className="rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="history-title" className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-cyan-300" aria-hidden="true" />
            Histórico de Questões
          </h2>
          <label className="text-xs font-semibold flex items-center gap-2">
            <span>Filtrar assunto:</span>
            <select
              value={selectedTopicFilter}
              onChange={(e) => setSelectedTopicFilter(e.target.value)}
              className="rounded-lg bg-[#071326] border border-cyan-400/30 px-3 py-1.5 text-white"
            >
              <option value="all">Todos os assuntos</option>
              {topicsList.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto rounded-xl border border-cyan-400/20">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#071326] text-xs uppercase text-cyan-300">
              <tr>
                <th scope="col" className="px-4 py-3">Assunto</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3">Resultado</th>
                <th scope="col" className="px-4 py-3">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-400/15 bg-[#0d203d]">
              {filteredHistory.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium">{item.topic}</td>
                  <td className="px-4 py-3 text-slate-300">{item.questionType}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.isCorrect
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                          : 'bg-orange-500/20 text-orange-200 border border-orange-400/40'
                      }`}
                    >
                      {item.isCorrect ? '✓ Correta' : '↻ Revisar'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">{item.answeredAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};