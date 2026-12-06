import { AlertTriangle, Map as MapIcon } from 'lucide-react';
import { useKakaoMap } from '../../hooks/useKakaoMap';
import type { ClimbingSpot } from '../../types';

export function KakaoMapView({
  spots,
  selectedSpot,
  onSelectSpot,
  onMapClick,
  initialCenter,
  initialLevel,
  pickedLocation,
  visible = true,
  heightClassName = 'h-[320px] min-h-[320px] sm:h-[360px]',
}: {
  spots: ClimbingSpot[];
  selectedSpot: ClimbingSpot | null;
  onSelectSpot?: (spot: ClimbingSpot) => void;
  onMapClick?: (coords: { latitude: number; longitude: number }) => void;
  initialCenter?: { latitude: number; longitude: number };
  initialLevel?: number;
  pickedLocation?: { latitude: number; longitude: number } | null;
  visible?: boolean;
  heightClassName?: string;
}) {
  const { containerRef, status, errorMessage } = useKakaoMap({
    spots,
    selectedSpot,
    onSelectSpot,
    onMapClick,
    initialCenter,
    initialLevel,
    pickedLocation,
    visible,
  });

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div
      className={`relative w-full shrink-0 overflow-hidden rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] ${heightClassName}`}
    >
      <div ref={containerRef} className="h-full w-full min-h-[inherit]" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--rf-surface)]/90 text-[var(--rf-text)]">
          <MapIcon className="mb-2 h-7 w-7 animate-pulse text-[var(--rf-secondary)]" />
          <p className="text-xs font-medium">Kakao 지도를 불러오는 중입니다...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--rf-surface)] p-5 text-center">
          <AlertTriangle className="mb-2 h-8 w-8 text-[var(--rf-secondary)]" />
          <h3 className="text-sm font-bold text-[var(--rf-text)]">
            Kakao Maps를 표시할 수 없습니다
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--rf-text-muted)]">
            {errorMessage ?? '지도 API를 불러오지 못했습니다.'}
          </p>
          {currentOrigin && (
            <p className="mt-2 rounded-lg border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] px-3 py-1 text-[11px] font-medium text-[var(--rf-text-muted)]">
              현재 접속 출처: <code>{currentOrigin}</code> · 브라우저 콘솔(F12)에서
              상세 진단 로그를 확인할 수 있습니다.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
