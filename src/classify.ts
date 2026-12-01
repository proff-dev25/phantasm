import type { DomMismatch, MismatchCategory, MismatchSeverity } from './types.js';
import { isShellFriendlyProfile, type ProfileName } from './profiles.js';

const PORTAL_RE =
  /notification|toast|sonner|dialog|modal|popover|portal|radix-|aria-live|hot-toast|next-route-announcer/i;
const ICON_RE = /\bsvg\b|lucide-|heroicon|icon-|feather/i;
const SHELL_SSR_RE =
  /animate-pulse|skeleton|min-h-screen[^"]*justify-center|loading|spinner|placeholder/i;
const SHELL_CLIENT_RE =
  /\baside\b|\bmain\b|#main-content|sidebar|dashboard|flex-col.*flex-row|lg:flex-row/i;

export function looksLikeLoadingShell(m: DomMismatch): boolean {
  const server = m.server || '';
  const client = m.client || '';
  const path = m.path || '';
  if (SHELL_SSR_RE.test(server) && (SHELL_CLIENT_RE.test(client) || SHELL_CLIENT_RE.test(path))) {
    return true;
  }
  // Extra layout chrome after a tiny SSR tree often pairs with skeleton SSR
  if (
    (m.kind === 'extra-in-client' || m.kind === 'attr') &&
    SHELL_CLIENT_RE.test(`${path} ${client}`) &&
    (SHELL_SSR_RE.test(server) || !server)
  ) {
    return /aside|main#main-content|sidebar/i.test(`${path} ${client}`);
  }
  return false;
}

export function classifyMismatch(m: DomMismatch, profile: ProfileName = 'next'): DomMismatch {
  const blob = `${m.path} ${m.message} ${m.server || ''} ${m.client || ''}`;
  let category: MismatchCategory = 'hydration';
  let severity: MismatchSeverity = 'high';
  let suggestion =
    'Ensure the server and the first client render produce the same markup (avoid Date/random/window in render).';

  if (m.kind === 'shadow' || /#shadow-root/.test(m.path)) {
    category = 'shadow';
    severity = 'high';
    suggestion =
      'Open shadow roots attach on the client. Prefer declarative Shadow DOM (`<template shadowrootmode="open">`) for SSR parity, or mark the host as client-only intentionally.';
  } else if (looksLikeLoadingShell(m)) {
    category = 'shell';
    severity = isShellFriendlyProfile(profile) ? 'low' : 'medium';
    suggestion =
      'SSR looks like a loading skeleton while the client mounts full layout (aside/main). Prefer SSR the real shell, or use profile `shell` / a baseline allowlist for intentional skeletons.';
  } else if (PORTAL_RE.test(blob)) {
    category = 'client-portal';
    severity = 'low';
    suggestion =
      'Toast/dialog portals often mount only on the client. Mount them after hydration or exclude with ignore_selectors / next profile.';
  } else if (ICON_RE.test(blob) || (m.kind === 'extra-in-client' && /<svg\b/i.test(m.client || ''))) {
    category = 'client-icon';
    severity = 'low';
    suggestion =
      'Icon components that render only on the client cause SVG drift. SSR the icon or use a static placeholder with identical markup.';
  } else if (m.kind === 'attr') {
    severity = 'medium';
    suggestion = `Keep attribute "${m.attr}" identical on server and client, or omit it from both.`;
  } else if (m.kind === 'text') {
    severity = 'high';
    suggestion =
      'Text differed after hydration — common causes: locale/time formatting, auth-gated copy, or `typeof window` branches.';
  } else if (m.kind === 'tag') {
    severity = 'high';
    suggestion = 'Element tag changed between SSR and client — usually a conditional component swap.';
  } else if (m.kind === 'extra-in-client' || m.kind === 'missing-in-client') {
    severity = 'high';
  }

  return { ...m, category, severity, suggestion };
}

export function classifyAll(
  mismatches: DomMismatch[],
  profile: ProfileName = 'next',
): DomMismatch[] {
  return mismatches.map((m) => classifyMismatch(m, profile));
}

export function summarizeBySeverity(mismatches: DomMismatch[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of mismatches) {
    const k = m.severity || 'high';
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

export function summarizeByCategory(mismatches: DomMismatch[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of mismatches) {
    const k = m.category || 'hydration';
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

/**
 * Fail CI only when high/medium hydration or shadow issues remain.
 * Portals, icons, and loading-shell noise are soft under non-strict profiles.
 */
export function isActionableFailure(
  mismatches: DomMismatch[],
  profile: ProfileName = 'next',
): boolean {
  if (profile === 'strict') return mismatches.length > 0;
  return mismatches.some((m) => {
    if (m.category === 'client-portal' || m.category === 'client-icon' || m.category === 'noise') {
      return false;
    }
    if (m.category === 'shell' && isShellFriendlyProfile(profile)) {
      return false;
    }
    return (
      (m.severity === 'high' || m.severity === 'medium') &&
      (m.category === 'hydration' || m.category === 'shadow')
    );
  });
}
