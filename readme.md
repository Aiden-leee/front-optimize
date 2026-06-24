# 대용량 커머스 어드민 대시보드 — 렌더링 성능 개선기

> 10,000건 상품을 다루는 관리자 화면의 **초기 로딩 지연·검색 입력 끊김**을
> 가상화 · 메모이제이션 · 코드 스플리팅으로 해결한 **Before(v1) → After(v2)** 케이스 스터디

`React 19 · TypeScript · Vite 7 · @tanstack/react-virtual · Recharts`

---

## 1. 프로젝트 개요

### 주제

커머스 셀러가 사용하는 **상품 관리 어드민 대시보드**. 상품 수가 수천~수만 건으로
늘어나면서 "관리자 화면이 버벅인다"는 전형적인 프론트엔드 성능 문제를 재현하고 해결한다.

### 기획 의도 (비즈니스 / 유저 관점)

- **비즈니스**: 관리자 도구의 체감 성능은 곧 셀러의 업무 효율. 화면이 1초만 늦어도
  대량 상품을 다루는 셀러의 이탈·CS 문의로 이어진다.
- **유저(셀러)**: "검색했을 때 바로 결과가 보이고, 스크롤이 끊기지 않는" 경험이 핵심.

### 왜 Before / After 구조인가

같은 기능을 **일부러 느리게 만든 v1**과 **최적화한 v2**로 나란히 구현해,
"무엇을 / 왜 / 어떻게 개선했고 / 결과가 얼마나 좋아졌는지"를 **수치로 증명**한다.

- `Before (v1)`: `/legacy` — 안티패턴 모음
- `After (v2)`: `/optimized` — 동일 기능, 최적화 적용

---

## 2. 주요 기능 (핵심 화면)

| 화면 | 경로 | 설명 |
|---|---|---|
| 개요 | `/` | 케이스 스터디 요약 + 두 버전 비교 진입점 |
| 상품 목록 (Before) | `/legacy` | 통계 · 카테고리별 차트 · 검색/필터/정렬 · 10,000행 테이블 (비최적화) |
| 상품 목록 (After) | `/optimized` | 동일 기능을 가상화·메모이제이션으로 재구현 |

핵심 화면인 **상품 목록**에 성능 개선 포인트를 집중했다:
대용량 테이블 렌더링, 실시간 검색/필터, 카테고리 통계 차트.

---

## 3. 기술적 의사결정 (왜 이 기술을 썼는가)

| 선택 | 이유 | 대안 대비 |
|---|---|---|
| **@tanstack/react-virtual** | 화면에 보이는 행만 렌더(윈도잉). 헤드리스라 마크업·스타일 자유도 높음 | `react-window`보다 동적 높이·가로/세로 지원이 유연 |
| **useDeferredValue** | 검색 입력(긴급)과 무거운 필터링(비긴급)을 React가 우선순위로 분리 | 수동 `setTimeout` 디바운스보다 React 동시성 모델에 자연스럽게 통합 |
| **React.memo + useMemo** | 데이터 생성/필터/정렬/통계 캐싱, 행 리렌더 차단 | 불필요한 재연산·재렌더 제거 |
| **React.lazy 코드 스플리팅** | 무거운 차트(Recharts)를 초기 경로에서 분리해 지연 로드 | 초기 임계 경로 JS 축소 |
| **Vite + Rollup visualizer** | 빠른 빌드 + 번들 구성 시각화로 최적화 근거 확보 | webpack 대비 설정 간결, 측정 도구 내장 |
| **TypeScript strict** | 대시보드 데이터 모델 타입 안전성, 유지보수성 | 런타임 오류를 컴파일 타임에 차단 |

---

## 4. 트러블슈팅 (문제 → 원인 → 해결 → 결과)

### 🔴 문제 1. 검색창에 타이핑하면 화면이 통째로 멈춘다

- **문제**: 검색어를 한 글자 입력할 때마다 수백 ms 동안 입력이 씹히고 UI가 얼어붙음.
- **원인 분석**:
  1. `generateProducts(10_000)`을 **컴포넌트 본문에서 매 렌더마다 재실행** → 렌더 1회당
     데이터 생성+필터+정렬 연산 반복.
  2. 10,000개 행 전체가 DOM에 그대로 존재 → 상태 변경 시 React가 거대한 트리를 재조정.
- **해결**:
  - 데이터 생성을 `useMemo(() => generateProducts(10_000), [])`로 **최초 1회**만.
  - 필터/정렬/통계를 `useMemo`로 의존성 기반 캐싱.
  - 검색 입력에 `useDeferredValue`를 적용해 타이핑과 필터링을 분리.
- **결과**: 렌더 1회당 데이터 연산 비용 **2.03ms → 0.54ms (73% ↓)** _(`npm run bench` 실측)_.
  브라우저에서는 거대 트리 재조정까지 사라져 체감 개선은 이보다 훨씬 큼.

### 🔴 문제 2. 첫 진입 시 스크롤이 끊기고 메모리가 치솟는다

