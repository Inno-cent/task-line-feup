import { useEffect, useState } from "react";
import type { Session, DailySummary, Standup } from "@tasklineup/shared";
import { getTodaySessions, getStandup, clearToken } from "../api";
import { Heatmap } from "../components/Heatmap";
import { Timeline } from "../components/Timeline";
import { StandupCard } from "../components/StandupCard";

interface Props {
  onLogout: () => void;
}

function fmt(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function Dashboard({ onLogout }: Props) {
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [standup, setStandup] = useState<Standup | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [sessRes, standupRes] = await Promise.all([
        getTodaySessions(),
        getStandup(todayStr()),
      ]);
      if (sessRes.success) setSummary(sessRes.data);
      if (standupRes.success) setStandup(standupRes.data);
      setLoading(false);
    }
    load();
  }, []);

  function handleLogout() {
    clearToken();
    onLogout();
  }

  const sessions: Session[] = summary?.sessions ?? [];
  const totalSeconds = summary?.totalSeconds ?? 0;
  const projects = summary?.projects ?? [];

  return (
    <div className="dash-wrap">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body, html { background: #0a0a14; }

        .dash-wrap {
          min-height: 100vh;
          background: #0a0a14;
          font-family: 'JetBrains Mono', monospace;
          color: #e8e8f0;
        }

        .dash-nav {
          border-bottom: 1px solid #1a1a2e;
          padding: 0 2rem;
          height: 50px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .dash-logo {
          font-size: 12px;
          letter-spacing: 0.15em;
          color: #39d98a;
          text-transform: uppercase;
          font-weight: 600;
        }

        .dash-logo span { color: #333; }

        .dash-logout {
          background: none;
          border: 1px solid #1e1e30;
          border-radius: 5px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          color: #555;
          padding: 4px 10px;
          cursor: pointer;
          transition: all 0.15s;
        }

        .dash-logout:hover { color: #e8e8f0; border-color: #444; }

        .dash-main {
          max-width: 1100px;
          margin: 0 auto;
          padding: 2rem;
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 1.5rem;
        }

        .dash-left { display: flex; flex-direction: column; gap: 1.5rem; }

        .dash-section {
          background: #10101c;
          border: 1px solid #1a1a2e;
          border-radius: 10px;
          padding: 1.25rem;
        }

        .ds-label {
          font-size: 10px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #39d98a;
          margin-bottom: 1rem;
        }

        .dash-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 1rem;
        }

        .stat-box {
          background: #0a0a14;
          border: 1px solid #1a1a2e;
          border-radius: 8px;
          padding: 1rem;
        }

        .stat-value {
          font-size: 22px;
          font-weight: 600;
          color: #e8e8f0;
        }

        .stat-label {
          font-size: 10px;
          color: #555;
          margin-top: 4px;
          letter-spacing: 0.05em;
        }

        .project-list { display: flex; flex-direction: column; gap: 8px; }

        .project-row {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
        }

        .project-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          flex-shrink: 0;
        }

        .project-name {
          flex: 1;
          color: #aaa;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .project-time { color: #555; font-size: 11px; }

        .project-bar-wrap {
          width: 80px;
          height: 3px;
          background: #1a1a2e;
          border-radius: 2px;
        }

        .project-bar {
          height: 100%;
          border-radius: 2px;
          background: #39d98a;
          transition: width 0.4s ease;
        }

        .dash-skeleton {
          color: #333;
          font-size: 12px;
          padding: 2rem;
          text-align: center;
        }

        @media (max-width: 768px) {
          .dash-main {
            grid-template-columns: 1fr;
            padding: 1rem;
          }
        }
      `}</style>

      <nav className="dash-nav">
        <div className="dash-logo">task<span>_</span>lineup</div>
        <button className="dash-logout" onClick={handleLogout}>logout</button>
      </nav>

      {loading ? (
        <div className="dash-skeleton">loading sessions...</div>
      ) : (
        <main className="dash-main">
          <div className="dash-left">

            {/* Stats */}
            <div className="dash-section">
              <div className="ds-label">// today</div>
              <div className="dash-stats">
                <div className="stat-box">
                  <div className="stat-value">{fmt(totalSeconds)}</div>
                  <div className="stat-label">total time</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{sessions.length}</div>
                  <div className="stat-label">sessions</div>
                </div>
                <div className="stat-box">
                  <div className="stat-value">{projects.length}</div>
                  <div className="stat-label">projects</div>
                </div>
              </div>
            </div>

            {/* Heatmap */}
            <div className="dash-section">
              <div className="ds-label">// activity — last 90 days</div>
              <Heatmap sessions={sessions} />
            </div>

            {/* Projects */}
            {projects.length > 0 && (
              <div className="dash-section">
                <div className="ds-label">// projects today</div>
                <div className="project-list">
                  {projects.map((p) => (
                    <div key={p.projectName} className="project-row">
                      <div className="project-dot" style={{ background: "#39d98a" }} />
                      <span className="project-name">{p.projectName}</span>
                      <div className="project-bar-wrap">
                        <div
                          className="project-bar"
                          style={{ width: `${Math.round((p.totalSeconds / totalSeconds) * 100)}%` }}
                        />
                      </div>
                      <span className="project-time">{fmt(p.totalSeconds)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="dash-section">
              <div className="ds-label">// timeline</div>
              <Timeline sessions={sessions} />
            </div>

          </div>

          {/* Standup sidebar */}
          <div>
            <StandupCard
              standup={standup}
              onGenerated={(s) => setStandup(s)}
            />
          </div>
        </main>
      )}
    </div>
  );
}