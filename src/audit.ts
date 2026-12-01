import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, type BrowserContextOptions } from 'playwright';
import {
  applyBaseline,
  loadBaseline,
  saveBaseline,
} from './baseline.js';
import {
  classifyAll,
  isActionableFailure,
  summarizeByCategory,
  summarizeBySeverity,
} from './classify.js';
import { loadSettings } from './config.js';
import { diffTrees, summarizeByKind } from './diff.js';
import { scanHydrationHazards } from './hazards.js';
import { locateMismatchSources } from './locate.js';
import { buildOverlayScript } from './overlay.js';
import { ignoreAttrsForProfile, parseProfile, selectorsForProfile, type ProfileName } from './profiles.js';
import {
  formatConsoleSummary,
  writeHtmlReport,
  writeJsonReport,
  writeSarifReport,
} from './report.js';
import {
  browserSerializeSource,
  countNodes,
  countShadowRoots,
  detectFrameworkHints,
  serializeHtml,
} from './serialize.js';
import type { AuditOptions, AuditReport, DomMismatch, DomNode, MultiAuditReport } from './types.js';

function mergeHeaders(
  fromSettings: Record<string, string>,
  fromOptions?: Record<string, string>,
  cookie?: string,
): Record<string, string> {
  const headers: Record<string, string> = { ...fromSettings, ...(fromOptions ?? {}) };
  if (cookie?.trim()) headers.Cookie = cookie.trim();
  return headers;
}

function urlsLookDifferent(requested: string, finalUrl: string): boolean {
  try {
    const a = new URL(requested);
    const b = new URL(finalUrl);
    const norm = (u: URL) =>
      `${u.origin}${u.pathname.replace(/\/$/, '') || '/'}${u.search}`;
    return norm(a) !== norm(b);
  } catch {
    return requested !== finalUrl;
  }
}

function suspectAuthWall(finalUrl: string, title?: string): boolean {
  const hay = `${finalUrl} ${title || ''}`.toLowerCase();
  return /\/(login|signin|sign-in|auth|sso|session)\b/.test(hay) || /\blog\s*in\b/.test(hay);
}

function slugFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const slug = (u.pathname.replace(/\/$/, '') || 'root').replace(/[^\w.-]+/g, '_');
    return slug.slice(0, 80) || 'route';
  } catch {
    return 'route';
  }
}

function previewHtml(html: string, max = 1200): string {
  return html.replace(/\s+/g, ' ').trim().slice(0, max);
}

