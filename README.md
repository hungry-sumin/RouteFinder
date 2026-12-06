# Routefinder (루트파인더)

> **찾고, 모이고, 기록하다: 암벽등반가를 위한 올인원 커뮤니티 플랫폼**

---

## 1. 프로젝트 개요 & 배포 링크

**Routefinder(루트파인더)**는 블로그·SNS에 흩어져 있던 국내 암벽등반지 정보를 통합 아카이빙하고, 동호인의 소규모 등반 크루 모집과 소속 단체 기반 커뮤니티, 실시간 `#태그` 채팅, 개인 완등 기록 및 등반 능력 프로필까지 하나의 화면에서 연결하는 **3-Tier 하이브리드 웹 애플리케이션**입니다.

## 기획 자문 및 활용 도구 · AI 워크플로우

실제 클라이머의 사용 환경을 반영하기 위해 현장 도메인 자문을 거쳤으며, 기획부터 구현·검증까지 단계별 특성에 맞춰 다양한 디자인·AI 도구를 역할 분담하여 개발했습니다.

### 1. UI/UX 기획 및 도메인 자문
* **UI/UX 와이어프레임 설계 — Canva (캔바):** 전체 페이지 레이아웃, 컬러 시스템(차콜·웜 베이지·세이지 그린), 핵심 사용자 동선 시안 제작
* **클라이밍 도메인 자문 및 피드백 — 아주대학교 산악부 임원진:** 암장 지형 분류 기준(슬랩·페이스·크랙·오버행·루프), 등반·빌레이 숙련도(선등·선등 빌레이·후등 빌레이) 표기 체계, 지속적 소속 '단체'와 일회성 '크루' 분리 구조에 대한 실사용자 피드백 반영

### 2. 단계별 AI 협업 워크플로우
* **GPT-6 (시각 명세화):** Canva로 기획한 UI/UX 레이아웃 시안을 분석하여 컴포넌트 구조 및 화면 설계 명세 자료로 변환
* **Gemini 4 Hydrogen & Gemini 4 Neon (아키텍처 설계 및 디테일 보완):** 전체 개발 로드맵 수립, API 계약·권한 예외 처리 등 세부 기능 보완, 코딩 에이전트 투입용 구조화 명세서 작성
* **Google Antigravity in VS Code — Gemini Pro 학생 요금제 (핵심 개발 및 코드 구현):** 프로젝트 초기 베이스 구축, 프론트엔드·백엔드 핵심 기능 구현, 대규모 기능 확장 및 주요 코드 작성·수정
* **Codex (부분 수정 보조):** 자잘한 구문·타입 오류 수정 및 일부 코드 보완

### 배포 및 저장소 링크

| 구분 | 링크 |
| --- | --- |
| **최종 웹 서비스 (Vercel)** | `https://routefinder-client.vercel.app` |
| **Client 저장소 (GitHub)** | `https://github.com/hungry-sumin/RouteFinder` |
| **Server 저장소 (GitHub)** | `https://github.com/hungry-sumin/RouteFinder` |

> **배포 환경 안내 (Render Free Tier)**  
> 백엔드 API 서버는 **Render 무료 인스턴스(Free Tier)** 환경에 배포되어 있습니다. 일정 시간 미접속 후 첫 요청 시 서버 절전 해제로 인해 **초기 데이터 로딩에 약 30~50초가 소요될 수 있습니다.**

[GitHub 저장소 구조 안내 (Monorepo)]
프론트엔드(client/)와 백엔드(server/) 간의 API 인터페이스 일관성 유지 및 통합 버전 관리를 위해 단일 저장소(Monorepo) 구조로 구성하였습니다.

Client (/client): React + Vite + TypeScript 기반 독립 빌드 및 Vercel 배포
Server (/server): Node.js + Express 기반 독립 빌드 및 Render 배포
Database (/supabase): Supabase 스키마 및 보안 정책(RLS) 정의

각 디렉토리는 독립적인 package.json과 실행 환경을 갖추고 있으며, 실제 서비스 역시 프론트엔드와 백엔드가 분리 배포되어 연동됩니다.

---

## 2. 기술 스택 & 저장소 구조 (Monorepo)

본 프로젝트는 **React(Client) + Express BFF(Server) + Supabase(PostgreSQL / Auth / Realtime)** 3-Tier 아키텍처로 구성되어 있습니다.

### 기술 스택

- **Frontend (`client/`):** React 19, Vite, TypeScript, Tailwind CSS, TanStack React Query, React Hook Form, React Router, Axios, Kakao Maps JavaScript SDK (`clusterer`, `services`)
- **Backend (`server/`):** Node.js, Express, TypeScript, CORS, Rate Limiting (`express-rate-limit`), Jest + PGlite(SQL/트랜잭션 검증)
- **Database / Auth / Realtime (`supabase/`):** Supabase PostgreSQL, Supabase Auth (이메일·비밀번호 인증), Supabase Realtime (그룹 채팅 실시간 구독), RLS(Row Level Security) 및 원자적 RPC 트랜잭션

