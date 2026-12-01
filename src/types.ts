export type DomNodeKind = 'element' | 'text' | 'shadow-root';

/** Normalized DOM node used for SSR ↔ client comparison. */
export interface DomNode {
  kind: DomNodeKind;
  /** Lowercase tag for elements; "shadow-root" for shadow roots */
  tag?: string;
  /** Filtered attributes */
  attrs: Record<string, string>;
  /** Collapsed text for text nodes */
  text?: string;
  children: DomNode[];
  /** Stable path, e.g. body > div#app > #shadow-root(open) > span:nth(0) */
  path: string;
  /** True when this element hosts an open shadow root (client) or declarative shadow (SSR) */
  hasShadow?: boolean;
}

export type MismatchKind =
  | 'missing-in-client'
  | 'extra-in-client'
  | 'tag'
  | 'text'
  | 'attr'
  | 'shadow';

export type MismatchSeverity = 'high' | 'medium' | 'low';
export type MismatchCategory =
  | 'hydration'
  | 'shadow'
  | 'client-portal'
  | 'client-icon'
  | 'shell'
  | 'noise';

export interface DomMismatch {
  kind: MismatchKind;
  path: string;
  message: string;
  server?: string;
  client?: string;
  attr?: string;
  severity?: MismatchSeverity;
  category?: MismatchCategory;
  suggestion?: string;
  /** Best-effort project file:line from id/class search */
  sourceHint?: string;
}

export interface HazardHit {
  file: string;
  line: number;
  rule: string;
  snippet: string;
  severity: MismatchSeverity;
  hint: string;
}

export type AuditProfile = 'next' | 'react' | 'strict' | 'shell' | 'vue' | 'remix';

export interface AuditOptions {
  url: string;
  settleMs?: number;
  timeoutMs?: number;
  ignoreAttrs?: string[];
  ignoreSelectors?: string[];
  overlay?: boolean;
  headless?: boolean;
  outDir?: string;
  profile?: AuditProfile;
  /** Walk open / declarative shadow roots */
  includeShadow?: boolean;
  /** Optional project root for TS/TSX hazard scan + source hints */
  projectPath?: string;
  /**
   * Playwright storageState JSON path (cookies + localStorage).
   * Export after logging in: headed browser → DevTools / playwright codegen.
   */
  storageState?: string;
  /** Extra request headers (Cookie, Authorization, …) for SSR fetch + browser. */
  headers?: Record<string, string>;
  /** Convenience: sets Cookie header (merged into headers). */
  cookie?: string;
  /** Existing baseline JSON path */
  baselinePath?: string;
  /** Apply allowlist (hide remembered mismatches from FAIL) */
  useBaseline?: boolean;
  /** Write / refresh baseline from this run’s mismatches */
  updateBaseline?: boolean;
  /** Report filename prefix when auditing many routes (optional) */
  reportPrefix?: string;
}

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
  /** Mismatches hidden by baseline (still listed for transparency) */
  baselined?: DomMismatch[];
  hazards: HazardHit[];
  artifacts?: {
    json?: string;
    html?: string;
    screenshot?: string;
    sarif?: string;
    baseline?: string;
  };
  meta: {
    settleMs: number;
    userAgent?: string;
    title?: string;
    profile: string;
    includeShadow: boolean;
    frameworkHints: string[];
    /** URL after Playwright navigation (may differ if auth redirected). */
    finalUrl?: string;
    /** True when final page URL differs from the requested URL. */
    redirected?: boolean;
    /** Human warning when auth wall / login is suspected. */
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
  summary: {
    routes: number;
    failed: number;
    mismatches: number;
  };
}

export interface PhantasmSettings {
  settleMs: number;
  timeoutMs: number;
  ignoreAttrs: string[];
  ignoreSelectors: string[];
  outDir: string;
  profile: AuditProfile;
  includeShadow: boolean;
  storageState?: string;
  headers: Record<string, string>;
  cookie?: string;
  baselinePath?: string;
  routes?: string[];
}
