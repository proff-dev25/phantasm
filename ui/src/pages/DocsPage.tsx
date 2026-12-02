import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="card doc-step">
      <div className="doc-step-n">{n}</div>
      <div className="stack">
        <h3>{title}</h3>
        <div className="body-text">{children}</div>
      </div>
    </div>
  );
}

export function DocsPage() {
  return (
    <article className="page-doc">
      <header className="page-hero">
        <p className="eyebrow">Guide</p>
        <h1>Phantasm — what it is and what to do</h1>
        <p className="lede">
          Phantasm is an open-source <strong>Shadow-DOM &amp; hydration auditor</strong> for{' '}
          <strong>React / Next.js / Vue / Remix</strong>. It uses <strong>Playwright</strong> to compare SSR HTML
          with the live DOM after client JS — including open shadow roots — then classifies mismatches, scans
          TypeScript hazards, and supports auth, baselines, and multi-route CI with <strong>CLI ↔ UI parity</strong>.
        </p>
      </header>

      <section className="stack">
        <h2>Why this project exists</h2>
        <ul className="doc-list">
          <li>
            <strong>Catch hydration bugs before users do</strong> — React warns when server markup does not match
            the first client render; those bugs are easy to ship and hard to catch in review.
          </li>
          <li>
            <strong>Audit any running URL</strong> — point the CLI or Workspace UI at a local, preview, or staging
            app without installing Phantasm into that repo.
          </li>
          <li>
            <strong>Shadow DOM included</strong> — open roots and declarative <code>shadowrootmode</code> are walked,
            not ignored.
          </li>
          <li>
            <strong>CI-ready</strong> — baselines, multi-route lists, SARIF / HTML / overlay artifacts, and a
            composite GitHub Action.
          </li>
        </ul>
      </section>

      <section className="stack">
        <h2>Where to open the app</h2>
        <div className="body-text">
          <p>
            While developing, use the Workspace UI here:{' '}
            <a href="http://127.0.0.1:5190">http://127.0.0.1:5190</a>
          </p>
          <p>
            Port <code>4190</code> is the local API that runs audits — not a docs site. Start both with{' '}
            <code>npm run ui:dev</code> from the <code>phantasm</code> repo.
          </p>
        </div>
      </section>

      <section className="stack">
        <h2>Menu explained</h2>
        <div className="card table-scroll unbounded">
          <table className="route-table">
            <thead>
              <tr>
                <th>Menu</th>
                <th>What it does</th>
                <th>What you enter</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Workspace</td>
                <td>Run audits with the same options as the CLI</td>
                <td>URL, optional project path, auth, baseline, routes</td>
              </tr>
              <tr>
                <td>Docs</td>
                <td>This guide</td>
                <td>Read only</td>
              </tr>
              <tr>
                <td>Creator</td>
                <td>About the open-source author</td>
                <td>Links &amp; contact</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack">
        <h2>What to do — step by step</h2>

        <Step n={1} title="Install &amp; verify">
          <pre>{`cd phantasm
npm install
npx playwright install chromium
npm run build
npm test`}</pre>
          <p>
            Demo fixtures: <code>npm run demo</code> (FAIL) · <code>npm run demo -- --clean</code> (PASS) ·{' '}
            <code>npm run demo -- --shadow</code>.
          </p>
        </Step>

        <Step n={2} title="Connect any project (not a library install)">
          <p>
            Start the other app (<code>npm run dev</code>, preview, or staging URL).
          </p>
          <p>
            From the <code>phantasm</code> repo (or a linked CLI), audit that URL — optionally pass{' '}
            <code>-C /absolute/path/to/that-app</code> for TS scan + source hints.
          </p>
          <pre>{`# other project running on :3000
phantasm audit http://127.0.0.1:3000/dashboard \\
  --profile next -C /path/to/other-app --overlay`}</pre>
          <p>
            Or open the <Link to="/">Workspace</Link>: paste the same URL + optional project path →{' '}
            <strong>Run audit</strong>.
          </p>
        </Step>

        <Step n={3} title="Quick start (CLI)">
          <pre>{`phantasm audit http://127.0.0.1:3000/ \\
  --profile next --overlay -o ./phantasm-out \\
  -C /absolute/path/to/your-app`}</pre>
          <ul className="doc-list">
            <li>
              Auth: <code>phantasm auth https://app/login -o ./phantasm-auth.json</code> → then{' '}
              <code>--storage-state ./phantasm-auth.json</code>
            </li>
            <li>
              Baseline: <code>--baseline ./phantasm-baseline.json --update-baseline</code> once, then reuse{' '}
              <code>--baseline</code>
            </li>
            <li>
              Multi-route:{' '}
              <code>{`phantasm routes http://127.0.0.1:3000 --list "/,/clients,/about" --profile shell -o ./out`}</code>
              {' '}
              (see <code>phantasm-routes.example.txt</code>)
            </li>
            <li>
              Watch: <code>phantasm watch http://127.0.0.1:3000/ --interval 8000 --profile next -C .</code>
            </li>
            <li>
              TS hazards (no browser): <code>phantasm scan-src /path/to/app</code>
            </li>
            <li>
              Environment check: <code>phantasm doctor</code> (config + Playwright Chromium readiness)
            </li>
            <li>
              Exit codes: <code>0</code> pass · <code>1</code> actionable fail · <code>2</code> tool error
            </li>
          </ul>
        </Step>

        <Step n={4} title="Quick start (UI) — same capabilities">
          <pre>{`npm run ui:install && npm run ui:dev
# → http://127.0.0.1:5190`}</pre>
          <ul className="doc-list">
            <li>Paste page/base URL + optional absolute project path.</li>
            <li>
              Profile: <code>next</code> / <code>react</code> / <code>shell</code> / <code>vue</code> /{' '}
              <code>remix</code> / <code>strict</code> · Shadow DOM · Overlay · Update baseline.
            </li>
            <li>
              Auth panel: <strong>Open login browser</strong> → log in → <strong>Save session</strong> (or paste
              Cookie).
            </li>
            <li>
              Review SSR ↔ client HTML previews, filters (incl. Shell), source hints, JSON/HTML/SARIF artifacts.
            </li>
          </ul>
        </Step>

        <Step n={5} title="Remembered issues &amp; more pages (UI)">
          <p>
            You do <strong>not</strong> need to type a <code>baseline.json</code> path in the UI. Phantasm auto-saves{' '}
            <code>phantasm-baseline.json</code> next to the running API when you use the checkboxes.
          </p>
          <p>
            Some apps always show the same skeleton↔layout mismatches. “Save current issues as remembered” stores
            them once; “Ignore remembered issues” hides them on later runs so only <em>new</em> problems fail.
          </p>
          <ol className="doc-list">
            <li>Paste the page URL in the first box → audit once with auth if needed.</li>
            <li>
              Check <strong>Save current issues as remembered</strong> → Run audit again.
            </li>
            <li>
              Later: check only <strong>Ignore remembered issues</strong> → Run audit → PASS unless something new
              appears.
            </li>
            <li>
              <strong>More pages</strong> textarea: paths only (e.g. <code>/clients</code>) →{' '}
              <strong>Audit listed pages</strong>.
            </li>
          </ol>
          <pre>{`# CLI still uses an explicit path (same file the UI creates):
phantasm audit 'https://crm…/cr/clients' \\
  --storage-state ./phantasm-auth.json \\
  --profile shell \\
  --baseline ./phantasm-baseline.json \\
  --update-baseline

phantasm routes 'https://crm-console-web-test.up.railway.app' \\
  --list "/,/clients,/cr/whatsapp-ads?period=today" \\
  --profile shell --baseline ./phantasm-baseline.json`}</pre>
        </Step>

        <Step n={6} title="Pick a profile">
          <div className="table-scroll unbounded">
            <table className="route-table">
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>Use when</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>next</td>
                  <td>Default; soft-filters portals/icons; soft-treats loading-shell noise</td>
                </tr>
                <tr>
                  <td>shell</td>
                  <td>Intentional SSR skeleton → client layout (CRM-style)</td>
                </tr>
                <tr>
                  <td>react</td>
                  <td>SPA-oriented ignores</td>
                </tr>
                <tr>
                  <td>vue / remix</td>
                  <td>Nuxt/Vue and Remix noise selectors + hints</td>
                </tr>
                <tr>
                  <td>strict</td>
                  <td>Every mismatch fails (no soft filters)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Step>

        <Step n={7} title="Configure &amp; CI">
          <p>
            Copy <code>.phantasm.toml.example</code> → <code>.phantasm.toml</code> in the app you audit. Tune{' '}
            <code>settle_ms</code>, <code>profile</code>, <code>baseline</code>, <code>routes</code>, auth headers.
          </p>
          <p>
            GitHub Action: use the composite at <code>action/action.yml</code> (path{' '}
            <code>./phantasm/action</code> or wherever this repo is checked out). Start the app in the job, then run
            Phantasm against <code>http://127.0.0.1:…</code>.
          </p>
          <pre>{`# .github/workflows/phantasm.yml
# - start your app
# - uses: ./phantasm/action   # or path to checkout (action/action.yml)
#   with:
#     url: http://127.0.0.1:3000/
#     profile: shell
#     project-path: .
#     baseline: phantasm-baseline.json
#     routes-file: phantasm-routes.txt   # optional`}</pre>
          <p>Manual CI sketch (without the composite Action):</p>
          <pre>{`npx playwright install --with-deps chromium
# start your app, then:
phantasm audit http://127.0.0.1:3000/ --profile shell -C . -o artifacts --baseline ./phantasm-baseline.json
# upload artifacts/phantasm-report.sarif`}</pre>
        </Step>
      </section>

      <section className="stack">
        <h2>Feature set</h2>
        <ul className="stack">
          <li className="card stack">
            <h3>SSR ↔ client DOM + Shadow DOM</h3>
            <p className="body-text tight">
              Open roots and declarative <code>shadowrootmode</code> are included in the diff.
            </p>
          </li>
          <li className="card stack">
            <h3>Auth / storageState</h3>
            <p className="body-text tight">
              CLI <code>phantasm auth</code> and UI login browser share the same Playwright session model.
            </p>
          </li>
          <li className="card stack">
            <h3>Baseline allowlist</h3>
            <p className="body-text tight">
              Keep CI green while fixing real issues over time — UI checkboxes or CLI <code>--baseline</code>.
            </p>
          </li>
          <li className="card stack">
            <h3>Multi-route crawl</h3>
            <p className="body-text tight">File or textarea list of paths/URLs; same engine as single-page audit.</p>
          </li>
          <li className="card stack">
            <h3>Source hints &amp; watch</h3>
            <p className="body-text tight">
              Best-effort file:line when <code>-C</code> / project path is set. CLI watch re-audits while you develop.
            </p>
          </li>
          <li className="card stack">
            <h3>TypeScript hazard scan</h3>
            <p className="body-text tight">
              <code>phantasm scan-src</code> finds <code>Date.now</code>, <code>Math.random</code>,{' '}
              <code>typeof window</code>, <code>localStorage</code>, and locale hazards without a browser. Use{' '}
              <code>phantasm doctor</code> to verify config + Chromium.
            </p>
          </li>
          <li className="card stack">
            <h3>GitHub Action</h3>
            <p className="body-text tight">
              Composite at <code>action/action.yml</code> for any repo’s CI — same audit engine as the CLI.
            </p>
          </li>
          <li className="card stack">
            <h3>SARIF / HTML / overlay</h3>
            <p className="body-text tight">
              Review locally or upload SARIF to code scanning; overlay screenshots outline mismatches.
            </p>
          </li>
        </ul>
      </section>

      <section className="stack">
        <h2>Useful flags</h2>
        <div className="card table-scroll unbounded">
          <table className="route-table">
            <thead>
              <tr>
                <th>Flag</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>--profile</td>
                <td>next · react · strict · shell · vue · remix</td>
              </tr>
              <tr>
                <td>--no-shadow</td>
                <td>Skip shadow root walking</td>
              </tr>
              <tr>
                <td>-C, --cwd</td>
                <td>Project root for TS scan + source hints</td>
              </tr>
              <tr>
                <td>--settle</td>
                <td>Extra wait after load (ms)</td>
              </tr>
              <tr>
                <td>--overlay</td>
                <td>Screenshot with outlines</td>
              </tr>
              <tr>
                <td>--storage-state / --cookie</td>
                <td>Auth session</td>
              </tr>
              <tr>
                <td>--header Name=value</td>
                <td>Extra header (repeatable)</td>
              </tr>
              <tr>
                <td>--baseline / --update-baseline</td>
                <td>Allowlist known diffs</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack">
        <h2>Quick checklist</h2>
        <ul className="doc-checklist">
          <li>UI opens on http://127.0.0.1:5190</li>
          <li>
            <code>npm run demo</code> fails intentionally; <code>--clean</code> passes
          </li>
          <li>
            <code>phantasm doctor</code> reports Playwright Chromium ok
          </li>
          <li>Workspace audit against a running app URL returns PASS/FAIL</li>
          <li>Auth: Open login browser → Save session → re-audit protected route</li>
          <li>Remembered issues hide known diffs on later runs</li>
          <li>Multi-route textarea audits listed paths</li>
          <li>
            <code>phantasm scan-src</code> runs against a project path
          </li>
        </ul>
      </section>

      <section className="card stack">
        <h2>More reading</h2>
        <p className="body-text">
          Repo files: <code>docs/USAGE.md</code>, <code>docs/FEATURES.md</code>, <code>README.md</code>. Creator
          page: <Link to="/creator">About creator</Link>.
        </p>
      </section>

      <div className="btn-row">
        <Link to="/" className="btn primary">
          Run an audit
        </Link>
        <Link to="/creator" className="btn">
          About creator
        </Link>
      </div>
    </article>
  );
}
