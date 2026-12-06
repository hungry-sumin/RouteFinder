export const ROCK_TERRAIN_OPTIONS = [
  '슬랩',
  '페이스',
  '크랙',
  '오버행',
  '루프',
  '침니',
] as const;

export type RockTerrain = (typeof ROCK_TERRAIN_OPTIONS)[number];

const ROCK_TERRAIN_SET = new Set<string>(ROCK_TERRAIN_OPTIONS);

function extractValidTokens(raw: string | string[] | null | undefined): RockTerrain[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  const found: RockTerrain[] = [];
  const seen = new Set<RockTerrain>();

  for (const item of items) {
    if (typeof item !== 'string') continue;
    const parts = item
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    for (const part of parts) {
      if (ROCK_TERRAIN_SET.has(part)) {
        const terrain = part as RockTerrain;
        if (!seen.has(terrain)) {
          seen.add(terrain);
          found.push(terrain);
        }
        continue;
      }

      for (const keyword of ROCK_TERRAIN_OPTIONS) {
        if (part.includes(keyword) && !seen.has(keyword)) {
          seen.add(keyword);
          found.push(keyword);
        }
      }
    }
  }

  return found;
}

/**
 * 쉼표(,)로 구분된 지형 문자열 또는 배열을 파싱해 유효한 지형 목록으로 반환합니다.
 * 값이 비어 있거나 지형 키워드(슬랩/페이스/크랙/오버행/루프/침니)에 해당하지 않으면 기본값 ['크랙']을 반환합니다.
 */
export function parseTerrains(
  terrainInput?: string | string[] | null,
  fallbackContext?: {
    difficultyTags?: string[] | null;
    description?: string | null;
  },
): RockTerrain[] {
  const primary = extractValidTokens(terrainInput);
  if (primary.length > 0) {
    return primary;
  }

  if (fallbackContext) {
    const fromTags = extractValidTokens(fallbackContext.difficultyTags);
    if (fromTags.length > 0) {
      return fromTags;
    }

    const fromDesc = extractValidTokens(fallbackContext.description);
    if (fromDesc.length > 0) {
      return fromDesc;
    }
  }

  return ['크랙'];
}

export function getSpotTerrains(spot: {
  terrain?: string | null;
  difficultyTags?: string[] | null;
  description?: string | null;
}): RockTerrain[] {
  return parseTerrains(spot.terrain, {
    difficultyTags: spot.difficultyTags,
    description: spot.description,
  });
}

export function formatTerrainsString(terrains: string[]): string {
  const valid = parseTerrains(terrains);
  return valid.join(', ');
}

export function mergeTerrainsIntoDifficultyTags(
  existingTags: string[] | undefined,
  selectedTerrains: string[],
): string[] {
  const validTerrains = parseTerrains(selectedTerrains);
  const nonTerrainTags = (existingTags ?? []).filter((tag) => {
    const trimmed = tag.trim();
    if (!trimmed) return false;
    const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
    return !parts.every((p) => ROCK_TERRAIN_SET.has(p));
  });

  return Array.from(new Set([...nonTerrainTags, ...validTerrains]));
}
