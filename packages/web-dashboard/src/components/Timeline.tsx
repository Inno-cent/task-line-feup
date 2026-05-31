import type { Session } from "@tasklineup/shared";

interface Props {
  sessions: Session[];
}

function fmt(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const PROJECT_COLORS = [
  "#39d98a", "#60a5fa", "#f59e0b", "#e879f9",
  "#34d399", "#818cf8", "#fb923c", "#f472b6",
];

function projectColor(name: string): string {
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) & 0xffff;
  return PROJECT_COLORS[hash % PROJECT_COLORS.length];
}

export function Timeline({ sessions }: Props) {
  if (sessions.length === 0) {
    return (
      <div style={{ color: "#555", fontSize: 13, padding: "1rem 0" }}>
        No sessions recorded today. Start coding and sessions will appear here.
      </div>
    );
  }

  const sorted = [...sessions].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  );

  return (
    <div className="timeline-wrap">
      <style>{`
        .timeline-wrap { font-family: 'JetBrains Mono', monospace; }
        .tl-item {
          display: flex;
          gap: 14px;
          padding-bottom: 20px;
          position: relative;
        }
        .tl-item:not(:last-child)::after {
          content: '';
          position: absolute;
          left: 5px;
          top: 14px;
          bottom: 0;
          width: 1px;
          background: #2a2a3e;
        }
        .tl-dot {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          flex-shrink: 0;
          margin-top: 3px;
          z-index: 1;
        }
        .tl-body { flex: 1; min-width: 0; }
        .tl-project {
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tl-meta {
          font-size: 11px;
          color: #666;
          margin-top: 2px;
        }
        .tl-files {
          font-size: 10px;
          color: #444;
          margin-top: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>

      {sorted.map((s) => {
        const color = projectColor(s.projectName);
        return (
          <div key={s.id} className="tl-item">
            <div className="tl-dot" style={{ background: color }} />
            <div className="tl-body">
              <div className="tl-project" style={{ color }}>
                {s.projectName}
              </div>
              <div className="tl-meta">
                {timeLabel(s.startedAt)} → {timeLabel(s.endedAt)} · {fmt(s.durationSeconds)}
              </div>
              {s.filesPaths.length > 0 && (
                <div className="tl-files">
                  {s.filesPaths.slice(0, 3).join(", ")}
                  {s.filesPaths.length > 3 && ` +${s.filesPaths.length - 3} more`}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}