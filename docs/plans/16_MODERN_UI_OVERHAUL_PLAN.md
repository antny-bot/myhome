---
tags: [ui, ux, dashboard, responsive, bento-grid, modal, skeleton, scroll-loading, animation]
---

# MyHome 모던 UI/UX 전면 개편 및 정보 위계 재설계 계획 (Phase 16)

- **작성일**: 2026-12-05
- **작업 브랜치**: `feat/modern-ui-overhaul`
- **대상 패키지**: `packages/dashboard` (프론트엔드 전 페이지 및 공통 UI 시스템) + `docs/05_DESIGN.md`
- **핵심 목표**:
  1. **모바일(`< 768px`) · 태블릿(`768~1023px`) · PC(`>= 1024px`) 3단계 반응형 정립**으로 중간 태블릿 구간의 레이아웃 공백 해소
  2. **최신 UI 기법 전면 내재화**: 비대칭 **Bento Grid**, GPU 가속 **Stagger 등장 모션**, `IntersectionObserver` 기반 **Scroll-loading**, 레이아웃 밀림(CLS) 없는 맞춤형 **Skeleton UI**
  3. **정보 위계 다이어트 (Progressive Disclosure)**: 사용자가 즉시 확인해야 할 핵심 지표·차트·목록은 첫 화면에 바로 배치하고, 빈번하지 않은 상세 필터·위저드 폼·프리셋·관리 도구·연동 가이드는 **반응형 모달(`ResponsiveModal`: PC 중앙 모달 / 모바일 바텀시트)**로 분리

---

## 1. 코드 레벨 전수 감사 요약 (현황 및 문제점)

### 1.1 전역 공통 인프라 결함
1. **태블릿 브레이크포인트 부재 (`src/useBreakpoint.ts`)**: `isMobile(< 768)`만 존재하고 `isTablet(768~1023)` / `isDesktop(>= 1024)` 판정이 없어, 태블릿 구간에서 사이드바는 접히지만 본문은 데스크톱 다열 테이블(가로 잘림) 또는 1열 세로 스택(공간 낭비) 양극단으로 동작함.
2. **모달 Portal 누락 및 파편화 (`Modal.tsx`, `BottomSheet.tsx` 외)**:
   - 기본 `Modal`·`BottomSheet`에 `createPortal(..., document.body)`가 적용되지 않아 부모의 `transform`(`animate-fade-in-up`) 영향권에 놓일 위험이 있음.
   - `InsightTab`, `ActivityLogDetailModal`, `RowDetailModal`, `TelegramGuideModal` 등이 독자적인 `fixed inset-0` 마크업을 중복 구현하고 있으며, `RuleList`, `SettingsMcpSection`, `useDatabaseAdmin` 곳곳에 브라우저 기본 `window.confirm` / `alert` / `prompt`가 남아 있음.
3. **미작동 Dead CSS 애니메이션 (`tailwind.config.js`, `styles.css`)**:
   - `tailwindcss-animate` 플러그인이 미설치 상태임에도 컴포넌트 다수에 `animate-in fade-in slide-in-from-* zoom-in-95` 클래스가 선언되어 실제로는 동작하지 않음.
   - 순차 등장(Stagger) 모션은 `Login.tsx` 단 1곳에만 수동 구현되어 있음.
4. **Skeleton 프리미티브 전무 & 빈 상태 깜빡임(Flash of Empty State)**:
   - 전용 `Skeleton` 컴포넌트가 없어 로딩 시 원형 스피너만 노출되거나 높이가 급변(CLS)함.
   - 특히 `RulesPage`(`state === undefined`), `SettingsMcpSection`(초기 토큰 로딩), `DbGeocodeTab`(`loadingPending` 미반영)에서 로딩 중임에도 `"등록된 규칙이 없습니다"` / `"발급된 토큰이 없습니다"` / `"미확보 단지가 없습니다"`가 먼저 표시되는 UX 버그가 존재함.
5. **Scroll-loading 편중**:
   - `IntersectionObserver` 기반 점진 스크롤 로딩이 `ComplexListSection`의 모바일 플로우 모드 단 1곳에만 구현되어 있음.
   - 태블릿/PC 단지 목록은 여전히 구식 페이지네이션(`10/20/50개씩` 셀렉트 + 페이지 번호 버튼)을 쓰며, `ComplexRecentTradesTable`, `DbSqlConsoleTab`(대량 쿼리 시 프리징 위험), `DbAuctionTab` 등은 전체 행을 일괄 마운트함.

