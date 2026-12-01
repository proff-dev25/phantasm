# Phantasm — Features

| Feature | Benefit |
| --- | --- |
| **SSR ↔ client DOM audit** | Playwright compares HTTP HTML to the live post-hydration DOM |
| **Shadow DOM walk** | Open shadow roots + declarative `shadowrootmode="open"` |
| **Profiles** | `next` · `react` · `shell` · `vue` · `remix` · `strict` |
| **Loading-shell soft filter** | Intentional SSR skeletons (CRM pulse → layout) do not fail `shell`/`next`/`vue`/`remix` |
| **Severity + category** | hydration / shadow / shell / client-portal / client-icon / noise |
| **Baseline allowlist** | CLI `--baseline` + `--update-baseline`; UI checkboxes auto-use `phantasm-baseline.json` |
| **Multi-route crawl** | `phantasm routes` + Workspace routes textarea |
| **Auth / storageState** | CLI `phantasm auth` + UI Open login browser / Cookie |
| **Redirect warning** | Detects auth walls when final URL ≠ requested deep link |
| **TypeScript hazard scan** | `Date.now`, `Math.random`, `typeof window`, `localStorage`, locale |
| **Source hints** | Best-effort file:line from id/class search (`-C` / project path) |
| **SSR ↔ client HTML preview** | Side-by-side snippets in HTML report + Workspace |
| **Watch mode** | `phantasm watch` re-audits on an interval |
| **GitHub Action** | `action/action.yml` composite for any project CI |
| **Framework detection** | Next / React / Vue-Nuxt / Remix / loading-shell / declarative shadow |
| **JSON + HTML + SARIF** | Human review + GitHub code scanning |
| **Overlay screenshot** | Outline mismatched paths in the live page |
| **Built-in fixtures** | Mismatch, clean, and Shadow DOM demos |
| **Local UI** | Workspace parity with CLI · Docs · Creator |
| **Actionable PASS/FAIL** | Soft-filters portals/icons/shell under non-strict profiles |

## Connect other projects

Phantasm is **not** installed into every app. Point CLI or UI at that app’s **URL** (+ optional absolute
source path). Same tool works for local monorepos, staging Railway URLs, and CI preview servers.

## MVP vs later

- **Now:** DOM + shadow audit, profiles (incl. shell/vue/remix), baseline, multi-route, auth UI/CLI,
  source hints, watch, GitHub Action, SARIF, HTML preview.
- **Later:** Full source-map / React fiber mapping, interactive baseline editor, deeper Vue SFC parsing.
