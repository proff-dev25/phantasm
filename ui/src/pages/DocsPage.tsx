import { Link } from 'react-router-dom';

export function DocsPage() {
  return (
    <article className="page-doc">
      <header className="page-hero">
        <p className="eyebrow">Documentation</p>
        <h1>What Phantasm is — and exactly what to do</h1>
        <p className="lede">
          Phantasm is an open-source <strong>Shadow-DOM &amp; hydration auditor</strong> for{' '}
          <strong>React / Next.js / Vue / Remix</strong> apps. It uses <strong>Playwright</strong> to compare
          SSR HTML with the live DOM after client JS — including open shadow roots — then classifies mismatches,
          scans TypeScript hazards, supports auth + baselines + multi-route CI, with <strong>CLI ↔ UI parity</strong>.
        </p>
      </header>

      <section className="stack">
        <h2>Why this project exists</h2>
        <div className="body-text">
          <p>
            React (and similar SSR frameworks) warn when server markup does not match the first client render.
            Those bugs are easy to ship and hard to catch in review. Phantasm turns that into a repeatable{' '}
            <strong>CLI, Workspace UI, and GitHub Action</strong> you point at any running project URL.
          </p>
        </div>
      </section>

      <section className="stack">
        <h2>Connect any project (not a library install)</h2>
        <ol className="doc-list">
          <li>Start the other app (<code>npm run dev</code>, preview, or staging URL).</li>
          <li>
            From the <code>phantasm</code> repo (or a linked <code>phantasm</code> CLI), audit that URL — optionally
            pass <code>-C /absolute/path/to/that-app</code> for TS scan + source hints.
          </li>
          <li>
            In the <strong>Workspace UI</strong>: paste the same URL, optional project path, auth/baseline/routes —
            same options as CLI.
          </li>
          <li>
            CI: add the composite Action under <code>action/</code>, start the app in the job, then run Phantasm
            against <code>http://127.0.0.1:…</code>.
          </li>
        </ol>
        <pre>{`# other project running on :3000
phantasm audit http://127.0.0.1:3000/dashboard \\
  --profile next -C /path/to/other-app --overlay

# or Workspace UI → paste URL + project path → Run audit`}</pre>
      </section>

      <section className="stack">
        <h2>Install &amp; verify</h2>
        <pre>{`cd phantasm
npm install
npx playwright install chromium
npm run build
npm test`}</pre>
      </section>

      <section className="stack">
        <h2>Quick start (CLI)</h2>
        <ol className="doc-list">
          <li>
            Demo: <code>npm run demo</code> (FAIL) · <code>npm run demo -- --clean</code> (PASS) ·{' '}
            <code>npm run demo -- --shadow</code>
          </li>
          <li>
            Single page:
            <pre>{`phantasm audit http://127.0.0.1:3000/ \\
  --profile next --overlay -o ./phantasm-out \\
  -C /absolute/path/to/your-app`}</pre>
          </li>
          <li>
            Auth: <code>phantasm auth https://app/login -o ./phantasm-auth.json</code> → then{' '}
            <code>--storage-state ./phantasm-auth.json</code>
          </li>
          <li>
            Baseline: <code>--baseline ./phantasm-baseline.json --update-baseline</code> once, then reuse{' '}
            <code>--baseline</code> so known diffs do not fail CI.
          </li>
          <li>
            Multi-route:
            <pre>{`phantasm routes http://127.0.0.1:3000 \\
  --list "/,/clients,/about" --profile shell -o ./out`}</pre>
          </li>
          <li>
            Watch: <code>phantasm watch http://127.0.0.1:3000/ --interval 8000</code>
          </li>
          <li>
            Exit codes: <code>0</code> pass · <code>1</code> actionable fail · <code>2</code> tool error.
          </li>
        </ol>
      </section>

      <section className="stack">
        <h2>Quick start (UI) — same capabilities</h2>
        <ol className="doc-list">
          <li>
            <code>npm run ui:install && npm run ui:dev</code> →{' '}
            <a href="http://127.0.0.1:5190">http://127.0.0.1:5190</a>
          </li>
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
            Optional extras: checkboxes for remembered issues + textarea of paths →{' '}
            <strong>Audit listed pages</strong>.
          </li>
          <li>
            Review SSR ↔ client HTML previews, filters (incl. Shell), source hints, JSON/HTML/SARIF artifacts.
          </li>
        </ol>
      </section>

      <section className="stack">
        <h2>Optional extras (UI) — known issues &amp; more pages</h2>
        <div className="body-text">
          <p>
            You do <strong>not</strong> need to type a <code>baseline.json</code> path in the UI anymore. Phantasm
            auto-saves <code>phantasm-baseline.json</code> next to the running API when you use the checkboxes.
          </p>
          <p>
            <strong>Why remember issues?</strong> Some apps (your CRM) always show the same skeleton↔layout
            mismatches. “Save current issues as remembered” stores them once; “Ignore remembered issues” hides
            them on later runs so only <em>new</em> problems fail.
          </p>
        </div>
        <ol className="doc-list">
          <li>
            Paste the page URL in the <strong>first box</strong> (beside Run audit) → audit once with auth if
            needed.
          </li>
          <li>
            Check <strong>Save current issues as remembered</strong> → Run audit again → list is stored
            automatically.
          </li>
          <li>
            Later: check only <strong>Ignore remembered issues</strong> → Run audit → PASS unless something new
            appears.
          </li>
          <li>
            <strong>More pages</strong> (optional textarea): put paths only, e.g.{' '}
            <code>/clients</code> — still using the same first-box URL as the site. Click{' '}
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
      </section>

      <section className="stack">
        <h2>Profiles (works across stacks)</h2>
        <ul className="doc-list">
          <li>
            <strong>next</strong> — default; soft-filters portals/icons; soft-treats loading-shell noise.
          </li>
          <li>
            <strong>shell</strong> — for apps that intentionally SSR a skeleton then hydrate the layout (CRM-style).
          </li>
          <li>
            <strong>react</strong> — SPA-oriented ignores.
          </li>
          <li>
            <strong>vue</strong> / <strong>remix</strong> — Nuxt/Vue and Remix noise selectors + hints.
          </li>
          <li>
            <strong>strict</strong> — every mismatch fails (no soft filters).
          </li>
        </ul>
      </section>

      <section className="stack">
        <h2>Feature set</h2>
        <ul className="doc-list">
          <li>
            <strong>SSR ↔ client DOM + Shadow DOM</strong> — open roots + declarative{' '}
            <code>shadowrootmode</code>.
          </li>
          <li>
            <strong>Auth / storageState</strong> — CLI <code>phantasm auth</code> and UI login browser.
          </li>
          <li>
            <strong>Baseline allowlist</strong> — keep CI green while fixing real issues over time.
          </li>
          <li>
            <strong>Multi-route crawl</strong> — file or textarea list of paths/URLs.
          </li>
          <li>
            <strong>Source hints</strong> — best-effort file:line from id/class search when <code>-C</code> /
            project path is set.
          </li>
          <li>
            <strong>Watch mode</strong> — CLI re-audit loop while you develop.
          </li>
          <li>
            <strong>GitHub Action</strong> — <code>action/action.yml</code> composite for any repo’s CI.
          </li>
          <li>
            <strong>SARIF / HTML / overlay</strong> — review + code scanning uploads.
          </li>
        </ul>
      </section>

      <section className="stack">
        <h2>Configure</h2>
        <p className="body-text">
          Copy <code>.phantasm.toml.example</code> → <code>.phantasm.toml</code> in the app you audit. Tune{' '}
          <code>settle_ms</code>, <code>profile</code>, <code>baseline</code>, <code>routes</code>, auth headers.
        </p>
      </section>

      <section className="stack">
        <h2>CI sketch</h2>
        <pre>{`# .github/workflows/phantasm.yml
# - start your app
# - uses: ./phantasm/action   # or path to checkout
#   with:
#     url: http://127.0.0.1:3000/
#     profile: shell
#     project-path: .
#     baseline: phantasm-baseline.json
#     routes-file: phantasm-routes.txt`}</pre>
      </section>

      <section className="stack">
        <h2>More</h2>
        <ul className="doc-list">
          <li>
            Repo files: <code>docs/USAGE.md</code>, <code>docs/FEATURES.md</code>, <code>README.md</code>
          </li>
          <li>
            Creator: <Link to="/creator">About creator</Link>
          </li>
          <li>
            Workspace: <Link to="/">Run an audit</Link>
          </li>
        </ul>
      </section>
    </article>
  );
}
