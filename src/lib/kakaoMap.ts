export interface KakaoLatLng {
  getLat(): number;
  getLng(): number;
}

export interface KakaoMapInstance {
  setCenter(latlng: KakaoLatLng): void;
  setLevel(level: number): void;
  panTo(latlng: KakaoLatLng): void;
}

export interface KakaoMarkerInstance {
  setMap(map: KakaoMapInstance | null): void;
}

export interface KakaoMapsNamespace {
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
    addListener(
      target: unknown,
      type: string,
      handler: () => void,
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
  const key = import.meta.env.VITE_KAKAO_MAP_APP_KEY as string | undefined;
  if (!key || key.includes('your-kakao-javascript-app-key')) {
    return undefined;
  }
  return key;
}

export function loadKakaoMapSdk(): Promise<KakaoMapsNamespace> {
  const appKey = getKakaoMapAppKey();
  if (!appKey) {
    return Promise.reject(
      new Error('VITE_KAKAO_MAP_APP_KEY 환경변수가 설정되지 않았습니다.'),
    );
  }

  if (window.kakao?.maps) {
    return new Promise((resolve) => {
      window.kakao!.maps!.load(() => {
        resolve(window.kakao!.maps!);
      });
    });
  }

  return new Promise((resolve, reject) => {
    const existingScript = document.getElementById(
      KAKAO_SDK_SCRIPT_ID,
    ) as HTMLScriptElement | null;

    const handleLoad = () => {
      if (!window.kakao?.maps) {
        reject(new Error('Kakao Maps SDK 객체를 초기화할 수 없습니다.'));
        return;
      }
      window.kakao.maps.load(() => {
        resolve(window.kakao!.maps!);
      });
    };

    if (existingScript) {
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener(
        'error',
        () => reject(new Error('Kakao Maps SDK 스크립트 로드에 실패했습니다.')),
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
    script.onerror = () => {
      reject(new Error('Kakao Maps SDK 스크립트 로드에 실패했습니다.'));
    };
    document.head.appendChild(script);
  });
}
