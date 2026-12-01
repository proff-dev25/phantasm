export interface DomMismatch {
  kind: string;
  path: string;
  message: string;
  server?: string;
  client?: string;
  attr?: string;
  severity?: string;
  category?: string;
  suggestion?: string;
  sourceHint?: string;
}

export interface HazardHit {
  file: string;
  line: number;
  rule: string;
  snippet: string;
  severity: string;
  hint: string;
}

export type AuditProfile = 'next' | 'react' | 'strict' | 'shell' | 'vue' | 'remix';

export interface AuditReport {
  url: string;
  generatedAt: string;
  ok: boolean;
  summary: {
    mismatches: number;
    byKind: Record<string, number>;
    bySeverity: Record<string, number>;
    byCategory: Record<string, number>;
    serverNodes: number;
    clientNodes: number;
    shadowRoots: number;
    highSeverity: number;
    hazards: number;
    baselined?: number;
  };
  mismatches: DomMismatch[];
  baselined?: DomMismatch[];
  hazards: HazardHit[];
  artifacts?: { json?: string; html?: string; screenshot?: string; sarif?: string; baseline?: string };
  meta: {
    settleMs: number;
    title?: string;
    profile: string;
    includeShadow: boolean;
    frameworkHints: string[];
    finalUrl?: string;
    redirected?: boolean;
    authWarning?: string;
    usedAuth?: boolean;
    baselinePath?: string;
    ssrHtmlPreview?: string;
    clientHtmlPreview?: string;
  };
}

export interface MultiAuditReport {
  generatedAt: string;
  ok: boolean;
  reports: AuditReport[];
  summary: { routes: number; failed: number; mismatches: number };
}

export interface AuthSession {
  id: string;
  url: string;
  outPath: string;
  startedAt: string;
  pageUrl?: string;
}

export type AuditRequestOpts = {
  settleMs?: number;
  overlay?: boolean;
  profile?: AuditProfile;
  includeShadow?: boolean;
  projectPath?: string;
  storageState?: string;
  cookie?: string;
  baselinePath?: string;
  updateBaseline?: boolean;
  useBaseline?: boolean;
};

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const api = {
  audit: (url: string, opts?: AuditRequestOpts) =>
    req<{ report: AuditReport }>('/api/audit', {
      method: 'POST',
      body: JSON.stringify({ url, ...opts }),
    }),
  routes: (baseUrl: string, routesText: string, opts?: AuditRequestOpts) =>
    req<{ multi: MultiAuditReport; report: AuditReport | null }>('/api/routes', {
      method: 'POST',
      body: JSON.stringify({ baseUrl, routesText, ...opts }),
    }),
  scanSrc: (path: string) =>
    req<{ hazards: HazardHit[]; root: string }>('/api/scan-src', {
      method: 'POST',
      body: JSON.stringify({ path }),
    }),
  authStatus: () => req<{ session: AuthSession | null }>('/api/auth'),
  authStart: (url: string, outPath?: string) =>
    req<{ session: AuthSession; message: string }>('/api/auth/start', {
      method: 'POST',
      body: JSON.stringify({ url, outPath }),
    }),
  authFinish: (sessionId?: string) =>
    req<{ path: string; message: string }>('/api/auth/finish', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
  authCancel: (sessionId?: string) =>
    req<{ ok: boolean }>('/api/auth/cancel', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
};
