# Routefinder (루트파인더) Project Guidelines

> **AI Agent Instruction (for Antigravity & Gemini):**
> 이 문서는 **Routefinder** 웹 애플리케이션의 공식 아키텍처, 기능 명세, 보안 규칙 및 검증 절차를 정의합니다. 코드를 생성하거나 수정할 때 반드시 아래의 **3-Tier 하이브리드 구조(React Client + Express BFF Server + Supabase)**와 **보안·검증 규칙**을 최우선으로 준수하세요.

---

## 1. Project Overview
- **Service Name:** Routefinder (루트파인더)
- **Tagline:** "찾고, 모이고, 기록하다: 암벽등반가를 위한 올인원 커뮤니티"
- **Purpose:** 웹 프로젝트 수업 평가 기준(인증/인가, 트랜잭션, 보안, 테스트)을 충족하는 국내 암벽등반 동호인 통합 플랫폼 구축
- **Core Problems & Solutions:**
  - **정보 파편화 해결:** 블로그·SNS에 흩어진 전국 암벽등반지 위치 및 난이도·지형 정보를 통합 구축하여 지도 위에 시각화
  - **신뢰할 수 있는 데이터 관리:** 일반 사용자 제보(`spot_submissions`)와 관리자 검수·승인 트랜잭션(`climbing_spots`)을 분리하여 데이터 무결성 확보
  - **소통 피로 해결:** 소규모 등반 그룹 생성 + 실시간 메신저 + `#태그` 기반 등반지 정보 즉시 호출 기능 결합
- **Target KPI:** 정보 탐색 시간 단축, 제보 데이터 정확도 향상, 동호인 그룹 생성 및 활성화

---

## 2. Tech Stack & System Architecture

본 프로젝트는 **React(Client) + Express(BFF Server) + Supabase(PostgreSQL / Auth / Realtime)**의 3-Tier 하이브리드 아키텍처를 따릅니다.

- **Frontend (`client/` — Vercel 배포):**
  - React + Vite + TypeScript (`strict: true`)
  - 상태 및 서버 데이터 캐시: `@tanstack/react-query`, React Context (`AuthContext`)
  - 폼 및 라우팅: `react-hook-form`, `react-router-dom`
  - HTTP 통신: `axios` (`publicApi`와 Bearer 토큰 자동 첨부 인터셉터가 적용된 `authApi` 분리)
  - 지도 API: Kakao Maps JavaScript API (암벽등반지 마커, 클러스터링, 위치 탐색)
- **Backend (`server/` — Render 배포):**
  - Node.js 24.x + Express + TypeScript
  - 역할: 매 보호 요청의 JWT 검증(`supabase.auth.getUser`), `public.profiles` 기반 활성 상태·역할(RBAC) 검사, 입력값 화이트리스트 검증, Rate Limiting, DB RPC 트랜잭션 호출
- **Database & Auth (`supabase/` — Supabase):**
  - **Auth:** **이메일·비밀번호 회원가입 및 로그인만 지원** (Google·네이버·카카오 등 소셜 로그인은 지원하지 않음)
  - **PostgreSQL:** `profiles`, `climbing_spots`, `spot_submissions`, `groups`, `group_members`, `messages`, `climbing_logs`
  - **Realtime:** 그룹 메신저(`messages`) 실시간 구독 전용 (엄격한 RLS 정책 하에 동작)
- **Package Manager:** `npm` 전용 (`package-lock.json`만 유지하며 `pnpm`, `yarn` 등 타 lockfile 생성 금지)

