import { useEffect, useMemo, useRef, useState } from 'react';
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

export const DEFAULT_SEOUL_CENTER = {
  latitude: 37.5665,
  longitude: 126.978,
} as const;

export const DEFAULT_KOREA_CENTER = {
  latitude: 36.5,
  longitude: 127.8,
} as const;

let sdkLoadPromise: Promise<KakaoMapsNamespace> | null = null;
let warnedMissingKey = false;

export function parseCoordinates(
  lat: unknown,
  lng: unknown,
): { latitude: number; longitude: number } | null {
  if (
    lat === null ||
    lat === undefined ||
    lat === '' ||
    lng === null ||
    lng === undefined ||
    lng === ''
  ) {
    return null;
  }

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);

  if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) {
    return null;
  }
  if (parsedLat < -90 || parsedLat > 90 || parsedLng < -180 || parsedLng > 180) {
    return null;
  }
  if (parsedLat === 0 && parsedLng === 0) {
    return null;
  }

  return { latitude: parsedLat, longitude: parsedLng };
}

export function resolveSafeCoordinates(
  lat: unknown,
  lng: unknown,
  fallback: { latitude: number; longitude: number } = DEFAULT_SEOUL_CENTER,
  contextLabel?: string,
): { latitude: number; longitude: number } {
  const valid = parseCoordinates(lat, lng);
  if (valid) return valid;

  if (lat !== undefined || lng !== undefined) {
    console.warn(
      `[KakaoMap] 유효하지 않은 좌표(${String(lat)}, ${String(lng)})가 감지되어 기본 좌표(${fallback.latitude}, ${fallback.longitude})로 폴백합니다.`,
      contextLabel ?? '',
    );
  }
  return { ...fallback };
}

export function getKakaoMapAppKey(): string | undefined {
  const rawKey = import.meta.env.VITE_KAKAO_MAP_APP_KEY;
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!key || key.includes('your-kakao-javascript-app-key')) {
    return undefined;
  }
  return key;
}

