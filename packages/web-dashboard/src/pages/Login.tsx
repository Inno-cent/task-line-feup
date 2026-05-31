import { useState } from "react";
import { login, register, saveToken } from "../api";

interface Props {
  onAuth: () => void;
}

export function Login({ onAuth }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res =
      mode === "login"
        ? await login({ email, password })
        : await register({ email, password, name });

    setLoading(false);

    if (res.success) {
      saveToken(res.data.token);
      onAuth();
    } else {
      setError(res.error ?? "Something went wrong");
    }
  }

  return (
    <div className="login-wrap">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body, html { background: #0a0a14; }

        .login-wrap {
          min-height: 100vh;
          background: #0a0a14;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'JetBrains Mono', monospace;
        }

        .login-box {
          width: 360px;
          background: #10101c;
          border: 1px solid #1e1e30;
          border-radius: 12px;
          padding: 2.5rem 2rem;
        }

        .login-logo {
          font-size: 13px;
          letter-spacing: 0.15em;
          color: #39d98a;
          text-transform: uppercase;
          margin-bottom: 2rem;
          font-weight: 600;
        }

        .login-logo span { color: #444; }

        .login-title {
          font-size: 20px;
          color: #e8e8f0;
          margin-bottom: 0.25rem;
          font-weight: 600;
        }

        .login-sub {
          font-size: 12px;
          color: #444;
          margin-bottom: 1.75rem;
        }

        .login-field { margin-bottom: 1rem; }

        .login-label {
          display: block;
          font-size: 10px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #555;
          margin-bottom: 6px;
        }

        .login-input {
          width: 100%;
          background: #0a0a14;
          border: 1px solid #1e1e30;
          border-radius: 6px;
          padding: 9px 12px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          color: #e8e8f0;
          outline: none;
          transition: border-color 0.15s;
        }

        .login-input:focus { border-color: #39d98a; }

        .login-btn {
          width: 100%;
          padding: 10px;
          background: #39d98a;
          border: none;
          border-radius: 6px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 13px;
          font-weight: 600;
          color: #0a0a14;
          cursor: pointer;
          margin-top: 0.5rem;
          transition: opacity 0.15s;
        }

        .login-btn:hover { opacity: 0.9; }
        .login-btn:disabled { opacity: 0.4; cursor: not-allowed; }

        .login-toggle {
          margin-top: 1.25rem;
          font-size: 11px;
          color: #444;
          text-align: center;
        }

        .login-toggle button {
          background: none;
          border: none;
          color: #39d98a;
          font-family: 'JetBrains Mono', monospace;
          font-size: 11px;
          cursor: pointer;
          text-decoration: underline;
        }

        .login-error {
          font-size: 11px;
          color: #f87171;
          margin-top: 10px;
          text-align: center;
        }
      `}</style>

      <div className="login-box">
        <div className="login-logo">
          task<span>_</span>lineup
        </div>

        <div className="login-title">
          {mode === "login" ? "Welcome back" : "Create account"}
        </div>
        <div className="login-sub">
          {mode === "login"
            ? "Sign in to your developer dashboard"
            : "Start tracking your coding sessions"}
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className="login-field">
              <label className="login-label">Name</label>
              <input
                className="login-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                required
              />
            </div>
          )}

          <div className="login-field">
            <label className="login-label">Email</label>
            <input
              className="login-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="login-field">
            <label className="login-label">Password</label>
            <input
              className="login-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? "..." : mode === "login" ? "sign in" : "create account"}
          </button>
        </form>

        {error && <div className="login-error">{error}</div>}

        <div className="login-toggle">
          {mode === "login" ? "No account? " : "Already have one? "}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}>
            {mode === "login" ? "register" : "sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}