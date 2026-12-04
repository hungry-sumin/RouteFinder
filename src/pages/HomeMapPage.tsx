import { useEffect, useMemo, useState } from 'react';
import { Compass, Info, MapPin } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { KakaoMapView } from '../components/map/KakaoMapView';
import { SpotFilterBar } from '../components/map/SpotFilterBar';
import { SpotSummaryCard } from '../components/map/SpotSummaryCard';
import { useClimbingSpots } from '../hooks/useClimbingSpots';
import { TERRAIN_LABELS, type ClimbingSpotRow, type SpotFilterState } from '../types';
import { filterClimbingSpots } from '../utils/spotFilter';

export function HomeMapPage() {
  const [searchParams] = useSearchParams();
  const { spots, loading, error, isFallback } = useClimbingSpots();

  const [filter, setFilter] = useState<SpotFilterState>({
    searchQuery: '',
    region: '전체',
    terrainType: 'all',
    difficultyKeyword: '',
  });
  const [selectedSpot, setSelectedSpot] = useState<ClimbingSpotRow | null>(null);

  const filteredSpots = useMemo(
    () => filterClimbingSpots(spots, filter),
    [spots, filter],
  );

  useEffect(() => {
    const spotParam = searchParams.get('spot');
    if (spotParam && spots.length > 0) {
      const target = spots.find((s) => s.name === spotParam);
      if (target) {
        setSelectedSpot(target);
        return;
      }
    }
    if (!selectedSpot && filteredSpots.length > 0) {
      setSelectedSpot(filteredSpots[0]);
    }
  }, [searchParams, spots, filteredSpots, selectedSpot]);

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-r from-teal-800 to-teal-700 p-6 text-white shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-200">
            Step 1 · 등반 정보 조사
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            전국 암벽등반지 탐색 지도
          </h1>
          <p className="mt-1 text-sm text-teal-100">
            지역·지형·난이도별로 원하는 암장과 실내 클라이밍 짐을 한눈에 찾아보세요.
          </p>
        </div>
        <div className="rounded-xl bg-white/15 px-4 py-2.5 text-right backdrop-blur-sm">
          <p className="text-xs text-teal-100">검색된 등반지</p>
          <p className="text-xl font-bold">{filteredSpots.length}곳</p>
        </div>
      </section>

      {isFallback && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            현재 로컬 샘플 데이터를 표시 중입니다. <code>.env</code>에 Supabase
            환경변수를 연결하고 <code>supabase/seed.sql</code>을 실행하면 DB
            데이터와 연동됩니다.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <SpotFilterBar filter={filter} onChange={setFilter} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <KakaoMapView
            spots={filteredSpots}
            selectedSpot={selectedSpot}
            onSelectSpot={setSelectedSpot}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          {selectedSpot && <SpotSummaryCard spot={selectedSpot} />}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <Compass className="h-4 w-4 text-teal-700" />
              <span>등반지 목록</span>
            </h2>

            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                등반지 정보를 불러오는 중입니다...
              </p>
            ) : filteredSpots.length === 0 ? (
              <EmptyState
                icon={<MapPin className="h-8 w-8" />}
                title="조건에 맞는 등반지가 없습니다"
                description="지역이나 지형, 난이도 필터 조건을 완화해 다시 검색해 보세요."
              />
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {filteredSpots.map((spot) => {
                  const active = selectedSpot?.id === spot.id;
                  return (
                    <li key={spot.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedSpot(spot)}
                        className={`w-full rounded-xl border p-3 text-left transition-colors ${
                          active
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {spot.name}
                          </span>
                          <span className="text-xs font-medium text-teal-700">
                            {spot.grade_min}~{spot.grade_max}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {spot.region} · {TERRAIN_LABELS[spot.terrain_type]}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
