# Phantasm — Usage

## Why

Hydration mismatches cause React warnings, UI flashes, and hard-to-reproduce bugs. Phantasm audits a
live URL with Playwright: **SSR HTML vs client DOM** (including **Shadow DOM**), classifies issues,
scans **TypeScript/TSX**, supports **auth**, **baselines**, and **multi-route** runs — CLI and UI in parity.

## Install

```bash
cd phantasm
npm install
npx playwright install chromium
npm run build
npm test
```

## Demo fixtures

```bash
npm run demo                 # intentional FAIL
npm run demo -- --clean      # PASS
npm run demo -- --shadow     # Shadow DOM drift
```

## Connect another project

1. Start that app (`npm run dev` / preview / staging).
2. Audit its URL from Phantasm (no need to copy Phantasm into the other repo):

```bash
phantasm audit http://127.0.0.1:3000/dashboard \
  --profile next \
  -C /absolute/path/to/that-app \
  --overlay -o ./phantasm-out
```

3. Workspace UI: same URL + project path → **Run audit**.

## Profiles

| Profile | Use when |
| --- | --- |
| `next` | Next.js apps (default); soft portals + soft loading-shell |
| `shell` | Intentional SSR skeleton → client layout (many CRMs) |
| `react` | Client React SPAs with some SSR |
| `vue` | Vue / Nuxt |
| `remix` | Remix |
| `strict` | Fail on every mismatch |

## Auth

```bash
phantasm auth 'https://app.example/login' -o ./phantasm-auth.json
# log in in the window → press Enter

phantasm audit 'https://app.example/cr/clients' \
  --storage-state ./phantasm-auth.json --profile shell --overlay
```

UI: **Open login browser** → log in → **Save session** (or paste Cookie).

## Known issues (baseline) — UI needs no file path

**Why:** some apps always FAIL on the same skeleton diffs. Remember them once; later runs only fail on *new* issues.

**UI:** checkboxes only — Phantasm auto-writes `phantasm-baseline.json` (no path to type).

1. Audit the page once.
2. Check **Save current issues as remembered** → Run audit.
3. Later check **Ignore remembered issues** → Run audit.

**CLI** (path is only required on the command line):

```bash
phantasm audit 'https://crm…/cr/clients' \
  --baseline ./phantasm-baseline.json --update-baseline --profile shell

phantasm audit 'https://crm…/cr/clients' \
  --baseline ./phantasm-baseline.json --profile shell
```

## More pages (multi-route)

**UI:** first box = site URL. Optional textarea = paths only (`/clients`). Click **Audit listed pages**.

**CLI:**

```bash
phantasm routes 'https://crm-console-web-test.up.railway.app' \
  --list "/,/clients,/cr/whatsapp-ads?period=today" \
  --profile shell --baseline ./phantasm-baseline.json
```

See `phantasm-routes.example.txt`.

## Watch

```bash
phantasm watch http://127.0.0.1:3000/ --interval 8000 --profile next -C .
```

## Flags (audit / routes / watch)

| Flag | Meaning |
| --- | --- |
| `--profile` | `next` \| `react` \| `strict` \| `shell` \| `vue` \| `remix` |
| `--no-shadow` | Skip shadow root walking |
| `-C, --cwd` | Project root for TS scan + source hints |
| `--settle <ms>` | Extra wait after load |
| `--overlay` | Screenshot with outlines |
| `--storage-state` | Playwright auth JSON |
| `--cookie` | Cookie header |
| `--header Name=value` | Extra header (repeatable) |
| `--baseline` | Allowlist JSON |
| `--update-baseline` | Refresh baseline from this run |

Exit codes: `0` pass · `1` actionable fail · `2` tool error.

## UI

```bash
npm run ui:install
npm run ui:dev
# http://127.0.0.1:5190  (API :4190)
```

Workspace mirrors CLI: auth, baseline, multi-route, profiles, HTML preview, filters, artifacts.
Docs live at `/docs`.

## Configure

Copy `.phantasm.toml.example` → `.phantasm.toml`.

## GitHub Action

Use `action/action.yml` from this repo (composite). Start your app in the workflow, then:

```yaml
- uses: ./phantasm/action   # adjust path to this checkout
  with:
    url: http://127.0.0.1:3000/
    profile: shell
    project-path: .
    baseline: phantasm-baseline.json
    routes-file: phantasm-routes.txt   # optional
```

## CI sketch (manual)

```bash
npx playwright install --with-deps chromium
# start your app, then:
phantasm audit http://127.0.0.1:3000/ --profile shell -C . -o artifacts --baseline ./phantasm-baseline.json
# upload artifacts/phantasm-report.sarif
```