### 저장소 구조

```text
RouteFinder/
├── client/                  # React + Vite + TypeScript 프론트엔드
│   └── src/
│       ├── components/      # 지도(KakaoMapView), 메신저(MessengerPanel 등), 로그 모달, 관리자 탭 UI
│       ├── contexts/        # AuthContext(세션·계정 격리), MessengerContext(사이드 패널 뷰 상태)
│       ├── hooks/           # useKakaoMap, useRealtimeChat, useSpots, useCrewMetaMap
│       ├── pages/           # 암장(/spots), 내 등반(/dashboard), 공개 프로필(/users/:userId), 커뮤니티(/community), 관리자(/admin)
│       ├── routes/          # ProtectedRoute, AdminRoute 접근 제어 가드
│       ├── services/        # publicApi/authApi(http.ts), spotApi, submissionApi, communityApi, communityService, userProfileService
│       └── utils/           # parseTerrains(지형 파싱), spotFilter, crewMetaStorage, tagParser, climbingStats
├── server/                  # Express + TypeScript BFF API 서버
│   └── src/
│       ├── config/          # Supabase service_role 서버 전용 클라이언트
│       ├── middleware/      # JWT 검증(isAuthenticated), RBAC(requireAdmin), CORS, Rate Limit, 에러 핸들러
│       ├── routes/          # auth, users, spots, spot-submissions, groups, logs 라우터
│       ├── controllers/     # HTTP 요청/응답 매핑
│       ├── services/        # 입력값 화이트리스트 검증, 비즈니스 로직, DB RPC 호출
│       └── models/          # DB snake_case ↔ API camelCase 변환
└── supabase/                # 데이터베이스 스키마 및 초기 시드
    ├── schema.sql           # 테이블, RLS 정책, 가입 트리거, approve_climbing_spot 등 트랜잭션 RPC
    └── seed.sql             # 국내 주요 암벽등반지 초기 데이터
```

- **`client/`:** 사용자 인터페이스, Kakao Maps 시각화, React Query 캐싱, 메신저 사이드 패널 및 Supabase Realtime 채팅 구독을 담당합니다.
- **`server/`:** 매 보호 요청의 JWT 토큰 및 활성 계정 여부(`is_active`)를 검증하고, 입력값 화이트리스트 검증, Rate Limiting, 관리자 승인 RPC 호출 등 보안 경계(BFF)를 담당합니다.
- **`supabase/`:** 사용자·암장·제보·그룹·메시지·기록 테이블, 최소 권한 RLS 정책, 원자적 승인 트랜잭션 RPC 및 실시간 메시지 브로드캐스트를 담당합니다.

---

## 3. 핵심 기능 및 사용자 이용 가이드

### ① 암장 아카이브 (`/spots`, `/spots/:id`)
- **지역·지형 필터링:** 지역(`서울, 경기권`, `강원권`, `충청권`, `경상권`, `전라권`, `제주`) 및 암벽 지형(`슬랩`, `페이스`, `크랙`, `오버행`, `루프`, `침니` 복수 지형 파싱 지원)과 키워드 검색으로 암장을 탐색할 수 있습니다.
- **목록 보기 ↔ 카카오맵 전환:** 카드 목록과 Kakao Maps 마커 클러스터링 지도를 전환해 탐색할 수 있으며, 전환 시 `map.relayout()`과 중심좌표 보정이 동작합니다.
- **암장 상세 정보:** `/spots/:id`에서 난이도 범위, 특징 태그, 상세 설명, 주차 정보 및 개별 미니 지도를 확인할 수 있습니다.

### ② 내 등반 & 공개 프로필 (`/dashboard`, `/users/:userId`)
- **등반 기록 관리:** 방문 암장, 루트명, 난이도, 날짜, 메모, 완등 여부와 **선택적 이미지 첨부**(파일 업로드 또는 `https://` URL)로 기록을 추가·수정·삭제할 수 있습니다. 이미지가 없는 기록은 텍스트 영역이 카드 전체 너비로 확장됩니다.
- **등반 능력 및 공개 설정:** `등반 능력` 탭에서 `선등` / `선등 빌레이` / `후등 빌레이` 숙련도(`능숙`, `미숙`, `불가능`), 보유장비, 경력(활동 년수·특이사항)과 `내 등반 기록 타인 공개` 여부를 설정할 수 있습니다.
- **타인 공개 프로필 (`/users/:userId`):** 커뮤니티 게시글·댓글 또는 메신저 채팅방의 원형 프로필 아바타를 클릭하면 해당 사용자의 소속 단체(공식 인증 마크 포함), 등반 능력, 공개 허용된 등반 기록을 열람할 수 있습니다.
- **신규 암장 제보:** `신규 암장 제보` 탭에서 지도를 클릭해 좌표를 입력하고 신규 암장을 제보할 수 있습니다.