function loadKakaoMapSdk(): Promise<KakaoMapsNamespace> {
  const appKey = getKakaoMapAppKey();
  if (!appKey) {
    const msg =
      'VITE_KAKAO_MAP_APP_KEY 환경변수가 설정되지 않았습니다. client/.env 설정을 확인해 주세요.';
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.error(`[KakaoMap] ${msg}`);
    }
    return Promise.reject(new Error(msg));
  }

  if (window.kakao?.maps?.load) {
    return new Promise((resolve) => {
      window.kakao!.maps!.load(() => resolve(window.kakao!.maps!));
    });
  }

  if (sdkLoadPromise) {
    return sdkLoadPromise;
  }

  sdkLoadPromise = new Promise<KakaoMapsNamespace>((resolve, reject) => {
    const existing = document.getElementById(
      KAKAO_SDK_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    if (existing && existing.dataset.status === 'error') {
      existing.remove();
    }

    const activeExisting = document.getElementById(
      KAKAO_SDK_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    const finalizeLoad = () => {
      if (!window.kakao?.maps?.load) {
        const errMsg =
          'Kakao Maps SDK 스크립트는 로드되었으나 window.kakao.maps 초기화에 실패했습니다. 앱 키와 도메인 등록을 확인해 주세요.';
        console.error(`[KakaoMap] ${errMsg}`, {
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        });
        sdkLoadPromise = null;
        reject(new Error(errMsg));
        return;
      }

      window.kakao.maps.load(() => {
        if (!window.kakao?.maps?.Map) {
          const errMsg = 'Kakao Maps Map 생성자를 불러오지 못했습니다.';
          console.error(`[KakaoMap] ${errMsg}`);
          sdkLoadPromise = null;
          reject(new Error(errMsg));
          return;
        }
        resolve(window.kakao.maps);
      });
    };

    const handleScriptError = (scriptEl?: HTMLScriptElement | null) => {
      if (scriptEl) {
        scriptEl.dataset.status = 'error';
        scriptEl.remove();
      }
      sdkLoadPromise = null;
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const errMsg = `Kakao Maps SDK 로드에 실패했습니다. 카카오 콘솔 Web 도메인(${origin}) 등록 여부 및 네트워크/광고 차단기를 확인해 주세요.`;
      console.error(`[KakaoMap] ${errMsg}`, {
        origin,
        sdkUrl: `https://dapi.kakao.com/v2/maps/sdk.js?appkey=***&libraries=clusterer,services&autoload=false`,
      });
      reject(new Error(errMsg));
    };

    if (activeExisting) {
      if (activeExisting.dataset.status === 'loaded' && window.kakao?.maps?.load) {
        finalizeLoad();
        return;
      }
      activeExisting.addEventListener(
        'load',
        () => {
          activeExisting.dataset.status = 'loaded';
          finalizeLoad();
        },
        { once: true },
      );
      activeExisting.addEventListener(
        'error',
        () => handleScriptError(activeExisting),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.id = KAKAO_SDK_SCRIPT_ID;
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(
      appKey,
    )}&libraries=clusterer,services&autoload=false`;
    script.onload = () => {
      script.dataset.status = 'loaded';
      finalizeLoad();
    };
    script.onerror = () => handleScriptError(script);
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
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

  const safeInitialCenter = useMemo(
    () =>
      initialCenter
        ? resolveSafeCoordinates(
            initialCenter.latitude,
            initialCenter.longitude,
            DEFAULT_SEOUL_CENTER,
            'initialCenter',
          )
        : { ...DEFAULT_KOREA_CENTER },
    [initialCenter],
  );

  const safePickedLocation = useMemo(
    () =>
      pickedLocation
        ? parseCoordinates(pickedLocation.latitude, pickedLocation.longitude)
        : null,
    [pickedLocation],
  );

  const safeSelectedCoords = useMemo(
    () =>
      selectedSpot
        ? parseCoordinates(selectedSpot.latitude, selectedSpot.longitude)
        : null,
    [selectedSpot],
  );

  const latestCenterRef = useRef<{ latitude: number; longitude: number }>(
    safeSelectedCoords ?? safePickedLocation ?? safeInitialCenter,
  );
  latestCenterRef.current =
    safeSelectedCoords ?? safePickedLocation ?? safeInitialCenter;

  const hasAppKey = Boolean(getKakaoMapAppKey());
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    hasAppKey ? 'loading' : 'error',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (hasAppKey) return null;
    const msg =
      'VITE_KAKAO_MAP_APP_KEY가 설정되지 않아 리스트 미리보기 모드로 표시됩니다.';
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn(`[KakaoMap] ${msg}`);
    }
    return msg;
  });

  useEffect(() => {
    return () => {
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
      if (overlayRef.current) {
        overlayRef.current.setMap(null);
        overlayRef.current = null;
      }
      if (pickedMarkerRef.current) {
        pickedMarkerRef.current.setMap(null);
        pickedMarkerRef.current = null;
      }
      mapRef.current = null;
      kakaoNsRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    if (!getKakaoMapAppKey()) {
      setStatus('error');
      return;
    }

    if (!mapRef.current) {
      setStatus('loading');
    }

    loadKakaoMapSdk()
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        kakaoNsRef.current = maps;

        if (!mapRef.current) {
          const center = latestCenterRef.current;
          mapRef.current = new maps.Map(containerRef.current, {
            center: new maps.LatLng(center.latitude, center.longitude),
            level: initialLevel,
          });

          maps.event.addListener(mapRef.current, 'click', (mouseEvent) => {
            if (!mouseEvent?.latLng || !onMapClickRef.current) return;
            onMapClickRef.current({
              latitude: Number(mouseEvent.latLng.getLat().toFixed(6)),
              longitude: Number(mouseEvent.latLng.getLng().toFixed(6)),
            });
          });

          window.requestAnimationFrame(() => {
            if (cancelled || !mapRef.current) return;
            const c = latestCenterRef.current;
            mapRef.current.relayout();
            mapRef.current.setCenter(new maps.LatLng(c.latitude, c.longitude));
          });
        }

        setStatus('ready');
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Kakao Maps를 불러오는 중 오류가 발생했습니다.';
        console.error('[KakaoMap] 지도 초기화 실패:', err);
        setStatus('error');
        setErrorMessage(msg);
      });

    return () => {
      cancelled = true;
    };
  }, [visible, initialLevel]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map || !initialCenter) return;
    if (safeSelectedCoords || safePickedLocation) return;

    map.setLevel(initialLevel);
    map.setCenter(
      new maps.LatLng(safeInitialCenter.latitude, safeInitialCenter.longitude),
    );
  }, [
    status,
    initialCenter,
    initialLevel,
    safeInitialCenter.latitude,
    safeInitialCenter.longitude,
    safeSelectedCoords,
    safePickedLocation,
  ]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map) return;

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const created: KakaoMarkerInstance[] = [];
    for (const spot of spots) {
      const coords = parseCoordinates(spot.latitude, spot.longitude);
      if (!coords) {
        console.warn(
          `[KakaoMap] 유효하지 않은 암장 좌표를 건너뜁니다: ${spot.name} (${String(spot.latitude)}, ${String(spot.longitude)})`,
        );
        continue;
      }

      const marker = new maps.Marker({
        position: new maps.LatLng(coords.latitude, coords.longitude),
        title: spot.name,
        map,
      });
      maps.event.addListener(marker, 'click', () => {
        onSelectRef.current?.({
          ...spot,
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
      });
      created.push(marker);
    }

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

    if (status !== 'ready' || !maps || !map || !selectedSpot || !safeSelectedCoords) {
      return;
    }

    const position = new maps.LatLng(
      safeSelectedCoords.latitude,
      safeSelectedCoords.longitude,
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
  }, [selectedSpot, safeSelectedCoords, status, initialLevel]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    if (status !== 'ready' || !maps || !map) return;

    if (!safePickedLocation) {
      if (pickedMarkerRef.current) {
        pickedMarkerRef.current.setMap(null);
      }
      return;
    }

    const pos = new maps.LatLng(
      safePickedLocation.latitude,
      safePickedLocation.longitude,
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
  }, [safePickedLocation, status]);

  useEffect(() => {
    const maps = kakaoNsRef.current;
    const map = mapRef.current;
    const container = containerRef.current;
    if (status !== 'ready' || !maps || !map || !visible) return;

    const syncLayout = () => {
      if (!mapRef.current || !kakaoNsRef.current) return;
      const center = latestCenterRef.current;
      mapRef.current.relayout();
      mapRef.current.setCenter(
        new kakaoNsRef.current.LatLng(center.latitude, center.longitude),
      );
    };

    const rafId = window.requestAnimationFrame(syncLayout);
    const timer = window.setTimeout(syncLayout, 80);

    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          syncLayout();
        }
      });
      observer.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [visible, status]);

  return { containerRef, status, errorMessage };
}
