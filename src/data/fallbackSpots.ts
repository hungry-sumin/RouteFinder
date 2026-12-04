import type { ClimbingSpotRow } from '../types';

/**
 * Local fallback dataset mirroring supabase/seed.sql.
 * Used when Supabase environment variables are not configured yet.
 */
export const FALLBACK_CLIMBING_SPOTS: ClimbingSpotRow[] = [
  {
    id: 'demo-spot-1',
    name: '북한산인수봉',
    region: '서울/경기',
    address: '서울특별시 강북구 우이동 산14-1',
    latitude: 37.6584,
    longitude: 126.9825,
    terrain_type: 'natural',
    grade_min: '5.7',
    grade_max: '5.12c',
    difficulty_tags: ['5.8', '5.10a', '5.11b', '멀티피치', '화강암'],
    description:
      '국내 대표적인 화강암 멀티피치 자연암벽 등반지. 취나드, 의대길 등 클래식 코스가 다수 존재합니다.',
    parking_info: '도선사 광장 주차장 또는 우이동 탐방지원센터 인근 공영주차장 이용',
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-spot-2',
    name: '선운산투구바위',
    region: '전라',
    address: '전북특별자치도 고창군 아산면 삼인리 산60',
    latitude: 35.4897,
    longitude: 126.5784,
    terrain_type: 'lead',
    grade_min: '5.10a',
    grade_max: '5.14b',
    difficulty_tags: ['5.11a', '5.12b', '5.13a', '스포츠클라이밍', '오버행'],
    description:
      '국내 스포츠 클라이밍의 성지 중 하나로, 강렬한 오버행과 다양한 고난이도 루트가 밀집해 있습니다.',
    parking_info: '선운산 도립공원 주차장 이용 후 도보 약 25분',
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-spot-3',
    name: '더클라임연남',
    region: '서울/경기',
    address: '서울특별시 마포구 양화로 186',
    latitude: 37.5579,
    longitude: 126.9255,
    terrain_type: 'indoor_bouldering',
    grade_min: 'V0',
    grade_max: 'V9',
    difficulty_tags: ['V1', 'V3', 'V5', 'V7', '실내볼더링'],
    description:
      '홍대입구역 인근 대규모 실내 볼더링 짐. 다이내믹한 코디네이션 문제와 주기적인 세팅이 특징입니다.',
    parking_info: '건물 내 유료 주차 및 대중교통 이용 권장',
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-spot-4',
    name: '간현암',
    region: '강원',
    address: '강원특별자치도 원주시 지정면 간현리 산63',
    latitude: 37.3679,
    longitude: 127.8342,
    terrain_type: 'lead',
    grade_min: '5.8',
    grade_max: '5.13b',
    difficulty_tags: ['5.9', '5.10d', '5.11c', '리드', '자연암벽'],
    description:
      '섬강을 바라보며 등반할 수 있는 국내 대표 리드 암장. 입문자부터 상급자까지 루트가 고르게 분포합니다.',
    parking_info: '간현관광지 주차장 이용',
    created_at: '2026-12-01T00:00:00Z',
  },
  {
    id: 'demo-spot-5',
    name: '제주산방산볼더링',
    region: '제주',
    address: '제주특별자치도 서귀포시 안덕면 사계리 산16',
    latitude: 33.2412,
    longitude: 126.3133,
    terrain_type: 'natural',
    grade_min: 'V1',
    grade_max: 'V9',
    difficulty_tags: ['V2', 'V4', 'V6', '자연볼더링', '현무암'],
    description:
      '제주 해안과 어우러진 자연 볼더링 스팟. 크래시패드 지참이 필수이며 사계절 인기 명소입니다.',
    parking_info: '산방산 공영주차장 이용',
    created_at: '2026-12-01T00:00:00Z',
  },
];
