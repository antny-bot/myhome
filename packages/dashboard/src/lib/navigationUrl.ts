/**
 * 뷰 전환 시 사용할 URL을 결정한다.
 *
 * 지도 마커 클릭처럼 호출부가 먼저 `?view=analytics&lawdCode=...`를
 * history에 넣어 둔 경우, 뒤이은 onNavigate("analytics")가 쿼리를
 * `?view=analytics`로 덮어쓰면 지역 파라미터가 사라진다.
 * 이미 목표 뷰를 가리키는 URL이면 그대로 유지하고(null 반환),
 * 다른 뷰로 이동할 때만 깨끗한 `?view=<target>` URL을 만든다.
 */
export function resolveNavigateUrl(
  currentSearch: string,
  targetView: string
): string | null {
  const params = new URLSearchParams(currentSearch);
  if (params.get("view") === targetView) {
    return null;
  }
  return targetView === "map" ? "/" : `?view=${targetView}`;
}

export interface AnalyticsUrlParams {
  lawdCode?: string;
  regionName?: string;
  startDate?: string;
  endDate?: string;
  complexName?: string;
  tab?: "overview" | "complex" | "nearby" | "insight";
}

/** 분석 화면 진입 파라미터를 URL 쿼리에서 읽는다. 값이 없으면 undefined. */
export function parseAnalyticsUrlParams(search: string): AnalyticsUrlParams {
  const params = new URLSearchParams(search);
  const tab = params.get("tab");
  return {
    lawdCode: params.get("lawdCode") || undefined,
    regionName: params.get("regionName") || undefined,
    startDate: params.get("startDate") || undefined,
    endDate: params.get("endDate") || undefined,
    complexName: params.get("complexName") || undefined,
    tab:
      tab === "overview" || tab === "complex" || tab === "nearby" || tab === "insight"
        ? tab
        : undefined,
  };
}