- **문제**: 페이지 진입 직후 스크롤이 버벅이고, 탭 메모리 사용량이 비정상적으로 큼.
- **원인 분석**: 10,000행 × 행당 약 11개 엘리먼트 → **약 110,000개 DOM 노드**를 한 번에
  생성. 레이아웃/페인트 비용과 메모리 점유가 폭증.
- **해결**: `@tanstack/react-virtual`로 **뷰포트에 보이는 ~24행만 렌더**(overscan 포함).
  스크롤 시 DOM 노드를 재활용.
- **결과**: 테이블 DOM 노드 **약 110,000개 → 약 260개 (약 99.8% ↓)**
  _(아래 6번 가이드의 한 줄 명령으로 직접 확인 가능)_.

### 🔴 문제 3. 썸네일 10,000장을 한 번에 DOM에 올리고 디코딩한다

- **문제**: 진입과 동시에 보이지도 않는 썸네일까지 전부 `<img>`로 존재 → 디코딩·메모리
  점유 폭증, (원격 이미지일 경우) 수천 건의 네트워크 요청·대역폭 낭비.
- **원인 분석**: 모든 `<img>`가 즉시(eager) 렌더·디코딩. 화면 밖 이미지도 동일하게 처리.
- **해결**: 가상화로 실제 보이는 이미지만 DOM에 두고, `loading="lazy"` + `decoding="async"`로
  화면 밖 리소스 페치/디코딩을 지연.
- **결과**: 동시 렌더되는 `<img>` 엘리먼트 **약 10,000개 → 약 24개 (약 99.8% ↓)**
  _(데모는 외부 의존 없는 로컬 SVG 썸네일 사용. 원격 CDN 이미지였다면 초기 요청도
  ~10,000건 → ~24건으로 감소)_ _(6번 E에서 직접 확인 가능)_.

### 🔴 문제 4. 무거운 차트 라이브러리가 초기 로딩을 막는다

- **문제**: 화면 첫 페인트 전에 차트 라이브러리(Recharts)까지 모두 받아야 함.
- **원인 분석**: `import { BarChart } from 'recharts'`를 모듈 최상단에서 **정적 import** →
  Recharts(gzip 102KB)가 경로 진입 임계 경로에 포함.
- **해결**: 차트를 `CategoryChart.tsx`로 분리하고 `React.lazy`로 **동적 import** → Recharts를
  별도 청크로 분리해 첫 페인트 이후 로드.
- **결과**: 경로 첫 페인트에 필요한 JS **약 180.8KB → 86.2KB gzip (약 52% ↓)**
  _(`npm run build`의 청크 크기 기준, 아래 5번 표)_.

---

## 5. 결과 — 수치 요약

> ✅ = 이 저장소에서 **실측/산출된 값** (재현 명령 포함)
> 📋 = 환경 의존 런타임 지표 → **직접 측정 가이드(6번)** 제공

### 성능 (Performance)

| 지표 | Before (v1) | After (v2) | 개선 | 출처 |
|---|---|---|---|---|
| ✅ 렌더 1회당 데이터 연산 | 2.03 ms | 0.54 ms | **73% ↓** | `npm run bench` |
| ✅ 테이블 DOM 노드 | ~110,000 | ~260 | **약 99.8% ↓** | 코드 산출 / 6번 검증 |
| ✅ 동시 렌더 `<img>` 엘리먼트 | ~10,000 | ~24 | **약 99.8% ↓** | 가상화+lazy, 6번 검증 |
| 📋 LCP (최대 콘텐츠풀 페인트) | 측정 | 측정 | — | Lighthouse |
| 📋 INP (입력 반응성) | 측정 | 측정 | — | DevTools Performance |
| 📋 스크롤 FPS | 측정 | 측정 | — | DevTools Rendering |
| 📋 JS 힙 메모리 | 측정 | 측정 | — | DevTools Memory |

### 비용 (Cost)

| 지표 | Before (v1) | After (v2) | 개선 | 출처 |
|---|---|---|---|---|
| ✅ 경로 첫 페인트 임계 JS (gzip) | ~180.8 KB | ~86.2 KB | **약 52% ↓** | `npm run build` |
| ✅ Recharts 로딩 시점 | 임계 경로(차단) | 첫 페인트 이후(지연) | 차단 제거 | 코드 스플리팅 |
| 📋 월 CDN 전송 비용 | 산식 제공 | 산식 제공 | — | 6번 가이드 |

### 생산성 (Productivity)

| 지표 | 값 | 출처 |
|---|---|---|
| ✅ 클린 빌드 시간 | **1.65s** (tsc + vite) | `time npm run build` |
| ✅ 번들 분석 자동화 | `npm run measure` 한 번으로 청크/LOC 집계 | scripts/measure.mjs |
| ✅ 성능 회귀 벤치 자동화 | `npm run bench` | scripts/bench.mjs |
| ✅ 결정론적 목업 데이터 | 시드 고정으로 측정 재현성 확보 | data/products.ts |

### 유지보수성 (Maintainability)

