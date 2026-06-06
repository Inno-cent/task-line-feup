export interface Session {
  id: string;
  userId: string;
  projectName: string; // workspace folder name
  filesPaths: string[]; // all files touched in the session
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
}

export type SessionDraft = Omit<Session, "id" | "userId">;

export interface DailySummary {
  date: string;
  totalSeconds: number;
  sessions: Session[];
  projects: { projectName: string; totalSeconds: number }[];
}

export interface Standup {
  id: string;
  userId: string;
  date: string;
  content: string; // full AI-generated text block
  generatedAt: string;
}

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  token: string;
  userId: string;
  name: string;
}
