// src/services/authService.ts
import { supabase, ProfileRecord } from '../lib/supabaseClient';
import { AccessibilityPrefs } from '../types/accessibility';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher';
  schoolName?: string;
}

export const authService = {
  async signUp({ email, password, fullName, role, schoolName }: SignUpInput) {
    const safeRole = role === 'teacher' ? 'teacher' : 'student';

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role: safeRole,
        },
      },
    });

    if (error) throw new Error(`Falha no cadastro: ${error.message}`);

    if (data.user && schoolName?.trim()) {
      await supabase
        .from('profiles')
        .update({ school_name: schoolName.trim(), lgpd_consent_at: new Date().toISOString() })
        .eq('id', data.user.id);
    }

    return data;
  },

  async signIn(email: string, password: string, routePath = '/painel') {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) throw new Error(`Falha no login: ${error.message}`);

    if (data.user) {
      const nowIso = new Date().toISOString();
      await supabase
        .from('profiles')
        .update({ last_login_at: nowIso })
        .eq('id', data.user.id);

      await supabase.from('access_history').insert({
        user_id: data.user.id,
        accessed_at: nowIso,
        device_summary: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web',
        route_path: routePath,
      });
    }

    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(`Falha ao sair: ${error.message}`);
  },

  async sendPasswordResetEmail(email: string, redirectTo?: string) {
    const targetUrl =
      redirectTo ?? (typeof window !== 'undefined' ? `${window.location.origin}/redefinir-senha` : undefined);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: targetUrl,
    });

    if (error) throw new Error(`Erro ao enviar e-mail de recuperação: ${error.message}`);
  },

  async updatePassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(`Erro ao redefinir a senha: ${error.message}`);
  },

  async getCurrentProfile(): Promise<ProfileRecord | null> {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) throw new Error(`Erro ao carregar perfil: ${error.message}`);
    return data as ProfileRecord;
  },

  async updateAccessibilityPrefs(userId: string, prefs: AccessibilityPrefs) {
    const { error } = await supabase
      .from('profiles')
      .update({
        accessibility_prefs: prefs,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) throw new Error(`Erro ao salvar preferências de acessibilidade: ${error.message}`);
  },
};