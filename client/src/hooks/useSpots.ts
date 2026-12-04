import { useQuery } from '@tanstack/react-query';
import { FALLBACK_CLIMBING_SPOTS } from '../data/fallbackSpots';
import { fetchSpots } from '../services/spotApi';
import type { ClimbingSpot } from '../types';

export function useSpots() {
  const query = useQuery<ClimbingSpot[]>({
    queryKey: ['spots'],
    queryFn: async () => {
      try {
        const list = await fetchSpots();
        return list.length > 0 ? list : FALLBACK_CLIMBING_SPOTS;
      } catch {
        return FALLBACK_CLIMBING_SPOTS;
      }
    },
    staleTime: 60 * 1000,
  });

  return {
    spots: query.data ?? FALLBACK_CLIMBING_SPOTS,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
