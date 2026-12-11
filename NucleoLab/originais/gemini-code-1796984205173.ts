// src/types/accessibility.ts
export type UserRole = 'student' | 'teacher' | 'admin';

export interface VisualPrefs {
  highContrast: boolean;
  fontScale: 1 | 1.15 | 1.3;
  colorblindSafe: boolean;
  screenReaderHints: boolean;
}

export interface AuditoryPrefs {
  captions: boolean;
  librasWidget: boolean;
  visualAlerts: boolean;
}

export interface MotorPrefs {
  disableTimers: boolean;
  largeTargets: boolean;
  keyboardOnlyHints: boolean;
}

export interface NeuroPrefs {
  reducedMotion: boolean;
  simpleLanguage: boolean;
  dyslexiaFont: boolean;
  ttsEnabled: boolean;
}

export interface AccessibilityPrefs {
  visual: VisualPrefs;
  auditory: AuditoryPrefs;
  motor: MotorPrefs;
  neuro: NeuroPrefs;
}

export const DEFAULT_ACCESSIBILITY_PREFS: AccessibilityPrefs = {
  visual: {
    highContrast: false,
    fontScale: 1,
    colorblindSafe: true, // Ícones + padrões junto às cores
    screenReaderHints: false,
  },
  auditory: {
    captions: true,
    librasWidget: false,
    visualAlerts: true,
  },
  motor: {
    disableTimers: false,
    largeTargets: false,
    keyboardOnlyHints: false,
  },
  neuro: {
    reducedMotion: false,
    simpleLanguage: false,
    dyslexiaFont: false,
    ttsEnabled: false,
  },
};