### 1.2 페이지별 화면 과밀(복잡도) 핵심 원인
| 페이지 | 현재 화면을 복잡하게 만드는 상시 노출 요소 | 개편 방향 (핵심 노출 vs 모달 분리) |
|---|---|---|
| **단지 지도** (`pages/map`) | 지역 칩 + 검색 + 동 칩 + **`ComplexMetaFilterBar`(세대수·연식·주차)** + 경매토글 + 정렬 + 페이지수 + 배치 수집 버튼이 좌측 상단 절반을 점유 | **화면**: 지역·검색·동 칩·정렬·스크롤 리스트 & 지도<br>**모달**: `[상세 필터]`(`ComplexMetaFilterBar` + 경매 조건) 모달 분리 + 활성 조건 요약 칩만 표시, 배치 수집은 헤더 관리 메뉴로 축소 |
| **실거래 분석** (`pages/graph`) | `FilterPanel`에 프리셋 관리 + 지역 + 단지 + 면적 직접 입력 + 기간 + **`ComplexMetaFilterBar`**가 3~4줄로 펼쳐짐. `StationSearchCard`에 Geocode 관리 카드 인라인 노출. `InsightTab` 상단에 대형 프롬프트 빌더 + 수동 등록 폼이 리포트 목록을 밀어냄 | **화면**: 핵심 1줄 필터 바(지역·단지·기간·조회) + 활성 조건 칩 + 차트/리포트 본문<br>**모달**: ① `[상세 조건 · 프리셋 · 단위]` 모달, ② 역세권 `[좌표 캐싱 설정]` 모달, ③ AI 인사이트 `[프롬프트 빌더 / 수동 등록]` 모달 |
| **알림 규칙** (`pages/rules`) | **412줄짜리 3단계 위저드 `RuleForm`이 페이지 최상단에 항상 인라인으로 펼쳐져** 기존 규칙 목록 확인·실행 동선을 가로막음 | **화면**: 규칙 현황·쿼터(`N/5`)·채널 상태 Bento 요약 + 2열 규칙 카드 목록<br>**모달**: `[+ 새 알림 규칙 추가]` / `[수정]` 클릭 시 열리는 위저드 `ResponsiveModal` |
| **환경 설정** (`pages/Settings`) | 개인 설정과 **관리자 전역 인프라 키 8종(공공데이터·카카오 4종·OAuth 3종)**이 한 화면에 뒤섞여 있고, MCP 탭 하단에 **신규 토큰 발급 폼 + 클라이언트 JSON 가이드 + Tools 명세**가 길게 나열됨 | **화면**: 개인 표시 설정 Bento, 개인 알림/Gemini 연동, 활성 MCP 토큰 테이블, 내 계정/정보 Bento<br>**모달**: ① 관리자 `[시스템 API 키 설정]` 모달, ② MCP `[+ 새 토큰 발급]` 모달, ③ MCP `[연동 가이드 & 지원 도구]` 모달 |
| **관리자 센터** (`pages/admin`, `ActivityLog`, `Collect`) | 허용 계정 좌측 추가 폼 상시 점유(재발급 임시비번이 좌측 하단에 떠 모바일에서 안 보임), Geocode 탭 내 좁은 인라인 지도(`CoordPickerMap`), 모바일 로그 필터 3줄 점유, 1·2차 동일 탭 중첩 | **화면**: Bento KPI 요약 + 핵심 운영 큐/테이블(Scroll-loading) + 2차 탭 `SegmentedControl` 위계 분리<br>**모달**: ① `[계정 추가 / 임시 비번 확인]` 모달, ② `[단지 좌표 수동 편집]` 지도 모달, ③ 위험 삭제/초기화 텍스트 검증 모달, ④ 모바일 SQL 스키마/로그 필터 시트 |

---

## 2. 구현 가드레일 (Implementer 필수 준수 규칙)

코드 수정 담당 에이전트(Hydrogen Medium)는 모든 변경에서 아래 프로젝트 규칙을 엄격히 준수해야 한다.

1. **i18n 동기화 강제**:
   - 새로 추가하거나 변경하는 모든 사용자 노출 문자열은 하드코딩하지 않고 `packages/dashboard/src/locales/ko/*.ts`와 `packages/dashboard/src/locales/en/*.ts` 양쪽에 동시 정의한다.
   - 작업 완료 시 반드시 루트에서 `npm run check:i18n`을 실행하여 누락·빈 키 `0건`을 확인한다.
2. **시맨틱 디자인 토큰 강제 & 금지 스타일**:
   - 배경·텍스트·테두리는 반드시 시맨틱 클래스(`bg-normal`, `bg-alternative`, `bg-elevated`, `text-strong`, `text-neutral`, `text-assistive`, `border-normal`, `bg-primary`, `text-primary`, `text-signal`, `text-warn`)를 사용한다.
   - 신규/수정 코드에서 `bg-white`, `dark:bg-slate-900`, `text-slate-*` 하드코딩 및 보라색 계열 그라디언트 버튼(`from-violet-* to-indigo-*`), 과도한 아이콘 장식, 3중 이상 중첩 카드를 금지한다.
3. **전역 Z-Index 계층 및 Portal 원칙 (`docs/05_DESIGN.md` 4-1절)**:
   - `z-10`(지도·차트 내부 컨트롤) → `z-20`(모바일 시트 백드롭) → `z-30`(Sticky 사이드바·헤더·하단탭바) → `z-40`(Portal 드롭다운·팝오버) → `z-50` 백드롭 / `z-[55]` 모달·드로어 본문.
   - 모든 모달·바텀시트·팝오버는 반드시 `createPortal(..., document.body)`로 렌더링하여 조상 컨테이너의 `overflow`·`transform`·`sticky` 스태킹 컨텍스트 간섭을 원천 차단한다.
4. **반응형 검증 기준**:
   - 모바일(`390px`), 태블릿(`768px ~ 1023px`), 데스크톱(`1280px+`) 3개 구간에서 가로 넘침, 텍스트 겹침, 터치 타깃 미달(최소 `36px~40px` 권장)이 없어야 하며 숫자 지표에는 `tabular-nums`를 적용한다.
5. **기존 비즈니스 로직·API 시그니처 보존**:
   - 백엔드 API 스펙 및 데이터 상태 흐름(`initData`를 통한 지도→규칙 생성, 종합현황→단지분석 드릴다운, URL 쿼리 동기화 등)이 깨지지 않도록 유지한다.

---

## 3. 단계별 상세 개발 계획 (Phase 1 ~ Phase 6)

### Phase 1. 모던 UI 코어 프리미티브 및 애니메이션/로딩 인프라 구축
**목표**: 전 페이지 개편의 기반이 되는 반응형 훅, 반응형 모달, 스켈레톤, 스태거 모션, 무한 스크롤 공통 모듈 완성

