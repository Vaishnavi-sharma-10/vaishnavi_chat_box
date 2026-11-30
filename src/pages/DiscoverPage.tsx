import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { WORKSPACE_TEMPLATES } from '../services/workspace/templates';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import type { WorkspaceCategory, WorkspaceTemplate } from '../types/workspace';

const CATEGORIES: ('All' | WorkspaceCategory)[] = [
  'All',
  'Productivity',
  'Education',
  'Business',
  'Personal',
  'Research',
  'Creative',
  'Planning',
];

function TemplateVisualPreview({ template }: { template: WorkspaceTemplate }) {
  if (template.previewKind === 'design') {
    return (
      <div className="h-24 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Board + Timeline</span>
          <span className="text-accent">{template.highlights.length} modules</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div className="h-8 rounded bg-surface border border-line flex items-center px-2">
            <span className="h-1.5 w-8 rounded bg-accent/50" />
          </div>
          <div className="h-8 rounded bg-surface border border-line flex items-center px-2">
            <span className="h-1.5 w-6 rounded bg-ice/60" />
          </div>
          <div className="h-8 rounded bg-surface-high border border-accent/30 flex items-center px-2">
            <span className="h-1.5 w-7 rounded bg-ink-muted/60" />
          </div>
        </div>
      </div>
    );
  }

  if (template.previewKind === 'knowledge') {
    return (
      <div className="h-24 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Synthesis Dossier</span>
          <span className="text-ice">{template.highlights.length} modules</span>
        </div>
        <div className="space-y-1.5">
          <div className="h-2 rounded bg-surface-highest w-4/5" />
          <div className="h-2 rounded bg-surface-high w-3/5" />
          <div className="h-2 rounded bg-ice/35 w-2/3" />
        </div>
      </div>
    );
  }

  if (template.previewKind === 'prototype') {
    return (
      <div className="h-24 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Editorial Frame</span>
          <span className="text-accent">{template.highlights.length} modules</span>
        </div>
        <div className="rounded border border-line bg-surface p-2 flex items-center justify-between">
          <span className="h-2 w-16 rounded bg-accent/45" />
          <span className="font-mono text-[10px] text-ink-subtle">Blocks + Matrix</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-24 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
      <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
        <span>Structured Plan</span>
        <span className="text-ice">{template.highlights.length} modules</span>
      </div>
      <div className="flex items-end gap-2 h-10 px-1">
        <div className="w-1/4 rounded-t bg-surface-high h-1/2" />
        <div className="w-1/4 rounded-t bg-accent-deep/70 h-full" />
        <div className="w-1/4 rounded-t bg-ice/55 h-3/4" />
        <div className="w-1/4 rounded-t bg-surface-highest h-2/3" />
      </div>
    </div>
  );
}

export function DiscoverPage() {
  const navigate = useNavigate();
  const { createWorkspaceFromTemplate } = useWorkspaceStore();
  const [selectedCategory, setSelectedCategory] = useState<'All' | WorkspaceCategory>('All');
  const [query, setQuery] = useState('');

  const filteredTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORKSPACE_TEMPLATES.filter((tpl) => {
      const catMatch = selectedCategory === 'All' || tpl.category === selectedCategory;
      const textMatch =
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.highlights.some((h) => h.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [selectedCategory, query]);

  const handleUseTemplate = (tpl: WorkspaceTemplate) => {
    const ws = createWorkspaceFromTemplate(tpl);
    navigate(`/workspace/${ws.id}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 py-8 space-y-8"
    >
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <p className="font-mono text-xs text-accent mb-2">Curated Architecture</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Discover Workspace Blueprints
          </h1>
          <p className="mt-2 text-sm text-ink-muted max-w-2xl">
            Start from structured workspace compositions crafted for specific domains. Every blueprint opens into a live, fully editable environment.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter blueprints..."
            className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Category Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-md px-3 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-surface-high text-ink font-medium border border-line-strong'
                : 'text-ink-muted hover:bg-surface hover:text-ink border border-transparent'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Curated Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface-low p-10 text-center">
          <p className="text-sm text-ink-muted">No blueprints match your current filter.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="mt-3 text-xs font-medium text-accent hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-line bg-surface p-5 hover:border-line-strong transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink-subtle">
                  <span className="text-accent font-medium">{tpl.category}</span>
                  <span>{tpl.highlights.join(' · ')}</span>
                </div>

                <TemplateVisualPreview template={tpl} />

                <div>
                  <h2 className="text-lg font-semibold text-ink">{tpl.name}</h2>
                  <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                    {tpl.description}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-line flex items-center justify-between">
                <span className="font-mono text-[11px] text-ink-subtle">
                  Ready to customize
                </span>
                <button
                  type="button"
                  onClick={() => handleUseTemplate(tpl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>Create Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </motion.div>
  );
}