| 지표 | 값 | 출처 |
|---|---|---|
| ✅ ESLint 에러 | **0 errors** | `npm run lint` |
| ✅ TypeScript strict | 전체 strict 모드, 빌드 타입 에러 0 | `tsc -b` |
| ✅ 관심사 분리 | 행(`ProductRow`)·차트(`CategoryChart`)·데이터·포맷 유틸 모듈화 | src/ 구조 |
| ✅ 재사용 가능한 행 컴포넌트 | `React.memo`로 격리되어 단위 테스트·재사용 용이 | features/optimized |

---

## 6. 수치 측정 가이드 (📋 항목 재현 방법)

### 0) 준비

```bash
npm install
npm run build
npm run preview   # http://localhost:4173
```

### A) Lighthouse — LCP / 성능 점수

1. Chrome 시크릿 창에서 `http://localhost:4173/legacy` 접속
2. DevTools(F12) → **Lighthouse** 탭 → Mode: Navigation, Device: Desktop → 분석
3. `Performance` 점수와 `LCP`, `Total Blocking Time` 기록
4. `http://localhost:4173/optimized`에서 동일 반복 → 두 값 비교

   CLI로도 가능:

```bash
npx lighthouse http://localhost:4173/legacy --preset=desktop --view
npx lighthouse http://localhost:4173/optimized --preset=desktop --view
```

> 공정 비교를 위해 같은 기기·같은 네트워크 throttling(예: "No throttling" 또는 동일 설정)에서 측정.

### B) INP / 입력 반응성 — Performance 패널

1. DevTools → **Performance** → CPU: `4x slowdown`으로 설정(저사양 환경 모사)
2. 녹화 시작 → 검색창에 "프리미엄" 빠르게 타이핑 → 녹화 중지
3. `Interactions` 트랙에서 입력 지연(ms)과 메인 스레드 Long Task 길이 확인
4. `/legacy`와 `/optimized` 각각 측정해 비교

### C) 스크롤 FPS

1. DevTools → `Cmd/Ctrl+Shift+P` → "Show Rendering" → **Frame Rendering Stats** 켜기
2. 테이블을 빠르게 스크롤하면서 FPS 관찰 (`/legacy` vs `/optimized`)

### D) DOM 노드 수 (✅ 빠른 검증)

각 화면 콘솔에서:

```js
document.querySelectorAll('.table-body *').length
```

### E) 동시 렌더 `<img>` 엘리먼트 수 (✅ 빠른 검증)

각 화면 콘솔에서:

```js
document.querySelectorAll('.table-body img').length
```

(`/legacy`는 약 1만 개, `/optimized`는 약 24개. 원격 CDN 이미지를 쓰는 실제
서비스라면 Network 탭의 `Img` 요청 수도 같은 비율로 줄어든다.)

### F) JS 힙 메모리

DevTools → **Memory** → "Heap snapshot" → 각 화면에서 스냅샷 후 `Size` 비교

### G) Core Web Vitals 값 콘솔에서 바로 보기

앱이 `window.__WEB_VITALS__`에 수집한다. 콘솔에서:

```js
copy(window.__WEB_VITALS__)   // LCP, INP, CLS, FCP, TTFB
```

### H) CDN 전송 비용 산식 (비용 수치화)

```
월 전송량(GB) = 초기 임계 JS(gzip, GB) × 월 방문수
월 비용($)   = 월 전송량(GB) × CDN 단가($/GB)

예) 월 100,000 방문, CDN $0.10/GB 가정
 Before: 0.0001808 GB × 100,000 = 18.08 GB → $1.81
 After : 0.0000862 GB × 100,000 =  8.62 GB → $0.86
 → 초기 JS 전송 비용 약 52% 절감 (트래픽이 커질수록 절감액 증가)
```

> 실 서비스의 월 방문수·CDN 단가를 대입해 갱신하기.

---

## 7. 실행 방법

```bash
npm install          # 의존성 설치
npm run dev          # 개발 서버 (HMR)
npm run build        # 프로덕션 빌드 (tsc + vite)
npm run preview      # 빌드 결과 미리보기 (:4173)
npm run lint         # ESLint
npm run measure      # 번들 청크 크기(raw/gzip) + LOC 집계
npm run bench        # 렌더 1회당 데이터 연산 비용 벤치
npm run build:analyze # 번들 트리맵(stats.html) 생성
```

## 8. 폴더 구조

```
src/
├─ pages/Home.tsx                 # 개요 랜딩
├─ features/
│  ├─ legacy/LegacyDashboard.tsx  # Before(v1) — 안티패턴
│  └─ optimized/
│     ├─ OptimizedDashboard.tsx   # After(v2) — 최적화 본체
│     ├─ ProductRow.tsx           # React.memo 행 컴포넌트
│     └─ CategoryChart.tsx        # 코드 스플리팅된 차트
├─ data/products.ts               # 결정론적 대용량 목업 생성기
├─ lib/{format,webVitals}.ts      # 포맷 유틸 / Web Vitals 수집
scripts/
├─ measure.mjs                    # 번들·LOC 측정 자동화
└─ bench.mjs                      # 연산 비용 벤치 자동화
```
