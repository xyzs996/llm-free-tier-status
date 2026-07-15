import { validateProbeInvariants } from './probe-contract.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHttpsUrl(value) {
  if (!isNonEmptyString(value)) return false;

  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isRealDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function isCanonicalTimestamp(value) {
  if (typeof value !== 'string') return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString() === value;
}

function validateProbe(probe, path, errors) {
  if (!probe || typeof probe !== 'object' || Array.isArray(probe)) {
    errors.push(`${path} must be an object`);
    return;
  }

  for (const field of [
    'endpoint_reachable',
    'credential_valid',
    'sample_quota_exhausted',
    'model_available',
  ]) {
    if (probe[field] !== null && typeof probe[field] !== 'boolean') {
      errors.push(`${path}.${field} must be boolean or null`);
    }
  }

  if (
    probe.http_status !== null
    && (!Number.isInteger(probe.http_status) || probe.http_status < 100 || probe.http_status > 599)
  ) {
    errors.push(`${path}.http_status must be an HTTP status or null`);
  }

  if (
    probe.latency_ms !== null
    && (!Number.isFinite(probe.latency_ms) || probe.latency_ms < 0)
  ) {
    errors.push(`${path}.latency_ms must be a non-negative number or null`);
  }

  if (probe.checked_at !== null && !isCanonicalTimestamp(probe.checked_at)) {
    errors.push(`${path}.checked_at must be an ISO timestamp or null`);
  }
  if (!isNonEmptyString(probe.classification)) {
    errors.push(`${path}.classification must be a non-empty string`);
  }
  if (!isNonEmptyString(probe.explanation)) {
    errors.push(`${path}.explanation must be a non-empty string`);
  }

  for (const invariant of validateProbeInvariants(probe)) {
    errors.push(`${path}.${invariant.field} must ${invariant.expectation} for ${probe.classification}`);
  }
}

export function validateProviders(providers) {
  const errors = [];
  if (!Array.isArray(providers) || providers.length === 0) {
    return ['providers must be a non-empty array'];
  }

  const ids = new Set();

  providers.forEach((provider, index) => {
    const path = `providers[${index}]`;
    if (!provider || typeof provider !== 'object' || Array.isArray(provider)) {
      errors.push(`${path} must be an object`);
      return;
    }

    for (const field of ['id', 'name', 'category', 'base_url']) {
      if (!isNonEmptyString(provider[field])) {
        errors.push(`${path}.${field} must be a non-empty string`);
      }
    }

    if (ids.has(provider.id)) errors.push(`${path}.id has duplicate id ${provider.id}`);
    ids.add(provider.id);

    if (provider.signup_url !== null && !isHttpsUrl(provider.signup_url)) {
      errors.push(`${path}.signup_url must be an HTTPS URL or null`);
    }
    if (!isHttpsUrl(provider.base_url)) {
      errors.push(`${path}.base_url must be an HTTPS URL`);
    }
    if (typeof provider.openai_compatible !== 'boolean') {
      errors.push(`${path}.openai_compatible must be boolean`);
    }
    if (typeof provider.credit_card_required !== 'boolean') {
      errors.push(`${path}.credit_card_required must be boolean`);
    }

    if (
      !Array.isArray(provider.models)
      || provider.models.length === 0
      || provider.models.some((model) => !isNonEmptyString(model))
    ) {
      errors.push(`${path}.models must contain non-empty strings`);
    }

    if (!provider.limits || typeof provider.limits !== 'object') {
      errors.push(`${path}.limits must be an object`);
    } else {
      for (const field of ['status', 'summary']) {
        if (!isNonEmptyString(provider.limits[field])) {
          errors.push(`${path}.limits.${field} must be a non-empty string`);
        }
      }
      for (const field of ['requests_per_minute', 'requests_per_day']) {
        const value = provider.limits[field];
        if (value !== null && (!Number.isFinite(value) || value < 0)) {
          errors.push(`${path}.limits.${field} must be a non-negative number or null`);
        }
      }
    }

    if (!provider.availability || typeof provider.availability !== 'object') {
      errors.push(`${path}.availability must be an object`);
    } else {
      if (!isNonEmptyString(provider.availability.status)) {
        errors.push(`${path}.availability.status must be a non-empty string`);
      }
      if (typeof provider.availability.accepting_new_users !== 'boolean') {
        errors.push(`${path}.availability.accepting_new_users must be boolean`);
      }
      if (
        provider.availability.retires_at !== null
        && !DATE_PATTERN.test(provider.availability.retires_at)
      ) {
        errors.push(`${path}.availability.retires_at must be YYYY-MM-DD or null`);
      }
      if (!isNonEmptyString(provider.availability.note)) {
        errors.push(`${path}.availability.note must be a non-empty string`);
      }
    }

    if (
      !Array.isArray(provider.official_sources)
      || provider.official_sources.length === 0
    ) {
      errors.push(`${path}.official_sources must be a non-empty array`);
    } else {
      provider.official_sources.forEach((source, sourceIndex) => {
        const sourcePath = `${path}.official_sources[${sourceIndex}]`;
        if (!isNonEmptyString(source?.title)) {
          errors.push(`${sourcePath}.title must be a non-empty string`);
        }
        if (!isHttpsUrl(source?.url)) {
          errors.push(`${sourcePath}.url must be an HTTPS URL`);
        }
      });
    }

    if (!isRealDate(provider.source_checked_at)) {
      errors.push(`${path}.source_checked_at must be a real YYYY-MM-DD date`);
    }
    validateProbe(provider.probe, `${path}.probe`, errors);
  });

  return errors;
}
