import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { ResearchData } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: ResearchData;
  onChange: (next: ResearchData) => void;
}

export function ResearchWidget({ data, onChange }: Props) {
  const [addingSection, setAddingSection] = useState(false);
  const [secHeading, setSecHeading] = useState('');
  const [secContent, setSecContent] = useState('');

  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceRef, setSourceRef] = useState('');

  const handleAddSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secHeading.trim()) return;
    onChange({
      ...data,
      sections: [
        ...data.sections,
        {
          id: createId('rs'),
          heading: secHeading.trim(),
          content: secContent.trim() || 'Add findings...',
        },
      ],
    });
    setSecHeading('');
    setSecContent('');
    setAddingSection(false);
  };

  const updateSection = (id: string, field: 'heading' | 'content' | 'keyTakeaway', value: string) => {
    onChange({
      ...data,
      sections: data.sections.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    });
  };

  const removeSection = (id: string) => {
    onChange({
      ...data,
      sections: data.sections.filter((s) => s.id !== id),
    });
  };

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceTitle.trim()) return;
    onChange({
      ...data,
      sources: [
        ...data.sources,
        {
          id: createId('src'),
          title: sourceTitle.trim(),
          reference: sourceRef.trim() || 'Unverified reference',
          verified: false,
        },
      ],
    });
    setSourceTitle('');
    setSourceRef('');
  };

  const toggleSourceVerified = (id: string) => {
    onChange({
      ...data,
      sources: data.sources.map((s) =>
        s.id === id ? { ...s, verified: !s.verified } : s
      ),
    });
  };

  const removeSource = (id: string) => {
    onChange({
      ...data,
      sources: data.sources.filter((s) => s.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      {/* Topic Summary */}
      <div>
        <label className="block text-[11px] font-mono text-ink-subtle mb-1">
          Synthesis Scope
        </label>
        <textarea
          rows={2}
          value={data.topicSummary}
          onChange={(e) => onChange({ ...data, topicSummary: e.target.value })}
          className="w-full rounded-lg border border-line bg-surface-dim px-3 py-2 text-xs text-ink leading-relaxed focus:border-accent focus:outline-none resize-none"
        />
      </div>

      {/* Topic Sections */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-ink">Topic Sections</span>
          <button
            type="button"
            onClick={() => setAddingSection(!addingSection)}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Section</span>
          </button>
        </div>

        {addingSection && (
          <form
            onSubmit={handleAddSection}
            className="rounded-lg border border-line-strong bg-surface-dim p-3 space-y-2"
          >
            <input
              autoFocus
              value={secHeading}
              onChange={(e) => setSecHeading(e.target.value)}
              placeholder="Topic heading..."
              className="w-full rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <textarea
              rows={2}
              value={secContent}
              onChange={(e) => setSecContent(e.target.value)}
              placeholder="Research notes and observations..."
              className="w-full rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setAddingSection(false)}
                className="rounded px-2.5 py-1 text-xs text-ink-muted hover:bg-surface-high"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-accent-deep px-3 py-1 text-xs font-medium text-white"
              >
                Save Section
              </button>
            </div>
          </form>
        )}

        {data.sections.map((sec) => (
          <div
            key={sec.id}
            className="rounded-lg border border-line bg-surface-dim p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                value={sec.heading}
                onChange={(e) => updateSection(sec.id, 'heading', e.target.value)}
                className="flex-1 bg-transparent text-xs font-semibold text-ink focus:outline-none focus:underline"
              />
              <button
                type="button"
                onClick={() => removeSection(sec.id)}
                aria-label="Remove section"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              value={sec.content}
              onChange={(e) => updateSection(sec.id, 'content', e.target.value)}
              className="w-full rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink-muted leading-relaxed focus:border-accent focus:outline-none resize-y"
            />
            <input
              value={sec.keyTakeaway || ''}
              onChange={(e) => updateSection(sec.id, 'keyTakeaway', e.target.value)}
              placeholder="Key takeaway..."
              className="w-full rounded border border-line/70 bg-surface px-2.5 py-1 font-mono text-[11px] text-ice placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>
        ))}
      </div>

      {/* Sources */}
      <div className="space-y-2 pt-2 border-t border-line">
        <span className="text-xs font-semibold text-ink">Sources & References</span>
        <div className="divide-y divide-line border border-line rounded-lg overflow-hidden bg-surface-dim">
          {data.sources.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-ink-subtle">
              No sources attached yet.
            </div>
          )}
          {data.sources.map((src) => (
            <div
              key={src.id}
              className="flex items-center justify-between gap-2 px-3 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleSourceVerified(src.id)}
                  title={src.verified ? 'Verified source' : 'Mark verified'}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    src.verified
                      ? 'border-ice bg-ice/20 text-ice'
                      : 'border-line-strong bg-surface text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3" />
                </button>
                <div className="min-w-0">
                  <div className="text-xs font-medium text-ink truncate">{src.title}</div>
                  <div className="font-mono text-[10px] text-ink-subtle truncate">
                    {src.reference}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeSource(src.id)}
                aria-label="Remove source"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger shrink-0"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            value={sourceTitle}
            onChange={(e) => setSourceTitle(e.target.value)}
            placeholder="Source title..."
            className="sm:col-span-5 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
          <input
            value={sourceRef}
            onChange={(e) => setSourceRef(e.target.value)}
            placeholder="Citation, author, or URL..."
            className="sm:col-span-5 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-line bg-surface-high px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-highest"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>
      </div>
    </div>
  );
}
