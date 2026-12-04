import { useCallback, useEffect, useState } from 'react';
import { FALLBACK_CLIMBING_SPOTS } from '../data/fallbackSpots';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ClimbingSpotRow } from '../types';

export function useClimbingSpots() {
  const [spots, setSpots] = useState<ClimbingSpotRow[]>(
    isSupabaseConfigured ? [] : FALLBACK_CLIMBING_SPOTS,
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState<boolean>(!isSupabaseConfigured);

  const fetchSpots = useCallback(async () => {
    if (!supabase) {
      setSpots(FALLBACK_CLIMBING_SPOTS);
      setIsFallback(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data, error: queryError } = await supabase
      .from('climbing_spots')
      .select('*')
      .order('name', { ascending: true });

    if (queryError) {
      setError('등반지 데이터를 불러오는 중 오류가 발생했습니다.');
      setSpots(FALLBACK_CLIMBING_SPOTS);
      setIsFallback(true);
      setLoading(false);
      return;
    }

    const rows = (data as ClimbingSpotRow[] | null) ?? [];
    if (rows.length === 0) {
      setSpots(FALLBACK_CLIMBING_SPOTS);
      setIsFallback(true);
    } else {
      setSpots(rows);
      setIsFallback(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchSpots();
  }, [fetchSpots]);

  return {
    spots,
    loading,
    error,
    isFallback,
    refetch: fetchSpots,
  };
}
