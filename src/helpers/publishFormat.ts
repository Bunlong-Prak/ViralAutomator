export const PUBLISH_FIELD_LIMITS = {
  hookText: 45,
  youtubeTitle: 100,
  tiktokCaption: 2200,
  instagramCaption: 2200,
} as const;

export type CounterTone = 'ok' | 'near' | 'over';

/**
 * Classifies field length relative to a platform or layout character limit.
 */
export function getCounterTone(length: number, limit: number): CounterTone {
  if (length > limit) return 'over';
  if (length >= Math.floor(limit * 0.85)) return 'near';
  return 'ok';
}

/**
 * Splits a user-entered hashtag string (comma or whitespace separated) into
 * clean, deduplicated tag names without leading `#` characters.
 */
export function parseHashtagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const token of raw.split(/[\s,]+/)) {
    const cleaned = token.replace(/^#+/, '').trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

/**
 * Formats stored tag names into a readable `#tag1 #tag2` string for editing.
 */
export function formatHashtagsInput(tags: string[]): string {
  return parseHashtagsInput(tags.join(' '))
    .map(tag => `#${tag}`)
    .join(' ');
}
