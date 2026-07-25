# LLM Free Tier Status

> **Archived. This project moved to [free-llm-api](https://github.com/xyzs996/free-llm-api).** The catalog, the probe semantics, and the status page continue there, alongside the client setup generator. This repository is read-only; the data below is frozen at the date given in the next line and is no longer reviewed.

Source-backed free LLM API facts, explainable sample probes, and a filterable static status page.

> Sources last reviewed: 2026-07-15. A probe describes one sampled request, not provider-wide uptime.

## Run locally

```bash
npm run render && npm run serve
```

Open `http://127.0.0.1:4173`. Node.js 20+ is required; there are no runtime dependencies and no API keys are needed.

Need a managed endpoint instead of free-tier variability? [Create a PekPik API account](https://aiapiv2.pekpik.com/register?utm_source=github&utm_medium=repo&utm_campaign=llm-free-tier-status).

The maintained dataset now lives in [free-llm-api](https://github.com/xyzs996/free-llm-api). A star changes nothing about any provider's keys, credits, or limits, and neither project gives anything in return for one.

![Filterable LLM free-tier status page](docs/assets/status-page.png)

## Provider catalog

| Provider | Free access type | Credit card | OpenAI compatible | Published limits | Lifecycle | Signup |
| --- | --- | --- | --- | --- | --- | --- |
| [Google Gemini API](https://ai.google.dev/gemini-api/docs/billing) | Provider free tier | No | Yes | Dynamic / model-dependent | active | [Open](https://aistudio.google.com/apikey) |
| [GitHub Models](https://github.blog/changelog/2026-07-01-github-models-is-being-fully-retired-on-july-30-2026/) | Retiring free tier | No | Yes | Dynamic / model-dependent | Retires 2026-07-30 | Closed to new users |
| [GroqCloud](https://console.groq.com/docs/rate-limits) | Provider free tier | No | Yes | Dynamic / model-dependent | active | [Open](https://console.groq.com/keys) |
| [OpenRouter](https://openrouter.ai/docs/api/reference/limits) | Free model aggregator | No | Yes | 20 RPM, 50 requests/day | active | [Open](https://openrouter.ai/settings/keys) |

Limits marked dynamic or model-dependent are intentionally not replaced with guessed numbers. Follow each provider link for the current official quota.

## Probe semantics

- `200`: the sampled request succeeded.
- `401/403`: only the sample credential was rejected.
- `429`: only the sample was rate-limited; the cause and remaining quota are unknown.
- `5xx` or a network error: the sampled endpoint had a reachability problem; this is not proof of a provider-wide outage.

Run probes explicitly outside CI. Keys are read only from the provider environment variable:

```bash
GROQ_API_KEY=YOUR_API_KEY npm run probe -- --provider groq
```

The default and only supported output is the ignored `data/probe-output.json`. It contains the classification, status, latency, and timestamp, never the key, response body, or raw exception. CI validates static data and never runs authenticated probes.

## Data

- `data/providers.json` is the reviewed source dataset.
- `docs/providers.json`, `docs/index.html`, and this README are generated deterministically by `npm run render`.
- Every provider entry includes official sources and a `source_checked_at` date.

## Security

This repository contains no working credentials. Keep probe keys in environment variables and redact Authorization headers from reports. See [SECURITY.md](SECURITY.md).

## Related projects

- [Free LLM for Coding Agents](https://github.com/xyzs996/free-llm-for-coding-agents) generates reviewable setup artifacts for popular coding clients.
- [Free Tier LLM Router](https://github.com/xyzs996/free-tier-llm-router) combines your own provider keys behind one local endpoint with controlled failover.