### Recommended Repository Structure
```text
├── client/                        # Frontend (React + Vite + TypeScript)
│   ├── public/
│   ├── src/
│   │   ├── components/            # 공통 UI 및 도메인 컴포넌트 (map, chat, log, auth, admin)
│   │   ├── pages/                 # 라우트 페이지 (Home/Map, List, Detail, SubmitSpot, GroupChat, Dashboard, Admin)
│   │   ├── contexts/              # AuthContext (세션 복원, 계정 전환 시 캐시 초기화)
│   │   ├── routes/                # ProtectedRoute, AdminRoute 접근 제어 가드
│   │   ├── services/              # http.ts (publicApi/authApi), spotApi.ts, authApi.ts, submissionApi.ts
│   │   ├── hooks/                 # 커스텀 훅 (useKakaoMap, useRealtimeChat 등)
│   │   ├── config/                # supabase.ts (브라우저 Auth SDK 초기화)
│   │   ├── types/                 # 도메인 및 API 응답 TypeScript 인터페이스
│   │   └── utils/                 # #키워드 안전 파서, 난이도 필터, errorMessage.ts
│   ├── tests/                     # 클라이언트 단위/상태 테스트
│   ├── vercel.json                # SPA 라우팅 rewrite 및 보안 헤더 설정
│   └── .env.example
├── server/                        # Backend BFF (Express + TypeScript)
│   ├── src/
│   │   ├── config/                # supabase.ts (persistSession: false 서버 전용 클라이언트)
│   │   ├── middleware/            # auth.middleware.ts (isAuthenticated, requireAdmin), rateLimit, error, notFound
│   │   ├── routes/                # auth, users, spots, submissions, groups, logs 라우터
│   │   ├── controllers/           # HTTP 요청/응답 매핑
│   │   ├── services/              # 비즈니스 로직, 입력값 화이트리스트 검증, RPC 호출
│   │   ├── models/                # DB snake_case ↔ API camelCase 변환 모델
│   │   ├── types/                 # database.types.ts, auth.types.ts (Express Request.auth 확장)
│   │   └── utils/                 # httpError.ts, asyncHandler.ts, input.ts (런타임 검증기)
│   ├── scripts/                   # check-db.ts, change-user-type.ts (초기 관리자 승격 CLI)
│   ├── tests/                     # api.test.ts, services.test.ts, schema.postgres.ts (PGlite SQL 검증)
│   ├── server.ts                  # Express 엔트리포인트
│   └── .env.example
├── supabase/
│   ├── schema.sql                 # 테이블, 인덱스, 트리거, 트랜잭션 RPC, 권한(REVOKE/GRANT) 및 RLS 정책
│   └── seed.sql                   # 초기 국내 암벽등반지 데이터 (멱등성 보장)
└── GEMINI.md                 # AI 에이전트 프로젝트 지침서
```

---

## 3. Core User Flow & Functional Specs

사용자는 **[STEP 1 등반지 탐색 → STEP 2 신규 등반지 제보 → STEP 3 동호인 모집 및 실시간 채팅 → STEP 4 등반 기록 작성]** 흐름으로 이용하며, **관리자(`admin`)**는 제보 검수 및 사용자 역할을 관리합니다.

1. **인증 및 세션/계정 관리 (Email Auth Only)**
   - 이메일·비밀번호 기반 회원가입(`signUp`) 및 로그인(`signInWithPassword`)만 구현합니다. (소셜 OAuth 버튼/콜백 제외)
   - 새로고침 시 브라우저 SDK 세션을 복원한 뒤 반드시 Express `GET /api/auth/me`를 호출해 서버가 검증한 `AppUser`(`id`, `userType`, `isActive`)를 확정합니다.
   - 로그아웃 또는 계정 전환 시 `queryClient.clear()`로 이전 사용자의 조회 캐시를 즉시 폐기하고, 비동기 요청 세대(`generation` 카운터)를 비교해 늦게 도착한 이전 계정의 응답이 화면을 덮어쓰지 않도록 방어합니다.
   - 내 정보(`/dashboard`)에서 표시 이름·아바타 URL 수정, 비밀번호 변경, 계정 비활성화(`is_active = false`)를 지원합니다.

2. **등반지 검색 및 지도 탐색 (Map & Filtering)**
   - Kakao Maps 기반 전국 암벽등반지 마커 표시, 클러스터링 및 상세 정보 조회(`GET /api/spots`, `GET /api/spots/:id`, `GET /api/spots/popular`).
   - 난이도(V0~V10 / 5.9~5.14), 지형(자연암벽, 실내볼더링, 리드 등), 지역별 필터링 지원.

