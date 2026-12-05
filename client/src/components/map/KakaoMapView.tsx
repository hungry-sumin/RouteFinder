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
  heightClassName = 'h-[300px] sm:h-[340px]',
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

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] ${heightClassName}`}
    >
      <div ref={containerRef} className="h-full w-full" />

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
            Kakao Maps 미리보기 안내
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--rf-text-muted)]">
            {errorMessage ?? '지도 API를 불러오지 못했습니다.'}
          </p>
        </div>
      )}
    </div>
  );
}