- **작업 파일**:
  - 수정: `packages/dashboard/src/useBreakpoint.ts`
  - 수정: `packages/dashboard/src/styles.css`
  - 수정: `packages/dashboard/src/components/ui/Modal.tsx`, `BottomSheet.tsx`, `ConfirmDialog.tsx`, `index.ts`
  - 신규: `packages/dashboard/src/components/ui/ResponsiveModal.tsx`
  - 신규: `packages/dashboard/src/components/ui/Skeleton.tsx`
  - 수정: `packages/dashboard/src/components/common/BentoGrid.tsx`, `DataTable.tsx`, `ResponsiveTabs.tsx`, `index.ts`
  - 수정: `packages/dashboard/src/components/charts/ChartFrame.tsx`
  - 신규: `packages/dashboard/src/hooks/useInfiniteSlice.ts`
  - 신규: `packages/dashboard/src/components/common/ScrollSentinel.tsx`

- **세부 구현 명세**:
  1. **3단계 브레이크포인트 확장 (`useBreakpoint.ts`)**:
     - 기존 반환값(`isMobile`, `isSmallMobile`, `isNarrow`, `windowWidth`) 하위 호환을 유지하면서 아래 불리언 파생값을 추가한다:
       - `isMobile`: `windowWidth < 768`
       - `isTablet`: `windowWidth >= 768 && windowWidth < 1024`
       - `isDesktop`: `windowWidth >= 1024`
       - `isWide`: `windowWidth >= 1280`
  2. **Portal 내장 `Modal` / `BottomSheet` 정비 및 `ResponsiveModal` 신설**:
     - `Modal.tsx`와 `BottomSheet.tsx` 모두 내부에서 `typeof document !== "undefined" ? createPortal(..., document.body) : null`을 사용하도록 개선하고, 백드롭 `z-50` / 카드 본문 `z-[55]` 계층을 명시한다.
     - `ResponsiveModal.tsx` 신설: `useBreakpoint()`의 `isMobile`이 `true`이면 `BottomSheet`(`maxHeight="max-h-[88dvh]"`), `false`(태블릿·PC)이면 `Modal`을 자동 렌더링하는 통합 오버레이 컴포넌트 제공.
     - `ConfirmDialog.tsx` 확장: 선택적 확인 문구 입력(`requireConfirmText?: string`) 옵션을 지원하여 DB 초기화 등 고위험 작업에서 `window.prompt`를 완전히 대체한다.
  3. **맞춤형 Skeleton UI 시스템 (`Skeleton.tsx`)**:
     - 시맨틱 토큰 기반 은은한 Shimmer 애니메이션(`@keyframes skeleton-shimmer`, 라이트/다크 자동 대응, `prefers-reduced-motion` 시 정적 반투명 처리)을 `styles.css`에 추가한다.
     - 제공 프리셋:
       - `<Skeleton className="..." />` (기본 블록/원형/텍스트 바)
       - `<StatCardSkeleton count={4} />`
       - `<ChartSkeleton heightClassName="..." />` (`ChartFrame`의 `loading={true}` 내부 기본 로더를 스피너에서 `ChartSkeleton`으로 업그레이드)
       - `<TableRowsSkeleton columns={5} rows={6} />` (`DataTable`의 `loading={true}` 내부 기본 로더로 연동)
       - `<CardListSkeleton count={4} />`
       - `<AppShellSkeleton />` (`App.tsx` 초기 `auth === null` 및 페이지 `Suspense` 폴백에 적용)
  4. **GPU 가속 Stagger 애니메이션 & Dead CSS 정리 (`styles.css`, `BentoGrid.tsx`)**:
     - `styles.css`에 `.animate-stagger-in` 유틸리티를 추가한다 (`fade-in-up` 커브 재사용 + `animation-delay: calc(min(var(--stagger-idx, 0), 8) * 45ms)`, `prefers-reduced-motion: reduce` 시 즉시 표시).
     - `BentoGrid`에 `stagger?: boolean`(기본 `true`) 옵션을 추가해 직계 `BentoItem` 자식들에게 자동으로 `--stagger-idx` 스타일 변수를 주입할 수 있게 하고, `BentoItem`에도 `mdRow` 등 태블릿 행/열 정렬 보조 옵션을 보강한다.
     - 미작동 `animate-in fade-in slide-in-from-* zoom-in-95` 클래스를 전수 검색하여 실제 동작하는 `.animate-fade-in` / `.animate-fade-in-up` / `.animate-stagger-in`으로 치환한다.
  5. **공통 Scroll-loading 훅 및 센티넬 (`useInfiniteSlice.ts`, `ScrollSentinel.tsx`)**:
     - `useInfiniteSlice<T>(items: T[], options?: { initialCount?: number; step?: number; resetKey?: unknown })`: 필터/검색어(`resetKey`) 변경 시 자동으로 초기 개수로 리셋되며 `{ visibleItems, hasMore, loadMore, totalCount }`를 반환한다.
     - `<ScrollSentinel hasMore={hasMore} loading={loading} onLoadMore={loadMore} rootRef={scrollContainerRef} loadedCount={...} totalCount={...} />`: `IntersectionObserver`(`rootMargin: "200px"`)로 뷰포트 스크롤 및 내부 스크롤 컨테이너(`rootRef`) 양쪽을 모두 지원하며, 키보드/수동 접근성을 위한 폴백 "더 보기" 버튼과 완료 안내 문구를 내장한다.
  6. **`ResponsiveTabs` 태블릿 스크롤 힌트 개선**:
     - `md+` 밑줄 탭에서도 탭이 오버플로우될 때 가로 스크롤 및 드래그/마스크 처리가 자연스럽게 동작하도록 개선하고, 서브 내비게이션용 `variant?: "underline" | "segmented"` 옵션을 지원해 중첩 탭 위계를 구분한다.

---

### Phase 2. 홈 대시보드 & 단지 지도 탐색 개편 (`dashboard`, `map`, `App.tsx`)
**목표**: 첫 진입 화면의 반응형 밸런스를 완성하고, 단지 지도 좌측 패널의 필터 과밀과 구식 페이징을 해소