3. **신규 등반지 제보 및 관리자 승인 트랜잭션 (RBAC & Transaction)**
   - **일반 사용자 제보 (`ProtectedRoute`):** 로그인한 사용자가 신규 등반지 정보(이름, 위치/좌표, 난이도, 지형, 설명)를 제출(`POST /api/spot-submissions`)합니다. 제보자 ID·이름·이메일은 클라이언트 입력값이 아닌 서버가 검증한 `req.auth`에서 강제 기록합니다.
   - **관리자 검수 및 승인 (`AdminRoute`):** 관리자가 대기 중인 제보를 조회(`GET /api/spot-submissions`)하고 승인(`POST /api/spot-submissions/:id/approve`) 또는 거절(`PUT /api/spot-submissions/:id`)합니다.
   - **원자적 승인 처리:** 승인 시 PostgreSQL RPC 함수(`approve_climbing_spot`)가 `FOR UPDATE` 행 잠금과 `UNIQUE(source_submission_id)` 제약 하에 **등반지 테이블(`climbing_spots`) INSERT와 제보 상태(`approved`) UPDATE를 단일 트랜잭션**으로 처리합니다. 중간 실패 시 전체 롤백되며, 이미 승인된 건의 재요청은 중복 생성 없이 기존 등록 등반지를 반환합니다.
   - **관리자 전용 CRUD 및 역할 관리:** 관리자는 등반지를 직접 생성·수정·삭제할 수 있으며, 사용자 목록 조회 및 `user`/`admin` 역할 변경(`set_user_type` RPC)을 수행합니다. 마지막 활성 관리자의 권한 해제나 계정 비활성화는 DB 락을 통해 `409 Conflict`로 차단합니다.

4. **그룹 메신저 및 `#` 등반지 태그 연동 (Realtime Chat)**
   - 등반 목적·일정별 소규모 동호인 그룹 생성 및 참여.
   - Supabase Realtime을 활용한 그룹 내 실시간 채팅 메시지 송수신.
   - 채팅 입력창 내 `#등반지명` 자동완성 및 메시지 내 `#태그` 클릭 시 해당 등반지의 요약 카드(위치, 난이도, 지도 포커싱 이동) 즉시 호출.

5. **등반 기록 (Climbing Log)**
   - 완등 루트, 난이도, 메모, 인증 이미지 URL 기록 작성 및 본인 프로필 아카이빙.

---

## 4. API Specification (Express BFF Server)

| 구분 | Method & Endpoint | 접근 권한 | 설명 |
| --- | --- | --- | --- |
| **Health** | `GET /health` | 공개 | 서버 상태 확인 (`{"status":"ok"}`) |
| **Auth/User** | `GET /api/auth/me` | 로그인 (`isAuthenticated`) | 토큰 검증 후 현재 활성 사용자 프로필 반환 |
| **User** | `PUT /api/users/profile` | 본인 (`isAuthenticated`) | 본인 `name`, `avatar`만 화이트리스트 수정 |
| **User** | `DELETE /api/users/account` | 본인 (`isAuthenticated`) | 계정 비활성화 (`deactivate_account` RPC) |
| **Admin** | `GET /api/users/all` | 관리자 (`requireAdmin`) | 활성 사용자 목록 조회 |
| **Admin** | `PUT /api/users/:userId/type` | 관리자 (`requireAdmin`) | 사용자 역할 변경 (`set_user_type` RPC, 마지막 관리자 보호) |
| **Spots** | `GET /api/spots`, `/popular`, `/:id` | 공개 | 승인된 등반지 목록, 인기순, 상세 조회 |
| **Admin** | `POST /api/spots`, `PUT·DELETE /:id` | 관리자 (`requireAdmin`) | 등반지 직접 생성, 부분 수정(생략 필드 보존), 삭제 |
| **Submit** | `POST /api/spot-submissions` | 로그인 (`isAuthenticated`) | 신규 등반지 제보 등록 (`req.auth` 기반 제보자 귀속) |
| **Admin** | `GET /api/spot-submissions` | 관리자 (`requireAdmin`) | 제보 목록 조회 (상태별 필터) |
| **Admin** | `POST /api/spot-submissions/:id/approve` | 관리자 (`requireAdmin`) | 제보 승인 및 등반지 등록 원자적 트랜잭션 RPC |
| **Admin** | `PUT·DELETE /api/spot-submissions/:id` | 관리자 (`requireAdmin`) | 제보 거절(`status: 'rejected'`) 및 삭제 |
| **Group/Log** | `/api/groups/*`, `/api/logs/*` | 로그인 (`isAuthenticated`) | 그룹 생성/가입/탈퇴 및 등반 기록 관리 (작성자/멤버 검증) |