export async function auditUrl(options: AuditOptions): Promise<AuditReport> {
  const settings = loadSettings(options.projectPath || process.cwd());
  const settleMs = options.settleMs ?? settings.settleMs;
  const timeoutMs = options.timeoutMs ?? settings.timeoutMs;
  const profile = parseProfile(options.profile ?? settings.profile) as ProfileName;
  const includeShadow = options.includeShadow ?? settings.includeShadow;
  const ignoreAttrs = [
    ...ignoreAttrsForProfile(profile),
    ...(options.ignoreAttrs ?? settings.ignoreAttrs),
  ];
  const ignoreSelectors = [
    ...selectorsForProfile(profile, profile !== 'strict'),
    ...(options.ignoreSelectors ?? settings.ignoreSelectors),
  ];
  const outDir = resolve(options.outDir ?? settings.outDir);
  const headless = options.headless !== false;
  const overlay = Boolean(options.overlay);
  const storageStatePath = options.storageState ?? settings.storageState;
  const baselinePath = options.baselinePath ?? settings.baselinePath;
  // UI sends useBaseline true/false explicitly. CLI omits it → apply whenever a path is set.
  const shouldApplyBaseline =
    options.useBaseline === true ||
    (options.useBaseline === undefined && Boolean(baselinePath));
  const headers = mergeHeaders(
    settings.headers,
    options.headers,
    options.cookie ?? settings.cookie,
  );
  const usedAuth = Boolean(storageStatePath || Object.keys(headers).length);
  const prefix = options.reportPrefix || 'phantasm-report';

  mkdirSync(outDir, { recursive: true });

  const hazards = options.projectPath
    ? scanHydrationHazards(options.projectPath)
    : [];

  const browser = await chromium.launch({ headless });
  try {
    const contextOpts: BrowserContextOptions = {
      userAgent:
        'Mozilla/5.0 (compatible; Phantasm/0.1; +https://github.com/anik-paul-dev) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
      extraHTTPHeaders: Object.keys(headers).length ? headers : undefined,
    };
    if (storageStatePath) {
      const abs = resolve(storageStatePath);
      if (!existsSync(abs)) {
        throw new Error(
          `storageState not found: ${abs}. Log in once (headed), then save Playwright storage state.`,
        );
      }
      contextOpts.storageState = abs;
    }

    const context = await browser.newContext(contextOpts);
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    const ssrResponse = await context.request.get(options.url, {
      timeout: timeoutMs,
      headers: { Accept: 'text/html,application/xhtml+xml', ...headers },
      maxRedirects: 10,
    });
    if (!ssrResponse.ok()) {
      throw new Error(`SSR fetch failed (${ssrResponse.status()}) for ${options.url}`);
    }
    const ssrHtml = await ssrResponse.text();
    const frameworkHints = detectFrameworkHints(ssrHtml);
    const serverTree = serializeHtml(ssrHtml, {
      ignoreAttrs,
      ignoreSelectors,
      includeShadow,
    });

    await page.goto(options.url, { waitUntil: 'load', timeout: timeoutMs });
    await page.waitForLoadState('networkidle', { timeout: Math.min(8_000, timeoutMs) }).catch(() => undefined);
    if (settleMs > 0) await new Promise((r) => setTimeout(r, settleMs));
    await page
      .waitForFunction(
        () =>
          Boolean(
            document.getElementById('__next') ||
              document.getElementById('root') ||
              document.getElementById('app') ||
              document.getElementById('__nuxt') ||
              document.querySelector('[data-reactroot]') ||
              document.querySelector('[data-remix-run]'),
          ),
        { timeout: Math.min(1500, timeoutMs) },
      )
      .catch(() => undefined);

    const finalUrl = page.url();
    const title = await page.title().catch(() => undefined);
    const redirected = urlsLookDifferent(options.url, finalUrl);
    let authWarning: string | undefined;
    if (redirected || suspectAuthWall(finalUrl, title)) {
      authWarning = redirected
        ? `Requested ${options.url} but landed on ${finalUrl}. Protected apps redirect guests to login — pass --storage-state or --cookie so Playwright is authenticated.`
        : `Page looks like an auth wall ("${title || finalUrl}"). Pass --storage-state or --cookie to audit the logged-in route.`;
    }

    const clientHtml = await page.content().catch(() => '');
    const clientTree = (await page.evaluate(
      browserSerializeSource(includeShadow),
    )) as DomNode;

    let mismatches = classifyAll(diffTrees(serverTree, clientTree), profile);
    if (options.projectPath) {
      mismatches = locateMismatchSources(options.projectPath, mismatches);
    }

    const baseline =
      shouldApplyBaseline && baselinePath ? loadBaseline(baselinePath) : null;
    const { active, baselined } = applyBaseline(mismatches, baseline);
    const forFail = active;

    let savedBaseline: string | undefined;
    if (options.updateBaseline && baselinePath) {
      savedBaseline = saveBaseline(baselinePath, mismatches, { url: options.url });
    }

    const ua = await page.evaluate(() => navigator.userAgent).catch(() => undefined);
    const bySeverity = summarizeBySeverity(forFail);

    const report: AuditReport = {
      url: options.url,
      generatedAt: new Date().toISOString(),
      ok: !isActionableFailure(forFail, profile),
      summary: {
        mismatches: forFail.length,
        byKind: summarizeByKind(forFail),
        bySeverity,
        byCategory: summarizeByCategory(forFail),
        serverNodes: countNodes(serverTree),
        clientNodes: countNodes(clientTree),
        shadowRoots: countShadowRoots(clientTree),
        highSeverity: bySeverity.high || 0,
        hazards: hazards.length,
        baselined: baselined.length,
      },
      mismatches: forFail,
      baselined: baselined.length ? baselined : undefined,
      hazards,
      meta: {
        settleMs,
        userAgent: ua,
        title,
        profile,
        includeShadow,
        frameworkHints,
        finalUrl,
        redirected,
        authWarning,
        usedAuth,
        baselinePath: baselinePath ? resolve(baselinePath) : undefined,
        ssrHtmlPreview: previewHtml(ssrHtml),
        clientHtmlPreview: previewHtml(clientHtml),
      },
      artifacts: {},
    };

    const jsonPath = writeJsonReport(report, join(outDir, `${prefix}.json`));
    const htmlPath = writeHtmlReport(report, join(outDir, `${prefix}.html`));
    const sarifPath = writeSarifReport(report, join(outDir, `${prefix}.sarif`));
    report.artifacts = {
      json: jsonPath,
      html: htmlPath,
      sarif: sarifPath,
      baseline: savedBaseline,
    };

    if (overlay && forFail.length) {
      await page.evaluate(buildOverlayScript(forFail));
      const overlayName =
        prefix === 'phantasm-report' ? 'phantasm-overlay.png' : `${prefix}-overlay.png`;
      const shotPath = join(outDir, overlayName);
      await page.screenshot({ path: shotPath, fullPage: true });
      report.artifacts.screenshot = shotPath;
    }

    return report;
  } finally {
    await browser.close();
  }
}

