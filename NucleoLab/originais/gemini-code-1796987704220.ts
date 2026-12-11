// src/components/classes/JoinClassByInviteCard.tsx
import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, UserPlus } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useAccessibility } from '../../context/AccessibilityContext';

export interface JoinedClassResult {
  classId: string;
  className: string;
  alreadyMember: boolean;
}

interface JoinClassByInviteCardProps {
  onJoined?: (result: JoinedClassResult) => Promise<void> | void;
}

interface JoinClassRpcRow {
  class_id: string;
  class_name: string;
  already_member: boolean;
}

export const JoinClassByInviteCard: React.FC<JoinClassByInviteCardProps> = ({
  onJoined,
}) => {
  const { announce } = useAccessibility();

  const [inviteCode, setInviteCode] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<JoinedClassResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessInfo(null);

    const cleanedCode = inviteCode.trim().toUpperCase();
    if (!cleanedCode) {
      const msg = 'Digite o código de convite fornecido pelo professor.';
      setErrorMsg(msg);
      announce(msg);
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('join_class_by_invite_code', {
        p_invite_code: cleanedCode,
      });

      if (error) {
        throw new Error(error.message);
      }

      const row = (Array.isArray(data) ? data[0] : data) as JoinClassRpcRow | undefined;
      if (!row?.class_id) {
        throw new Error('Não foi possível confirmar o ingresso na turma.');
      }

      const result: JoinedClassResult = {
        classId: row.class_id,
        className: row.class_name,
        alreadyMember: Boolean(row.already_member),
      };

      setSuccessInfo(result);
      setInviteCode('');

      const spoken = result.alreadyMember
        ? `Você já participa da turma ${result.className}.`
        : `Ingresso realizado na turma ${result.className}.`;
      announce(spoken);

      await onJoined?.(result);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao validar o código de convite.';
      setErrorMsg(msg);
      announce(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="join-class-heading"
      className="rounded-2xl border border-cyan-400/30 bg-[#0d203d] p-6 text-slate-50 space-y-4"
    >
      <header className="space-y-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300 border border-cyan-400/30">
          <KeyRound className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
          Vinculação de Turma • Código do Docente
        </span>
        <h2 id="join-class-heading" className="text-lg sm:text-xl font-bold text-white">
          Entrar em uma Turma por Código de Convite
        </h2>
        <p className="text-xs sm:text-sm text-slate-200">
          Digite o código compartilhado pelo seu professor (por exemplo, <code className="text-cyan-300">NL-7X4K9</code>) para acessar as avaliações da turma.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <label htmlFor="class-invite-code-input" className="sr-only">
            Código de convite da turma
          </label>
          <input
            id="class-invite-code-input"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={inviteCode}
            disabled={submitting}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            placeholder="Ex.: NL-7X4K9"
            className="w-full rounded-xl bg-[#071326] border border-cyan-400/35 px-4 py-2.5 text-sm font-bold tracking-wider uppercase text-white"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="nl-btn-min inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-slate-950 hover:bg-orange-400 disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Validando...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Entrar na Turma
            </>
          )}
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/50 bg-rose-950/60 p-3.5 text-xs sm:text-sm font-semibold text-rose-100"
        >
          ✕ {errorMsg}
        </div>
      )}

      {successInfo && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/45 bg-emerald-950/45 p-3.5 text-xs sm:text-sm text-emerald-100 flex items-center gap-2.5"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>
            {successInfo.alreadyMember
              ? `Você já faz parte da turma "${successInfo.className}".`
              : `Você entrou na turma "${successInfo.className}" com sucesso!`}
          </span>
        </div>
      )}
    </section>
  );
};