### ③ 커뮤니티 (`/community`, `/community/new`, `/community/:id`)
- **전체 / 단체 구분 필터:** `전체`, `단체`, `모집해요`, `질문해요`, `일상 나눠요`, `등반 공유해요` 탭을 제공하며, `단체` 탭에서는 내가 속한 단체 전용 게시판을 모아볼 수 있습니다.
- **공개 범위 및 단체 태그:** 글쓰기(`/community/new`)에서 `전체 공개` 또는 `단체만 보기`(소속 단체 전체 / 특정 단체 선택)를 설정할 수 있으며, 단체 전용 글은 비회원·미소속 사용자의 목록 및 상세 URL 직접 접근을 차단합니다.
- **댓글·대댓글 및 신고:** 게시글·댓글 작성자 아래에 빌레이 능력·경력 배지와 소속 단체가 자동 연동되며, 부적절한 게시글·댓글은 사유를 선택해 신고할 수 있습니다.

### ④ 등반 메신저 (우측 사이드 패널)
- **단체 (지속적 소속 모임):** 누구나 `단체 설정`에서 새 단체를 등록(인원 제한 없음)하고 자유/승인 가입 조건 및 **공식 단체 인증**을 신청할 수 있습니다.
  - 승인제 단체 신청 시 방장의 메신저 홈 상단에 빨간색 `승인 N` 배지가 표시되며, 배지 클릭 시 신청자 목록에서 프로필 확인 및 승인/거절을 처리할 수 있습니다.
  - 상단의 `소속 단체` 캡슐을 클릭하면 해당 단체의 커뮤니티 전용 게시판으로 바로 이동하며, 관리자 공식 인증 완료 시 단체명 앞에 **산 모양 마크**가 표시됩니다.
- **크루 (일회성 등반 단톡방):** 날짜·등반지(MAP 선택)·집합장소·시간·입장 코드로 크루를 모집하고 참여할 수 있습니다.
- **실시간 채팅 & `#암장명` 태그:** Supabase Realtime으로 실시간 메시지를 송수신하며, 채팅창에서 `#암장명` 자동완성 및 태그 클릭 시 암장 요약 카드와 상세 페이지 링크를 즉시 확인할 수 있습니다.

### ⑤ 관리자 콘솔 (`/admin`)
- **암장 제보 승인 대기:** 일반 사용자가 제보한 신규 암장의 지형 복수 선택 조정 후 원자적 트랜잭션(`approve_climbing_spot`)으로 승인하거나 거절·삭제할 수 있습니다.
- **등록 암장 관리:** 암장 신규 등록 및 부분 수정 시 `슬랩`, `페이스`, `크랙`, `오버행`, `루프`, `침니` 지형을 복수 선택할 수 있습니다.
- **공식 단체 인증 심사:** 공식 단체 인증을 신청한 단체의 소속·활동지역·증빙 메모를 검토해 승인 또는 거절합니다.
- **신고 관리 & 사용자 관리:** 커뮤니티에 접수된 게시글·댓글 신고 내역을 확인해 원글 이동, 신고 기각, 대상 삭제 조치를 수행하고 사용자 역할(`user`/`admin`)을 관리할 수 있습니다.

---

## 4. 로컬 개발 환경 실행 방법

### 사전 준비물
1. **Node.js 20.x 이상** (권장: Node.js 24.x) 및 `npm`
2. **Supabase 프로젝트:** `supabase/schema.sql` 실행 후 필요 시 `supabase/seed.sql` 적용
3. **Kakao Developers 앱 키:** JavaScript 앱 키 발급 및 플랫폼 Web 도메인에 로컬 주소(`http://127.0.0.1:5173`, `http://localhost:5173`) 등록

### 환경변수 설정

#### `server/.env`
```env
NODE_ENV=development
PORT=4000
CLIENT_URL=http://127.0.0.1:5173

SUPABASE_URL=https://your_project_id.supabase.co
SUPABASE_SECRET_KEY=your_supabase_secret_key
```

#### `client/.env`
```env
VITE_API_BASE_URL=http://127.0.0.1:4000
VITE_SUPABASE_URL=https://your_project_id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
VITE_KAKAO_MAP_APP_KEY=your_kakao_javascript_app_key
```

### 실행 명령어

터미널 2개를 열어 백엔드와 프론트엔드를 각각 실행합니다.

```bash
# 1. Backend BFF 서버 실행 (기본 포트: 4000)
cd server
npm install
npm run dev
```

```bash
# 2. Frontend 개발 서버 실행 (기본 포트: 5173)
cd client
npm install
npm run dev
```