- **작업 파일**:
  - `packages/dashboard/src/App.tsx`
  - `packages/dashboard/src/pages/Dashboard.tsx`, `pages/dashboard/DesktopDashboardView.tsx`, `MobileDashboardView.tsx`, `DashboardStatCards.tsx`, `RegionManagerModal.tsx`, `RegionCollectModal.tsx`
  - `packages/dashboard/src/pages/map/index.tsx`, `ComplexListSection.tsx`, `ComplexListItem.tsx`, `RegionMapView.tsx`, `SelectedComplexCard.tsx`
  - `packages/dashboard/src/components/ComplexAuctionDetailModal.tsx`

- **세부 구현 명세**:
  1. **초기 진입 스켈레톤 (`App.tsx`, `Dashboard.tsx`)**:
     - `auth === null` 또는 대시보드 `state === undefined` 초기 페칭 시 빈 텍스트 대신 `<AppShellSkeleton />` 및 대시보드 Bento 골격(`ChartSkeleton` + `StatCardSkeleton` + `CardListSkeleton`)을 렌더링하여 CLS를 제거한다.
  2. **대시보드 태블릿(`md`) · PC(`lg`) Bento 최적화**:
     - 태블릿(`768~1023px`)에서 지도(`md=6`) 아래 `DashboardStatCards`가 2×2 또는 4열 컴팩트 그리드로 정돈되게 하고, 하단 `RecentRuns`(`md=3, lg=6`)와 `AlertHistorySection`(`md=3, lg=6`)을 나란히 배치하여 세로 스크롤 길이를 줄인다.
     - `RegionManagerModal`, `RegionCollectModal`, `ComplexAuctionDetailModal`을 `ResponsiveModal` 기반으로 통일해 모바일에서는 바텀시트, 태블릿/PC에서는 중앙 모달로 열리게 한다.
  3. **단지 지도 좌측 패널 다이어트 & 상세 필터 모달화 (`ComplexListSection.tsx`)**:
     - **화면에 즉시 노출**: ① 지역 요약 + 검색창, ② 법정동 가로 스크롤 칩, ③ `[단지 수 · 정렬 셀렉트 · 상세 필터 버튼(활성 개수 배지)]` 컴팩트 컨트롤 바, ④ 활성 필터가 있을 때만 나타나는 해제 가능 요약 칩(`300세대+ ×`, `경매 진행 ×` 등), ⑤ 단지 카드 리스트.
     - **모달 분리**: 상시 펼쳐져 있던 `ComplexMetaFilterBar`(세대수·준공연도·주차대수)와 경매 유무 조건을 **`단지 상세 필터 모달`(`ResponsiveModal`)**로 이동한다.
     - **저빈도 관리 버튼 정리**: `좌표 수집` / `대장 수집` 배치 실행 버튼은 관리자이거나 미수집 건이 있을 때 헤더 우측의 컴팩트 아이콘/관리 팝오버(또는 확인 모달)로 정돈해 일반 탐색 시선을 방해하지 않게 한다.
  4. **단지 지도 전 구간 Scroll-loading 일원화 & Skeleton/Stagger**:
     - 모바일 플로우 모드뿐만 아니라 **태블릿/PC 좌측 카드 리스트(`!isFlowLayout`) 내부 스크롤 컨테이너**에도 `<ScrollSentinel rootRef={listContainerRef} />`를 적용한다.
     - 기존 하단 페이지네이션 번호 바와 `10/20/50개씩` 셀렉트를 제거해 리스트 가시 면적을 대폭 넓힌다.
     - 지역 전환 로딩 중에는 `<CardListSkeleton count={5} />`을 표시하고, 초기 로드 아이템에 가벼운 `.animate-stagger-in`을 부여한다.
     - `pages/map/index.tsx` 및 하위 파일의 하드코딩 `slate-*` / `bg-white` 클래스를 시맨틱 토큰으로 전량 치환한다.

---

### Phase 3. 실거래 심층 분석 4개 탭 전면 개편 (`GraphDashboard`, `Overview`, `Complex`, `Nearby`, `Insight`)
**목표**: 분석 페이지의 복잡한 다단 필터와 보조 도구를 모달로 정리하고, 데이터 시각화를 Bento Grid 중심으로 재편

- **작업 파일**:
  - `packages/dashboard/src/pages/GraphDashboard.tsx`, `ComplexAnalysisPage.tsx`
  - `packages/dashboard/src/pages/graph/FilterPanel/*`
  - `packages/dashboard/src/pages/graph/OverviewTab/*`
  - `packages/dashboard/src/pages/graph/ComplexTab/*`
  - `packages/dashboard/src/pages/graph/NearbyStationTab/*`
  - `packages/dashboard/src/pages/graph/InsightTab.tsx`

