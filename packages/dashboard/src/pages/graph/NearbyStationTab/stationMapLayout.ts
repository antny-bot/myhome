// 역세권 검색 결과 레이아웃 순수 로직.
// 태블릿 본문(540~899px, 6열)에서 목록·지도가 전폭으로 적층되면
// 지도가 긴 목록 아래로 밀려 사라진 것처럼 보인다. 반반으로 나눠
// 지도와 목록을 같은 화면에 둔다. 데스크톱(12열)은 목록 4 + 지도 8.
export const NEARBY_BENTO_SPANS = {
  list: { md: 3, lg: 4 },
  map: { md: 3, lg: 8 },
} as const;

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
