import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { creator } from '../lib/creator';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-link">
            <span className="brand-name">
              Phantasm
            </span>
            <span className="brand-mark">hydration auditor</span>
          </Link>
          <nav className="nav">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Workspace
            </NavLink>
            <NavLink to="/docs" className={({ isActive }) => (isActive ? 'nav-link docs active' : 'nav-link docs')}>
              Docs
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="main">{children}</main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-copy">
            <p>
              Shadow-DOM &amp; hydration auditor for React / Next.js / Vue / Remix — Playwright SSR↔client
              DOM diff, TypeScript hazard scan, severity classification, overlay + SARIF reports.
            </p>
            <p>
              Created by{' '}
              <Link to="/creator" className="accent-link">
                {creator.name}
              </Link>{' '}
              — {creator.title}
            </p>
            <div className="site-footer-links">
              <Link to="/creator">About creator</Link>
              <Link to="/docs">Docs</Link>
              <a href={creator.links.portfolio} target="_blank" rel="noreferrer">
                Portfolio
              </a>
              <a
                href={creator.githubAccounts[0]?.href ?? '/creator'}
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
              <a href={creator.links.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              <a href={creator.links.blog} target="_blank" rel="noreferrer">
                Blog
              </a>
              <a href={creator.resumePath} target="_blank" rel="noreferrer">
                Resume
              </a>
            </div>
          </div>
          <p className="site-footer-meta">v0.1.0 · MIT · Phantasm</p>
        </div>
      </footer>
    </div>
  );
}