- **세부 구현 명세**:
  1. **`FilterPanel` 1줄 핵심화 + `[상세 조건 · 프리셋]` 모달 분리**:
     - **화면에 즉시 노출 (Primary Bar)**:
       - 종합 현황: `[다중 지역 선택 드롭다운]` + `[기간 퀵선택(1년/2년/3년) 또는 월 범위]` + `[상세 조건(활성 N)]` 버튼 + `[조회]` Primary 버튼.
       - 단지 분석: `[지역 선택]` + `[단지명 자동완성 검색]` + `[기간 퀵선택]` + `[상세 조건(활성 N)]` 버튼 + `[조회]` 버튼.
       - 모바일(`< 768px`)에서는 접힘 상태에서 현재 적용 조건 요약 바 + `[조건 변경]` 터치로 즉시 열람.
     - **모달 분리 (`ResponsiveModal`)**:
       - `프리셋 불러오기 / 새 프리셋 저장 / 삭제`
       - `전용면적 최소~최대 직접 입력`
       - `건축물대장 메타 조건 (세대수, 세대당 주차대수, 준공연도/연차)`
       - `면적 기준(분양/전용) 및 표시 단위(평/㎡) 설정` (탭 우측의 작은 버튼 4개 묶음도 깔끔한 단일 토글 또는 상세 설정과 연동해 모바일 탭바 줄바꿈 해소)
     - 상세 조건이 1개 이상 활성화된 경우 필터 바 하단에 클릭 한 번으로 개별 해제(`×`) 가능한 컴팩트 `Chip` 리스트를 노출한다.
  2. **종합 현황 탭 (`OverviewTab`) Bento Grid & Skeleton**:
     - 상단에 현재 조회된 실거래 데이터의 핵심 요약 KPI 4종(`총 거래건수`, `평균 거래가`, `기간 최고가 거래`, `거래 단지 수`)을 `BentoGrid` (`md=3, lg=3` × 4, Stagger 적용)로 신설하여 첫눈에 핵심 수치를 파악하게 한다.
     - 본문 차트/매트릭스를 `BentoGrid`로 구성: 월별 시계열 추이(`md=6, lg=12`) + 지역·평형 피벗 요약 매트릭스(`md=6, lg=12` 또는 `lg=7`) + 거래 활발 단지 비교(`md=6, lg=12` 또는 `lg=5`).
     - 데이터 페칭 중에는 스피너 박스 대신 `<StatCardSkeleton />` + `<ChartSkeleton />`을 표시한다.
  3. **단지 분석 탭 (`ComplexTab` & `ComplexAnalysisPage`)**:
     - 로딩 중 스피너를 단지 헤더 스켈레톤 + `BentoGrid` 차트 스켈레톤 + 테이블 스켈레톤으로 교체한다.
     - `ComplexRecentTradesTable.tsx`: 전체 거래 내역 일괄 렌더링을 `useInfiniteSlice`(초기 30건, 스크롤 시 30건씩 추가 노출) + `<ScrollSentinel />`로 전환하고, 모바일에서 거래구분/동 정보 가독성을 다듬는다.
     - `InfraModal`을 공통 `ResponsiveModal` 기반으로 정렬한다.
  4. **역세권 검색 탭 (`NearbyStationTab`)**:
     - `StationSearchCard` 우측 `[좌표 캐싱 설정]` 클릭 시 카드 아래에 인라인으로 펼쳐지던 `Geocoding 좌표 캐싱 관리` 섹션을 **`ResponsiveModal`**로 분리하고, 실시간 API 설명 문구는 깔끔한 보조 캡션/툴팁으로 정돈한다.
     - 검색 결과를 `BentoGrid` (`StationComplexList` `md=6, lg=4` + `StationMapView` `md=6, lg=8`)로 배치하고, `StationComplexList`에 `useInfiniteSlice`(20건 단위 Scroll-loading) 및 로딩 중 `<CardListSkeleton />`을 적용한다.
  5. **AI 인사이트 탭 (`InsightTab`) 구조 역전 & 표준화**:
     - **화면에 즉시 노출**: 상단에 **[현재 조회 조건 요약 + 원클릭 Gemini AI 리포트 자동 생성 히어로 카드]**와 우측 보조 액션 **`[프롬프트 빌더 / 수동 등록]`** 버튼을 배치하고, 그 바로 아래에 **저장된 AI 분석 보고서 카드 그리드(`BentoGrid` / 아코디언 + 모달 열람, Stagger 적용)**가 첫 화면의 주인공으로 보이게 한다.
     - **모달 분리**: 외부 LLM 복사·붙여넣기용 `AI 프롬프트 생성기`와 `수동 마크다운 보고서 등록 폼`은 `[프롬프트 빌더 / 수동 등록]` 클릭 시 열리는 `ResponsiveModal(size="xl")` 안의 탭(`프롬프트 복사` / `외부 응답 등록`)으로 깔끔하게 수납한다.
     - 기존 수제 상세 모달(`modalInsight`)은 `ResponsiveModal`로, `window.confirm`/`alert`는 `ConfirmDialog`/`Toast`(또는 인라인 에러 메시지)로 교체하고, 보라색 그라디언트 버튼을 시맨틱 `bg-primary` 버튼으로 통일하며, 파일 내 하드코딩된 로컬 `i18n` 사전을 전역 `locales/{ko,en}`으로 이관한다.

---

### Phase 4. 알림 및 관심 규칙 페이지 개편 (`RulesPage`)
**목표**: 상단을 가로막던 412줄짜리 생성 위저드를 모달로 분리하고, 등록된 알림 규칙 중심의 직관적 화면 구축

- **작업 파일**:
  - `packages/dashboard/src/pages/rules/index.tsx`, `RuleList.tsx`, `RuleForm.tsx`, `RuleFormStepComplex.tsx`

