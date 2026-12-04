import type { ClimbingSpot, SpotFilterState } from '../types';

export function filterClimbingSpots(
  spots: ClimbingSpot[],
  filter: SpotFilterState,
): ClimbingSpot[] {
  const normalizedQuery = filter.searchQuery.trim().toLowerCase();
  const normalizedDifficulty = filter.difficultyKeyword.trim().toLowerCase();

  return spots.filter((spot) => {
    if (filter.region !== '전체' && spot.region !== filter.region) {
      return false;
    }
    if (filter.terrainType !== 'all' && spot.terrainType !== filter.terrainType) {
      return false;
    }
    if (normalizedDifficulty) {
      const matchesDifficulty =
        spot.gradeMin.toLowerCase().includes(normalizedDifficulty) ||
        spot.gradeMax.toLowerCase().includes(normalizedDifficulty) ||
        spot.difficultyTags.some((t) =>
          t.toLowerCase().includes(normalizedDifficulty),
        );
      if (!matchesDifficulty) return false;
    }
    if (normalizedQuery) {
      const searchable = [
        spot.name,
        spot.region,
        spot.address,
        spot.description,
        ...spot.difficultyTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }
    return true;
  });
}
