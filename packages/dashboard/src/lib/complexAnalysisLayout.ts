/**
 * 단지 분석 화면 컴팩트 레이아웃 상수 (MYHOME-009/010 톤).
 *
 * - KPI 4장은 차트 열 안 2x2 적층 대신 전폭 한 행(lib/statGridLayout)으로 뺀다.
 * - 입지 지도는 lg에서만 옆 패널과 나란히였고 태블릿(md)에서는 지도 아래로
 *   역세권 목록이 쌓여 스크롤이 길었다. md부터 2:1로 나란히 둔다.
 * - 단지 헤더 카드(평수 탭)는 스크롤 중에도 평수를 바꿀 수 있게 sticky.
 *   모바일은 상단 헤더(h-14) 아래, 태블릿 이상은 상단 여백만큼 띄운다.
 */
export const COMPLEX_CHART_SPANS = {
  trend: { md: 6, lg: 8 },
  floor: { md: 6, lg: 4 },
} as const;

/** 층별 분포는 보조 차트라 기본 높이보다 낮게 잡아 태블릿 적층 높이를 줄인다. */
export const COMPLEX_FLOOR_CHART_HEIGHT_CLASS = "h-[200px] md:h-[240px] lg:h-[320px]";

export const COMPLEX_INFRA_MAP_GRID_CLASS = "grid grid-cols-1 md:grid-cols-3 gap-3 items-start";
export const COMPLEX_INFRA_MAP_HEIGHT_CLASS = "h-[280px] md:h-[360px] lg:h-[420px]";
/** 지도 옆 역세권 패널 높이는 지도와 맞춘다 (모바일은 지도 아래에서 자체 스크롤). */
export const COMPLEX_INFRA_SIDE_HEIGHT_CLASS =
  "max-h-[280px] md:max-h-none md:h-[360px] lg:h-[420px]";

export const COMPLEX_HEADER_STICKY_CLASS = "sticky top-16 md:top-3 z-20";
