import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const providers = JSON.parse(
  await readFile(new URL('../data/providers.json', import.meta.url), 'utf8'),
);

async function loadFilter() {
  try {
    return await import('../docs/filter.js');
  } catch {
    return null;
  }
}

test('filters providers by free-tier type, card requirement, compatibility, and probe state', async () => {
  const filter = await loadFilter();
  assert.ok(filter, 'docs/filter.js should export filterProviders');

  const activeDirect = filter.filterProviders(providers, {
    category: 'provider-free-tier',
    creditCard: 'not-required',
    openaiCompatible: 'yes',
    probe: 'not-checked',
    query: '',
  });

  assert.deepEqual(activeDirect.map(({ id }) => id), ['gemini', 'groq']);
});

test('search matches provider names, model labels, and limit summaries', async () => {
  const filter = await loadFilter();
  assert.ok(filter, 'docs/filter.js should export filterProviders');

  assert.deepEqual(
    filter.filterProviders(providers, { query: 'gpt-oss' }).map(({ id }) => id),
    ['groq'],
  );
  assert.deepEqual(
    filter.filterProviders(providers, { query: 'retires' }).map(({ id }) => id),
    ['github-models'],
  );
});

test('all filter values leave the catalog unchanged', async () => {
  const filter = await loadFilter();
  assert.ok(filter, 'docs/filter.js should export filterProviders');

  assert.deepEqual(filter.filterProviders(providers, {}), providers);
});
