import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border border-[var(--color-line)] bg-[var(--color-panel)]/50 p-5 sm:grid-cols-[48px_1fr]">
      <div className="font-display text-2xl font-bold text-[var(--color-accent)]">{n}</div>
      <div className="space-y-2">
        <h3 className="font-display text-lg font-semibold text-[var(--color-text)]">{title}</h3>
        <div className="space-y-2 text-sm leading-relaxed text-[var(--color-muted)]">{children}</div>
      </div>
    </div>
  );
}

export function DocsPage() {
  return (
    <div className="animate-rise mx-auto max-w-3xl space-y-12">
      <header className="space-y-4">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent-2)]">Guide</p>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Phantasm — what it is and what to do
        </h1>
        <p className="text-base leading-relaxed text-[var(--color-muted)]">
          Phantasm is an open-source{' '}
          <strong className="text-[var(--color-text)]">Shadow-DOM &amp; hydration auditor</strong> for{' '}
          <strong className="text-[var(--color-text)]">React / Next.js / Vue / Remix</strong>. It uses{' '}
          <strong className="text-[var(--color-text)]">Playwright</strong> to compare SSR HTML with the live
          DOM after client JS — including open shadow roots — then classifies mismatches, scans TypeScript
          hazards, and supports auth, baselines, and multi-route CI with{' '}
          <strong className="text-[var(--color-text)]">CLI ↔ UI parity</strong>.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Why this project exists</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--color-muted)]">
          <li>
            <strong className="text-[var(--color-text)]">Catch hydration bugs before users do</strong> —
            React warns when server markup does not match the first client render; those bugs are easy to
            ship and hard to catch in review.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">Audit any running URL</strong> — point the CLI or
            Workspace UI at a local, preview, or staging app without installing Phantasm into that repo.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">Shadow DOM included</strong> — open roots and
            declarative <code className="text-[var(--color-text)]">shadowrootmode</code> are walked, not
            ignored.
          </li>
          <li>
            <strong className="text-[var(--color-text)]">CI-ready</strong> — baselines, multi-route lists,
            SARIF / HTML / overlay artifacts, and a composite GitHub Action.
          </li>
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Where to open the app</h2>
        <div className="space-y-2 text-sm text-[var(--color-muted)]">
          <p>
            While developing, use the Workspace UI here:{' '}
            <a className="text-[var(--color-accent)]" href="http://127.0.0.1:5190">
              http://127.0.0.1:5190
            </a>
          </p>
          <p>
            Port <code className="text-[var(--color-text)]">4190</code> is the local API that runs audits —
            not a docs site. Start both with{' '}
            <code className="text-[var(--color-text)]">npm run ui:dev</code> from the{' '}
            <code className="text-[var(--color-text)]">phantasm</code> repo.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Menu explained</h2>
        <div className="overflow-x-auto border border-[var(--color-line)]">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <th className="p-3 font-normal">Menu</th>
                <th className="p-3 font-normal">What it does</th>
                <th className="p-3 font-normal">What you enter</th>
              </tr>
            </thead>
            <tbody className="text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">Workspace</td>
                <td className="p-3">Run audits with the same options as the CLI</td>
                <td className="p-3">URL, optional project path, auth, baseline, routes</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">Docs</td>
                <td className="p-3">This guide</td>
                <td className="p-3">Read only</td>
              </tr>
              <tr>
                <td className="p-3 text-[var(--color-text)]">Creator</td>
                <td className="p-3">About the open-source author</td>
                <td className="p-3">Links &amp; contact</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">What to do — step by step</h2>
        <div className="space-y-4">
          <Step n={1} title="Install &amp; verify">
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`cd phantasm
npm install
npx playwright install chromium
npm run build
npm test`}
            </pre>
            <p>
              Demo fixtures: <code className="text-[var(--color-text)]">npm run demo</code> (FAIL) ·{' '}
              <code className="text-[var(--color-text)]">npm run demo -- --clean</code> (PASS) ·{' '}
              <code className="text-[var(--color-text)]">npm run demo -- --shadow</code>.
            </p>
          </Step>

          <Step n={2} title="Connect any project (not a library install)">
            <p>Start the other app (<code className="text-[var(--color-text)]">npm run dev</code>, preview, or staging URL).</p>
            <p>
              From the <code className="text-[var(--color-text)]">phantasm</code> repo (or a linked CLI),
              audit that URL — optionally pass{' '}
              <code className="text-[var(--color-accent)]">-C /absolute/path/to/that-app</code> for TS scan
              + source hints.
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`# other project running on :3000
phantasm audit http://127.0.0.1:3000/dashboard \\
  --profile next -C /path/to/other-app --overlay`}
            </pre>
            <p>
              Or open the{' '}
              <Link to="/" className="text-[var(--color-accent)]">
                Workspace
              </Link>
              : paste the same URL + optional project path → <strong className="text-[var(--color-text)]">Run audit</strong>.
            </p>
          </Step>

          <Step n={3} title="Quick start (CLI)">
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`phantasm audit http://127.0.0.1:3000/ \\
  --profile next --overlay -o ./phantasm-out \\
  -C /absolute/path/to/your-app`}
            </pre>
            <ul className="list-disc pl-5">
              <li>
                Auth: <code className="text-[var(--color-accent)]">phantasm auth https://app/login -o ./phantasm-auth.json</code>{' '}
                → then <code className="text-[var(--color-text)]">--storage-state ./phantasm-auth.json</code>
              </li>
              <li>
                Baseline: <code className="text-[var(--color-text)]">--baseline ./phantasm-baseline.json --update-baseline</code>{' '}
                once, then reuse <code className="text-[var(--color-text)]">--baseline</code>
              </li>
              <li>
                Multi-route:{' '}
                <code className="text-[var(--color-accent)]">phantasm routes http://127.0.0.1:3000 --list &quot;/,/clients,/about&quot; --profile shell -o ./out</code>
              </li>
              <li>
                Watch: <code className="text-[var(--color-accent)]">phantasm watch http://127.0.0.1:3000/ --interval 8000</code>
              </li>
              <li>
                Exit codes: <code className="text-[var(--color-text)]">0</code> pass ·{' '}
                <code className="text-[var(--color-text)]">1</code> actionable fail ·{' '}
                <code className="text-[var(--color-text)]">2</code> tool error
              </li>
            </ul>
          </Step>

          <Step n={4} title="Quick start (UI) — same capabilities">
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`npm run ui:install && npm run ui:dev
# → http://127.0.0.1:5190`}
            </pre>
            <ul className="list-disc pl-5">
              <li>Paste page/base URL + optional absolute project path.</li>
              <li>
                Profile: <code className="text-[var(--color-text)]">next</code> /{' '}
                <code className="text-[var(--color-text)]">react</code> /{' '}
                <code className="text-[var(--color-text)]">shell</code> /{' '}
                <code className="text-[var(--color-text)]">vue</code> /{' '}
                <code className="text-[var(--color-text)]">remix</code> /{' '}
                <code className="text-[var(--color-text)]">strict</code> · Shadow DOM · Overlay · Update
                baseline.
              </li>
              <li>
                Auth panel: <strong className="text-[var(--color-text)]">Open login browser</strong> → log in →{' '}
                <strong className="text-[var(--color-text)]">Save session</strong> (or paste Cookie).
              </li>
              <li>
                Review SSR ↔ client HTML previews, filters (incl. Shell), source hints, JSON/HTML/SARIF
                artifacts.
              </li>
            </ul>
          </Step>

          <Step n={5} title="Remembered issues &amp; more pages (UI)">
            <p>
              You do <strong className="text-[var(--color-text)]">not</strong> need to type a{' '}
              <code className="text-[var(--color-text)]">baseline.json</code> path in the UI. Phantasm
              auto-saves <code className="text-[var(--color-text)]">phantasm-baseline.json</code> next to
              the running API when you use the checkboxes.
            </p>
            <p>
              Some apps always show the same skeleton↔layout mismatches. “Save current issues as
              remembered” stores them once; “Ignore remembered issues” hides them on later runs so only{' '}
              <em>new</em> problems fail.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Paste the page URL in the first box → audit once with auth if needed.</li>
              <li>
                Check <strong className="text-[var(--color-text)]">Save current issues as remembered</strong> →
                Run audit again.
              </li>
              <li>
                Later: check only <strong className="text-[var(--color-text)]">Ignore remembered issues</strong>{' '}
                → Run audit → PASS unless something new appears.
              </li>
              <li>
                <strong className="text-[var(--color-text)]">More pages</strong> textarea: paths only (e.g.{' '}
                <code className="text-[var(--color-accent)]">/clients</code>) →{' '}
                <strong className="text-[var(--color-text)]">Audit listed pages</strong>.
              </li>
            </ol>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`# CLI still uses an explicit path (same file the UI creates):
phantasm audit 'https://crm…/cr/clients' \\
  --storage-state ./phantasm-auth.json \\
  --profile shell \\
  --baseline ./phantasm-baseline.json \\
  --update-baseline

phantasm routes 'https://crm-console-web-test.up.railway.app' \\
  --list "/,/clients,/cr/whatsapp-ads?period=today" \\
  --profile shell --baseline ./phantasm-baseline.json`}
            </pre>
          </Step>

          <Step n={6} title="Pick a profile">
            <div className="overflow-x-auto border border-[var(--color-line)]">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
                  <tr className="border-b border-[var(--color-line)]">
                    <th className="p-3 font-normal">Profile</th>
                    <th className="p-3 font-normal">Use when</th>
                  </tr>
                </thead>
                <tbody className="text-[var(--color-muted)]">
                  <tr className="border-b border-[var(--color-line)]">
                    <td className="p-3 text-[var(--color-text)]">next</td>
                    <td className="p-3">Default; soft-filters portals/icons; soft-treats loading-shell noise</td>
                  </tr>
                  <tr className="border-b border-[var(--color-line)]">
                    <td className="p-3 text-[var(--color-text)]">shell</td>
                    <td className="p-3">Intentional SSR skeleton → client layout (CRM-style)</td>
                  </tr>
                  <tr className="border-b border-[var(--color-line)]">
                    <td className="p-3 text-[var(--color-text)]">react</td>
                    <td className="p-3">SPA-oriented ignores</td>
                  </tr>
                  <tr className="border-b border-[var(--color-line)]">
                    <td className="p-3 text-[var(--color-text)]">vue / remix</td>
                    <td className="p-3">Nuxt/Vue and Remix noise selectors + hints</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-[var(--color-text)]">strict</td>
                    <td className="p-3">Every mismatch fails (no soft filters)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Step>

          <Step n={7} title="Configure &amp; CI">
            <p>
              Copy <code className="text-[var(--color-accent)]">.phantasm.toml.example</code> →{' '}
              <code className="text-[var(--color-text)]">.phantasm.toml</code> in the app you audit. Tune{' '}
              <code className="text-[var(--color-text)]">settle_ms</code>,{' '}
              <code className="text-[var(--color-text)]">profile</code>,{' '}
              <code className="text-[var(--color-text)]">baseline</code>,{' '}
              <code className="text-[var(--color-text)]">routes</code>, auth headers.
            </p>
            <p>
              GitHub Action: add the composite under <code className="text-[var(--color-text)]">action/</code>,
              start the app in the job, then run Phantasm against{' '}
              <code className="text-[var(--color-accent)]">http://127.0.0.1:…</code>.
            </p>
            <pre className="overflow-x-auto border border-[var(--color-line)] bg-[var(--color-ink)] p-3 text-xs text-[var(--color-accent-2)]">
{`# .github/workflows/phantasm.yml
# - start your app
# - uses: ./phantasm/action   # or path to checkout
#   with:
#     url: http://127.0.0.1:3000/
#     profile: shell
#     project-path: .
#     baseline: phantasm-baseline.json
#     routes-file: phantasm-routes.txt`}
            </pre>
          </Step>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Feature set</h2>
        <div className="space-y-4 text-sm text-[var(--color-muted)]">
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              SSR ↔ client DOM + Shadow DOM
            </h3>
            <p>
              Open roots and declarative <code className="text-[var(--color-accent)]">shadowrootmode</code>{' '}
              are included in the diff.
            </p>
          </div>
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Auth / storageState
            </h3>
            <p>
              CLI <code className="text-[var(--color-accent)]">phantasm auth</code> and UI login browser share
              the same Playwright session model.
            </p>
          </div>
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Baseline allowlist
            </h3>
            <p>Keep CI green while fixing real issues over time — UI checkboxes or CLI{' '}
              <code className="text-[var(--color-accent)]">--baseline</code>.
            </p>
          </div>
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Multi-route crawl
            </h3>
            <p>File or textarea list of paths/URLs; same engine as single-page audit.</p>
          </div>
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              Source hints &amp; watch
            </h3>
            <p>
              Best-effort file:line when <code className="text-[var(--color-accent)]">-C</code> / project path
              is set. CLI watch re-audits while you develop.
            </p>
          </div>
          <div className="border border-[var(--color-line)] p-4 space-y-2">
            <h3 className="font-display text-base font-semibold text-[var(--color-text)]">
              SARIF / HTML / overlay
            </h3>
            <p>Review locally or upload SARIF to code scanning; overlay screenshots outline mismatches.</p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Useful flags</h2>
        <div className="overflow-x-auto border border-[var(--color-line)]">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-[0.14em] text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <th className="p-3 font-normal">Flag</th>
                <th className="p-3 font-normal">Meaning</th>
              </tr>
            </thead>
            <tbody className="text-[var(--color-muted)]">
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">--profile</td>
                <td className="p-3">next · react · strict · shell · vue · remix</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">--no-shadow</td>
                <td className="p-3">Skip shadow root walking</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">-C, --cwd</td>
                <td className="p-3">Project root for TS scan + source hints</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">--settle</td>
                <td className="p-3">Extra wait after load (ms)</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">--overlay</td>
                <td className="p-3">Screenshot with outlines</td>
              </tr>
              <tr className="border-b border-[var(--color-line)]">
                <td className="p-3 text-[var(--color-text)]">--storage-state / --cookie</td>
                <td className="p-3">Auth session</td>
              </tr>
              <tr>
                <td className="p-3 text-[var(--color-text)]">--baseline / --update-baseline</td>
                <td className="p-3">Allowlist known diffs</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Quick checklist</h2>
        <ul className="space-y-2 text-sm text-[var(--color-muted)]">
          <li>□ UI opens on http://127.0.0.1:5190</li>
          <li>□ <code className="text-[var(--color-text)]">npm run demo</code> fails intentionally;{' '}
            <code className="text-[var(--color-text)]">--clean</code> passes</li>
          <li>□ Workspace audit against a running app URL returns PASS/FAIL</li>
          <li>□ Auth: Open login browser → Save session → re-audit protected route</li>
          <li>□ Remembered issues hide known diffs on later runs</li>
          <li>□ Multi-route textarea audits listed paths</li>
        </ul>
      </section>

      <section className="space-y-3 border border-[var(--color-line)] p-5">
        <h2 className="font-display text-xl font-semibold">More reading</h2>
        <p className="text-sm text-[var(--color-muted)]">
          Repo files: <code className="text-[var(--color-text)]">docs/USAGE.md</code>,{' '}
          <code className="text-[var(--color-text)]">docs/FEATURES.md</code>,{' '}
          <code className="text-[var(--color-text)]">README.md</code>. Creator page:{' '}
          <Link to="/creator" className="text-[var(--color-accent)]">
            About creator
          </Link>
          .
        </p>
      </section>

      <div className="flex flex-wrap gap-3 pb-8">
        <Link
          to="/"
          className="bg-[var(--color-accent)] px-4 py-2 font-display text-sm font-semibold text-[var(--color-ink)]"
        >
          Run an audit
        </Link>
        <Link
          to="/creator"
          className="border border-[var(--color-line)] px-4 py-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-text)]"
        >
          About creator
        </Link>
      </div>
    </div>
  );
}
