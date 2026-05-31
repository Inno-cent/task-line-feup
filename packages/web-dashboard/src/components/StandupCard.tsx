import { useState } from "react";
import type { Standup } from "@tasklineup/shared";
import { generateStandup } from "../api";

interface Props {
  standup: Standup | null;
  onGenerated: (s: Standup) => void;
}

export function StandupCard({ standup, onGenerated }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    setError(null);
    const res = await generateStandup();
    setLoading(false);
    if (res.success) {
      onGenerated(res.data);
    } else {
      setError(res.error ?? "Failed to generate standup");
    }
  }

  function handleCopy() {
    if (!standup) return;
    navigator.clipboard.writeText(standup.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="standup-card">
      <style>{`
        .standup-card {
          font-family: 'JetBrains Mono', monospace;
          background: #12121e;
          border: 1px solid #2a2a3e;
          border-radius: 10px;
          padding: 1.25rem;
        }
        .sc-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
        }
        .sc-title {
          font-size: 11px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #39d98a;
          font-weight: 600;
        }
        .sc-actions { display: flex; gap: 8px; }
        .sc-btn {
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          padding: 4px 10px;
          border-radius: 5px;
          border: 1px solid #2a2a3e;
          background: transparent;
          color: #888;
          cursor: pointer;
          transition: all 0.15s;
        }
        .sc-btn:hover { border-color: #39d98a; color: #39d98a; }
        .sc-btn.primary {
          border-color: #39d98a;
          color: #39d98a;
        }
        .sc-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .sc-content {
          font-size: 13px;
          line-height: 1.75;
          color: #ccc;
          white-space: pre-wrap;
        }
        .sc-empty {
          font-size: 12px;
          color: #444;
          text-align: center;
          padding: 2rem 0;
        }
        .sc-error { font-size: 12px; color: #f87171; margin-top: 8px; }
        .sc-date { font-size: 10px; color: #444; margin-top: 10px; }
        .sc-spinner {
          display: inline-block;
          width: 10px; height: 10px;
          border: 1.5px solid #2a2a3e;
          border-top-color: #39d98a;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
          margin-right: 6px;
          vertical-align: middle;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      <div className="sc-header">
        <span className="sc-title">// standup</span>
        <div className="sc-actions">
          {standup && (
            <button className="sc-btn" onClick={handleCopy}>
              {copied ? "copied!" : "copy"}
            </button>
          )}
          <button
            className="sc-btn primary"
            onClick={handleGenerate}
            disabled={loading}
          >
            {loading && <span className="sc-spinner" />}
            {loading ? "generating..." : standup ? "regenerate" : "generate"}
          </button>
        </div>
      </div>

      {standup ? (
        <>
          <div className="sc-content">{standup.content}</div>
          <div className="sc-date">generated for {standup.date}</div>
        </>
      ) : (
        <div className="sc-empty">
          {loading
            ? "Claude is reading your sessions..."
            : "No standup yet. Hit generate to create one from today's sessions."}
        </div>
      )}

      {error && <div className="sc-error">{error}</div>}
    </div>
  );
}