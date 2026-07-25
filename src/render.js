import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PROBE_CLASSIFICATIONS,
  PROBE_CLASSIFICATION_LABELS,
} from './probe-contract.js';

const rootDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hostedCta = 'https://aiapiv2.pekpik.com/register?utm_source=github&utm_medium=repo&utm_campaign=llm-free-tier-status';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeMarkdown(value) {
  return String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function titleForCategory(category) {
  return {
    'provider-free-tier': 'Provider free tier',
    'free-model-aggregator': 'Free model aggregator',
    'retiring-free-tier': 'Retiring free tier',
  }[category] ?? category;
}

function renderSources(sources) {
  return sources
    .map(({ title, url }) => `<a href="${escapeHtml(url)}" rel="noreferrer">${escapeHtml(title)}</a>`)
    .join('<span aria-hidden="true"> · </span>');
}

function renderProviderRow(provider) {
  const retirement = provider.availability.retires_at
    ? `\n              <span class="retirement">Retires ${escapeHtml(provider.availability.retires_at)}</span>`
    : '';
  const signup = provider.signup_url
    ? `<a class="row-action" href="${escapeHtml(provider.signup_url)}" rel="noreferrer">Get API access</a>`
    : '<span class="closed-label">New access closed</span>';
  const quota = [
    provider.limits.requests_per_minute === null
      ? null
      : `${provider.limits.requests_per_minute} RPM`,
    provider.limits.requests_per_day === null
      ? null
      : `${provider.limits.requests_per_day} requests/day`,
  ].filter(Boolean).join(' · ');

  return `          <tr data-provider-id="${escapeHtml(provider.id)}">
            <td data-label="Provider">
              <strong>${escapeHtml(provider.name)}</strong>
              <span class="provider-meta">${escapeHtml(provider.base_url)}</span>${retirement}
            </td>
            <td data-label="Free access">${escapeHtml(titleForCategory(provider.category))}</td>
            <td data-label="Credit card">${provider.credit_card_required ? 'Required' : 'Not required'}</td>
            <td data-label="OpenAI compatible">${provider.openai_compatible ? 'Yes' : 'No'}</td>
            <td data-label="Limits">
              ${quota ? `<strong class="quota">${escapeHtml(quota)}</strong>` : '<strong class="quota">Dynamic / unknown</strong>'}
              <span class="cell-detail">${escapeHtml(provider.limits.summary)}</span>
            </td>
            <td data-label="Probe">
              <span class="probe probe--${escapeHtml(provider.probe.classification)}">${escapeHtml(provider.probe.classification)}</span>
              <span class="cell-detail">${escapeHtml(provider.probe.explanation)}</span>
            </td>
            <td data-label="Sources checked">
              <time datetime="${escapeHtml(provider.source_checked_at)}">${escapeHtml(provider.source_checked_at)}</time>
              <span class="source-links">${renderSources(provider.official_sources)}</span>
            </td>
            <td data-label="Access">${signup}</td>
          </tr>`;
}

function renderReadme(providers) {
  const latestSourceCheck = providers
    .map(({ source_checked_at: checkedAt }) => checkedAt)
    .sort()
    .at(-1);
  const rows = providers.map((provider) => {
    const primarySource = provider.official_sources[0];
    const access = provider.signup_url ? `[Open](${provider.signup_url})` : 'Closed to new users';
    const limits = provider.limits.requests_per_day === null
      ? 'Dynamic / model-dependent'
      : `${provider.limits.requests_per_minute} RPM, ${provider.limits.requests_per_day} requests/day`;
    const lifecycle = provider.availability.retires_at
      ? `Retires ${provider.availability.retires_at}`
      : provider.availability.status;

    return `| [${escapeMarkdown(provider.name)}](${primarySource.url}) | ${escapeMarkdown(titleForCategory(provider.category))} | ${provider.credit_card_required ? 'Yes' : 'No'} | ${provider.openai_compatible ? 'Yes' : 'No'} | ${escapeMarkdown(limits)} | ${escapeMarkdown(lifecycle)} | ${access} |`;
  }).join('\n');

  return `# LLM Free Tier Status

> **Archived. This project moved to [free-llm-api](https://github.com/xyzs996/free-llm-api).** The catalog, the probe semantics, and the status page continue there, alongside the client setup generator. This repository is read-only; the data below is frozen at the date given in the next line and is no longer reviewed.

Source-backed free LLM API facts, explainable sample probes, and a filterable static status page.

> Sources last reviewed: ${latestSourceCheck}. A probe describes one sampled request, not provider-wide uptime.

## Run locally

\`\`\`bash
npm run render && npm run serve
\`\`\`

Open \`http://127.0.0.1:4173\`. Node.js 20+ is required; there are no runtime dependencies and no API keys are needed.

Need a managed endpoint instead of free-tier variability? [Create a PekPik API account](${hostedCta}).

The maintained dataset now lives in [free-llm-api](https://github.com/xyzs996/free-llm-api). A star changes nothing about any provider's keys, credits, or limits, and neither project gives anything in return for one.

![Filterable LLM free-tier status page](docs/assets/status-page.png)

## Provider catalog

| Provider | Free access type | Credit card | OpenAI compatible | Published limits | Lifecycle | Signup |
| --- | --- | --- | --- | --- | --- | --- |
${rows}

Limits marked dynamic or model-dependent are intentionally not replaced with guessed numbers. Follow each provider link for the current official quota.

## Probe semantics

- \`200\`: the sampled request succeeded.
- \`401/403\`: only the sample credential was rejected.
- \`429\`: only the sample was rate-limited; the cause and remaining quota are unknown.
- \`5xx\` or a network error: the sampled endpoint had a reachability problem; this is not proof of a provider-wide outage.

Run probes explicitly outside CI. Keys are read only from the provider environment variable:

\`\`\`bash
GROQ_API_KEY=YOUR_API_KEY npm run probe -- --provider groq
\`\`\`

The default and only supported output is the ignored \`data/probe-output.json\`. It contains the classification, status, latency, and timestamp, never the key, response body, or raw exception. CI validates static data and never runs authenticated probes.

## Data

- \`data/providers.json\` is the reviewed source dataset.
- \`docs/providers.json\`, \`docs/index.html\`, and this README are generated deterministically by \`npm run render\`.
- Every provider entry includes official sources and a \`source_checked_at\` date.

## Security

This repository contains no working credentials. Keep probe keys in environment variables and redact Authorization headers from reports. See [SECURITY.md](SECURITY.md).

## Related projects

- [Free LLM for Coding Agents](https://github.com/xyzs996/free-llm-for-coding-agents) generates reviewable setup artifacts for popular coding clients.
- [Free Tier LLM Router](https://github.com/xyzs996/free-tier-llm-router) combines your own provider keys behind one local endpoint with controlled failover.
`;
}

function renderPage(providers) {
  const categories = [...new Set(providers.map(({ category }) => category))];
  const categoryOptions = categories
    .map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(titleForCategory(category))}</option>`)
    .join('');
  const probeOptions = Object.values(PROBE_CLASSIFICATIONS)
    .map((classification) => `<option value="${classification}">${PROBE_CLASSIFICATION_LABELS[classification]}</option>`)
    .join('');
  const rows = providers.map(renderProviderRow).join('\n');
  const embeddedData = JSON.stringify(providers).replaceAll('<', '\\u003c');
  const sourceDate = providers
    .map(({ source_checked_at: checkedAt }) => checkedAt)
    .sort()
    .at(-1);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Source-backed free LLM API limits, compatibility, lifecycle, and explainable sample probe status.">
  <title>LLM Free Tier Status</title>
  <link rel="stylesheet" href="./styles.css">
</head>
<body>
  <header class="masthead">
    <div class="shell masthead__inner">
      <div>
        <p class="eyebrow">Verified provider facts · Reviewed ${escapeHtml(sourceDate)}</p>
        <h1>LLM Free Tier Status</h1>
        <p class="lede">Compare official free-access terms without treating one sample key as an uptime monitor.</p>
      </div>
      <div class="masthead__stats" aria-label="Catalog summary">
        <div><strong>${providers.length}</strong><span>providers tracked</span></div>
        <div><strong>${providers.filter(({ openai_compatible: compatible }) => compatible).length}</strong><span>OpenAI compatible</span></div>
        <div><strong>${providers.filter(({ availability }) => availability.status === 'retiring').length}</strong><span>retiring service</span></div>
      </div>
    </div>
  </header>

  <main>
    <section class="filter-band" aria-labelledby="filter-heading">
      <div class="shell">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Catalog</p>
            <h2 id="filter-heading">Find a usable free tier</h2>
          </div>
          <p><strong id="provider-count">${providers.length}</strong> matches</p>
        </div>
        <form class="filters" id="provider-filters">
          <label class="search-control">
            <span>Search</span>
            <input id="search-filter" name="query" type="search" placeholder="Provider, model, or limit" autocomplete="off">
          </label>
          <label>
            <span>Free access type</span>
            <select id="category-filter" name="category"><option value="all">All types</option>${categoryOptions}</select>
          </label>
          <label>
            <span>Credit card</span>
            <select id="card-filter" name="creditCard"><option value="all">Any</option><option value="not-required">Not required</option><option value="required">Required</option></select>
          </label>
          <label>
            <span>OpenAI compatible</span>
            <select id="compatibility-filter" name="openaiCompatible"><option value="all">Any</option><option value="yes">Yes</option><option value="no">No</option></select>
          </label>
          <label>
            <span>Sample probe</span>
            <select id="probe-filter" name="probe"><option value="all">Any state</option>${probeOptions}</select>
          </label>
        </form>
      </div>
    </section>

    <section class="table-band" aria-label="Free LLM API providers">
      <div class="shell shell--wide">
        <div class="table-wrap">
          <table id="provider-table">
            <thead><tr><th>Provider</th><th>Free access</th><th>Card</th><th>OpenAI</th><th>Limits</th><th>Sample probe</th><th>Sources checked</th><th>Access</th></tr></thead>
            <tbody>
${rows}
            </tbody>
          </table>
          <p id="empty-state" class="empty-state" hidden>No providers match these filters.</p>
        </div>
      </div>
    </section>

    <section class="method-band">
      <div class="shell method-grid">
        <div>
          <p class="eyebrow">Interpretation</p>
          <h2>Sample facts, not status theater</h2>
        </div>
        <p><strong>401/403</strong> means the sample credential failed. <strong>429</strong> means that sample was limited. Only network and 5xx responses indicate a sampled endpoint reachability problem, never a provider-wide outage.</p>
        <a class="hosted-cta" href="${escapeHtml(hostedCta)}">Need stable hosted access?</a>
      </div>
    </section>
  </main>

  <footer><div class="shell"><span>Data is reviewed against official sources.</span><a href="https://github.com/xyzs996/llm-free-tier-status/blob/main/README.md#data">Methodology and data contract</a></div></footer>
  <script id="provider-data" type="application/json">${embeddedData}</script>
  <script type="module" src="./app.js"></script>
</body>
</html>
`;
}

export function renderArtifacts(providers) {
  return {
    'README.md': renderReadme(providers),
    'docs/providers.json': `${JSON.stringify(providers, null, 2)}\n`,
    'docs/index.html': renderPage(providers),
  };
}

export async function writeArtifacts(providers, destination = rootDirectory) {
  const artifacts = renderArtifacts(providers);

  for (const [relativePath, content] of Object.entries(artifacts)) {
    const outputPath = resolve(destination, relativePath);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, content, 'utf8');
  }
}

async function main() {
  const providers = JSON.parse(
    await readFile(resolve(rootDirectory, 'data/providers.json'), 'utf8'),
  );
  await writeArtifacts(providers);
  process.stdout.write(`Rendered ${Object.keys(renderArtifacts(providers)).length} artifacts.\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
