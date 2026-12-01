#!/usr/bin/env node
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { Command } from 'commander';
import { auditMany, auditUrl, printMultiReport, printReport } from './audit.js';
import { captureAuthStorage } from './auth.js';
import { loadSettings } from './config.js';
import { startFixtureServer } from './fixture-server.js';
import { scanHydrationHazards } from './hazards.js';
import { parseProfile } from './profiles.js';
import { loadRoutesFile, parseRoutesText, resolveRouteUrls } from './routes.js';
import { startUiServer } from './serve.js';
import { watchAudit } from './watch.js';
import type { AuditOptions } from './types.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json') as { version: string };

function parseHeaders(header: string[] | undefined): Record<string, string> | undefined {
  const headers: Record<string, string> = {};
  for (const raw of header ?? []) {
    const i = raw.indexOf('=');
    if (i <= 0) throw new Error(`Invalid --header "${raw}" (use Name=value)`);
    headers[raw.slice(0, i).trim()] = raw.slice(i + 1).trim();
  }
  return Object.keys(headers).length ? headers : undefined;
}

function commonAuditOpts(opts: {
  out?: string;
  settle?: number;
  timeout?: number;
  profile?: string;
  shadow?: boolean;
  cwd?: string;
  overlay?: boolean;
  headed?: boolean;
  storageState?: string;
  cookie?: string;
  header?: string[];
  baseline?: string;
  updateBaseline?: boolean;
}): Omit<AuditOptions, 'url'> {
  return {
    outDir: opts.out,
    settleMs: opts.settle,
    timeoutMs: opts.timeout,
    overlay: opts.overlay,
    headless: !opts.headed,
    // Omit when unset so auditUrl/loadSettings can honor .phantasm.toml
    profile: opts.profile ? parseProfile(opts.profile) : undefined,
    // Commander --no-shadow defaults shadow=true; only force false when flagged
    includeShadow: opts.shadow === false ? false : undefined,
    projectPath: opts.cwd ? resolve(opts.cwd) : undefined,
    storageState: opts.storageState,
    cookie: opts.cookie,
    headers: parseHeaders(opts.header),
    baselinePath: opts.baseline,
    updateBaseline: opts.updateBaseline,
  };
}

function addAuditOptions(cmd: Command): Command {
  return cmd
    .option('-o, --out <dir>', 'Directory for report artifacts')
    .option('--settle <ms>', 'Wait after load before capturing client DOM', (v) => Number(v))
    .option('--timeout <ms>', 'Navigation / fetch timeout', (v) => Number(v))
    .option('--profile <name>', 'next | react | strict | shell | vue | remix (default: next or .phantasm.toml)')
    .option('--no-shadow', 'Do not walk open / declarative shadow roots')
    .option('-C, --cwd <path>', 'Project root for TS/TSX hazard scan + source hints')
    .option('--overlay', 'Highlight mismatches and save overlay PNG', false)
    .option('--headed', 'Run browser headed (not headless)', false)
    .option('--storage-state <file>', 'Playwright storageState JSON for authenticated pages')
    .option('--cookie <value>', 'Cookie request header for SSR fetch + browser')
    .option(
      '--header <name=value>',
      'Extra HTTP header (repeatable)',
      (value: string, prev: string[]) => [...prev, value],
      [] as string[],
    )
    .option('--baseline <file>', 'Baseline JSON to allowlist known mismatches')
    .option('--update-baseline', 'Write/refresh baseline from this run', false);
}

const program = new Command();
program
  .name('phantasm')
  .description(
    'Shadow-DOM / hydration auditor — SSR HTML vs post-hydration client DOM (React/Next/Vue/Remix + Playwright)',
  )
  .version(version);

addAuditOptions(
  program
    .command('audit')
    .description('Audit a URL for hydration / SSR↔client DOM mismatches')
    .argument('<url>', 'Absolute URL (e.g. http://127.0.0.1:3000)'),
).action(async (url: string, opts: Parameters<typeof commonAuditOpts>[0]) => {
  try {
    if (!/^https?:\/\//i.test(url)) {
      throw new Error('URL must be absolute (http:// or https://). Start your app, then pass its URL.');
    }
    const report = await auditUrl({ url, ...commonAuditOpts(opts) });
    printReport(report);
    process.exitCode = report.ok ? 0 : 1;
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 2;
  }
});

addAuditOptions(
  program
    .command('routes')
    .description('Audit many routes (file or comma/newline list) against one origin')
    .argument('[baseUrl]', 'Base origin, e.g. http://127.0.0.1:3000 (optional if routes are absolute)')
    .option('-f, --file <path>', 'Routes file (one path or URL per line)')
    .option('--list <text>', 'Inline routes, comma or newline separated'),
).action(
  async (
    baseUrl: string | undefined,
    opts: Parameters<typeof commonAuditOpts>[0] & { file?: string; list?: string },
  ) => {
    try {
      let routes: string[] = [];
      if (opts.file) routes = loadRoutesFile(opts.file);
      if (opts.list) routes = [...routes, ...parseRoutesText(opts.list.replace(/,/g, '\n'))];
      if (!routes.length) {
        throw new Error('Provide --file routes.txt and/or --list "/,/about,/clients"');
      }
      const urls = resolveRouteUrls(baseUrl, routes);
      console.error(`Auditing ${urls.length} route(s)…`);
      const multi = await auditMany(urls, commonAuditOpts(opts));
      printMultiReport(multi);
      for (const r of multi.reports) printReport(r);
      process.exitCode = multi.ok ? 0 : 1;
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 2;
    }
  },
);

