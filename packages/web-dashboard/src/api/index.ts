import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  Session,
  DailySummary,
  Standup,
} from "@tasklineup/shared";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

function getToken(): string | null {
  return localStorage.getItem("tl_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function register(body: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
  return request<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function login(body: LoginRequest): Promise<ApiResponse<AuthResponse>> {
  return request<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function getTodaySessions(): Promise<ApiResponse<DailySummary>> {
  return request<DailySummary>("/sessions/today");
}

export async function createSession(draft: {
  projectName: string;
  filesPaths: string[];
  durationSeconds: number;
  startedAt: string;
  endedAt: string;
}): Promise<ApiResponse<Session>> {
  return request<Session>("/sessions", {
    method: "POST",
    body: JSON.stringify(draft),
  });
}

export async function generateStandup(): Promise<ApiResponse<Standup>> {
  return request<Standup>("/standup/generate", { method: "POST" });
}

export async function getStandup(date: string): Promise<ApiResponse<Standup>> {
  return request<Standup>(`/standup/${date}`);
}

export function saveToken(token: string) {
  localStorage.setItem("tl_token", token);
}

export function clearToken() {
  localStorage.removeItem("tl_token");
}

export function isLoggedIn(): boolean {
  return !!getToken();
}