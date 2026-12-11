// src/components/classes/StudentClassesAndInviteSection.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  GraduationCap,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAccessibility } from '../../context/AccessibilityContext';
import {
  JoinClassByInviteCard,
  JoinedClassResult,
} from './JoinClassByInviteCard';

export interface EnrolledClassItem {
  classId: string;
  name: string;
  description: string | null;
  inviteCode: string | null;
  joinedAt: string | null;
}

interface StudentClassesAndInviteSectionProps {
  studentId: string;
  selectedClassId?: string | null;
  onSelectClassFilter?: (classId: string | null) => void;
  onAssessmentsRefresh?: () => Promise<void> | void;
}

interface ClassMembershipRow {
  class_id: string;
  created_at?: string | null;
  joined_at?: string | null;
}

interface ClassRecordRow {
  id: string;
  name: string;
  description: string | null;
  invite_code: string | null;
}

export const StudentClassesAndInviteSection: React.FC<
  StudentClassesAndInviteSectionProps
> = ({
  studentId,
  selectedClassId = null,
  onSelectClassFilter,
  onAssessmentsRefresh,
}) => {
  const { announce } = useAccessibility();

  const [classes, setClasses] = useState<EnrolledClassItem[]>([]);
  const [loadingClasses, setLoadingClasses] = useState<boolean>(true);
  const [refreshingAssessments, setRefreshingAssessments] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadEnrolledClasses = useCallback(async () => {
    if (!studentId) {
      setClasses([]);
      setLoadingClasses(false);
      return;
    }

    setLoadingClasses(true);
    setErrorMsg(null);

    try {
      const { data: memberRows, error: memberErr } = await supabase
        .from('class_members')
        .select('*')
        .eq('student_id', studentId);

      if (memberErr) {
        throw new Error(`Erro ao carregar vínculos de turma: ${memberErr.message}`);
      }

      const typedMembers = (memberRows ?? []) as unknown as ClassMembershipRow[];
      const classIds = Array.from(
        new Set(typedMembers.map((m) => m.class_id).filter(Boolean))
      );

      if (classIds.length === 0) {
        setClasses([]);
        return;
      }

      const { data: classRows, error: classErr } = await supabase
        .from('classes')
        .select('id, name, description, invite_code')
        .in('id', classIds)
        .order('name', { ascending: true });

      if (classErr) {
        throw new Error(`Erro ao carregar dados das turmas: ${classErr.message}`);
      }

      const joinedByClassId = new Map<string, string | null>();
      for (const m of typedMembers) {
        joinedByClassId.set(m.class_id, m.joined_at ?? m.created_at ?? null);
      }

      const mapped: EnrolledClassItem[] = ((classRows ?? []) as ClassRecordRow[]).map(
        (c) => ({
          classId: c.id,
          name: c.name,
          description: c.description ?? null,
          inviteCode: c.invite_code ?? null,
          joinedAt: joinedByClassId.get(c.id) ?? null,
        })
      );

      setClasses(mapped);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Falha ao consultar turmas no Supabase.';
      setErrorMsg(msg);
      announce(msg);
    } finally {
      setLoadingClasses(false);
    }
  }, [studentId, announce]);

  useEffect(() => {
    loadEnrolledClasses();
  }, [loadEnrolledClasses]);

  const triggerAssessmentsUpdate = useCallback(async () => {
    if (!onAssessmentsRefresh) return;
    setRefreshingAssessments(true);
    try {
      await onAssessmentsRefresh();
      announce('Avaliações disponíveis atualizadas.');
    } finally {
      setRefreshingAssessments(false);
    }
  }, [onAssessmentsRefresh, announce]);

  const handleJoinedClass = async (_result: JoinedClassResult) => {
    await loadEnrolledClasses();
    await triggerAssessmentsUpdate();
  };

  const handleManualRefresh = async () => {
    await Promise.all([loadEnrolledClasses(), triggerAssessmentsUpdate()]);
  };

  return (
    <div className="space-y-6">
      <JoinClassByInviteCard onJoined={handleJoinedClass} />

      <section
        aria-labelledby="enrolled-classes-heading"
        className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 text-slate-50 space-y-4"
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-cyan-400/20 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
              <GraduationCap className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
              Minhas Turmas • Matrículas Ativas
            </span>
            <h2 id="enrolled-classes-heading" className="mt-2 text-lg sm:text-xl font-bold text-white">
              Turmas Vinculadas ({classes.length})
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-200">
              Acompanhe suas turmas e atualize as avaliações publicadas pelos docentes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedClassId && onSelectClassFilter && (
              <button
                type="button"
                onClick={() => onSelectClassFilter(null)}
                className="nl-btn-min rounded-xl border border-orange-400/45 bg-[#132d54] px-3.5 py-2 text-xs font-bold text-orange-200 hover:border-orange-300"
              >
                Mostrar Todas as Turmas
              </button>
            )}

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loadingClasses || refreshingAssessments}
              className="nl-btn-min inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#132d54] px-4 py-2 text-xs font-bold text-cyan-200 hover:border-orange-400 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  loadingClasses || refreshingAssessments ? 'animate-spin' : ''
                }`}
                aria-hidden="true"
              />
              {refreshingAssessments
                ? 'Atualizando avaliações...'
                : 'Atualizar Avaliações'}
            </button>
          </div>
        </header>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/50 bg-rose-950/60 p-4 text-xs sm:text-sm font-semibold text-rose-100"
          >
            ✕ {errorMsg}
          </div>
        )}

        {loadingClasses ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-[#071326] p-5 text-xs sm:text-sm text-cyan-200"
          >
            <Loader2 className="h-4 w-4 animate-spin text-orange-400" aria-hidden="true" />
            Carregando turmas vinculadas ao estudante...
          </div>
        ) : classes.length === 0 ? (
          <div className="rounded-xl border border-cyan-400/20 bg-[#071326] p-5 text-xs sm:text-sm text-slate-200">
            Você ainda não está vinculado a nenhuma turma. Use o campo de código de convite acima para entrar na turma do seu professor.
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {classes.map((cls) => {
              const isSelected = selectedClassId === cls.classId;
              return (
                <li
                  key={cls.classId}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-orange-400 bg-[#132d54]'
                      : 'border-cyan-400/25 bg-[#071326]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
                        <span>{cls.name}</span>
                      </h3>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/20 px-2.5 py-0.5 text-[11px] font-bold text-orange-300 border border-orange-400/40">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Filtrada
                        </span>
                      )}
                    </div>

                    {cls.description && (
                      <p className="text-xs text-slate-300 line-clamp-2">
                        {cls.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cyan-400/15 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
                      {cls.joinedAt
                        ? `Desde ${new Date(cls.joinedAt).toLocaleDateString('pt-BR')}`
                        : 'Vínculo ativo'}
                    </span>

                    {onSelectClassFilter && (
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          const nextId = isSelected ? null : cls.classId;
                          onSelectClassFilter(nextId);
                          announce(
                            nextId
                              ? `Filtrando avaliações da turma ${cls.name}.`
                              : 'Exibindo avaliações de todas as turmas.'
                          );
                        }}
                        className="nl-btn-min rounded-lg border border-cyan-400/35 bg-[#0d203d] px-3 py-1 text-xs font-bold text-cyan-200 hover:border-orange-400"
                      >
                        {isSelected ? 'Limpar Filtro' : 'Filtrar Avaliações'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};