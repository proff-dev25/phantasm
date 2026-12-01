export type ProfileName = 'next' | 'react' | 'strict' | 'shell' | 'vue' | 'remix';

export const PROFILE_NAMES: ProfileName[] = [
  'next',
  'react',
  'strict',
  'shell',
  'vue',
  'remix',
];

export function parseProfile(raw?: string): ProfileName {
  if (raw && (PROFILE_NAMES as string[]).includes(raw)) return raw as ProfileName;
  return 'next';
}

const BASE_IGNORE = ['script', 'style', 'noscript', 'link', 'meta'];

const NEXT_IGNORE = [
  ...BASE_IGNORE,
  'next-route-announcer',
  '[data-nextjs-toast]',
  '[data-nextjs-dialog]',
  '[data-next-mark]',
  '#__next-build-watcher',
  '#__next-prerender-indicator',
];

const VUE_IGNORE = [
  ...BASE_IGNORE,
  '[data-v-inspector]',
  '#nuxt-devtools-container',
  '#__nuxt-devtools',
];

const REMIX_IGNORE = [
  ...BASE_IGNORE,
  '[data-remix-run]',
  'scroll-restoration',
];

/** Extra selectors commonly noisy for SPA portals (toasts, etc.). */
const PORTAL_NOISE = [
  '[aria-label="Notifications alt+T"]',
  '[data-sonner-toaster]',
  '[data-radix-portal]',
  '#headlessui-portal-root',
  '[data-reka-portal]',
];

export function selectorsForProfile(profile: ProfileName, softPortals = true): string[] {
  let base: string[];
  if (profile === 'next' || profile === 'shell') base = [...NEXT_IGNORE];
  else if (profile === 'react') base = [...BASE_IGNORE];
  else if (profile === 'vue') base = [...VUE_IGNORE];
  else if (profile === 'remix') base = [...REMIX_IGNORE];
  else base = ['script', 'style', 'noscript']; // strict
  if (softPortals && profile !== 'strict') base.push(...PORTAL_NOISE);
  return base;
}

export function ignoreAttrsForProfile(profile: ProfileName): string[] {
  const common = [
    'style',
    'data-reactroot',
    'data-reactid',
    'data-react-helmet',
    'cz-shortcut-listen',
    'data-cursor-ref',
    'data-v-',
  ];
  if (profile === 'next' || profile === 'shell') {
    return [...common, 'data-nimg', 'decoding', 'fetchpriority'];
  }
  if (profile === 'vue') {
    return [...common, 'data-v-inspector'];
  }
  return common;
}

/** Soft-filter intentional SSR loading skeletons (CRM-style pulse → layout). */
export function isShellFriendlyProfile(profile: ProfileName): boolean {
  return profile === 'shell' || profile === 'next' || profile === 'vue' || profile === 'remix';
}
