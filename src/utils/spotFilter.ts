import type { ClimbingSpotRow, SpotFilterState } from '../types';

export function filterClimbingSpots(
  spots: ClimbingSpotRow[],
  filter: SpotFilterState,
): ClimbingSpotRow[] {
  const normalizedQuery = filter.searchQuery.trim().toLowerCase();
  const normalizedDifficulty = filter.difficultyKeyword.trim().toLowerCase();

  return spots.filter((spot) => {
    if (filter.region !== '전체' && spot.region !== filter.region) {
      return false;
    }

    if (filter.terrainType !== 'all' && spot.terrain_type !== filter.terrainType) {
      return false;
    }

    if (normalizedDifficulty) {
      const matchesDifficulty =
        spot.grade_min.toLowerCase().includes(normalizedDifficulty) ||
        spot.grade_max.toLowerCase().includes(normalizedDifficulty) ||
        spot.difficulty_tags.some((tag) =>
          tag.toLowerCase().includes(normalizedDifficulty),
        );
      if (!matchesDifficulty) {
        return false;
      }
    }

    if (normalizedQuery) {
      const searchable = [
        spot.name,
        spot.region,
        spot.address,
        spot.description,
        ...spot.difficulty_tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}
