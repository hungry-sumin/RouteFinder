import { useEffect, useRef, useState } from 'react';
import {
  getKakaoMapAppKey,
  loadKakaoMapSdk,
  type KakaoMapInstance,
  type KakaoMapsNamespace,
  type KakaoMarkerInstance,
} from '../lib/kakaoMap';
import type { ClimbingSpotRow } from '../types';

interface UseKakaoMapOptions {
  spots: ClimbingSpotRow[];
  selectedSpot: ClimbingSpotRow | null;
  onSelectSpot: (spot: ClimbingSpotRow) => void;
}

export function useKakaoMap({
  spots,
  selectedSpot,
  onSelectSpot,
}: UseKakaoMapOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const kakaoNsRef = useRef<KakaoMapsNamespace | null>(null);
  const markersRef = useRef<KakaoMarkerInstance[]>([]);
  const onSelectSpotRef = useRef(onSelectSpot);

  onSelectSpotRef.current = onSelectSpot;

  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    getKakaoMapAppKey() ? 'loading' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(
    getKakaoMapAppKey()
      ? null
      : 'VITE_KAKAO_MAP_APP_KEY가 설정되지 않아 리스트 미리보기 모드로 표시됩니다.',
  );

  useEffect(() => {
    let cancelled = false;

    if (!getKakaoMapAppKey()) {
      setStatus('error');
      return;
    }

    setStatus('loading');
    loadKakaoMapSdk()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        kakaoNsRef.current = maps;

        if (!mapRef.current) {
          const initialCenter = new maps.LatLng(36.5, 127.8);
          mapRef.current = new maps.Map(containerRef.current, {
            center: initialCenter,
            level: 12,
          });
        }

        setStatus('ready');
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Kakao Maps를 불러오는 데 실패했습니다.';
        setStatus('error');
        setErrorMessage(message);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map) return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    const createdMarkers = spots.map((spot) => {
      const marker = new maps.Marker({
        position: new maps.LatLng(spot.latitude, spot.longitude),
        title: spot.name,
        map,
      });

      maps.event.addListener(marker, 'click', () => {
        onSelectSpotRef.current(spot);
      });

      return marker;
    });

    markersRef.current = createdMarkers;

    if (maps.MarkerClusterer && createdMarkers.length > 0) {
      const clusterer = new maps.MarkerClusterer({
        map,
        averageCenter: true,
        minLevel: 9,
      });
      clusterer.addMarkers(createdMarkers);
      return () => {
        clusterer.clear();
        createdMarkers.forEach((marker) => marker.setMap(null));
      };
    }

    return () => {
      createdMarkers.forEach((marker) => marker.setMap(null));
    };
  }, [spots, status]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map || !selectedSpot) return;

    const targetLatLng = new maps.LatLng(
      selectedSpot.latitude,
      selectedSpot.longitude,
    );
    map.setLevel(6);
    map.panTo(targetLatLng);
  }, [selectedSpot, status]);

  return {
    containerRef,
    status,
    errorMessage,
  };
}
