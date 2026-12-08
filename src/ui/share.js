/**
 * Pure helpers for building and parsing shareable RunDiff comparison URLs.
 * Only public GitHub Actions run URLs are included; no tokens, snapshots, or results.
 * @module ui/share
 */

const MAX_PARAM_LENGTH = 512;
const RUN_PATH_RE = /^\/([^/]+)\/([^/]+)\/actions\/runs\/(\d+)(?:\/attempts\/(\d+))?\/?$/;

/**
 * Validate that a string is a public github.com Actions run URL.
 * @param {unknown} raw
 * @returns {string | null}
 */
export function normalizePublicRunUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_PARAM_LENGTH) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return null;
  if (parsed.username || parsed.password || parsed.port) return null;
  if (!RUN_PATH_RE.test(parsed.pathname)) return null;
  return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}`;
}

/**
 * Build a shareable URL preserving the current origin and pathname (e.g. `/` or `/rundiff/`).
 * Returns null if either run URL is not a valid public GitHub Actions run URL.
 * @param {string} baseHref
 * @param {string} baselineUrl
 * @param {string} candidateUrl
 * @returns {string | null}
 */
export function buildShareUrl(baseHref, baselineUrl, candidateUrl) {
  const baseline = normalizePublicRunUrl(baselineUrl);
  const candidate = normalizePublicRunUrl(candidateUrl);
  if (!baseline || !candidate) return null;

  let url;
  try {
    url = new URL(baseHref);
  } catch {
    return null;
  }
  url.search = '';
  url.hash = '';
  url.searchParams.set('baseline', baseline);
  url.searchParams.set('candidate', candidate);
  return url.toString();
}

/**
 * Parse `baseline` and `candidate` query parameters safely.
 * Invalid, missing, or overly long values are returned as null without throwing.
 * @param {string} search
 * @returns {{ baselineUrl: string | null, candidateUrl: string | null, hadInvalid: boolean }}
 */
export function parseShareParams(search) {
  if (typeof search !== 'string' || !search) {
    return { baselineUrl: null, candidateUrl: null, hadInvalid: false };
  }
  let params;
  try {
    params = new URLSearchParams(search);
  } catch {
    return { baselineUrl: null, candidateUrl: null, hadInvalid: true };
  }

  const rawBaseline = params.get('baseline');
  const rawCandidate = params.get('candidate');

  const baselineUrl = rawBaseline !== null ? normalizePublicRunUrl(rawBaseline) : null;
  const candidateUrl = rawCandidate !== null ? normalizePublicRunUrl(rawCandidate) : null;

  const hadInvalid =
    (rawBaseline !== null && baselineUrl === null) ||
    (rawCandidate !== null && candidateUrl === null);

  return { baselineUrl, candidateUrl, hadInvalid };
}
