import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, HelpCircle, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { PromptComposer } from '../components/prompt/PromptComposer';
import { WorkspacePreviewCard } from '../components/cards/WorkspacePreviewCard';
import { WorkspaceConstellation } from '../components/workspace/WorkspaceConstellation';
import { aiService } from '../services/ai';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useUIStore } from '../store/useUIStore';
import { useSettingsStore } from '../store/useSettingsStore';
import type { PromptMode } from '../types/ai';

const STARTING_POINTS: {
  num: string;
  keyHint: string;
  title: string;
  description: string;
  actionLabel: string;
  samplePrompt: string;
  mode: PromptMode;
}[] = [
  {
    num: '01',
    keyHint: '⌥ 1',
    title: 'Build something',
    description:
      'Structure product milestones, execution boards, technical notes, and sprint priorities.',
    actionLabel: 'Plan a launch build',
    samplePrompt: 'Plan my startup launch with an execution board, milestones, and launch budget.',
    mode: 'multimodal',
  },
  {
    num: '02',
    keyHint: '⌥ 2',
    title: 'Plan something',
    description:
      'Coordinate multi-phase timelines, trip itineraries, schedules, and resource budgets.',
    actionLabel: 'Draft a structured plan',
    samplePrompt: 'Plan a 10-day trip to Japan with itinerary phases, budget, and places list.',
    mode: 'structured_plan',
  },
  {
    num: '03',
    keyHint: '⌥ 3',
    title: 'Understand something',
    description:
      'Synthesize courses, technical literature, source matrices, and study mastery progress.',
    actionLabel: 'Organize research & study',
    samplePrompt: 'Research spatial computing architecture and synthesize key sources and notes.',
    mode: 'research_synthesis',
  },
  {
    num: '04',
    keyHint: '⌥ 4',
    title: 'Explore an idea',
    description:
      'Shape early concepts with editorial briefs, flexible checklists, and open working notes.',
    actionLabel: 'Open an exploratory space',
    samplePrompt: 'Organize my freelance design practice with client deliverables and quarterly finances.',
    mode: 'open_canvas',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { workspaces, createWorkspaceFromPlan, createBlankWorkspace } = useWorkspaceStore();
  const { setShortcutsOpen } = useUIStore();
  const { settings } = useSettingsStore();

  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<PromptMode>('multimodal');
  const [attachedContext, setAttachedContext] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        const choice = STARTING_POINTS[idx];
        if (choice) {
          setPrompt(choice.samplePrompt);
          setMode(choice.mode);
          textareaRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeWorkspaces = useMemo(
    () => workspaces.filter((ws) => !ws.archived),
    [workspaces]
  );

  const filteredWorkspaces = useMemo(() => {
    if (categoryFilter === 'All') return activeWorkspaces.slice(0, 4);
    return activeWorkspaces
      .filter((ws) => ws.category === categoryFilter)
      .slice(0, 4);
  }, [activeWorkspaces, categoryFilter]);

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || isGenerating) return;
    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const plan = await aiService.planWorkspaceFromPrompt({
        prompt: trimmed,
        mode,
        attachedContext: attachedContext.trim() || undefined,
      });
      const created = createWorkspaceFromPlan(plan, trimmed);
      navigate(`/workspace/${created.id}`);
    } catch {
      setErrorMsg('Unable to assemble workspace plan. Please refine your prompt and try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectStartingPoint = (item: (typeof STARTING_POINTS)[number]) => {
    setPrompt(item.samplePrompt);
    setMode(item.mode);
    textareaRef.current?.focus();
    textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const filterTabs = ['All', 'Business', 'Education', 'Creative', 'Research'];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="relative min-h-[calc(100vh-3.5rem)]"
    >
      {/* Confined subtle grid backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04] nexus-grid-bg" />

      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 py-8 lg:py-10 space-y-12">
        {/* 01. Asymmetric Hero Composition */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-end">
            <p className="font-mono text-xs text-accent mb-3">
              Adaptive Workspace Platform
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.08] max-w-xl text-balance">
              Make room for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent via-accent to-ice">
                what&apos;s next.
              </span>
            </h1>
            <p className="mt-4 text-base text-ink-muted max-w-xl leading-relaxed">
              An intelligent space to turn ideas into things that move. Describe what you are working toward and NEXUS composes the tools, boards, notes, and structure to begin immediately.
            </p>

            <div className="mt-6 pt-4 border-t border-line flex flex-wrap items-center gap-4 text-xs font-mono text-ink-subtle">
              <button
                type="button"
                onClick={() => navigate('/chat')}
                className="text-ink-muted hover:text-accent transition-colors"
              >
                Open AI Chat
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="text-ink-muted hover:text-accent transition-colors"
              >
                Explore Curated Templates
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate('/workspaces')}
                className="text-ink-muted hover:text-ice transition-colors"
              >
                All Workspaces ({activeWorkspaces.length})
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <WorkspaceConstellation workspaces={workspaces} />
          </div>
        </section>

        {/* 02. Main AI Prompt Composer & Suggested Starting Points */}
        <section aria-label="Workspace prompt composer" className="space-y-5">
          <PromptComposer
            prompt={prompt}
            onPromptChange={setPrompt}
            mode={mode}
            onModeChange={setMode}
            attachedContext={attachedContext}
            onAttachedContextChange={setAttachedContext}
            isGenerating={isGenerating}
            onSubmit={handleGenerate}
            textareaRef={textareaRef}
          />

          {errorMsg && (
            <div className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-2.5 text-xs text-danger">
              {errorMsg}
            </div>
          )}

          {/* Suggested Starting Points */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {STARTING_POINTS.map((item) => (
              <button
                key={item.num}
                type="button"
                onClick={() => handleSelectStartingPoint(item)}
                className="group flex flex-col justify-between rounded-xl border border-line bg-surface-low p-4 text-left hover:border-line-strong hover:bg-surface transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5 font-mono text-[11px]">
                    <span className="text-accent font-medium">{item.num}</span>
                    {settings.general.showKeyboardHints && (
                      <span className="rounded bg-surface-high px-1.5 py-0.5 text-[10px] text-ink-subtle">
                        {item.keyHint}
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-ink group-hover:text-accent transition-colors">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-2.5 border-t border-line flex items-center justify-between text-xs font-mono text-ink-subtle group-hover:text-ink transition-colors">
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 03. Recent Workspaces */}
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-line">
            <div>
              <p className="font-mono text-[11px] text-ice mb-1">Recent Workspaces</p>
              <div className="flex items-baseline gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-ink">
                  Active Environments
                </h2>
                <span className="font-mono text-xs text-ink-subtle tabular-nums">
                  {activeWorkspaces.length} saved locally
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5">
                {filterTabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCategoryFilter(tab)}
                    className={`px-3 py-1.5 rounded-md font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === tab
                        ? 'bg-surface-high text-ink font-medium'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const ws = createBlankWorkspace('New Workspace');
                  navigate(`/workspace/${ws.id}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-high px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-highest transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Blank Workspace</span>
              </button>
            </div>
          </div>

          {filteredWorkspaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-low p-8 text-center">
              <p className="text-sm text-ink-muted">
                No workspaces match the {categoryFilter} filter yet.
              </p>
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="mt-3 text-xs font-medium text-accent hover:underline"
              >
                View all workspaces
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredWorkspaces.map((ws, idx) => (
                <WorkspacePreviewCard
                  key={ws.id}
                  workspace={ws}
                  index={idx}
                  onClick={() => navigate(`/workspace/${ws.id}`)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Quiet Footer */}
        <footer className="pt-6 border-t border-line flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-ink-subtle">
          <div className="flex items-center gap-3">
            <span>NEXUS Adaptive Workspace</span>
            <span aria-hidden="true">·</span>
            <span>Local-first prototype storage</span>
          </div>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Keyboard Shortcuts</span>
            <kbd className="rounded bg-surface-high px-1.5 py-0.5 text-[10px] text-ink-muted">
              ?
            </kbd>
          </button>
        </footer>
      </div>
    </motion.div>
  );
}
