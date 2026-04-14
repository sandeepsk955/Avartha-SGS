// services/searchValidation.js

/**
 * Validate a search input to block obvious XSS / script-y payloads.
 * This is ONLY for search fields, not general text/description fields.
 */
export function validateSearch(raw) {
  const value = (raw ?? '').trim();

  // Empty is always allowed (means "no search")
  if (!value) {
    return { ok: true, value: '' };
  }

  // Limit length so someone can't paste a megabyte of junk
  if (value.length > 200) {
    return {
      ok: false,
      error: 'Search text is too long (max 200 characters).',
    };
  }

  // Block angle brackets entirely (prevents HTML/script tags)
  if (/[<>]/.test(value)) {
    return {
      ok: false,
      error: 'Search cannot contain < or > characters.',
    };
  }

  // Block some common XSS-style patterns
  const suspicious = /(javascript:|data:text\/html|on\w+\s*=|document\.cookie|<\s*\/?\s*script)/i;
  if (suspicious.test(value)) {
    return {
      ok: false,
      error: 'Search contains potentially unsafe text.',
    };
  }

  // If you want, you can normalize multiple spaces to one:
  const cleaned = value.replace(/\s+/g, ' ');

  return { ok: true, value: cleaned };
}
