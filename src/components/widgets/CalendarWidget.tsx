import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { CalendarData } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: CalendarData;
  onChange: (next: CalendarData) => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function CalendarWidget({ data, onChange }: Props) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(
    `${data.year}-${String(data.month + 1).padStart(2, '0')}-15`
  );
  const [eventTime, setEventTime] = useState('10:00');
  const [eventCategory, setEventCategory] = useState('Session');

  const firstDayOfMonth = new Date(data.year, data.month, 1).getDay();
  const daysInMonth = new Date(data.year, data.month + 1, 0).getDate();

  const shiftMonth = (delta: number) => {
    let m = data.month + delta;
    let y = data.year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setSelectedDay(null);
    onChange({ ...data, month: m, year: y });
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    onChange({
      ...data,
      events: [
        ...data.events,
        {
          id: createId('ev'),
          title: eventTitle.trim(),
          date: eventDate,
          time: eventTime || undefined,
          category: eventCategory.trim() || 'Event',
        },
      ].sort((a, b) => a.date.localeCompare(b.date)),
    });
    setEventTitle('');
    setAdding(false);
  };

  const removeEvent = (id: string) => {
    onChange({
      ...data,
      events: data.events.filter((ev) => ev.id !== id),
    });
  };

  const monthPrefix = `${data.year}-${String(data.month + 1).padStart(2, '0')}`;
  const visibleEvents = data.events.filter((ev) =>
    selectedDay ? ev.date === selectedDay : ev.date.startsWith(monthPrefix)
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {/* Month Grid */}
      <div className="md:col-span-7 rounded-lg border border-line bg-surface-dim p-3">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-ink">
            {MONTHS[data.month]} {data.year}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="rounded p-1 text-ink-muted hover:bg-surface-high hover:text-ink"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="rounded p-1 text-ink-muted hover:bg-surface-high hover:text-ink"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="font-mono text-[10px] text-ink-subtle py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
            <div key={`empty_${idx}`} className="h-8" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dateStr = `${monthPrefix}-${String(day).padStart(2, '0')}`;
            const hasEvent = data.events.some((ev) => ev.date === dateStr);
            const isSelected = selectedDay === dateStr;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => {
                  setSelectedDay(isSelected ? null : dateStr);
                  setEventDate(dateStr);
                }}
                className={`relative h-8 rounded-md font-mono text-xs tabular-nums flex flex-col items-center justify-center transition-colors ${
                  isSelected
                    ? 'bg-accent-deep text-white font-semibold'
                    : hasEvent
                    ? 'bg-surface-high text-ink font-medium hover:border hover:border-accent'
                    : 'text-ink-muted hover:bg-surface hover:text-ink'
                }`}
              >
                <span>{day}</span>
                {hasEvent && !isSelected && (
                  <span className="h-1 w-1 rounded-full bg-ice mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming Events */}
      <div className="md:col-span-5 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">
              {selectedDay ? `Events · ${selectedDay}` : 'Month Schedule'}
            </span>
            <button
              type="button"
              onClick={() => setAdding(!adding)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-accent hover:bg-surface-high"
            >
              <Plus className="h-3 w-3" />
              <span>Add Event</span>
            </button>
          </div>

          {adding && (
            <form
              onSubmit={handleAddEvent}
              className="rounded-lg border border-line-strong bg-surface-dim p-2.5 space-y-2"
            >
              <input
                autoFocus
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Event title..."
                className="w-full rounded border border-line bg-surface px-2 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="rounded border border-line bg-surface px-2 py-1 font-mono text-[11px] text-ink"
                />
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="rounded border border-line bg-surface px-2 py-1 font-mono text-[11px] text-ink"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <input
                  value={eventCategory}
                  onChange={(e) => setEventCategory(e.target.value)}
                  placeholder="Category"
                  className="w-24 rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAdding(false)}
                    className="rounded px-2 py-1 text-[11px] text-ink-muted hover:bg-surface-high"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-accent-deep px-2.5 py-1 text-[11px] font-medium text-white"
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-1.5 max-h-[210px] overflow-y-auto">
            {visibleEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-ink-subtle">
                {selectedDay ? 'No events scheduled on this date.' : 'No events this month.'}
              </div>
            ) : (
              visibleEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="group flex items-start justify-between gap-2 rounded-lg border border-line bg-surface-dim px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-ink truncate">{ev.title}</div>
                    <div className="font-mono text-[10px] text-ink-subtle tabular-nums mt-0.5">
                      {ev.date}
                      {ev.time ? ` · ${ev.time}` : ''}
                      {ev.category ? ` · ${ev.category}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeEvent(ev.id)}
                    aria-label="Delete event"
                    className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger opacity-70 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {selectedDay && (
          <button
            type="button"
            onClick={() => setSelectedDay(null)}
            className="text-left text-[11px] font-mono text-ink-subtle hover:text-ink"
          >
            Show all events in {MONTHS[data.month]}
          </button>
        )}
      </div>
    </div>
  );
}