---

## 5. Security & Database Rules (보안 옵션 B 적용)

### 5-1. 비밀키 격리 및 외부 API 키 도메인 잠금
- **Server Secret Isolation:** `SUPABASE_SECRET_KEY` (`sb_secret_*`)는 오직 Express 서버 환경변수(`server/.env`, Render)에만 저장합니다. 절대 프론트엔드 코드(`VITE_*`), Git 저장소, API 응답, 에러 로그에 노출하지 않습니다.
- **Client Environment Variables:** `client/.env`에는 공개 가능한 `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_KAKAO_MAP_APP_KEY`만 포함합니다. 실제 `.env` 및 `.env.local`은 `.gitignore`에 등록하고, 키 값을 비운 `.env.example`만 커밋합니다.
- **Kakao Maps API 키 도메인 화이트리스트:** 브라우저에 노출되는 `VITE_KAKAO_MAP_APP_KEY` 도용을 막기 위해 카카오 개발자 콘솔의 **Web 사이트 도메인**에 로컬 주소(`http://127.0.0.1:5173`)와 실제 Vercel 배포 도메인만 엄격히 등록합니다.

### 5-2. 데이터베이스 권한 격리 및 Zero-Trust RLS
- **핵심 업무 테이블의 브라우저 직접 접근 차단:**
  - `profiles`, `climbing_spots`, `spot_submissions` 테이블은 `ENABLE ROW LEVEL SECURITY` 설정과 함께 `REVOKE ALL ON TABLE ... FROM anon, authenticated;`를 적용하고, 오직 Express 서버가 사용하는 `service_role`에만 권한을 부여합니다. 브라우저에서 PostgREST로 직접 테이블을 조회·변조하는 우회 경로를 원천 차단합니다.
- **Realtime 채팅 및 기록 테이블의 엄격한 RLS (IDOR 방어):**
  - 실시간 구독이 필요한 `messages`, `group_members`, `groups`, `climbing_logs` 테이블은 `anon` 접근을 차단하고 `authenticated` 사용자에게 최소 권한 RLS 정책을 적용합니다.
  - 특히 `messages`의 `SELECT`·`INSERT` 정책에는 반드시 `EXISTS (SELECT 1 FROM public.group_members WHERE group_id = messages.group_id AND user_id = auth.uid())` 조건을 강제하여 **가입하지 않은 그룹의 채팅을 구독하거나 열람하는 IDOR 취약점을 차단**합니다.
- **권한 상승(Privilege Escalation) 차단 & 스키마 하이재킹 방어:**
  - 회원가입 시 실행되는 트리거(`handle_new_user`)는 클라이언트가 전송한 `raw_user_meta_data`의 역할 값을 무시하고 무조건 `user_type = 'user'`로 삽입합니다.
  - 모든 PostgreSQL 트리거 및 RPC 함수 선언 시 반드시 `SET search_path = ''`를 명시하고 테이블명을 `public.<table_name>` 형태로 참조합니다.
  - 비밀번호 해시·솔트·토큰은 Supabase Auth(`auth.users`)에만 위임하며 `public` 스키마에 절대 중복 저장하지 않습니다.

