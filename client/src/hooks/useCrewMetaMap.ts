import { useQuery } from '@tanstack/react-query';
import { readAllCrewMetaMap, type CrewMetadata } from '../utils/crewMetaStorage';

export const CREW_META_QUERY_KEY = ['crew-meta'] as const;

export function useCrewMetaMap(): Record<string, CrewMetadata> {
  const { data } = useQuery({
    queryKey: CREW_META_QUERY_KEY,
    queryFn: () => readAllCrewMetaMap(),
    staleTime: 0,
  });
  return data ?? readAllCrewMetaMap();
}
