import { describe, expect, it } from 'vitest';
import { classifyMismatch, isActionableFailure } from '../src/classify.js';

describe('loading-shell classification', () => {
  it('marks skeleton → layout drift as shell and soft-fails under shell profile', () => {
    const m = classifyMismatch(
      {
        kind: 'attr',
        path: 'body > div:nth(0)',
        message: 'Attribute "class" differs',
        attr: 'class',
        server: 'animate-pulse bg-purple h-12 rounded-full',
        client: 'flex flex-col lg:flex-row min-h-screen',
      },
      'shell',
    );
    expect(m.category).toBe('shell');
    expect(m.severity).toBe('low');
    expect(isActionableFailure([m], 'shell')).toBe(false);
    expect(isActionableFailure([m], 'strict')).toBe(true);
  });

  it('soft-filters shell noise under vue/remix via isShellFriendlyProfile', () => {
    const m = classifyMismatch(
      {
        kind: 'attr',
        path: 'body > div:nth(0)',
        message: 'Attribute "class" differs',
        attr: 'class',
        server: 'animate-pulse skeleton h-12',
        client: 'flex aside sidebar lg:flex-row',
      },
      'vue',
    );
    expect(m.category).toBe('shell');
    expect(m.severity).toBe('low');
    expect(isActionableFailure([m], 'vue')).toBe(false);
    expect(isActionableFailure([m], 'remix')).toBe(false);
  });
});
