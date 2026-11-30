import { useNavigate } from 'react-router-dom';
import type { Workspace } from '../../types/workspace';

interface Props {
  workspaces: Workspace[];
}

const NODE_COORDS = [
  { x: 170, y: 46, labelX: 82, labelY: 42 },
  { x: 256, y: 98, labelX: 220, labelY: 56 },
  { x: 84, y: 158, labelX: 28, labelY: 190 },
  { x: 242, y: 184, labelX: 205, labelY: 206 },
];

export function WorkspaceConstellation({ workspaces }: Props) {
  const navigate = useNavigate();
  const visible = workspaces.filter((w) => !w.archived).slice(0, 4);
  const totalWidgets = visible.reduce((sum, w) => sum + w.widgets.length, 0);

  return (
    <div className="relative rounded-xl border border-line bg-surface-low p-4 flex flex-col justify-between h-full min-h-[250px]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-ink">Workspace Graph</div>
          <div className="font-mono text-[11px] text-ink-subtle tabular-nums">
            {visible.length} active · {totalWidgets} linked modules
          </div>
        </div>
        <span className="font-mono text-[10px] text-ice">Interactive Map</span>
      </div>

      <div className="flex-1 flex items-center justify-center py-2">
        <svg
          viewBox="0 0 340 225"
          className="w-full max-w-[340px] h-auto"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Interactive workspace node map"
        >
          {/* Architectural crosshairs */}
          <line
            x1="24"
            y1="115"
            x2="316"
            y2="115"
            className="stroke-line"
            strokeDasharray="3 3"
            strokeWidth="0.8"
          />
          <line
            x1="170"
            y1="20"
            x2="170"
            y2="205"
            className="stroke-line"
            strokeDasharray="2 4"
            strokeWidth="0.8"
          />

          {/* Isometric prism structure */}
          <polygon
            points="170,46 256,98 170,144 84,98"
            className="fill-surface-high/45 stroke-line-strong"
            strokeWidth="1"
          />
          <polygon
            points="170,144 256,98 256,162 170,202"
            className="fill-surface/65 stroke-line-strong"
            strokeWidth="1"
          />
          <polygon
            points="170,144 84,98 84,162 170,202"
            className="fill-surface-dim/85 stroke-line-strong"
            strokeWidth="1"
          />

          {/* Center hub */}
          <circle cx="170" cy="144" r="34" className="stroke-accent/25" strokeDasharray="4 4" />
          <circle cx="170" cy="144" r="5" className="fill-accent" />

          {/* Dynamic Workspace Nodes */}
          {visible.map((ws, idx) => {
            const pt = NODE_COORDS[idx];
            if (!pt) return null;
            const shortName =
              ws.name.length > 18 ? `${ws.name.slice(0, 17)}…` : ws.name;
            return (
              <g
                key={ws.id}
                onClick={() => navigate(`/workspace/${ws.id}`)}
                className="cursor-pointer group"
              >
                <line
                  x1="170"
                  y1="144"
                  x2={pt.x}
                  y2={pt.y}
                  className={idx % 2 === 0 ? 'stroke-accent/60' : 'stroke-ice/60'}
                  strokeWidth="1.1"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="11"
                  className="fill-transparent group-hover:fill-accent/15 transition-colors"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="4.5"
                  className={idx % 2 === 0 ? 'fill-accent' : 'fill-ice'}
                />
                <text
                  x={pt.labelX}
                  y={pt.labelY}
                  className="fill-ink-muted group-hover:fill-ink font-mono text-[9.5px] transition-colors"
                >
                  {shortName}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-between font-mono text-[11px] text-ink-subtle pt-2 border-t border-line">
        <span>Select any node to open</span>
        <span className="text-ink-muted">Local Workspace State</span>
      </div>
    </div>
  );
}
