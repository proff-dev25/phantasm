import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  api,
  type AuditProfile,
  type AuditReport,
  type AuthSession,
  type DomMismatch,
  type MultiAuditReport,
} from '../api';

type Filter = 'all' | 'high' | 'medium' | 'low' | 'shadow' | 'hydration' | 'shell';

export function WorkspacePage() {
  const [url, setUrl] = useState('http://127.0.0.1:4177/');
  const [loginUrl, setLoginUrl] = useState('');
  const [routesText, setRoutesText] = useState('');
  const [projectPath, setProjectPath] = useState('');
  const [storageState, setStorageState] = useState('');
  const [cookie, setCookie] = useState('');
  const [useBaseline, setUseBaseline] = useState(false);
  const [updateBaseline, setUpdateBaseline] = useState(false);
  const [settleMs, setSettleMs] = useState(750);
  const [profile, setProfile] = useState<AuditProfile>('next');
  const [includeShadow, setIncludeShadow] = useState(true);
  const [overlay, setOverlay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [authNote, setAuthNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [multi, setMulti] = useState<MultiAuditReport | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
    } catch {
      setError('Could not copy to clipboard.');
    }
  }

  function formatHazardBlock(h: {
    file: string;
    line: number;
    rule: string;
    severity: string;
    hint: string;
    snippet?: string;
  }): string {
    return [
      `${h.file}:${h.line}`,
      `rule: ${h.rule} (${h.severity})`,
      h.hint,
      h.snippet ? `snippet: ${h.snippet}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function formatHazardsAndArtifacts(r: AuditReport): string {
    const hazards = (r.hazards || [])
      .map((h, i) => `#${i + 1}\n${formatHazardBlock(h)}`)
      .join('\n\n');
    const arts = [
      `JSON: ${r.artifacts?.json || '—'}`,
      `HTML: ${r.artifacts?.html || '—'}`,
      `SARIF: ${r.artifacts?.sarif || '—'}`,
      r.artifacts?.screenshot ? `Overlay: ${r.artifacts.screenshot}` : '',
      r.artifacts?.baseline || r.meta.baselinePath
        ? `Baseline: ${r.artifacts?.baseline || r.meta.baselinePath}`
        : '',
      `Generated: ${r.generatedAt}`,
      `URL: ${r.url}`,
    ]
      .filter(Boolean)
      .join('\n');
    return [
      `Phantasm — Hazards & artifacts`,
      `URL: ${r.url}`,
      '',
      hazards ? `## Hazards (${r.hazards?.length || 0})\n\n${hazards}` : '## Hazards\n(none)',
      '',
      `## Artifacts\n${arts}`,
    ].join('\n');
  }

  function formatMismatches(r: AuditReport, list: DomMismatch[]): string {
    const rows = list
      .map((m, i) =>
        [
          `#${i + 1} [${m.severity || '?'} / ${m.category || '?'}] ${m.kind}`,
          `path: ${m.path}`,
          m.message,
          m.sourceHint ? `source: ${m.sourceHint}` : '',
          m.suggestion || '',
          `SSR: ${m.server ?? '—'}`,
          `Client: ${m.client ?? '—'}`,
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n');
    return `Phantasm — Mismatches (${list.length}) · ${r.url}\n\n${rows || '(none)'}`;
  }

  useEffect(() => {
    void api.authStatus().then((r) => setAuthSession(r.session)).catch(() => undefined);
  }, []);

  const resolvedRoutePreview = useMemo(() => {
    const lines = routesText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    if (!lines.length) return [] as string[];
    let origin = '';
    try {
      origin = new URL(url.trim()).origin;
    } catch {
      return lines;
    }
    return lines.map((line) => {
      if (/^https?:\/\//i.test(line)) return line;
      const path = line.startsWith('/') ? line : `/${line}`;
      return `${origin}${path}`;
    });
  }, [url, routesText]);

  const filtered = useMemo(() => {
    if (!report) return [] as DomMismatch[];
    const q = query.trim().toLowerCase();
    return report.mismatches.filter((m) => {
      if (filter === 'high' || filter === 'medium' || filter === 'low') {
        if (m.severity !== filter) return false;
      }
      if (filter === 'shadow' && m.category !== 'shadow') return false;
      if (filter === 'hydration' && m.category !== 'hydration') return false;
      if (filter === 'shell' && m.category !== 'shell') return false;
      if (!q) return true;
      return (
        m.path.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        (m.kind || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        (m.sourceHint || '').toLowerCase().includes(q)
      );
    });
  }, [report, filter, query]);

  function sharedOpts() {
    return {
      settleMs,
      overlay,
      profile,
      includeShadow,
      projectPath: projectPath.trim() || undefined,
      storageState: storageState.trim() || undefined,
      cookie: cookie.trim() || undefined,
      useBaseline,
      updateBaseline,
    };
  }

  function morePageLines(): string[] {
    return routesText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
  }

  function hasMorePages(): boolean {
    return morePageLines().length > 0;
  }

  /**
   * One entry point for both modes:
   * - More pages empty → audit the top URL only (single).
   * - More pages filled → audit those paths (multi), top URL is the site origin.
   */
  async function runWorkspaceAudit() {
    const top = url.trim();
    const pages = morePageLines();

    if (pages.length === 0) {
      if (!/^https?:\/\//i.test(top)) {
        setError('Use an absolute http(s) URL in the top field (single-page mode).');
        return;
      }
      setBusy(true);
      setError(null);
      setAuthNote(`Single-page audit → ${top}`);
      setMulti(null);
      try {
        const { report: next } = await api.audit(top, sharedOpts());
        setReport(next);
        if (next.artifacts?.baseline || next.meta.baselinePath) setUseBaseline(true);
        setFilter('all');
        setAuthNote(`Audited 1 page: ${next.url}`);
      } catch (err) {
        setReport(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (
      pages.some((l) => !/^https?:\/\//i.test(l)) &&
      !/^https?:\/\//i.test(top)
    ) {
      setError('Top field needs an absolute site URL when More pages uses paths like /cr/clients.');
      return;
    }

    setBusy(true);
    setError(null);
    setAuthNote(
      `Multi-page audit (${pages.length})… wait for Playwright to finish each page (can take a few minutes).`,
    );
    setMulti(null);
    setReport(null);
    try {
      const { multi: nextMulti, report: first } = await api.routes(
        top,
        pages.join('\n'),
        sharedOpts(),
      );
      if (!nextMulti?.reports?.length) {
        throw new Error('Multi-page audit returned no reports. Check API logs / try again.');
      }
      setMulti(nextMulti);
      setReport(first);
      setFilter('all');
      setAuthNote(
        `Audited ${nextMulti.summary.routes} pages (${nextMulti.summary.failed} failed). Click a page tab below.`,
      );
    } catch (err) {
      setMulti(null);
      setReport(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onAudit() {
    await runWorkspaceAudit();
  }

  async function onRoutesAudit() {
    if (!hasMorePages()) {
      setError('Add at least one path under More pages, or clear that box and use Run audit for the top URL only.');
      return;
    }
    await runWorkspaceAudit();
  }

  function resolveLoginUrl(): string {
    const explicit = loginUrl.trim();
    if (explicit) return explicit;
    try {
      const u = new URL(url.trim());
      return `${u.origin}/login`;
    } catch {
      return '';
    }
  }

  async function onAuthStart() {
    const target = resolveLoginUrl();
    if (!/^https?:\/\//i.test(target)) {
      setError('Set a login URL (or an audit URL so we can derive /login).');
      return;
    }
    setAuthBusy(true);
    setError(null);
    setAuthNote(null);
    try {
      const { session, message } = await api.authStart(target, storageState.trim() || undefined);
      setAuthSession(session);
      setStorageState(session.outPath);
      setAuthNote(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function onAuthFinish() {
    setAuthBusy(true);
    setError(null);
    try {
      const { path, message } = await api.authFinish(authSession?.id);
      setAuthSession(null);
      setStorageState(path);
      setAuthNote(`${message} — path filled below; run audit on the protected URL.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function onAuthCancel() {
    setAuthBusy(true);
    setError(null);
    try {
      await api.authCancel(authSession?.id);
      setAuthSession(null);
      setAuthNote('Login browser closed without saving.');
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <div className="workspace">
      <header className="page-hero">
        <p className="eyebrow">Workspace</p>
        <h1>
          Phantasm
        </h1>
        <p className="lede">
          Compare <strong>SSR HTML</strong> to the <strong>post-hydration DOM</strong> for React / Next / Vue /
          Remix — including <strong>Shadow DOM</strong>, baselines, multi-route crawl, and source hints. CLI and
          UI stay in parity.
        </p>
        <p className="hero-links">
          New here? Read the <Link to="/docs">full guide</Link>. Demo:{' '}
          <code>phantasm fixture</code> → audit <code>http://127.0.0.1:4177/</code>
        </p>
      </header>

      <div className="toolbar audit-row">
        <input
          type="url"
          className="path-input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void runWorkspaceAudit();
          }}
          placeholder={
            hasMorePages()
              ? 'https://site.example  (site origin for the paths below)'
              : 'https://site.example/cr/clients  (single page to audit)'
          }
          title={
            hasMorePages()
              ? 'Site origin — More pages paths are joined to this'
              : 'Full page URL to audit (leave More pages empty for single-page mode)'
          }
        />
        <input
          type="text"
          className="path-input path-input-secondary"
          value={projectPath}
          onChange={(e) => setProjectPath(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void runWorkspaceAudit();
          }}
          placeholder="/path/to/app (TS scan + source hints)"
          title="Project root for static TypeScript hydration hazard scan and file:line hints"
        />
        <button
          type="button"
          className="btn primary"
          disabled={busy}
          onClick={() => void runWorkspaceAudit()}
        >
          {busy
            ? hasMorePages()
              ? `Auditing ${resolvedRoutePreview.length} pages…`
              : 'Auditing…'
            : hasMorePages()
              ? `Audit ${resolvedRoutePreview.length} pages`
              : 'Audit this URL'}
        </button>
      </div>

      <div className="toolbar options-row">
        <label className="settle">
          Profile
          <select value={profile} onChange={(e) => setProfile(e.target.value as AuditProfile)}>
            <option value="next">next</option>
            <option value="react">react</option>
            <option value="shell">shell</option>
            <option value="vue">vue</option>
            <option value="remix">remix</option>
            <option value="strict">strict</option>
          </select>
        </label>
        <label className="settle">
          Settle
          <input
            type="number"
            min={0}
            step={50}
            value={settleMs}
            onChange={(e) => setSettleMs(Number(e.target.value) || 0)}
          />
          ms
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={includeShadow}
            onChange={(e) => setIncludeShadow(e.target.checked)}
          />
          Shadow DOM
        </label>
        <label className="check">
          <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
          Overlay
        </label>
      </div>

      <div className="auth-panel">
        <div className="panel-head compact">
          Auth session
          <small>{authSession ? 'browser open — log in, then save' : 'optional · same as CLI phantasm auth'}</small>
        </div>
        <div className="toolbar auth-row">
          <input
            type="url"
            className="path-input"
            value={loginUrl}
            onChange={(e) => setLoginUrl(e.target.value)}
            placeholder="https://…/login (defaults to origin/login from audit URL)"
            title="Login page URL for the headed capture browser"
            disabled={Boolean(authSession)}
          />
          {!authSession ? (
            <button
              type="button"
              className="btn"
              disabled={authBusy || busy}
              onClick={() => void onAuthStart()}
            >
              {authBusy ? 'Opening…' : 'Open login browser'}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn primary"
                disabled={authBusy}
                onClick={() => void onAuthFinish()}
              >
                {authBusy ? 'Saving…' : 'Save session'}
              </button>
              <button
                type="button"
                className="btn"
                disabled={authBusy}
                onClick={() => void onAuthCancel()}
              >
                Cancel
              </button>
            </>
          )}
        </div>
        <div className="toolbar auth-row">
          <input
            type="text"
            className="path-input path-input-secondary"
            value={storageState}
            onChange={(e) => setStorageState(e.target.value)}
            placeholder="/path/to/phantasm-auth.json (filled after Save session)"
            title="Playwright storageState JSON"
          />
          <input
            type="text"
            className="path-input"
            value={cookie}
            onChange={(e) => setCookie(e.target.value)}
            placeholder="Or Cookie: session=… from DevTools"
            title="Raw Cookie header"
          />
        </div>
      </div>

      <div className="auth-panel">
        <div className="panel-head compact">
          Optional extras
          <small>skip this whole box if you only need one page</small>
        </div>

        <p className="hint tight">
          <strong>Save</strong> and <strong>Ignore</strong> are independent. First check{' '}
          <em>Save current issues as remembered</em> and run audit (writes the list). Later check only{' '}
          <em>Ignore remembered issues</em> so those known diffs no longer fail. You never type a file path.
        </p>
        <div className="toolbar options-row">
          <label className="check">
            <input
              type="checkbox"
              checked={useBaseline}
              onChange={(e) => setUseBaseline(e.target.checked)}
            />
            Ignore remembered issues
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={updateBaseline}
              onChange={(e) => setUpdateBaseline(e.target.checked)}
            />
            Save current issues as remembered
          </label>
        </div>

        <p className="hint tight" style={{ marginTop: '0.75rem' }}>
          <strong>More pages</strong> — leave empty to audit only the top URL. If you add paths (include{' '}
          <code>/cr/…</code>), the green button audits <em>those</em> pages (top URL = site origin).
        </p>
        <textarea
          className="routes-input"
          value={routesText}
          onChange={(e) => setRoutesText(e.target.value)}
          placeholder={'/cr/clients\n/cr/whatsapp-ads?period=today'}
          rows={3}
          spellCheck={false}
        />
        {resolvedRoutePreview.length > 0 && (
          <ul className="route-preview">
            <li className="muted small">Will audit:</li>
            {resolvedRoutePreview.map((u) => (
              <li key={u}>
                <code>{u}</code>
              </li>
            ))}
          </ul>
        )}
        <div className="toolbar auth-row">
          <button
            type="button"
            className="btn"
            disabled={busy || !hasMorePages()}
            onClick={() => void onRoutesAudit()}
          >
            {busy ? 'Auditing pages…' : 'Audit listed pages'}
          </button>
        </div>
      </div>

      <p className="hint">
        Mode: {hasMorePages() ? (
          <>
            <strong>multi</strong> — will audit {resolvedRoutePreview.length} path(s) under the top origin
          </>
        ) : (
          <>
            <strong>single</strong> — will audit only the top URL
          </>
        )}
        . Prefer profile <strong>shell</strong> for CRM skeletons. Watch is CLI-only:{' '}
        <code>phantasm watch &lt;url&gt;</code>.
      </p>

      {authNote && <pre className="ok-box">{authNote}</pre>}
      {error && <pre className="error-box">{error}</pre>}
      {report?.meta.authWarning && <pre className="warn-box">{report.meta.authWarning}</pre>}

      {multi && (
        <div className="insight-row">
          <div className="insight">
            <span className="insight-label">Multi</span>
            <strong className={multi.ok ? 'ok' : 'bad'}>{multi.ok ? 'PASS' : 'FAIL'}</strong>
          </div>
          <div className="insight">
            <span className="insight-label">Routes</span>
            <strong>{multi.summary.routes}</strong>
          </div>
          <div className="insight">
            <span className="insight-label">Failed</span>
            <strong className={multi.summary.failed ? 'bad' : ''}>{multi.summary.failed}</strong>
          </div>
          <div className="insight wide">
            <span className="insight-label">Per route</span>
            <strong className="truncate">
              {multi.reports.map((r) => `${r.ok ? '✓' : '✗'} ${r.url}`).join(' · ')}
            </strong>
          </div>
        </div>
      )}

      {multi && multi.reports.length > 0 && (
        <div className="page-tabs">
          <span className="page-tabs-label">Pages checked — click to view:</span>
          <div className="page-tabs-row">
            {multi.reports.map((r) => {
              let pathLabel = r.url;
              try {
                pathLabel = new URL(r.url).pathname + new URL(r.url).search || '/';
              } catch {
                /* keep url */
              }
              return (
                <button
                  key={r.url}
                  type="button"
                  className={`btn page-tab ${report?.url === r.url ? 'active' : ''}`}
                  title={r.url}
                  onClick={() => {
                    setReport(r);
                    setFilter('all');
                  }}
                >
                  <span className={r.ok ? 'ok' : 'bad'}>{r.ok ? 'PASS' : 'FAIL'}</span>
                  <code>{pathLabel}</code>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {report && (
        <div className="insight-row">
          <div className="insight">
            <span className="insight-label">Result</span>
            <strong className={report.ok ? 'ok' : 'bad'}>{report.ok ? 'PASS' : 'FAIL'}</strong>
          </div>
          <div className="insight">
            <span className="insight-label">Mismatches</span>
            <strong>{report.summary.mismatches}</strong>
          </div>
          <div className="insight">
            <span className="insight-label">High</span>
            <strong className={report.summary.highSeverity ? 'bad' : ''}>
              {report.summary.highSeverity}
            </strong>
          </div>
          <div className="insight">
            <span className="insight-label">Baselined</span>
            <strong>{report.summary.baselined ?? 0}</strong>
          </div>
          <div className="insight">
            <span className="insight-label">Shadow</span>
            <strong>{report.summary.shadowRoots}</strong>
          </div>
          <div
            className="insight wide"
            title={
              report.meta.finalUrl && report.meta.redirected
                ? `Requested ${report.url} → landed ${report.meta.finalUrl}`
                : report.url
            }
          >
            <span className="insight-label">
              URL · {report.meta.profile}
              {report.meta.redirected ? ' · redirected' : ''}
              {report.meta.usedAuth ? ' · authed' : ''}
            </span>
            <strong className="truncate">
              {report.meta.redirected && report.meta.finalUrl ? report.meta.finalUrl : report.url}
            </strong>
          </div>
        </div>
      )}

      {report?.meta.frameworkHints?.length ? (
        <p className="kind-row">
          {report.meta.frameworkHints.map((h) => (
            <span key={h} className="pill">
              {h}
            </span>
          ))}
          {Object.entries(report.summary.byCategory || {}).map(([k, n]) => (
            <span key={k} className="pill">
              {k}: {n}
            </span>
          ))}
        </p>
      ) : null}

      {report && (report.meta.ssrHtmlPreview || report.meta.clientHtmlPreview) ? (
        <div className="html-diff">
          <div>
            <div className="panel-head compact">SSR HTML preview</div>
            <pre>{report.meta.ssrHtmlPreview}</pre>
          </div>
          <div>
            <div className="panel-head compact">Client HTML preview</div>
            <pre>{report.meta.clientHtmlPreview}</pre>
          </div>
        </div>
      ) : null}

      {report && (
        <div className="toolbar map-tools">
          <input
            className="path-input search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter path, kind, message, source…"
          />
          <div className="preview-toggle">
            {(
              [
                ['all', 'All'],
                ['high', 'High'],
                ['medium', 'Medium'],
                ['low', 'Low'],
                ['hydration', 'Hydration'],
                ['shell', 'Shell'],
                ['shadow', 'Shadow'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`btn tiny ${filter === id ? 'active' : ''}`}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="layout-2">
        <section className="panel">
          <div className="panel-head">
            <span>
              Mismatches
              <small className="panel-head-meta">
                {report ? `${filtered.length} shown` : 'run an audit'}
              </small>
            </span>
            {report && filtered.length > 0 ? (
              <button
                type="button"
                className="btn tiny"
                onClick={() =>
                  void copyText('mismatches', formatMismatches(report, filtered))
                }
              >
                {copiedKey === 'mismatches' ? 'Copied' : 'Copy'}
              </button>
            ) : null}
          </div>
          <div className="panel-body">
            {!report && (
              <p className="empty">
                Paste a URL and <strong>Run audit</strong>, or fill routes and <strong>Audit all routes</strong>.
                See <Link to="/docs">Docs</Link>.
              </p>
            )}
            {report && filtered.length === 0 && (
              <p className="empty ok-text">No mismatches in this filter.</p>
            )}
            {filtered.length > 0 && (
              <div className="table-scroll">
                <table className="route-table">
                  <thead>
                    <tr>
                      <th>Severity</th>
                      <th>Kind</th>
                      <th>Path</th>
                      <th>SSR → Client</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 250).map((m, i) => (
                      <tr key={`${m.path}-${m.kind}-${i}`} className={`sev-row-${m.severity || 'high'}`}>
                        <td>
                          <span className={`sev-badge ${m.severity}`}>{m.severity}</span>
                          <div className="muted small">{m.category}</div>
                        </td>
                        <td>
                          <code className="method">{m.kind}</code>
                        </td>
                        <td>
                          <code className="path-cell" title={m.path}>
                            {m.path}
                          </code>
                          <div className="path-meta">{m.message}</div>
                          {m.sourceHint ? (
                            <div className="suggest mono-block">Source: {m.sourceHint}</div>
                          ) : null}
                          {m.suggestion ? <div className="suggest">{m.suggestion}</div> : null}
                        </td>
                        <td>
                          <div className="muted small mono-block">{m.server ?? '—'}</div>
                          <div className="muted small mono-block">{m.client ?? '—'}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="panel panel-hazards">
          <div className="panel-head">
            <span>Hazards &amp; artifacts</span>
            {report ? (
              <button
                type="button"
                className="btn tiny"
                onClick={() =>
                  void copyText('hazards-all', formatHazardsAndArtifacts(report))
                }
              >
                {copiedKey === 'hazards-all' ? 'Copied' : 'Copy all'}
              </button>
            ) : null}
          </div>
          <div className="panel-body">
            {!report ? (
              <p className="empty">
                Optional project path enables a static TS/TSX scan and best-effort file:line source hints.
              </p>
            ) : (
              <>
                {(report.hazards?.length ?? 0) > 0 ? (
                  <ul className="hazard-list">
                    {report.hazards.slice(0, 40).map((h, i) => {
                      const itemKey = `hazard-${h.file}-${h.line}-${i}`;
                      return (
                        <li key={itemKey}>
                          <div className="hazard-top">
                            <code title={`${h.file}:${h.line}`}>
                              {h.file}:{h.line}
                            </code>
                            <span className={`sev-badge ${h.severity}`}>{h.rule}</span>
                            <button
                              type="button"
                              className="btn tiny"
                              onClick={() => void copyText(itemKey, formatHazardBlock(h))}
                            >
                              {copiedKey === itemKey ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <p>{h.hint}</p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="muted small">
                    {projectPath.trim()
                      ? 'No TS/JS hydration hazards found in scanned sources.'
                      : 'Add a project path above to scan TypeScript sources.'}
                  </p>
                )}
                <div className="artifact-head">
                  <strong>Artifacts</strong>
                  <button
                    type="button"
                    className="btn tiny"
                    onClick={() => {
                      const arts = [
                        report.artifacts?.json,
                        report.artifacts?.html,
                        report.artifacts?.sarif,
                        report.artifacts?.screenshot,
                        report.artifacts?.baseline || report.meta.baselinePath,
                      ]
                        .filter(Boolean)
                        .join('\n');
                      void copyText('artifacts', arts || '—');
                    }}
                  >
                    {copiedKey === 'artifacts' ? 'Copied' : 'Copy paths'}
                  </button>
                </div>
                <ul className="doc-list artifact-list">
                  <li>
                    <strong>JSON</strong> — <code>{report.artifacts?.json || '—'}</code>
                  </li>
                  <li>
                    <strong>HTML</strong> — <code>{report.artifacts?.html || '—'}</code>
                  </li>
                  <li>
                    <strong>SARIF</strong> — <code>{report.artifacts?.sarif || '—'}</code>
                  </li>
                  {report.artifacts?.screenshot ? (
                    <li>
                      <strong>Overlay</strong> — <code>{report.artifacts.screenshot}</code>
                    </li>
                  ) : null}
                  {report.artifacts?.baseline || report.meta.baselinePath ? (
                    <li>
                      <strong>Baseline</strong> —{' '}
                      <code>{report.artifacts?.baseline || report.meta.baselinePath}</code>
                    </li>
                  ) : null}
                  <li className="muted">Generated {report.generatedAt}</li>
                </ul>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
