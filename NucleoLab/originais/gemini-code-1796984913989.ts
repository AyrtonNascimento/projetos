// src/components/dashboards/AuthenticatedStudentPortal.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { LogOut, Loader2 } from 'lucide-react';
import { supabase, ProfileRecord } from '../../lib/supabaseClient';
import { authService } from '../../services/authService';
import { useAccessibility } from '../../context/AccessibilityContext';
import { AuthScreen } from '../auth/AuthScreen';
import {
  StudentDashboard,
  TrackProgressItem,
  ChallengeBadgeItem,
} from './StudentDashboard';

export const AuthenticatedStudentPortal: React.FC = () => {
  const { updatePrefs, announce } = useAccessibility();

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [tracks, setTracks] = useState<TrackProgressItem[]>([]);
  const [challenges, setChallenges] = useState<ChallengeBadgeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStudentData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const currentProfile = await authService.getCurrentProfile();
      setProfile(currentProfile);

      if (!currentProfile) {
        setLoading(false);
        return;
      }

      if (currentProfile.accessibility_prefs) {
        updatePrefs((prev) => ({
          visual: { ...prev.visual, ...currentProfile.accessibility_prefs.visual },
          auditory: { ...prev.auditory, ...currentProfile.accessibility_prefs.auditory },
          motor: { ...prev.motor, ...currentProfile.accessibility_prefs.motor },
          neuro: { ...prev.neuro, ...currentProfile.accessibility_prefs.neuro },
        }));
      }

      const [tracksRes, modulesRes, progressRes, challengesRes, userChallengesRes] = await Promise.all([
        supabase.from('learning_tracks').select('id, order_index, title').order('order_index'),
        supabase.from('modules').select('id, track_id'),
        supabase.from('module_progress').select('module_id, completion_percent').eq('student_id', currentProfile.id),
        supabase.from('challenges').select('id, title, badge_name, xp_bonus'),
        supabase.from('user_challenges').select('challenge_id, progress_percent, unlocked_at').eq('user_id', currentProfile.id),
      ]);

      const progressMap = new Map<string, number>();
      for (const p of progressRes.data ?? []) {
        progressMap.set(p.module_id, p.completion_percent ?? 0);
      }

      const modulesByTrack = new Map<string, string[]>();
      for (const m of modulesRes.data ?? []) {
        const list = modulesByTrack.get(m.track_id) ?? [];
        list.push(m.id);
        modulesByTrack.set(m.track_id, list);
      }

      const mappedTracks: TrackProgressItem[] = (tracksRes.data ?? []).map((tr) => {
        const modIds = modulesByTrack.get(tr.id) ?? [];
        const avgPct =
          modIds.length > 0
            ? Math.round(modIds.reduce((acc, mid) => acc + (progressMap.get(mid) ?? 0), 0) / modIds.length)
            : 0;
        return {
          trackId: tr.id,
          orderIndex: tr.order_index,
          title: tr.title,
          completionPercent: avgPct,
          xpEarned: Math.round((avgPct / 100) * 100),
        };
      });

      const userChMap = new Map(
        (userChallengesRes.data ?? []).map((uc) => [uc.challenge_id, uc])
      );

      const mappedChallenges: ChallengeBadgeItem[] = (challengesRes.data ?? []).map((ch) => {
        const uc = userChMap.get(ch.id);
        return {
          id: ch.id,
          title: ch.title,
          badgeName: ch.badge_name,
          unlocked: Boolean(uc?.unlocked_at),
          progressPercent: uc?.progress_percent ?? 0,
        };
      });

      setTracks(mappedTracks);
      setChallenges(mappedChallenges);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar dados do estudante.');
    } finally {
      setLoading(false);
    }
  }, [updatePrefs]);

  useEffect(() => {
    loadStudentData();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setProfile(null);
      } else {
        loadStudentData();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [loadStudentData]);

  const handleSignOut = async () => {
    await authService.signOut();
    setProfile(null);
    announce('Você saiu da sua conta no NUCLEO LAB.');
  };

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-3 rounded-2xl border border-cyan-400/25 bg-[#0d203d] p-10 text-sm text-cyan-200"
      >
        <Loader2 className="h-5 w-5 animate-spin text-orange-400" aria-hidden="true" />
        Carregando seu ambiente no NUCLEO LAB...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div role="alert" className="rounded-2xl border border-rose-400/40 bg-rose-950/50 p-6 text-sm text-rose-100">
        {errorMsg}
      </div>
    );
  }

  if (!profile) {
    return <AuthScreen onAuthenticated={loadStudentData} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSignOut}
          className="nl-btn-min inline-flex items-center gap-2 rounded-xl border border-slate-400/40 bg-[#0d203d] px-4 py-2 text-xs font-bold text-slate-100 hover:border-orange-400"
        >
          <LogOut className="h-4 w-4 text-orange-400" aria-hidden="true" />
          Sair da conta
        </button>
      </div>

      <StudentDashboard
        studentName={profile.full_name}
        schoolName={profile.school_name ?? profile.grade_level ?? 'Ensino Médio'}
        xpTotal={profile.xp_total}
        levelCurrent={profile.level_current}
        tracks={tracks}
        pendingActivities={[]}
        history={[]}
        challenges={challenges}
      />
    </div>
  );
};