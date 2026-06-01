import * as vscode from "vscode";

// ─── Constants ───────────────────────────────────────────────────────────────

const API_BASE = "http://localhost:3001";
const SECRET_KEY = "tasklineup.token";
const IDLE_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes of no activity = end session
const MIN_SESSION_SECONDS = 30;         // ignore sessions shorter than 30s

// ─── State ────────────────────────────────────────────────────────────────────

let statusBar: vscode.StatusBarItem;
let secrets: vscode.SecretStorage;

// Session tracking state
let sessionStart: Date | null = null;
let sessionFiles = new Set<string>();
let sessionProject: string | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;

// ─── Activation ──────────────────────────────────────────────────────────────

export async function activate(context: vscode.ExtensionContext) {
  secrets = context.secrets;

  // Status bar item — bottom left, shows recording state
  statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.command = "tasklineup.status";
  context.subscriptions.push(statusBar);
  await updateStatusBar();

  // Register commands
  context.subscriptions.push(
    vscode.commands.registerCommand("tasklineup.login", () => handleLogin(context)),
    vscode.commands.registerCommand("tasklineup.logout", () => handleLogout()),
    vscode.commands.registerCommand("tasklineup.status", () => handleStatus()),
  );

  // Watch for file saves
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => onFileActivity(doc.uri))
  );

  // Watch for active editor changes (switching files)
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) onFileActivity(editor.document.uri);
    })
  );

  // Watch for text edits (typing)
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.contentChanges.length > 0) onFileActivity(e.document.uri);
    })
  );

  // Flush session when VS Code window closes
  context.subscriptions.push(
    new vscode.Disposable(() => flushSession("window closed"))
  );
}

export function deactivate() {
  flushSession("deactivated");
}

// ─── Activity Tracking ───────────────────────────────────────────────────────

function onFileActivity(uri: vscode.Uri) {
  // Ignore non-file URIs (output panels, git diff views, etc.)
  if (uri.scheme !== "file") return;

  const project = detectProject(uri);
  if (!project) return;

  // If we were tracking a different project, flush the old session first
  if (sessionProject && sessionProject !== project) {
    flushSession("project switched");
  }

  // Start a new session if we don't have one
  if (!sessionStart) {
    sessionStart = new Date();
    sessionProject = project;
    updateStatusBar();
  }

  // Add this file to the session
  sessionFiles.add(vscode.workspace.asRelativePath(uri));

  // Reset the idle timer — if no activity for 5 minutes, flush the session
  resetIdleTimer();
}

function resetIdleTimer() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    flushSession("idle timeout");
  }, IDLE_TIMEOUT_MS);
}

// ─── Session Flushing ────────────────────────────────────────────────────────

async function flushSession(reason: string) {
  if (!sessionStart || !sessionProject) return;

  const endedAt = new Date();
  const durationSeconds = Math.round((endedAt.getTime() - sessionStart.getTime()) / 1000);

  // Capture and reset state immediately so new activity starts fresh
  const project = sessionProject;
  const files = Array.from(sessionFiles);
  const startedAt = sessionStart;

  sessionStart = null;
  sessionProject = null;
  sessionFiles.clear();
  if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
  updateStatusBar();

  // Don't bother sending very short sessions (accidental opens, etc.)
  if (durationSeconds < MIN_SESSION_SECONDS) return;

  const token = await secrets.get(SECRET_KEY);
  if (!token) return; // not logged in — silently drop

  try {
    await fetch(`${API_BASE}/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        projectName: project,
        filesPaths: files,
        durationSeconds,
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
      }),
    });
    console.log(`[TaskLineup] Session saved: ${project} ${durationSeconds}s (${reason})`);
  } catch (err) {
    console.error("[TaskLineup] Failed to save session:", err);
    // Silently fail — don't interrupt the developer
  }
}

// ─── Project Detection ───────────────────────────────────────────────────────

function detectProject(uri: vscode.Uri): string | null {
  // Find which workspace folder this file belongs to
  const folder = vscode.workspace.getWorkspaceFolder(uri);
  if (folder) return folder.name;

  // Fallback: use the name of the file's parent directory
  const parts = uri.fsPath.replace(/\\/g, "/").split("/");
  return parts[parts.length - 2] ?? null;
}

// ─── Commands ────────────────────────────────────────────────────────────────

async function handleLogin(context: vscode.ExtensionContext) {
  const email = await vscode.window.showInputBox({
    prompt: "TaskLineup email",
    placeHolder: "you@example.com",
  });
  if (!email) return;

  const password = await vscode.window.showInputBox({
    prompt: "TaskLineup password",
    password: true,
    placeHolder: "••••••••",
  });
  if (!password) return;

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json() as { success: boolean; data?: { token: string }; error?: string };

    if (data.success && data.data?.token) {
      await secrets.store(SECRET_KEY, data.data.token);
      await updateStatusBar();
      vscode.window.showInformationMessage("TaskLineup: logged in. Session tracking active.");
    } else {
      vscode.window.showErrorMessage(`TaskLineup login failed: ${data.error ?? "unknown error"}`);
    }
  } catch {
    vscode.window.showErrorMessage("TaskLineup: could not reach backend at localhost:3001");
  }
}

async function handleLogout() {
  await flushSession("logout");
  await secrets.delete(SECRET_KEY);
  await updateStatusBar();
  vscode.window.showInformationMessage("TaskLineup: logged out.");
}

async function handleStatus() {
  const token = await secrets.get(SECRET_KEY);
  if (!token) {
    const action = await vscode.window.showInformationMessage(
      "TaskLineup: not logged in.",
      "Login"
    );
    if (action === "Login") vscode.commands.executeCommand("tasklineup.login");
    return;
  }

  if (sessionStart && sessionProject) {
    const elapsed = Math.round((Date.now() - sessionStart.getTime()) / 1000);
    const mins = Math.floor(elapsed / 60);
    const secs = elapsed % 60;
    vscode.window.showInformationMessage(
      `TaskLineup: recording ${sessionProject} — ${mins}m ${secs}s — ${sessionFiles.size} file(s)`
    );
  } else {
    vscode.window.showInformationMessage(
      "TaskLineup: logged in, waiting for activity."
    );
  }
}

// ─── Status Bar ───────────────────────────────────────────────────────────────

async function updateStatusBar() {
  const token = await secrets.get(SECRET_KEY);
  if (!token) {
    statusBar.text = "$(circle-slash) TaskLineup";
    statusBar.tooltip = "Not logged in — click to login";
    statusBar.show();
    return;
  }

  if (sessionStart && sessionProject) {
    statusBar.text = `$(record) ${sessionProject}`;
    statusBar.tooltip = `Recording session in ${sessionProject}`;
  } else {
    statusBar.text = "$(check) TaskLineup";
    statusBar.tooltip = "Logged in — waiting for activity";
  }
  statusBar.show();
}