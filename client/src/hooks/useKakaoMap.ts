import { useEffect, useRef, useState } from 'react';
import type { ClimbingSpot } from '../types';

interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}
interface KakaoMapInstance {
  setCenter(latlng: KakaoLatLng): void;
  setLevel(level: number): void;
  panTo(latlng: KakaoLatLng): void;
}
interface KakaoMarkerInstance {
  setMap(map: KakaoMapInstance | null): void;
}
interface KakaoMapsNamespace {
  load(callback: () => void): void;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  Map: new (
    container: HTMLElement,
    options: { center: KakaoLatLng; level: number },
  ) => KakaoMapInstance;
  Marker: new (options: {
    position: KakaoLatLng;
    title?: string;
    map?: KakaoMapInstance;
  }) => KakaoMarkerInstance;
  MarkerClusterer?: new (options: {
    map: KakaoMapInstance;
    averageCenter?: boolean;
    minLevel?: number;
  }) => {
    addMarkers(markers: KakaoMarkerInstance[]): void;
    clear(): void;
  };
  event: {
    addListener(target: unknown, type: string, handler: () => void): void;
  };
}

declare global {
  interface Window {
    kakao?: {
      maps?: KakaoMapsNamespace;
    };
  }
}

const KAKAO_SDK_SCRIPT_ID = 'kakao-maps-sdk';

export function getKakaoMapAppKey(): string | undefined {
  const key = import.meta.env.VITE_KAKAO_MAP_APP_KEY;
  if (!key || key.includes('your-kakao-javascript-app-key')) {
    return undefined;
  }
  return key;
}

function loadKakaoMapSdk(): Promise<KakaoMapsNamespace> {
  const appKey = getKakaoMapAppKey();
  if (!appKey) {
    return Promise.reject(
      new Error('VITE_KAKAO_MAP_APP_KEY 환경변수가 설정되지 않았습니다.'),
    );
  }

  if (window.kakao?.maps) {
    return new Promise((resolve) => {
      window.kakao!.maps!.load(() => resolve(window.kakao!.maps!));
    });
  }

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(
      KAKAO_SDK_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    const handleLoad = () => {
      if (!window.kakao?.maps) {
        reject(new Error('Kakao Maps SDK 초기화에 실패했습니다.'));
        return;
      }
      window.kakao.maps.load(() => resolve(window.kakao!.maps!));
    };

    if (existing) {
      existing.addEventListener('load', handleLoad, { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Kakao Maps SDK 로드에 실패했습니다.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.id = KAKAO_SDK_SCRIPT_ID;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(
      appKey,
    )}&libraries=clusterer&autoload=false`;
    script.onload = handleLoad;
    script.onerror = () =>
      reject(new Error('Kakao Maps SDK 로드에 실패했습니다.'));
    document.head.appendChild(script);
  });
}

export function useKakaoMap({
  spots,
  selectedSpot,
  onSelectSpot,
}: {
  spots: ClimbingSpot[];
  selectedSpot: ClimbingSpot | null;
  onSelectSpot: (spot: ClimbingSpot) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const kakaoNsRef = useRef<KakaoMapsNamespace | null>(null);
  const markersRef = useRef<KakaoMarkerInstance[]>([]);
  const onSelectRef = useRef(onSelectSpot);
  onSelectRef.current = onSelectSpot;

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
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
          mapRef.current = new maps.Map(containerRef.current, {
            center: new maps.LatLng(36.5, 127.8),
            level: 12,
          });
        }
        setStatus('ready');
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Kakao Maps를 불러오는 중 오류가 발생했습니다.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map) return;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const created = spots.map((spot) => {
      const marker = new maps.Marker({
        position: new maps.LatLng(spot.latitude, spot.longitude),
        title: spot.name,
        map,
      });
      maps.event.addListener(marker, 'click', () => onSelectRef.current(spot));
      return marker;
    });

    markersRef.current = created;

    if (maps.MarkerClusterer && created.length > 0) {
      const clusterer = new maps.MarkerClusterer({
        map,
        averageCenter: true,
        minLevel: 9,
      });
      clusterer.addMarkers(created);
      return () => {
        clusterer.clear();
        created.forEach((m) => m.setMap(null));
      };
    }

    return () => {
      created.forEach((m) => m.setMap(null));
    };
  }, [spots, status]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map || !selectedSpot) return;
    map.setLevel(6);
    map.panTo(new maps.LatLng(selectedSpot.latitude, selectedSpot.longitude));
  }, [selectedSpot, status]);

  return { containerRef, status, errorMessage };
}
