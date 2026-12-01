export type ThemeMode = 'dark' | 'light';
export type InterfaceDensity = 'comfortable' | 'compact';

export interface UserProfile {
  name: string;
  role: string;
}

export interface VoicePreferences {
  autoSend: boolean;
  autoResume: boolean;
  speechRate: number;
  speakCodeBlocks: boolean;
  preferredVoiceURI: string;
  muted: boolean;
}

export interface AppSettings {
  appearance: {
    theme: ThemeMode;
    density: InterfaceDensity;
  };
  profile: UserProfile;
  general: {
    defaultLanding: 'chat' | 'home' | 'workspaces' | 'discover';
    confirmBeforeDelete: boolean;
    showKeyboardHints: boolean;
  };
  aiSimulation: {
    autoSuggestWidgets: boolean;
    responseVerbosity: 'concise' | 'detailed';
  };
  voice: VoicePreferences;
  privacy: {
    persistLocally: boolean;
  };
}
