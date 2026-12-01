import { useEffect, useState } from 'react';
import { Download, RotateCcw, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useChatStore } from '../store/useChatStore';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ttsEngine, type TTSVoiceInfo } from '../chat/services/ttsEngine';

function SwitchToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded border transition-colors ${
        checked
          ? 'border-accent bg-accent-deep'
          : 'border-line-strong bg-surface-high'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-xs bg-white transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function SettingsPage() {
  const {
    settings,
    setTheme,
    setDensity,
    updateProfile,
    updateGeneral,
    updateAISimulation,
    updateVoice,
    setPersistLocally,
    resetSettings,
  } = useSettingsStore();

  const { workspaces, resetToStarterWorkspaces, clearAllWorkspaces } = useWorkspaceStore();
  const { conversations, clearAllConversations } = useChatStore();

  const [nameInput, setNameInput] = useState(settings.profile.name);
  const [roleInput, setRoleInput] = useState(settings.profile.role);
  const [profileSaved, setProfileSaved] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<TTSVoiceInfo[]>(() =>
    ttsEngine.getAvailableVoices()
  );

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    return ttsEngine.subscribeVoices(setAvailableVoices);
  }, []);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(nameInput, roleInput);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspaces,
      conversations,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8"
    >
      <div className="pb-6 border-b border-line">
        <p className="font-mono text-xs text-accent mb-2">Configuration</p>
        <h1 className="text-3xl font-bold tracking-tight text-ink">Settings</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Manage appearance, profile details, assistant preferences, and local browser storage.
        </p>
      </div>

      {/* 1. Appearance */}
      <section className="rounded-xl border border-line bg-surface divide-y divide-line">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Appearance</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Customize surface polarity and visual spacing across your workspaces and chat.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Theme Polarity</div>
            <div className="text-xs text-ink-muted">
              Switch between deep obsidian dark mode and crisp architectural light mode.
            </div>
          </div>
          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5 self-start sm:self-auto">
            {(['dark', 'light'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`px-3.5 py-1.5 rounded-md font-mono text-xs capitalize transition-colors ${
                  settings.appearance.theme === mode
                    ? 'bg-surface-high text-ink font-medium'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Interface Density</div>
            <div className="text-xs text-ink-muted">
              Adjust typographic scale for widgets and data rows.
            </div>
          </div>
          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5 self-start sm:self-auto">
            {(['comfortable', 'compact'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={`px-3.5 py-1.5 rounded-md font-mono text-xs capitalize transition-colors ${
                  settings.appearance.density === d
                    ? 'bg-surface-high text-ink font-medium'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Profile */}
      <section className="rounded-xl border border-line bg-surface overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Profile</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Local display identity shown in the sidebar account area.
          </p>
        </div>
        <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Display Name
              </label>
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface-dim px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1.5">
                Role or Title
              </label>
              <input
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface-dim px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            {profileSaved && (
              <span className="font-mono text-xs text-ice">Profile updated</span>
            )}
            <button
              type="submit"
              className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* 3. General Preferences */}
      <section className="rounded-xl border border-line bg-surface divide-y divide-line">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-ink">General Preferences</h2>
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Confirm Before Deleting</div>
            <div className="text-xs text-ink-muted">
              Ask for confirmation before permanently removing a workspace or conversation.
            </div>
          </div>
          <SwitchToggle
            label="Confirm before deleting workspaces or chats"
            checked={settings.general.confirmBeforeDelete}
            onChange={(val) => updateGeneral({ confirmBeforeDelete: val })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Show Keyboard Shortcut Hints</div>
            <div className="text-xs text-ink-muted">
              Display shortcut badges on starting points and quick-open controls.
            </div>
          </div>
          <SwitchToggle
            label="Show keyboard shortcut hints"
            checked={settings.general.showKeyboardHints}
            onChange={(val) => updateGeneral({ showKeyboardHints: val })}
          />
        </div>
      </section>

      {/* 4. AI Preferences */}
      <section className="rounded-xl border border-line bg-surface divide-y divide-line">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-ink">AI & Workspace Assistant Preferences</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            General AI Chat runs on the server-side NEXUS AI service configured in Settings &gt; Secrets. Workspace Assistant mutations use the local workspace engine.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Show Quick Action Prompts</div>
            <div className="text-xs text-ink-muted">
              Display suggested context-aware actions inside the Workspace Assistant panel.
            </div>
          </div>
          <SwitchToggle
            label="Show quick action prompts"
            checked={settings.aiSimulation.autoSuggestWidgets}
            onChange={(val) => updateAISimulation({ autoSuggestWidgets: val })}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Workspace Assistant Detail</div>
            <div className="text-xs text-ink-muted">
              Control how much context the workspace assistant includes in summaries.
            </div>
          </div>
          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5 self-start sm:self-auto">
            {(['concise', 'detailed'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => updateAISimulation({ responseVerbosity: v })}
                className={`px-3.5 py-1.5 rounded-md font-mono text-xs capitalize transition-colors ${
                  settings.aiSimulation.responseVerbosity === v
                    ? 'bg-surface-high text-ink font-medium'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Voice Conversation */}
      <section className="rounded-xl border border-line bg-surface divide-y divide-line">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Voice Conversation</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Configure spoken turn-taking and browser text-to-speech playback for NEXUS AI Voice Mode.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Auto-Send After Speaking</div>
            <div className="text-xs text-ink-muted">
              Automatically submit your spoken question after a brief pause. Turn off to review or edit before sending.
            </div>
          </div>
          <SwitchToggle
            label="Auto-send after speaking"
            checked={settings.voice.autoSend}
            onChange={(val) => updateVoice({ autoSend: val })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Auto-Resume Listening</div>
            <div className="text-xs text-ink-muted">
              Automatically reactivate the microphone once NEXUS finishes speaking a response.
            </div>
          </div>
          <SwitchToggle
            label="Auto-resume listening after reply"
            checked={settings.voice.autoResume}
            onChange={(val) => updateVoice({ autoResume: val })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Skip Reading Code Blocks</div>
            <div className="text-xs text-ink-muted">
              Keep fenced code snippets visual in the chat instead of reading raw syntax aloud.
            </div>
          </div>
          <SwitchToggle
            label="Skip reading code blocks"
            checked={!settings.voice.speakCodeBlocks}
            onChange={(val) => updateVoice({ speakCodeBlocks: !val })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Mute Spoken Responses</div>
            <div className="text-xs text-ink-muted">
              Keep Voice Mode text-only without speaking NEXUS replies aloud.
            </div>
          </div>
          <SwitchToggle
            label="Mute spoken responses"
            checked={settings.voice.muted}
            onChange={(val) => updateVoice({ muted: val })}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Speaking Speed</div>
            <div className="text-xs text-ink-muted">
              Adjust playback rate for device speech synthesis.
            </div>
          </div>
          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5 self-start sm:self-auto">
            {([0.95, 1.08, 1.2, 1.35] as const).map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => updateVoice({ speechRate: rate })}
                className={`px-3 py-1.5 rounded-md font-mono text-xs transition-colors ${
                  Math.abs(settings.voice.speechRate - rate) < 0.02
                    ? 'bg-surface-high text-ink font-medium'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        {ttsEngine.isSupported() && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
            <div>
              <div className="text-sm font-medium text-ink">Preferred Device Voice</div>
              <div className="text-xs text-ink-muted">
                Choose a specific voice installed on this device or let NEXUS pick automatically.
              </div>
            </div>
            <select
              aria-label="Preferred device voice"
              value={settings.voice.preferredVoiceURI}
              onChange={(e) => updateVoice({ preferredVoiceURI: e.target.value })}
              className="w-full sm:w-64 rounded-lg border border-line bg-surface-dim px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="">Automatic (Best for language)</option>
              {availableVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* 6. Privacy & Local Storage */}
      <section className="rounded-xl border border-line bg-surface divide-y divide-line">
        <div className="px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Privacy & Local Storage</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Workspaces and chat threads are saved locally in your browser&apos;s localStorage.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <div className="text-sm font-medium text-ink">Persist Data in Browser</div>
            <div className="text-xs text-ink-muted">
              Keep workspaces, chat history, widget edits, and settings across page refreshes.
            </div>
          </div>
          <SwitchToggle
            label="Persist workspaces and chats in localStorage"
            checked={settings.privacy.persistLocally}
            onChange={setPersistLocally}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="font-mono text-xs text-ink-subtle tabular-nums">
            {workspaces.length} workspace{workspaces.length === 1 ? '' : 's'} · {conversations.length} conversation{conversations.length === 1 ? '' : 's'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-high transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-high transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Starter Data</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-danger/40 bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/20 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All Data</span>
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetToStarterWorkspaces();
          resetSettings();
        }}
        title="Restore Starter Workspaces"
        message="This will replace your current workspaces and preferences with the default NEXUS starter set."
        confirmLabel="Restore Defaults"
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllWorkspaces();
          clearAllConversations();
        }}
        title="Clear All Local Data"
        message="Remove every workspace and chat conversation from browser storage? You can restore starter workspaces later from Settings."
        confirmLabel="Clear Everything"
        destructive
      />
    </motion.div>
  );
}
