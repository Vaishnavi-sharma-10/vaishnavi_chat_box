import { create } from 'zustand';
import type { AppSettings, InterfaceDensity, ThemeMode } from '../types/settings';

const SETTINGS_STORAGE_KEY = 'nexus_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  appearance: {
    theme: 'dark',
    density: 'comfortable',
  },
  profile: {
    name: 'Julian Vance',
    role: 'Design Principal',
  },
  general: {
    defaultLanding: 'chat',
    confirmBeforeDelete: true,
    showKeyboardHints: true,
  },
  aiSimulation: {
    autoSuggestWidgets: true,
    responseVerbosity: 'concise',
  },
  voice: {
    autoSend: true,
    autoResume: true,
    speechRate: 1.08,
    speakCodeBlocks: false,
    preferredVoiceURI: '',
    muted: false,
  },
  privacy: {
    persistLocally: true,
  },
};

function loadInitialSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      appearance: { ...DEFAULT_SETTINGS.appearance, ...parsed.appearance },
      profile: { ...DEFAULT_SETTINGS.profile, ...parsed.profile },
      general: { ...DEFAULT_SETTINGS.general, ...parsed.general },
      aiSimulation: { ...DEFAULT_SETTINGS.aiSimulation, ...parsed.aiSimulation },
      voice: { ...DEFAULT_SETTINGS.voice, ...parsed.voice },
      privacy: { ...DEFAULT_SETTINGS.privacy, ...parsed.privacy },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: AppSettings) {
  try {
    if (settings.privacy.persistLocally) {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface SettingsState {
  settings: AppSettings;
  setTheme: (theme: ThemeMode) => void;
  setDensity: (density: InterfaceDensity) => void;
  updateProfile: (name: string, role: string) => void;
  updateGeneral: (patch: Partial<AppSettings['general']>) => void;
  updateAISimulation: (patch: Partial<AppSettings['aiSimulation']>) => void;
  updateVoice: (patch: Partial<AppSettings['voice']>) => void;
  setPersistLocally: (enabled: boolean) => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: loadInitialSettings(),

  setTheme: (theme) => {
    const next: AppSettings = {
      ...get().settings,
      appearance: { ...get().settings.appearance, theme },
    };
    saveSettings(next);
    set({ settings: next });
  },

  setDensity: (density) => {
    const next: AppSettings = {
      ...get().settings,
      appearance: { ...get().settings.appearance, density },
    };
    saveSettings(next);
    set({ settings: next });
  },

  updateProfile: (name, role) => {
    const next: AppSettings = {
      ...get().settings,
      profile: { name: name.trim() || 'Workspace User', role: role.trim() || 'Member' },
    };
    saveSettings(next);
    set({ settings: next });
  },

  updateGeneral: (patch) => {
    const next: AppSettings = {
      ...get().settings,
      general: { ...get().settings.general, ...patch },
    };
    saveSettings(next);
    set({ settings: next });
  },

  updateAISimulation: (patch) => {
    const next: AppSettings = {
      ...get().settings,
      aiSimulation: { ...get().settings.aiSimulation, ...patch },
    };
    saveSettings(next);
    set({ settings: next });
  },

  updateVoice: (patch) => {
    const next: AppSettings = {
      ...get().settings,
      voice: { ...get().settings.voice, ...patch },
    };
    saveSettings(next);
    set({ settings: next });
  },

  setPersistLocally: (persistLocally) => {
    const next: AppSettings = {
      ...get().settings,
      privacy: { persistLocally },
    };
    if (!persistLocally) {
      try {
        localStorage.removeItem(SETTINGS_STORAGE_KEY);
      } catch {
        // Ignore
      }
    } else {
      saveSettings(next);
    }
    set({ settings: next });
  },

  resetSettings: () => {
    saveSettings(DEFAULT_SETTINGS);
    set({ settings: DEFAULT_SETTINGS });
  },
}));