### 5-3. Express API 보안 하드닝 및 입력값 화이트리스트
- **CORS 및 Payload 제한:** Express `cors` 미들웨어는 `CLIENT_URL` 환경변수에 등록된 출처와 `Content-Type`, `Authorization` 헤더만 허용(`credentials: false`)합니다. `express.json({ limit: '100kb' })`로 과도한 본문 전송을 차단합니다.
- **Rate Limiting:** 제보 생성, 메시지 전송, 주요 쓰기 엔드포인트에 `express-rate-limit`을 적용하여 매크로 도배 및 무차별 요청을 방어합니다.
- **엄격한 입력값 화이트리스트 검증 (`server/src/utils/input.ts`):**
  - 컨트롤러의 `req.body`를 그대로 DB `.insert()`나 `.update()`에 넘기지 않습니다. 서비스 계층에서 허용된 필드만 선별 추출하고 길이·타입·범위를 검증합니다.
  - 이미지 URL(`avatar`, `image` 등) 입력 시 `https://` 프로토콜만 허용하여 `javascript:` 스킴 기반 XSS 및 내부망 SSRF를 차단합니다.
  - 부분 수정(`PUT`) 시 클라이언트가 생략(`undefined`)한 필드는 덮어쓰지 않고 기존 DB 값을 보존합니다.
- **비활성 계정 즉시 차단:** `isAuthenticated` 미들웨어는 매 요청마다 `profiles.is_active`를 확인하여 비활성화된 계정의 잔여 JWT 토큰 요청을 `403 Forbidden`으로 즉시 거절합니다.

### 5-4. 프론트엔드 XSS 및 보안 헤더 방어
- **안전한 `#태그` 렌더링:** 채팅 메시지 내 `#등반지명` 파싱 시 `dangerouslySetInnerHTML` 사용을 금지하고, 정규식 분할 후 안전한 React 컴포넌트 배열 매핑으로 렌더링합니다.
- **보안 응답 헤더 (`vercel.json`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` 헤더를 설정하여 클릭재킹과 MIME 스니핑을 방지합니다.

---

## 6. Error Handling & Verification Workflow

- **일관된 에러 처리:**
  - 서버는 `HttpError(statusCode, message)`와 공통 `errorHandler` 미들웨어를 통해 일관된 JSON(`{ success: false, message, error: { message } }`)으로 응답하며, 프로덕션 환경에서 스택 트레이스나 내부 DB 오류 원문을 노출하지 않습니다.
  - 클라이언트는 Axios 인터셉터 및 React Query의 `isLoading`, `isError`, 빈 상태(Empty State)를 처리하고 `react-toastify`로 사용자에게 명확한 피드백을 제공합니다.
- **자동화 테스트 (`server/tests/`):**
  - **API 권한 테스트 (`api.test.ts`):** 비로그인(`401`), 일반 사용자(`403`), 관리자(`200/201/204`), 비활성 계정(`403`) 접근 제어 및 CORS 사전 요청 검증.
  - **서비스 입력 테스트 (`services.test.ts`):** 입력값 화이트리스트, 부분 수정 시 생략 필드 보존, 제보자/역할 위조 무시 검증.
  - **SQL·트랜잭션 테스트 (`schema.postgres.ts` — PGlite):** 가입 트리거 권한 위조 차단, `anon`/`authenticated` 직접 접근 차단(`42501`), 제보 승인 RPC의 원자적 롤백 및 중복 승인 멱등성, 마지막 관리자 강등/비활성화 차단(`LAST_ADMIN`) 검증.
- **코드 변경 후 필수 검증 절차:**
  기능을 추가하거나 수정한 뒤에는 반드시 아래 명령어를 실행하여 무결성을 확인합니다.
  - **Client:** `npm run typecheck` → `npm run lint` → `npm run build`
  - **Server:** `npm run typecheck` → `npm test` (Jest + PGlite SQL 테스트) → `npm run build`