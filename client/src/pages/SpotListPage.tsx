import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { EmptyState } from '../components/common/EmptyState';
import { SpotFilterBar } from '../components/map/SpotFilterBar';
import { SpotSummaryCard } from '../components/map/SpotSummaryCard';
import { useSpots } from '../hooks/useSpots';
import type { SpotFilterState } from '../types';
import { filterClimbingSpots } from '../utils/spotFilter';

export function SpotListPage() {
  const { spots, isLoading } = useSpots();
  const [filter, setFilter] = useState<SpotFilterState>({
    searchQuery: '',
    region: '전체',
    terrainType: 'all',
    difficultyKeyword: '',
  });

  const filtered = useMemo(
    () => filterClimbingSpots(spots, filter),
    [spots, filter],
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">전체 등반지 목록</h1>
          <p className="mt-1 text-sm text-slate-500">
            승인된 국내 암벽등반지와 실내 클라이밍 짐을 확인하세요.
          </p>
        </div>
      </div>

      <SpotFilterBar filter={filter} onChange={setFilter} />

      {isLoading ? (
        <p className="py-12 text-center text-sm text-slate-500">
          등반지 목록을 불러오는 중입니다...
        </p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-8 w-8" />}
          title="검색 결과가 없습니다"
          description="다른 지역 또는 난이도 키워드로 검색해 보세요."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((spot) => (
            <SpotSummaryCard
              key={spot.id}
              spot={spot}
              showDetailLink
              showMapLink
            />
          ))}
        </div>
      )}
    </div>
  );
}