export async function auditMany(
  urls: string[],
  options: Omit<AuditOptions, 'url'>,
): Promise<MultiAuditReport> {
  const reports: AuditReport[] = [];
  const baselineMismatches: DomMismatch[] = [];
  const updateBaseline = Boolean(options.updateBaseline);
  const baselinePath = options.baselinePath;

  for (const url of urls) {
    const report = await auditUrl({
      ...options,
      url,
      // Defer write: last-route overwrite would drop earlier route fingerprints.
      updateBaseline: false,
      reportPrefix: `phantasm-report-${slugFromUrl(url)}`,
      // Only scan hazards once on first URL when projectPath set
      projectPath: reports.length === 0 ? options.projectPath : undefined,
    });
    // Attach hazards from first scan onto later reports for UI consistency
    if (reports[0]?.hazards?.length && !report.hazards.length) {
      report.hazards = reports[0].hazards;
      report.summary.hazards = report.hazards.length;
    }
    if (updateBaseline) {
      baselineMismatches.push(...report.mismatches, ...(report.baselined ?? []));
    }
    reports.push(report);
  }

  if (updateBaseline && baselinePath) {
    const savedBaseline = saveBaseline(baselinePath, baselineMismatches, { url: urls[0] });
    for (const r of reports) {
      r.artifacts = { ...(r.artifacts ?? {}), baseline: savedBaseline };
      r.meta.baselinePath = resolve(baselinePath);
    }
  }

  const multi: MultiAuditReport = {
    generatedAt: new Date().toISOString(),
    ok: reports.every((r) => r.ok),
    reports,
    summary: {
      routes: reports.length,
      failed: reports.filter((r) => !r.ok).length,
      mismatches: reports.reduce((n, r) => n + r.summary.mismatches, 0),
    },
  };

  if (options.outDir) {
    const outDir = resolve(options.outDir);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, 'phantasm-multi.json'), JSON.stringify(multi, null, 2), 'utf8');
  }

  return multi;
}

export function printReport(report: AuditReport): void {
  if (report.meta.authWarning) {
    console.error(`Auth: ${report.meta.authWarning}`);
  }
  console.log(formatConsoleSummary(report));
  if (report.meta.finalUrl && report.meta.redirected) {
    console.log(`Final URL: ${report.meta.finalUrl}`);
  }
  if (report.summary.baselined) {
    console.log(`Baselined (hidden): ${report.summary.baselined}`);
  }
  if (report.artifacts?.baseline) console.log(`Baseline: ${report.artifacts.baseline}`);
  if (report.artifacts?.json) console.log(`JSON:  ${report.artifacts.json}`);
  if (report.artifacts?.html) console.log(`HTML:  ${report.artifacts.html}`);
  if (report.artifacts?.sarif) console.log(`SARIF: ${report.artifacts.sarif}`);
  if (report.artifacts?.screenshot) console.log(`Overlay: ${report.artifacts.screenshot}`);
}

export function printMultiReport(multi: MultiAuditReport): void {
  console.log(
    `Phantasm multi — ${multi.ok ? 'PASS' : 'FAIL'} · ${multi.summary.routes} route(s) · ${multi.summary.failed} failed · ${multi.summary.mismatches} mismatches`,
  );
  for (const r of multi.reports) {
    console.log(`  ${r.ok ? 'PASS' : 'FAIL'}  ${r.url}  (${r.summary.mismatches} mismatches)`);
  }
}
