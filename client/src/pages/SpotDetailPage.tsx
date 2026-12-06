import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Compass,
  ExternalLink,
  MapPin,
  Mountain,
  ParkingCircle,
  Plus,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { KakaoMapView } from '../components/map/KakaoMapView';
import { FALLBACK_CLIMBING_SPOTS } from '../data/fallbackSpots';
import { resolveSafeCoordinates } from '../hooks/useKakaoMap';
import { fetchSpotById } from '../services/spotApi';
import { TERRAIN_LABELS, type ClimbingSpot } from '../types';

function extractSafeHttpsUrl(text: string): string | null {
  const match = text.match(/https:\/\/[^\s)]+/i);
  if (!match) return null;
  try {
    const parsed = new URL(match[0]);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function SpotDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: spot, isLoading } = useQuery({
    queryKey: ['spot', id],
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        return await fetchSpotById(id!);
      } catch {
        return FALLBACK_CLIMBING_SPOTS.find((s) => s.id === id) ?? null;
      }
    },
  });

  const spotWithOptionalMeta = spot as
    | (ClimbingSpot & { imageUrl?: string | null; officialUrl?: string | null })
    | null
    | undefined;

  const officialUrl = spotWithOptionalMeta
    ? (spotWithOptionalMeta.officialUrl &&
        spotWithOptionalMeta.officialUrl.startsWith('https://')
        ? spotWithOptionalMeta.officialUrl
        : extractSafeHttpsUrl(spotWithOptionalMeta.description))
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rf-border-subtle)] pb-3">
        <Link
          to="/spots"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border)] bg-[var(--rf-surface)] px-4 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>목록으로 돌아가기</span>
        </Link>

        {spot && (
          <Link
            to={`/dashboard/logs/new?spotId=${encodeURIComponent(spot.id)}`}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-[#1d201d]"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>내 등반 기록에 추가하기</span>
          </Link>
        )}
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-[var(--rf-text-muted)]">
          등반지 상세 정보를 불러오는 중입니다...
        </p>
      ) : !spot ? (
        <EmptyState
          title="등반지를 찾을 수 없습니다"
          description="삭제되었거나 존재하지 않는 등반지입니다."
        />
      ) : (
        <div className="space-y-5">
          {/* Header + Representative Image / Placeholder */}
          <section
            className="grid grid-cols-1 gap-4 rounded-2xl border-[1.5px] p-5 md:grid-cols-12"
            style={{
              backgroundColor: 'var(--rf-secondary)',
              borderColor: 'var(--rf-border)',
              color: 'var(--rf-text-on-dark)',
            }}
          >
            <div className="md:col-span-5">
              {spotWithOptionalMeta?.imageUrl ? (
                <img
                  src={spotWithOptionalMeta.imageUrl}
                  alt={spot.name}
                  className="h-48 w-full rounded-xl border border-[var(--rf-border)] object-cover"
                />
              ) : (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-[var(--rf-border)] bg-[var(--rf-bg)] p-4 text-center text-[var(--rf-text)]">
                  <Mountain className="h-8 w-8 text-[var(--rf-secondary)]" />
                  <p className="mt-2 text-xs font-bold">#{spot.name}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--rf-text-muted)]">
                    대표 이미지 준비 중
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between md:col-span-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-full px-3 py-0.5 text-xs font-bold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    {TERRAIN_LABELS[spot.terrainType]}
                  </span>
                  <span className="rounded-full bg-[var(--rf-bg)] px-3 py-0.5 text-xs font-bold text-[var(--rf-text)]">
                    {spot.region}
                  </span>
                  <span
                    className="rounded-full px-3 py-0.5 text-xs font-bold text-[#1d201d]"
                    style={{ backgroundColor: 'var(--rf-accent)' }}
                  >
                    {spot.gradeMin} ~ {spot.gradeMax}
                  </span>
                </div>

                <h1 className="mt-3 text-2xl font-bold">#{spot.name}</h1>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[var(--rf-text-on-dark)]/85">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--rf-accent)]" />
                  <span>{spot.address}</span>
                </p>

                {spot.difficultyTags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {spot.difficultyTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-black/25 px-2.5 py-0.5 text-xs text-[var(--rf-accent)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {officialUrl && (
                <div className="mt-4">
                  <a
                    href={officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-accent)] hover:bg-white/10"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>공식 홈페이지 / 안내 바로가기</span>
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Mini Kakao Map */}
          <KakaoMapView
            spots={[spot]}
            selectedSpot={spot}
            initialCenter={resolveSafeCoordinates(
              spot.latitude,
              spot.longitude,
            )}
            initialLevel={5}
            heightClassName="h-[280px] min-h-[280px]"
          />

          {/* Detailed Description & Parking */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rf-card p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--rf-text)]">
                <Compass className="h-4 w-4 text-[var(--rf-secondary)]" />
                <span>상세 설명</span>
              </h2>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[var(--rf-text)]">
                {spot.description || '등록된 상세 설명이 없습니다.'}
              </p>
            </section>

            <section className="rf-card space-y-3 p-5">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--rf-text)]">
                <ParkingCircle className="h-4 w-4 text-[var(--rf-secondary)]" />
                <span>위치 및 주차 정보</span>
              </h2>
              <p className="text-sm leading-relaxed text-[var(--rf-text)]">
                {spot.parkingInfo || '등록된 주차 안내가 없습니다.'}
              </p>
              <p className="border-t border-[var(--rf-border-subtle)] pt-2.5 text-xs text-[var(--rf-text-muted)]">
                좌표: {spot.latitude.toFixed(5)}, {spot.longitude.toFixed(5)}
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
