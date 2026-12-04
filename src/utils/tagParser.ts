import type { ClimbingSpotRow, TextSegment } from '../types';

const HASHTAG_REGEX = /#([가-힣a-zA-Z0-9_-]+)/g;

/**
 * Splits chat message text into plain text and #tag segments for safe React rendering.
 * Never uses dangerouslySetInnerHTML to prevent XSS.
 */
export function parseMessageSegments(content: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;

  for (const match of content.matchAll(HASHTAG_REGEX)) {
    const fullMatch = match[0];
    const tagWord = match[1];
    const matchIndex = match.index ?? 0;

    if (matchIndex > lastIndex) {
      segments.push({
        type: 'text',
        value: content.slice(lastIndex, matchIndex),
      });
    }

    segments.push({
      type: 'tag',
      value: fullMatch,
      spotName: tagWord,
    });

    lastIndex = matchIndex + fullMatch.length;
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      value: content.slice(lastIndex),
    });
  }

  return segments;
}

export function extractHashtags(content: string): string[] {
  const matches = content.matchAll(HASHTAG_REGEX);
  return Array.from(new Set(Array.from(matches, (m) => m[1])));
}

export function matchSpotsByHashtags(
  content: string,
  spots: ClimbingSpotRow[],
): ClimbingSpotRow[] {
  const tags = extractHashtags(content);
  if (tags.length === 0) return [];

  const normalizedTags = new Set(tags.map((t) => t.toLowerCase()));
  return spots.filter((spot) =>
    normalizedTags.has(spot.name.replace(/\s+/g, '').toLowerCase()),
  );
}

export function findTagAutocompleteCandidates(
  inputText: string,
  spots: ClimbingSpotRow[],
): ClimbingSpotRow[] {
  const match = inputText.match(/(?:^|\s)#([가-힣a-zA-Z0-9_-]*)$/);
  if (!match) return [];

  const keyword = match[1].trim().toLowerCase();
  return spots
    .filter((spot) => spot.name.toLowerCase().includes(keyword))
    .slice(0, 6);
}
