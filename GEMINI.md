# Routefinder (루트파인더) Project Guidelines

## 1. Project Overview
- **Service Name:** Routefinder (루트파인더)
- **Tagline:** "찾고, 모이고, 기록하다: 암벽등반가를 위한 올인원 커뮤니티"
- **Purpose:** 웹 프로젝트 수업 제출용 및 국내 암벽등반 동호인을 위한 통합 플랫폼 구축
- **Core Problems & Solutions:**
  - **정보 파편화 해결:** 블로그·SNS에 흩어진 전국 암벽등반지 위치 및 난이도·지형 정보를 통합 구축하여 지도 위에 시각화
  - **전용 플랫폼 부재 해결:** 국내 환경에 최적화된 암벽등반 탐색 및 기록 플랫폼 제공
  - **소통 피로 해결:** 소규모 등반 그룹 생성 + 실시간 메신저 + `#태그` 기반 등반지 정보 즉시 호출 기능 결합
- **Target KPI:** 정보 탐색 시간 단축, 검색 전환율 향상, 동호인 그룹 생성 및 활성화

## 2. Tech Stack & Workspace Architecture
- **Frontend:** React + Vite (TypeScript 권장, 빠른 컴포넌트 개발 및 모듈화)
- **Backend / DB / Auth:** Supabase (Auth + PostgreSQL + Realtime DB + Serverless 원스톱 구성)
- **Map API:** Kakao Maps JavaScript API (국내 암벽등반지 위치 시각화 및 지도 탐색 최적화)
- **Deployment:** Vercel (GitHub 연동 자동 웹 배포)
- **Package Manager:** `npm` 전용 (`package-lock.json`만 유지하며 `pnpm`, `yarn` 등 타 패키지 매니저 lockfile 생성 금지)

### Directory Structure
```text
├── public/
├── src/
│   ├── components/      # 공통 UI 및 도메인별 컴포넌트 (map, chat, log, auth)
│   ├── pages/           # 주요 라우트 페이지 (Home/Map, GroupChat, Profile/Log)
│   ├── hooks/           # 커스텀 훅 (useAuth, useKakaoMap, useRealtimeChat 등)
│   ├── lib/             # Supabase 클라이언트 초기화 및 외부 API 유틸리티
│   ├── types/           # TypeScript 인터페이스 및 Supabase DB 타입 정의
│   └── utils/           # #키워드 파싱, 난이도 필터링 등 순수 함수 유틸리티
├── supabase/
│   ├── schema.sql       # 테이블, 인덱스, RLS 정책, DB 함수 정의
│   └── seed.sql         # 초기 국내 암벽등반지 테스트 데이터
├── .env.example         # 필요한 환경변수 템플릿 (실제 키 값 제외)
└── GEMINI.md            # AI 에이전트 프로젝트 지침서
```

## 3. Core User Flow & Functional Specs
사용자는 **[STEP 1 등반 정보 조사 → STEP 2 동호인 모집 → STEP 3 채팅 & 정보공유 → STEP 4 등반 기록 작성]**의 4단계 흐름으로 서비스를 이용합니다.

1. **등반지 검색 (Map & Filtering)**
   - Kakao Maps 기반 전국 암벽등반지 마커 표시 및 클러스터링
   - 난이도(예: V0~V10 / 5.9~5.14), 지형(자연암벽, 실내볼더링, 리드 등), 지역별 필터링 지원
2. **그룹 메신저 (Group & Realtime Chat)**
   - 등반 목적·일정별 소규모 동호인 그룹 생성 및 참여
   - Supabase Realtime을 활용한 실시간 채팅 메시지 송수신 및 일정 알림 지원
3. **정보 태그 연동 (`#` Keyword Integration)**
   - 채팅 입력창 및 메시지 내 `#키워드(등반지명 등)` 감지 및 자동완성 지원
   - 채팅창 내 `#등반지명` 클릭 또는 전송 시 해당 등반지의 요약 카드(위치, 난이도, 지도 바로가기) 즉시 호출
4. **등반 기록 (Climbing Log)**
   - 등반 완료 인증(사진/메모), 완등 루트 기록 작성 및 개인 프로필 아카이빙

## 4. Security & Database Rules (보안 및 DB 주의사항)
- **Secrets & Environment Variables (비밀키 노출 절대 금지):**
  - `SUPABASE_SERVICE_ROLE_KEY`(Secret Key)는 절대 프론트엔드 코드(`VITE_*`), Git 저장소, 콘솔 로그, 브라우저 네트워크 응답에 노출하지 않습니다.
  - 클라이언트 `.env`에는 공개 가능한 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_KAKAO_MAP_APP_KEY`만 포함합니다.
  - 실제 `.env` 파일은 반드시 `.gitignore`에 포함하고, 협업 및 AI 참조용으로 키 값을 비워둔 `.env.example`을 유지합니다.
- **Supabase RLS (Row Level Security) 필수 적용:**
  - 모든 사용자/서비스 테이블(`profiles`, `climbing_spots`, `groups`, `group_members`, `messages`, `climbing_logs`)에 `ENABLE ROW LEVEL SECURITY`를 적용합니다.
  - 인증된 사용자(`authenticated`)만 그룹 생성, 채팅 전송, 본인 기록 수정/삭제가 가능하도록 최소 권한 정책을 작성합니다.
- **Database Function & Auth Security:**
  - PostgreSQL 트리거 및 RPC 함수 작성 시 `SET search_path = ''`를 명시하여 스키마 하이재킹을 방지합니다.
  - 사용자 비밀번호, 토큰 등 민감 인증 정보는 Supabase Auth(`auth.users`)에만 위임하고 `public` 스키마 테이블에 중복 저장하지 않습니다.
- **XSS & Input Validation:**
  - 채팅 메시지 및 `#태그` 파싱 렌더링 시 `dangerouslySetInnerHTML` 사용을 지양하고 안전한 React 컴포넌트 매핑으로 렌더링하여 XSS 공격을 방지합니다.

## 5. Error Handling & Verification Workflow
- **일관된 에러 처리:**
  - Supabase 쿼리 및 Kakao Maps API 로딩 실패 시 사용자에게 명확한 안내 UI(Toast 또는 Fallback 화면)를 제공하고, 로딩/빈 상태(Empty State)를 반드시 처리합니다.
- **코드 변경 후 필수 검증 절차:**
  - 기능을 추가하거나 수정한 뒤에는 반드시 아래 명령어를 실행하여 컴파일 및 빌드 무결성을 검증합니다.
    - 타입 검사: `npm run typecheck` (또는 `npx tsc --noEmit`)
    - 프로덕션 빌드 테스트: `npm run build`
    - 린트 검사: `npm run lint`
  - 배포 전 Vercel 환경변수 설정에 클라이언트용 `VITE_*` 키들이 누락 없이 등록되었는지 확인합니다.
