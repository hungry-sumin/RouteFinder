import { TERRAIN_LABELS, type ClimbingSpot, type SpotFilterState } from '../types';
import { getSpotTerrains } from './spotTerrain';

export interface ExtendedSpotFilterState extends SpotFilterState {
  featureTag?: string;
}

const REGION_KEYWORDS: Record<string, string[]> = {
  '서울, 경기권': ['서울/경기', '서울', '경기', '인천'],
  강원권: ['강원'],
  충청권: ['충청', '대전', '세종', '충북', '충남'],
  경상권: ['경상', '부산', '대구', '울산', '경북', '경남'],
  전라권: ['전라', '광주', '전북', '전남'],
  제주: ['제주'],
};

function matchesRegionFilter(spot: ClimbingSpot, selectedRegion: string): boolean {
  if (!selectedRegion || selectedRegion === '전체') return true;
  if (spot.region === selectedRegion) return true;

  const keywords = REGION_KEYWORDS[selectedRegion];
  if (!keywords) {
    return (
      spot.region.includes(selectedRegion) ||
      spot.address.includes(selectedRegion)
    );
  }
  return keywords.some(
    (kw) => spot.region.includes(kw) || spot.address.includes(kw),
  );
}

export function filterClimbingSpots(
  spots: ClimbingSpot[],
  filter: ExtendedSpotFilterState,
): ClimbingSpot[] {
  const normalizedQuery = filter.searchQuery.trim().toLowerCase();
  const normalizedDifficulty = filter.difficultyKeyword.trim().toLowerCase();
  const normalizedFeature = (filter.featureTag ?? '').trim().toLowerCase();

  return spots.filter((spot) => {
    if (!matchesRegionFilter(spot, filter.region)) {
      return false;
    }
    if (filter.terrainType !== 'all' && spot.terrainType !== filter.terrainType) {
      return false;
    }
    if (normalizedFeature && normalizedFeature !== '전체') {
      const resolvedTerrains = getSpotTerrains(spot);
      const featureHaystack = [
        ...resolvedTerrains,
        TERRAIN_LABELS[spot.terrainType],
        spot.description,
        ...spot.difficultyTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!featureHaystack.includes(normalizedFeature)) {
        return false;
      }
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
        ...getSpotTerrains(spot),
        TERRAIN_LABELS[spot.terrainType],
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