- **세부 구현 명세**:
  1. **3단계 위저드 `RuleForm` 모달화 (`ResponsiveModal`)**:
     - 페이지 상단 인라인 `RuleForm`을 제거하고, `PageHeader` 우측 `[+ 새 알림 규칙 추가]` 버튼 클릭 시 `ResponsiveModal(size="lg")`로 오픈한다.
     - 지도/분석 페이지에서 관심 단지 알림 등록(`initData` 전달)으로 진입했거나 기존 규칙 카드에서 `[수정]` 클릭 시 자동으로 해당 모달이 열리도록 연결(`window.scrollTo` 강제 점프 제거).
     - `RuleForm.tsx` Step 3의 `sm:col-span-2` 그리드 깨짐 버그를 부모 그리드(`md:grid-cols-2`)와 일치하도록 `md:col-span-2`로 수정하고, 스텝 인디케이터가 큰 글자 크기(`--app-font-size`)나 영문에서도 겹치지 않도록 플렉스 레이아웃을 보강한다.
  2. **상단 요약 Bento & 2열 규칙 카드 그리드**:
     - 상단에 `BentoGrid`로 핵심 요약 카드 배치: `[활성 규칙 / 일시정지 / 등록 한도(일반 N/5, 관리자 무제한)]` + `[텔레그램 알림 채널 연동 상태 & 빠른 설정 이동]`.
     - 본문에는 상태 필터(`전체` / `활성` / `일시정지`)와 함께 `RuleList` 카드를 `md:grid-cols-2` 그리드 + `.animate-stagger-in` 순차 등장 모션으로 렌더링한다.
  3. **Skeleton · Scroll-loading · 모달 마무리**:
     - 초기 `state === undefined`일 때 `"등록된 규칙이 없습니다"`가 먼저 뜨던 버그를 수정하여 `<StatCardSkeleton count={3} />` + `<CardListSkeleton count={4} />`을 표시한다.
     - 규칙 삭제 시 `window.confirm`을 `ConfirmDialog`로 교체하고, 생략된 단지 키워드(`"래미안 외 N곳"`) 클릭 시 전체 대상 단지 목록을 미니 모달/팝오버로 확인할 수 있게 한다.
     - 관리자가 다수 규칙(12개 초과)을 보유한 경우 `useInfiniteSlice` + `<ScrollSentinel />`로 점진 노출한다.

---

### Phase 5. 환경 설정 & 인증/공개 페이지 개편 (`SettingsPage`, `LoginPage`, `HomePage`)
**목표**: 개인 설정과 시스템 인프라 설정을 명확히 분리하고, 저빈도 가이드·발급 폼을 모달화하여 깔끔한 Bento 설정 화면 완성

- **작업 파일**:
  - `packages/dashboard/src/pages/Settings.tsx`
  - `packages/dashboard/src/components/SettingsGeneralSection.tsx`, `SettingsNotificationSection.tsx`, `SettingsMcpSection.tsx`, `SettingsAccountSection.tsx`, `SettingsAboutSection.tsx`, `TelegramGuideModal.tsx`
  - `packages/dashboard/src/pages/Login.tsx`, `pages/public/HomePage.tsx`, `PublicLayout.tsx`

- **세부 구현 명세**:
  1. **표시 설정 · 계정 · 서비스 정보 `BentoGrid` 재구성**:
     - `SettingsGeneralSection`: 풀폭 1열로 늘어져 있던 5개 카드를 `BentoGrid`로 재편 — `[화면 테마(md=3, lg=4)]` + `[표시 언어(md=3, lg=4)]` + `[글꼴(md=3, lg=4)]` + `[액센트 컬러(md=3, lg=5)]` + `[글자 크기 슬라이더 & 실시간 프리뷰(md=6, lg=7)]`.
     - `SettingsAccountSection`: `[내 계정 정보 & 비밀번호 변경(md=6, lg=7)]` + `[세션/권한 등급 안내(md=6, lg=5)]` Bento 구성.
     - `SettingsAboutSection`: 브랜드 소개·실행 환경(PWA)·버전/빌드 메타·법적 고지 링크를 비대칭 `BentoGrid` + Stagger 모션으로 정돈.
  2. **외부 API 연동 탭 (`SettingsNotificationSection`) 다이어트**:
     - **화면에 즉시 노출**: 개인이 자주 확인·설정하는 **[텔레그램 알림 봇 설정 카드]** + **[개인 Gemini API 키 설정 카드]** (`BentoGrid` 2열 배치) 및 상단 연동 상태 배지 요약 카드.
     - **모달 분리**: 최초 구축 이후 거의 수정하지 않는 관리자 전용 **전역 시스템 인프라 API 키 8종**(공공데이터 실거래 키, 카카오 REST/JS/Native·도로명주소 키 4종, Google OAuth 3종) 입력 폼은 화면에서 숨기고, 관리자용 `[시스템 인프라 연동 현황]` 요약 카드의 **`[시스템 API 키 설정]` 버튼 클릭 시 열리는 `ResponsiveModal(size="xl")`**로 분리한다.
     - 초기 설정 조회 중 스피너 대신 카드형 입력 스켈레톤을 렌더링하여 높이 급변(CLS)을 막고, `TelegramGuideModal`도 `ResponsiveModal`로 통일한다.
  3. **MCP 연동 탭 (`SettingsMcpSection`) 모달화 & 버그 수정**:
     - **화면에 즉시 노출**: **[SSE 엔드포인트 URL 복사 카드]** + 상단 `[+ 새 토큰 발급]` / `[클라이언트 연동 가이드]` 버튼 + **[발급된 활성 토큰 목록]**.
     - **모달 분리**:
       1) **신규 토큰 발급 폼 & 1회성 원문 키 복사 화면** → `[+ 새 토큰 발급]` 클릭 시 열리는 `ResponsiveModal(size="md")`로 분리하여 발급 직후 주목도와 보안성을 높인다.
       2) 하단 절반을 차지하던 **Claude/Cursor/Antigravity JSON 설정 가이드 + 지원 MCP Tools 6종 명세** → `[클라이언트 연동 가이드]` 클릭 시 열리는 `ResponsiveModal(size="lg")`로 분리한다.
     - 초기 `loading === true`일 때 `"발급된 토큰이 없습니다"`가 먼저 노출되던 버그를 수정하여 `<TableRowsSkeleton />`을 표시하고, 토큰 폐기 시 `window.confirm` 대신 `ConfirmDialog`를 사용한다.
  4. **로그인 & 서비스 소개 홈 (`Login.tsx`, `HomePage.tsx`)**:
     - `Login.tsx`: 우측 상단에 테마 토글과 함께 **언어 전환(KO/EN) 버튼**을 추가하고, 주 인증 수단인 **Google 로그인 버튼을 최상단 Primary CTA**로 배치하며 로컬 이메일/임시비밀번호 로그인은 그 아래 간결한 구분선(또는 접이식 토글)으로 배치해 위계를 바로잡는다.
     - `HomePage.tsx`: 균등 `2×2` 기능 소개 그리드를 비대칭 **`BentoGrid` 쇼케이스**(`lg=7` + `lg=5` / `lg=5` + `lg=7`)로 재구성하고 히어로~카드 영역에 `.animate-stagger-in` 등장 모션을 부여한다 (`/privacy`, `/terms` 독립 URL 라우팅은 OAuth 검수 요건 준수를 위해 그대로 유지).