addAuditOptions(
  program
    .command('watch')
    .description('Re-audit a URL on an interval (dev loop)')
    .argument('<url>', 'Absolute URL')
    .option('--interval <ms>', 'Milliseconds between audits', (v) => Number(v), 8000),
).action(
  async (
    url: string,
    opts: Parameters<typeof commonAuditOpts>[0] & { interval?: number },
  ) => {
    try {
      if (!/^https?:\/\//i.test(url)) {
        throw new Error('URL must be absolute (http:// or https://).');
      }
      await watchAudit({ url, ...commonAuditOpts(opts), intervalMs: opts.interval });
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 2;
    }
  },
);

program
  .command('scan-src')
  .description('Scan a TypeScript/JavaScript project for hydration hazards (no browser)')
  .argument('[path]', 'Project root', '.')
  .action((pathArg: string) => {
    const root = resolve(pathArg);
    const hits = scanHydrationHazards(root);
    console.log(`Phantasm scan-src — ${hits.length} hazard(s) under ${root}`);
    for (const h of hits.slice(0, 50)) {
      console.log(`  ${h.file}:${h.line} [${h.rule}] ${h.hint}`);
      console.log(`      ${h.snippet}`);
    }
    if (hits.length > 50) console.log(`  …and ${hits.length - 50} more`);
    process.exitCode = hits.some((h) => h.severity === 'high') ? 1 : 0;
  });

program
  .command('demo')
  .description('Serve the built-in fixture and audit it')
  .option('--clean', 'Audit the clean (no-mismatch) page instead', false)
  .option('--shadow', 'Audit the Shadow DOM fixture page', false)
  .option('--overlay', 'Capture overlay screenshot', false)
  .option('-o, --out <dir>', 'Report output directory', '.')
  .action(async (opts: { clean?: boolean; shadow?: boolean; overlay?: boolean; out?: string }) => {
    const fixture = await startFixtureServer();
    try {
      const path = opts.shadow ? '/shadow' : opts.clean ? '/clean' : '/';
      const url = `${fixture.url}${path}`;
      console.error(`Fixture ${url}`);
      const report = await auditUrl({
        url,
        outDir: resolve(opts.out || '.'),
        overlay: opts.overlay,
        settleMs: 500,
        profile: 'react',
        includeShadow: true,
      });
      printReport(report);
      process.exitCode = report.ok ? 0 : 1;
      if (!opts.clean && !report.ok) {
        console.error('(Expected: demo fixture intentionally mismatches.)');
      }
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 2;
    } finally {
      await fixture.close();
    }
  });

program
  .command('auth')
  .description(
    'Open a headed browser, log in yourself, save Playwright storageState for protected audits',
  )
  .argument('<url>', 'Login page or any app URL (e.g. https://crm…/login)')
  .option('-o, --out <file>', 'Where to write storageState JSON', './phantasm-auth.json')
  .action(async (url: string, opts: { out: string }) => {
    try {
      await captureAuthStorage({ url, outPath: opts.out });
    } catch (err) {
      console.error(err instanceof Error ? err.message : String(err));
      process.exitCode = 2;
    }
  });

program
  .command('doctor')
  .description('Show config and Playwright readiness')
  .action(async () => {
    const settings = loadSettings();
    console.log(`Phantasm ${version}`);
    console.log(`settle_ms              ${settings.settleMs}`);
    console.log(`timeout_ms             ${settings.timeoutMs}`);
    console.log(`profile                ${settings.profile}`);
    console.log(`include_shadow         ${settings.includeShadow}`);
    console.log(`out_dir                ${settings.outDir}`);
    console.log(`baseline               ${settings.baselinePath || '(none)'}`);
    try {
      const { chromium } = await import('playwright');
      const browser = await chromium.launch({ headless: true });
      await browser.close();
      console.log('playwright chromium    ok');
    } catch (err) {
      console.log('playwright chromium    FAIL');
      console.log(err instanceof Error ? err.message : String(err));
      console.log('Run: npx playwright install chromium');
      process.exitCode = 1;
    }
  });

program
  .command('fixture')
  .description('Serve fixtures/mismatch-site (Ctrl+C to stop)')
  .option('-p, --port <n>', 'Port', (v) => Number(v), 4177)
  .action(async (opts: { port: number }) => {
    const fixture = await startFixtureServer({ port: opts.port });
    console.log(`Mismatch:  ${fixture.url}/`);
    console.log(`Clean:     ${fixture.url}/clean`);
    console.log(`Shadow:    ${fixture.url}/shadow`);
    console.log('Ctrl+C to stop');
    const stop = async () => {
      await fixture.close();
      process.exit(0);
    };
    process.on('SIGINT', () => void stop());
    process.on('SIGTERM', () => void stop());
  });

program
  .command('ui')
  .description('Serve local Workspace / Docs / Creator UI')
  .option('--port <n>', 'API port', (v) => Number(v), 4190)
  .option('--no-open', 'Do not open a browser')
  .action(async (opts: { port: number; open?: boolean }) => {
    await startUiServer({ port: opts.port, openBrowser: opts.open !== false });
  });

program.parseAsync(process.argv);
