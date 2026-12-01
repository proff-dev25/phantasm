# Phantasm

**Shadow-DOM & hydration auditor** for **React / Next.js / Vue / Remix** (and similar SSR stacks) —
Playwright SSR↔client DOM diff, baselines, multi-route crawl, auth, TypeScript hazard scan, SARIF/HTML
reports, local Workspace UI, and a GitHub Action. Point it at **any project’s URL** (CLI and UI stay in
parity). Not limited to the MERN stack despite the original working title.

## Install

```bash
cd phantasm
npm install
npx playwright install chromium
npm run build
npm test
```

## Demo

```bash
npm run demo                 # FAIL — intentional drift
npm run demo -- --clean      # PASS
npm run demo -- --shadow     # Shadow DOM fixture
```

## Audit your app (or any other project)

```bash
# start the other app, then:
phantasm audit http://127.0.0.1:3000/ --profile next --overlay -o ./out -C /path/to/app
phantasm auth https://app/login -o ./phantasm-auth.json
phantasm routes http://127.0.0.1:3000 --list "/,/clients" --profile shell
phantasm watch http://127.0.0.1:3000/ --interval 8000
phantasm scan-src /path/to/app
```

| Profile | Behavior |
| --- | --- |
| `next` (default) | Soft-filters portals + loading-shell noise |
| `shell` | Soft-filters intentional SSR skeletons |
| `react` / `vue` / `remix` | Stack-oriented ignores |
| `strict` | Every mismatch fails CI |

## UI

```bash
npm run ui:install && npm run ui:dev
# http://127.0.0.1:5190
```

Workspace · Docs · Creator — auth, baseline, multi-route, HTML preview match the CLI.

## Docs

- [docs/USAGE.md](docs/USAGE.md) — step-by-step (connect other projects, auth, baseline, routes, CI)
- [docs/FEATURES.md](docs/FEATURES.md) — capability table
- [action/action.yml](action/action.yml) — GitHub Action

## License

MIT · Creator: [Anik Paul](https://anik-async.vercel.app/)