---

### Phase 6. 관리자 센터 · 수집 리포트 · 활동 로그 고도화 (`AdminPage`, `Collect`, `ActivityLog`, `DatabaseAdmin`)
**목표**: 대량 데이터를 다루는 관리자 화면에 Scroll-loading·Skeleton·Bento Grid를 전면 도입하고 위험/복잡 도구를 모달로 격리

- **작업 파일**:
  - `packages/dashboard/src/pages/AdminPage.tsx`, `Collect.tsx`, `ActivityLog.tsx`, `AllowedAccountsPage.tsx`
  - `packages/dashboard/src/components/activity/*`
  - `packages/dashboard/src/pages/admin/DatabaseAdmin/*`

- **세부 구현 명세**:
  1. **관리자 중첩 탭 위계 분리 (`AdminPage.tsx`, `DatabaseAdmin/index.tsx`)**:
     - 1차 관리자 탭(`수집 관리 / DB 관리 / 허용 계정 / 활동 로그`)은 기존 `ResponsiveTabs(variant="underline")`를 유지하고, `DatabaseAdmin` 내부 2차 서브탭(`SQL 콘솔 / 좌표 관리 / 경매 관리 / 데이터 정리`)은 `SegmentedControl`(또는 `ResponsiveTabs variant="segmented"`)로 렌더링하여 2단 밑줄/알약 중첩 혼란을 제거한다.
  2. **데이터 수집 리포트 (`Collect.tsx`)**:
     - KPI 3종(`BentoItem md=2 lg=4` × 3) + 수집 추이 복합 차트(`md=6, lg=8`) + 선택일 지역별 수집 랭킹(`md=6, lg=4`)을 단일 `BentoGrid`로 통합해 좌우 카드 높이를 정렬한다.
     - 초기 로딩 시 KPI 카드가 아예 사라져 발생하던 CLS를 `<StatCardSkeleton count={3} />` + `<ChartSkeleton />` + `<CardListSkeleton />`으로 완전 제거한다.
     - 차트 양측 Y축 폭에 `useChartResponsive()`를 적용해 390px 모바일 플롯 가독성을 확보하고, 우측 지역별 리스트에 `useInfiniteSlice`(30건 단위 Scroll-loading)를 적용한다.
     - 헤더 우측 액션에 **`[수집 지역 관리]`** 버튼을 추가해 대시보드로 나가지 않고도 `RegionManagerModal` / `RegionCollectModal`을 바로 띄울 수 있게 연결한다.
  3. **활동 로그 (`ActivityLog.tsx`, `components/activity/*`)**:
     - KPI 4종(`DAU`, `WAU`, `MAU`, `누적 사용자/로그`: `md=3, lg=3` × 4) + 14일 추이(`md=6, lg=8`) + 유형별 분포 도넛 & 내부 범례 통합(`md=6, lg=4`)을 `BentoGrid`로 구성한다(태블릿 및 1024px 노트북에서도 깔끔하게 정렬).
     - 모바일(`< 768px`)에서는 검색창 + `[상세 필터(활성 배지)]` 1줄만 노출하고, 활동 유형·일자 선택은 `BottomSheet`로 분리한다.
     - 로그 목록은 기존 `limit/offset` API를 활용한 **서버 연동 Scroll-loading**(`<ScrollSentinel />` 도달 시 다음 페이지 append)으로 개선하고, 초기/필터 변경 시 스피너 대신 `<StatCardSkeleton />` 및 `<TableRowsSkeleton />`(모바일은 `<CardListSkeleton />`)을 렌더링한다.
     - `ActivityLogDetailModal`을 공통 `ResponsiveModal`로 교체한다.
  4. **허용 계정 관리 (`AllowedAccountsPage.tsx`)**:
     - 하드코딩된 `const locale = "ko"`를 `useLocale()` 연동으로 수정한다.
     - 상단 요약 KPI(`전체 허용 계정`, `관리자`, `일반 사용자`) + 승인 계정 검색/목록 중심으로 화면을 단순화하고, 좌측 컬럼을 상시 차지하던 **신규 계정 초대 폼 및 1회성 임시 비밀번호 발급 안내 박스를 `ResponsiveModal`로 분리**한다(비밀번호 재발급 클릭 시에도 즉시 모달로 임시 비밀번호가 떠서 모바일에서 스크롤을 올리지 않아도 바로 복사 가능).
     - 초기 로딩 `<TableRowsSkeleton />`, 계정 다량 시 `useInfiniteSlice`, 계정 삭제/초기화 시 `ConfirmDialog`를 적용한다.
  5. **데이터베이스 관리 (`DbSqlConsoleTab`, `DbGeocodeTab`, `DbAuctionTab`, `DbManagementTab`)**:
     - **`DbSqlConsoleTab`**:
       - **최우선 성능 개선**: 쿼리 결과 테이블(`filteredRows`)에 `useInfiniteSlice`(초기 50행, 스크롤 시 50행씩 추가 마운트) + `<ScrollSentinel />`을 적용하여 `LIMIT 1000` 조회 시에도 브라우저 프리징 없이 즉각 렌더링한다.
       - 데스크톱 분할 기준을 `xl:`(1280px)에서 `lg:`(1024px)로 낮추고, 모바일·태블릿(`< 1024px`)에서는 스키마 트리를 상시 노출하는 대신 **`[스키마 사전]` 버튼 클릭 시 열리는 `ResponsiveModal` / `BottomSheet`**로 분리해 쿼리 입력과 결과 확인에 집중시킨다.
       - 쓰기 쿼리 실행 확인을 `ConfirmDialog`로, `RowDetailModal`을 `ResponsiveModal`로 교체하고 실행 중 `<TableRowsSkeleton />`을 표시한다.
     - **`DbGeocodeTab`**:
       - `loadingPending` 및 초기 `!geocodeStats` 상태에서 스켈레톤을 렌더링하여 로딩 중 `"미확보 단지가 없습니다"` 배너가 먼저 뜨던 버그를 해결한다.
       - 인라인으로 펼쳐지던 **수동 좌표 피커 지도(`CoordPickerMap`) 및 위경도 편집 폼**, 그리고 **배치 실패 상세 내역 테이블**을 각각 **`단지 좌표 편집 모달`(`ResponsiveModal size="lg"`)**과 **`실패 내역 상세 모달`**로 분리한다.
       - 미확보 단지 큐에 `useInfiniteSlice`(30건 단위 Scroll-loading)를 적용한다.
     - **`DbAuctionTab`**:
       - 상단 수집 엔진 제어 카드(`md=6, lg=4`) + 4대 경매 KPI(`md=3, lg=2` × 4)를 `BentoGrid`로 분리 배치하고 로딩 스켈레톤을 적용한다.
       - 미매핑 경매 물건 큐(`unmatched`)에 `useInfiniteSlice`(20건 단위 Scroll-loading)를 적용하고 모바일 카드 레이아웃 밀도를 정돈한다.
     - **`DbManagementTab`**:
       - 지역 삭제·단지 삭제·전체 DB 초기화의 네이티브 `confirm()` / `prompt()`를 제거하고 `ConfirmDialog`(`requireConfirmText` 입력 검증 포함) 모달로 안전하게 보호한다.

