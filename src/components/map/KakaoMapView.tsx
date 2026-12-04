import { AlertTriangle, Map as MapIcon } from 'lucide-react';
import { useKakaoMap } from '../../hooks/useKakaoMap';
import type { ClimbingSpotRow } from '../../types';

interface KakaoMapViewProps {
  spots: ClimbingSpotRow[];
  selectedSpot: ClimbingSpotRow | null;
  onSelectSpot: (spot: ClimbingSpotRow) => void;
}

export function KakaoMapView({
  spots,
  selectedSpot,
  onSelectSpot,
}: KakaoMapViewProps) {
  const { containerRef, status, errorMessage } = useKakaoMap({
    spots,
    selectedSpot,
    onSelectSpot,
  });

  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm lg:h-[540px]">
      <div ref={containerRef} className="h-full w-full" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/90 text-slate-600">
          <MapIcon className="mb-2 h-8 w-8 animate-pulse text-teal-700" />
          <p className="text-sm font-medium">Kakao 지도를 불러오는 중입니다...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
          <AlertTriangle className="mb-3 h-9 w-9 text-amber-500" />
          <h3 className="text-base font-semibold text-slate-800">
            Kakao Maps 미리보기 안내
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-slate-600">
            {errorMessage ??
              '지도 API를 불러오지 못했습니다. 오른쪽 등반지 목록에서 상세 정보를 확인할 수 있습니다.'}
          </p>
          <p className="mt-3 rounded-lg bg-slate-200/70 px-3 py-1.5 text-xs text-slate-600">
            <code>.env</code> 파일에 <code>VITE_KAKAO_MAP_APP_KEY</code>를 등록하면
            실시간 마커·클러스터링 지도가 표시됩니다.
          </p>
        </div>
      )}
    </div>
  );
}
