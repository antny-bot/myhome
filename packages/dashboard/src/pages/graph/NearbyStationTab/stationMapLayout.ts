// 역세권 검색 결과 레이아웃 순수 로직.
// 단지 지도와 같은 패턴: 지도는 항상 전체 폭을 쓰고, 목록은 지도 위
// 오버레이 패널(펼치기 버튼으로 접기/펴기), 선택 단지 상세는 우측 패널.
// 모바일(<720px)은 바텀시트로 전환한다.

export type StationLayoutMode = "sheet" | "overlay";

/** 본문 컨테이너 폭 기준 모드. 회전 시에도 선택·목록 상태는 유지된다. */
export function stationLayoutMode(containerWidth: number): StationLayoutMode {
  return containerWidth < 720 ? "sheet" : "overlay";
}

/** 오버레이 목록 패널 폭 (단지 지도 목록 패널과 동일). */
export const STATION_LIST_PANEL_WIDTH = 320;
/** 우측 상세 패널 폭 (단지 지도 detailPanelWidth와 동일). */
export const STATION_DETAIL_PANEL_WIDTH = 320;

/**
 * 목록·상세 패널을 동시에 띄워도 지도가 가려지지 않는 최소 폭.
 * 이보다 좁은 태블릿에서는 상세를 열 때 목록을 자동으로 접어 겹침을 막는다.
 */
export const STATION_BOTH_PANELS_MIN_WIDTH =
  STATION_LIST_PANEL_WIDTH + STATION_DETAIL_PANEL_WIDTH + 384;

export function shouldAutoCloseStationList(
  containerWidth: number,
  hasSelected: boolean
): boolean {
  return hasSelected && containerWidth < STATION_BOTH_PANELS_MIN_WIDTH;
}

/**
 * 카카오맵 객체를 재사용할 수 있는지 판정.
 * 재검색 때 로딩 스켈레톤으로 지도 컴포넌트가 언마운트되면
 * 기존 지도 객체는 분리된(detached) 컨테이너를 가리킨다.
 * 그 객체에 setCenter만 하면 새 컨테이너에는 아무것도 그려지지 않는다.
 */
export function shouldRecreateStationMap(
  map: { getNode?: () => unknown } | null | undefined,
  container: unknown
): boolean {
  if (!map) return true;
  if (typeof map.getNode !== "function") return false;
  try {
    return map.getNode() !== container;
  } catch {
    return true;
  }
}
