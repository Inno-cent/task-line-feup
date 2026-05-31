import type { Session } from "@tasklineup/shared";

interface Props {
  sessions: Session[];
}

interface DayBucket {
  date: string;
  seconds: number;
}

function buildWeeks(sessions: Session[]): DayBucket[][] {
  const map = new Map<string, number>();
  for (const s of sessions) {
    const day = s.startedAt.slice(0, 10);
    map.set(day, (map.get(day) ?? 0) + s.durationSeconds);
  }

  const today = new Date();
  const days: DayBucket[] = [];
  for (let i = 90; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days.push({ date: key, seconds: map.get(key) ?? 0 });
  }

  // pad to start on Sunday
  const firstDow = new Date(days[0].date).getDay();
  const padded: DayBucket[] = [
    ...Array(firstDow).fill({ date: "", seconds: -1 }),
    ...days,
  ];

  const weeks: DayBucket[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }
  return weeks;
}

function intensity(seconds: number): string {
  if (seconds <= 0) return "var(--hl-0)";
  if (seconds < 1800) return "var(--hl-1)";
  if (seconds < 3600) return "var(--hl-2)";
  if (seconds < 7200) return "var(--hl-3)";
  return "var(--hl-4)";
}

function fmt(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function Heatmap({ sessions }: Props) {
  const weeks = buildWeeks(sessions);
  const DOW = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div className="heatmap-wrap">
      <style>{`
        .heatmap-wrap {
          --hl-0: #1e1e2e;
          --hl-1: #1a3a2a;
          --hl-2: #1d6b45;
          --hl-3: #26a65b;
          --hl-4: #39d98a;
          font-family: 'JetBrains Mono', monospace;
        }
        .heatmap-grid {
          display: flex;
          gap: 3px;
          overflow-x: auto;
        }
        .heatmap-col {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .heatmap-dow {
          display: flex;
          flex-direction: column;
          gap: 3px;
          margin-right: 4px;
        }
        .dow-label {
          width: 10px;
          height: 11px;
          font-size: 9px;
          color: #555;
          display: flex;
          align-items: center;
        }
        .hm-cell {
          width: 11px;
          height: 11px;
          border-radius: 2px;
          cursor: default;
          transition: opacity 0.15s;
          position: relative;
        }
        .hm-cell:hover { opacity: 0.75; }
        .hm-legend {
          display: flex;
          align-items: center;
          gap: 4px;
          margin-top: 8px;
          font-size: 10px;
          color: #555;
        }
        .hm-legend-cell {
          width: 11px;
          height: 11px;
          border-radius: 2px;
        }
      `}</style>

      <div style={{ display: "flex" }}>
        <div className="heatmap-dow">
          {DOW.map((d, i) => (
            <span key={i} className="dow-label">{i % 2 === 1 ? d : ""}</span>
          ))}
        </div>
        <div className="heatmap-grid">
          {weeks.map((week, wi) => (
            <div key={wi} className="heatmap-col">
              {week.map((day, di) => (
                <div
                  key={di}
                  className="hm-cell"
                  style={{
                    background: day.seconds < 0 ? "transparent" : intensity(day.seconds),
                    visibility: day.date === "" ? "hidden" : "visible",
                  }}
                  title={day.date ? `${day.date}: ${fmt(day.seconds)}` : ""}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="hm-legend">
        <span>less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <div key={l} className="hm-legend-cell" style={{ background: `var(--hl-${l})` }} />
        ))}
        <span>more</span>
      </div>
    </div>
  );
}