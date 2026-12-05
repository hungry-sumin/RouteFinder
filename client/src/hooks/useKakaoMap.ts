import { useEffect, useRef, useState } from 'react';
import type { ClimbingSpot } from '../types';

interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}
interface KakaoMouseEvent {
  latLng: KakaoLatLng;
}
interface KakaoMapInstance {
  setCenter(latlng: KakaoLatLng): void;
  setLevel(level: number): void;
  panTo(latlng: KakaoLatLng): void;
  relayout(): void;
}
interface KakaoMarkerInstance {
  setMap(map: KakaoMapInstance | null): void;
  setPosition(latlng: KakaoLatLng): void;
}
interface KakaoCustomOverlayInstance {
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
  CustomOverlay?: new (options: {
    position: KakaoLatLng;
    content: HTMLElement | string;
    yAnchor?: number;
    map?: KakaoMapInstance;
  }) => KakaoCustomOverlayInstance;
  MarkerClusterer?: new (options: {
    map: KakaoMapInstance;
    averageCenter?: boolean;
    minLevel?: number;
  }) => {
    addMarkers(markers: KakaoMarkerInstance[]): void;
    clear(): void;
  };
  event: {
    addListener(
      target: unknown,
      type: string,
      handler: (event?: KakaoMouseEvent) => void,
    ): void;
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
  onMapClick,
  initialCenter,
  initialLevel = 12,
  pickedLocation,
  visible = true,
}: {
  spots: ClimbingSpot[];
  selectedSpot: ClimbingSpot | null;
  onSelectSpot?: (spot: ClimbingSpot) => void;
  onMapClick?: (coords: { latitude: number; longitude: number }) => void;
  initialCenter?: { latitude: number; longitude: number };
  initialLevel?: number;
  pickedLocation?: { latitude: number; longitude: number } | null;
  visible?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const kakaoNsRef = useRef<KakaoMapsNamespace | null>(null);
  const markersRef = useRef<KakaoMarkerInstance[]>([]);
  const overlayRef = useRef<KakaoCustomOverlayInstance | null>(null);
  const pickedMarkerRef = useRef<KakaoMarkerInstance | null>(null);

  const onSelectRef = useRef(onSelectSpot);
  onSelectRef.current = onSelectSpot;
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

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
          const lat = initialCenter?.latitude ?? 36.5;
          const lng = initialCenter?.longitude ?? 127.8;
          mapRef.current = new maps.Map(containerRef.current, {
            center: new maps.LatLng(lat, lng),
            level: initialLevel,
          });

          maps.event.addListener(mapRef.current, 'click', (mouseEvent) => {
            if (!mouseEvent?.latLng || !onMapClickRef.current) return;
            onMapClickRef.current({
              latitude: Number(mouseEvent.latLng.getLat().toFixed(6)),
              longitude: Number(mouseEvent.latLng.getLng().toFixed(6)),
            });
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
  }, [initialCenter?.latitude, initialCenter?.longitude, initialLevel]);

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
      maps.event.addListener(marker, 'click', () => {
        onSelectRef.current?.(spot);
      });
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

    if (overlayRef.current) {
      overlayRef.current.setMap(null);
      overlayRef.current = null;
    }

    if (status !== 'ready' || !maps || !map || !selectedSpot) return;

    const position = new maps.LatLng(
      selectedSpot.latitude,
      selectedSpot.longitude,
    );
    map.setLevel(Math.min(initialLevel, 6));
    map.panTo(position);

    if (maps.CustomOverlay) {
      const badge = document.createElement('div');
      badge.textContent = `#${selectedSpot.name}`;
      badge.style.cssText =
        'background:#232629;color:#8a9a8a;border:1.5px solid #8a9a8a;border-radius:9999px;padding:4px 10px;font-size:12px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.25);';
      overlayRef.current = new maps.CustomOverlay({
        position,
        content: badge,
        yAnchor: 2.35,
        map,
      });
    }
  }, [selectedSpot, status, initialLevel]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map || !pickedLocation) return;

    const pos = new maps.LatLng(
      pickedLocation.latitude,
      pickedLocation.longitude,
    );
    if (!pickedMarkerRef.current) {
      pickedMarkerRef.current = new maps.Marker({
        position: pos,
        title: '선택한 위치',
        map,
      });
    } else {
      pickedMarkerRef.current.setPosition(pos);
      pickedMarkerRef.current.setMap(map);
    }
  }, [pickedLocation, status]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map || visible === false) return;

    const timer = window.setTimeout(() => {
      map.relayout();
      if (selectedSpot) {
        map.panTo(new maps.LatLng(selectedSpot.latitude, selectedSpot.longitude));
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [visible, status, selectedSpot]);

  return { containerRef, status, errorMessage };
}
