import { describe, expect, it } from 'vitest';
import { FALLBACK_CLIMBING_SPOTS } from '../src/data/fallbackSpots';
import { filterClimbingSpots } from '../src/utils/spotFilter';
import {
  findTagAutocompleteCandidates,
  matchSpotsByHashtags,
  parseMessageSegments,
} from '../src/utils/tagParser';

describe('Client Utilities', () => {
  it('parses #spot hashtags safely into segments without HTML', () => {
    const segments = parseMessageSegments('주말에 #북한산인수봉 갈 사람!');
    expect(segments).toEqual([
      { type: 'text', value: '주말에 ' },
      { type: 'tag', value: '#북한산인수봉', spotName: '북한산인수봉' },
      { type: 'text', value: ' 갈 사람!' },
    ]);
  });

  it('finds hashtag autocomplete candidates and matches spots', () => {
    const candidates = findTagAutocompleteCandidates(
      '오늘 #북한',
      FALLBACK_CLIMBING_SPOTS,
    );
    expect(candidates.map((s) => s.name)).toContain('북한산인수봉');

    const matched = matchSpotsByHashtags(
      '#북한산인수봉 과 #더클라임연남',
      FALLBACK_CLIMBING_SPOTS,
    );
    expect(matched.map((s) => s.name)).toEqual([
      '북한산인수봉',
      '더클라임연남',
    ]);
  });

  it('filters climbing spots by region, terrainType, and difficulty', () => {
    const indoorSeoul = filterClimbingSpots(FALLBACK_CLIMBING_SPOTS, {
      searchQuery: '',
      region: '서울/경기',
      terrainType: 'indoor_bouldering',
      difficultyKeyword: 'V5',
    });

    expect(indoorSeoul).toHaveLength(1);
    expect(indoorSeoul[0].name).toBe('더클라임연남');
  });
});
