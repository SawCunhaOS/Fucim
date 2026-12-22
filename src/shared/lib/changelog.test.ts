import { expect, it } from 'vitest';
import { VERSIONS } from './changelog';

it('a versão publicada tem as novidades escritas, e é a primeira da lista', () => {
  expect(VERSIONS[0].version).toBe(__APP_VERSION__);
  for (const v of VERSIONS) { expect(v.items.length).toBeGreaterThan(0); expect(v.date).toMatch(/^\d\d\/\d\d\/\d{4}$/); }
});
