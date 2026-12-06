import { useMemo, useState } from 'react';
import {
  Cloud,
  CloudSun,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Mountain,
  Search,
  Sun,
  Wind,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { KakaoMapView } from '../components/map/KakaoMapView';
import { useSpots } from '../hooks/useSpots';
import type { ClimbingSpot } from '../types';
import { filterClimbingSpots } from '../utils/spotFilter';
import { getSpotTerrains } from '../utils/spotTerrain';

const REGION_PILLS = [
  '전체',
  '서울, 경기권',
  '강원권',
  '충청권',
  '경상권',
  '전라권',
  '제주',
] as const;

const FEATURE_PILLS = [
  '전체',
  '슬랩',
  '페이스',
  '크랙',
  '오버행',
  '루프',
  '침니',
] as const;

interface RegionalWeather {
  label: string;
  temp: string;
  status: string;
  wind: string;
  kind: 'sun' | 'cloud-sun' | 'cloud' | 'wind';
}

const REGIONAL_WEATHER: Record<string, RegionalWeather> = {
  전체: {
    label: '서울·경기',
    temp: '8°C',
    status: '맑음',
    wind: '바람 약함',
    kind: 'sun',
  },
  '서울, 경기권': {
    label: '서울·경기',
    temp: '8°C',
    status: '맑음',
    wind: '바람 약함',
    kind: 'sun',
  },
  강원권: {
    label: '강원권',
    temp: '5°C',
    status: '구름 조금',
    wind: '바람 보통',
    kind: 'cloud-sun',
  },
  충청권: {
    label: '충청권',
    temp: '9°C',
    status: '맑음',
    wind: '바람 약함',
    kind: 'sun',
  },
  경상권: {
    label: '경상권',
    temp: '11°C',
    status: '쾌청',
    wind: '건조 쾌적',
    kind: 'sun',
  },
  전라권: {
    label: '전라권',
    temp: '10°C',
    status: '구름 조금',
    wind: '바람 약함',
    kind: 'cloud',
  },
  제주: {
    label: '제주',
    temp: '13°C',
    status: '해풍 있음',
    wind: '강풍 주의',
    kind: 'wind',
  },
};

function WeatherIcon({ kind }: { kind: RegionalWeather['kind'] }) {
  if (kind === 'cloud-sun') {
    return <CloudSun className="h-4 w-4 shrink-0 text-[var(--rf-accent)]" />;
  }
  if (kind === 'cloud') {
    return <Cloud className="h-4 w-4 shrink-0 text-[var(--rf-accent)]" />;
  }
  if (kind === 'wind') {
    return <Wind className="h-4 w-4 shrink-0 text-[var(--rf-accent)]" />;
  }
  return <Sun className="h-4 w-4 shrink-0 text-[var(--rf-accent)]" />;
}

export function SpotsPage() {
  const { spots, isLoading } = useSpots();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [hasOpenedMap, setHasOpenedMap] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>('전체');
  const [featureFilter, setFeatureFilter] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpot, setSelectedSpot] = useState<ClimbingSpot | null>(null);

  const filteredSpots = useMemo(
    () =>
      filterClimbingSpots(spots, {
        searchQuery,
        region: regionFilter,
        terrainType: 'all',
        difficultyKeyword: '',
        featureTag: featureFilter,
      }),
    [spots, searchQuery, regionFilter, featureFilter],
  );

  const weather =
    REGIONAL_WEATHER[regionFilter] ?? REGIONAL_WEATHER['전체'];

  return (
    <div className="space-y-4">
      {/* Weather + Search Bar */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div
          className="flex items-center justify-between gap-2 rounded-full border border-[var(--rf-border)] px-4 py-2.5 text-xs font-semibold md:col-span-5"
          style={{
            backgroundColor: 'var(--rf-secondary)',
            color: 'var(--rf-text-on-dark)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <WeatherIcon kind={weather.kind} />
            <span className="truncate">
              #[날씨] {weather.label} · {weather.temp} {weather.status} (
              {weather.wind})
            </span>
          </div>
        </div>

        <div
          className="flex items-center gap-2 rounded-full border border-[var(--rf-border)] px-4 py-2 md:col-span-7"
          style={{ backgroundColor: 'var(--rf-accent)' }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="지역, 지형, 암장이름 등으로 찾기"
            className="w-full bg-transparent text-sm font-medium text-[#1d201d] placeholder:text-[#232629]/70 focus:outline-none"
          />
          <Search className="h-5 w-5 shrink-0 text-[#232629]" />
        </div>
      </div>

      {/* 2-Row Horizontal Filters (Region + Terrain Feature) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-1.5 sm:rounded-full">
          <span
            className="rounded-full px-4 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--rf-header-bg)',
              color: 'var(--rf-text-on-dark)',
            }}
          >
            지역
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {REGION_PILLS.map((region) => {
              const active = regionFilter === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                    active
                      ? 'border border-[var(--rf-border)] bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)] shadow-sm'
                      : 'border border-transparent bg-[var(--rf-accent)] text-[#1d201d] hover:bg-[var(--rf-accent-hover)]'
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-1.5 sm:rounded-full">
          <span
            className="rounded-full px-4 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--rf-header-bg)',
              color: 'var(--rf-text-on-dark)',
            }}
          >
            지형
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {FEATURE_PILLS.map((feature) => {
              const active = featureFilter === feature;
              return (
                <button
                  key={feature}
                  type="button"
                  onClick={() => setFeatureFilter(feature)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                    active
                      ? 'border border-[var(--rf-border)] bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)] shadow-sm'
                      : 'border border-transparent bg-[var(--rf-accent)] text-[#1d201d] hover:bg-[var(--rf-accent-hover)]'
                  }`}
                >
                  {feature}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* View Mode Toggle Bar (목록 보기 / 지도 보기) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--rf-text-muted)]">
          검색 결과 {filteredSpots.length}곳
        </span>

        <div className="inline-flex rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 transition-colors ${
              viewMode === 'list'
                ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                : 'text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>목록 보기</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHasOpenedMap(true);
              setViewMode('map');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 transition-colors ${
              viewMode === 'map'
                ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                : 'text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>지도 보기</span>
          </button>
        </div>
      </div>

      {/* Kakao Maps View (preserved mounted once opened so toggle triggers map.relayout()) */}
      {(hasOpenedMap || viewMode === 'map') && (
        <div className={viewMode === 'map' ? 'space-y-3' : 'hidden'}>
          <KakaoMapView
            spots={filteredSpots}
            selectedSpot={selectedSpot}
            onSelectSpot={setSelectedSpot}
            visible={viewMode === 'map'}
            heightClassName="h-[400px] min-h-[400px] sm:h-[440px]"
          />

          {selectedSpot && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] p-4"
              style={{
                backgroundColor: 'var(--rf-secondary)',
                borderColor: 'var(--rf-border)',
                color: 'var(--rf-text-on-dark)',
              }}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--rf-bg)] px-3 py-0.5 text-xs font-bold text-[var(--rf-text)]">
                    #{selectedSpot.name}
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    #{selectedSpot.region}
                  </span>
                  {getSpotTerrains(selectedSpot).map((terrain) => (
                    <span
                      key={terrain}
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#1d201d]"
                      style={{ backgroundColor: 'var(--rf-accent)' }}
                    >
                      #{terrain}
                    </span>
                  ))}
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    {selectedSpot.gradeMin}~{selectedSpot.gradeMax}
                  </span>
                </div>
                <p className="mt-1.5 text-xs opacity-85">
                  {selectedSpot.address}
                </p>
              </div>

              <Link
                to={`/spots/${selectedSpot.id}`}
                className="rounded-full px-4 py-1.5 text-xs font-bold text-[#1d201d]"
                style={{ backgroundColor: 'var(--rf-accent)' }}
              >
                상세 보기 →
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 2-Column Spot Cards Grid */}
      {isLoading ? (
        <p className="py-12 text-center text-sm text-[var(--rf-text-muted)]">
          등반지 목록을 불러오는 중입니다...
        </p>
      ) : filteredSpots.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-8 w-8" />}
          title="조건에 맞는 등반지가 없습니다"
          description="지역·지형 필터 또는 검색어를 변경해 다시 탐색해 보세요."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredSpots.map((spot) => {
            const spotWithOptionalImage = spot as ClimbingSpot & {
              imageUrl?: string | null;
            };
            const isHighlighted = selectedSpot?.id === spot.id;

            return (
              <article
                key={spot.id}
                onClick={() => navigate(`/spots/${spot.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/spots/${spot.id}`);
                  }
                }}
                className={`cursor-pointer rounded-2xl border-[1.5px] p-3 transition-all hover:translate-y-[-2px] ${
                  isHighlighted ? 'ring-2 ring-[var(--rf-accent)]' : ''
                }`}
                style={{
                  backgroundColor: 'var(--rf-secondary)',
                  borderColor: 'var(--rf-border)',
                }}
              >
                {/* Top Capsule Tags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="max-w-[46%] truncate rounded-full bg-[var(--rf-bg)] px-3 py-1 text-xs font-bold text-[var(--rf-text)]">
                    #{spot.name}
                  </span>
                  <span
                    className="truncate rounded-full px-2.5 py-1 text-center text-[11px] font-semibold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    #{spot.region}
                  </span>
                  {getSpotTerrains(spot).map((terrain) => (
                    <span
                      key={terrain}
                      className="truncate rounded-full px-2.5 py-1 text-center text-[11px] font-semibold text-[#1d201d]"
                      style={{ backgroundColor: 'var(--rf-accent)' }}
                    >
                      #{terrain}
                    </span>
                  ))}
                </div>

                {/* Bottom 2-Split: Left Photo/Placeholder + Right Info Card */}
                <div className="mt-2.5 grid grid-cols-12 gap-2.5">
                  <div className="col-span-7 flex min-h-[112px] flex-col justify-between overflow-hidden rounded-xl bg-[var(--rf-bg)] p-3 text-[var(--rf-text)]">
                    {spotWithOptionalImage.imageUrl ? (
                      <img
                        src={spotWithOptionalImage.imageUrl}
                        alt={spot.name}
                        className="h-24 w-full rounded-lg object-cover"
                      />
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--rf-secondary)]">
                          <Mountain className="h-4 w-4" />
                          <span>#{spot.name}</span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--rf-text-muted)]">
                          {spot.description}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="col-span-5 flex flex-col justify-between rounded-xl bg-[var(--rf-bg)] p-3 text-xs text-[var(--rf-text)]">
                    <div>
                      <p className="font-bold text-[var(--rf-secondary)]">
                        {spot.gradeMin} ~ {spot.gradeMax}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--rf-text-muted)]">
                        {spot.address}
                      </p>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {spot.difficultyTags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-[var(--rf-surface-elevated)] px-1.5 py-0.5 text-[10px] font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