---

## 4. 문서 동기화 및 검수 기준 (Review & Release Gate)

### 4.1 디자인 가이드 문서 동기화 (`docs/05_DESIGN.md`)
구현 완료 단계에서 `docs/05_DESIGN.md`에 아래 변경 스펙을 간결하게 반영한다:
- `useBreakpoint()` 3단계 분기(`isMobile` / `isTablet` / `isDesktop` / `isWide`) 규격
- `ResponsiveModal` (PC `Modal` ↔ 모바일 `BottomSheet` 자동 전환 및 `createPortal` 원칙) 및 정보 위계(핵심 즉시 노출 vs 저빈도 옵션 모달화) 가이드라인
- `Skeleton`, `.animate-stagger-in`, `useInfiniteSlice` / `ScrollSentinel` 공통 패턴

### 4.2 코디네이터(검수자) 통과 체크리스트
코드 수정 완료 후 아래 모든 게이트를 통과해야만 `main` 머지 및 릴리즈를 승인한다:

1. **전체 빌드 & 타입 검증**:
   - `npm run build` (`@myhome/shared` → `@myhome/collector` → `@myhome/dashboard` TypeScript 컴파일 및 Vite 프로덕션 번들링 에러 `0건`)
2. **자동화 테스트 & i18n 무결성**:
   - `npm test` (전 워크스페이스 테스트 100% 통과)
   - `npm run check:i18n` (한국어·영어 번역 키 동기화 100% 통과)
3. **코드 품질 & 정적 규칙 전수 검사**:
   - 미작동 `animate-in` / `zoom-in-95` / `slide-in-from-*` 잔존 여부 (`rg "animate-in"` 결과 `0건`)
   - 네이티브 `window.confirm` / `prompt` / `alert` 잔존 여부 (`0건` 목표)
   - 신규/개편 컴포넌트의 하드코딩 `slate-*` / `bg-white` 및 보라색 그라디언트 클리셰 여부
   - 모달 `createPortal(..., document.body)` 및 ESC 닫기·스크롤 락 정상 작동 여부
4. **반응형 3대 뷰포트 검증 (`390px` 모바일 / `768px~820px` 태블릿 / `1440px` PC, 라이트·다크 테마)**:
   - 가로 스크롤 깨짐 없음, Bento Grid 높이 정렬, Stagger 모션 자연스러움, Scroll-loading 연속 로드, 초기 진입 시 빈 상태 깜빡임(Flash of Empty State) 및 CLS 부재 확인.

### 4.3 역할 분담 및 머지·릴리즈 경계
1. **구현 에이전트(Hydrogen Medium) 작업 범위**:
   - 반드시 `feat/modern-ui-overhaul` 브랜치에서 Phase 1 ~ Phase 6 및 `docs/05_DESIGN.md` 동기화를 점진적으로 커밋하고, `npm run build` · `npm test` · `npm run check:i18n` 통과 확인 후 `origin/feat/modern-ui-overhaul` 브랜치로 `git push`까지만 수행한다.
   - **`main` 브랜치 직접 머지, 버전 번호 변경(`package.json` 등), GitHub Release 생성은 절대 수행하지 않는다.**
2. **코디네이터 검수 및 후속 절차**:
   - 검수 세션에서 `feat/modern-ui-overhaul` 변경분 전체에 대해 4.2절 체크리스트를 검증하고, 미비점이 있으면 보완 후 통과 시 `main` 머지를 진행한다.
   - 버전 범프 및 GitHub Release 배포는 별도 절차로 진행한다.

