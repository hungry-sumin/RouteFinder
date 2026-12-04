import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../components/common/EmptyState';
import { SpotSummaryCard } from '../components/map/SpotSummaryCard';
import { FALLBACK_CLIMBING_SPOTS } from '../data/fallbackSpots';
import { fetchSpotById } from '../services/spotApi';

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

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        to="/spots"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>목록으로 돌아가기</span>
      </Link>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-slate-500">
          상세 정보를 불러오는 중입니다...
        </p>
      ) : !spot ? (
        <EmptyState
          title="등반지를 찾을 수 없습니다"
          description="삭제되었거나 존재하지 않는 등반지입니다."
        />
      ) : (
        <SpotSummaryCard spot={spot} showMapLink />
      )}
    </div>
  );
}
