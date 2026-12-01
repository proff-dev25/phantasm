import { describe, expect, it } from 'vitest';
import { parseRoutesText, resolveRouteUrls } from '../src/routes.js';

describe('routes', () => {
  it('parses comments and blanks', () => {
    expect(parseRoutesText('# hi\n\n/\n/clients\n')).toEqual(['/', '/clients']);
  });

  it('resolves relative paths against base', () => {
    expect(resolveRouteUrls('http://127.0.0.1:3000', ['/', 'clients', 'https://x.test/a'])).toEqual([
      'http://127.0.0.1:3000/',
      'http://127.0.0.1:3000/clients',
      'https://x.test/a',
    ]);
  });
});
