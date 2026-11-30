import { ArrowRight } from 'lucide-react';
import { NexusLogo } from '../../components/ui/NexusLogo';

interface ChatWelcomeProps {
  onSelectPrompt: (prompt: string) => void;
}

const SUGGESTED_PROMPTS = [
  {
    index: '01',
    title: 'Explain something complex',
    description: 'Break down distributed consensus, quantum gates, or macroeconomic shifts clearly.',
    prompt:
      'Explain how Raft consensus works step by step, with an example of leader election after a network partition.',
  },
  {
    index: '02',
    title: 'Help me write',
    description: 'Draft crisp product announcements, technical RFCs, essays, or emails.',
    prompt:
      'Help me draft a clear, grounded product launch announcement for a small design tooling team.',
  },
  {
    index: '03',
    title: 'Explore an idea',
    description: 'Brainstorm business models, architectural trade-offs, or creative directions.',
    prompt:
      'I want to launch a small online business. Help me brainstorm positioning, initial pricing, and a practical launch plan.',
  },
  {
    index: '04',
    title: 'Solve a problem',
    description: 'Debug code, design data structures, or reason through difficult decisions.',
    prompt:
      'Walk me through debugging a React state synchronization race condition when streaming server responses.',
  },
];

export function ChatWelcome({ onSelectPrompt }: ChatWelcomeProps) {
  return (
    <div className="mx-auto max-w-2xl py-10 sm:py-16 space-y-10">
      <div className="space-y-3.5">
        <div className="inline-flex items-center gap-2.5">
          <NexusLogo className="h-6 w-6 shrink-0" />
          <span className="text-xs font-semibold tracking-wide text-accent">
            NEXUS AI
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink text-balance">
          What can we explore?
        </h1>
        <p className="text-sm sm:text-[15px] text-ink-muted max-w-xl leading-relaxed">
          Ask, think, create, learn or solve something. Start anywhere—or convert any conversation into an interactive NEXUS workspace whenever you are ready.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SUGGESTED_PROMPTS.map((item) => (
          <button
            key={item.index}
            type="button"
            onClick={() => onSelectPrompt(item.prompt)}
            className="group flex flex-col justify-between rounded-xl border border-line bg-surface-low/60 p-4 text-left hover:border-line-strong hover:bg-surface transition-all"
          >
            <div>
              <div className="font-mono text-[11px] text-accent tabular-nums mb-1.5">
                {item.index}
              </div>
              <h2 className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                {item.title}
              </h2>
              <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                {item.description}
              </p>
            </div>

            <div className="mt-4 pt-2.5 border-t border-line/70 flex items-center justify-between text-xs text-ink-subtle group-hover:text-ink transition-colors">
              <span>Start conversation</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
