/**
 * 대시보드 Bento 배치 span.
 *
 * 태블릿 본문(컨테이너 540~899px, 6열)에서는 지도 5 + 스탯 1로
 * 스탯 카드를 좁은 1열 스택으로 줄이고 지도를 최대한 넓게 쓴다.
 * 데스크톱 본문(>=900px, 12열)도 지도 9 + 스탯 3으로 같은 비율을 유지한다.
 * 스탯 패널을 접으면 지도가 행 전체(md=6/lg=12)를 쓴다.
 * 최근 체크/알림은 둘 다 열리면 반반, 한쪽만 열리면 열린 쪽이 넓어진다.
 */
/** 지도 카드 최소 높이. */
export const DASHBOARD_MAP_HEIGHT_CLASS =
  "min-h-[400px] lg:min-h-[500px] xl:min-h-[620px]";

export const DASHBOARD_BENTO_SPANS = {
  map: { md: 5, lg: 9 },
  stats: { md: 1, lg: 3 },
  recentRuns: { md: 3, lg: 6 },
  alertHistory: { md: 3, lg: 6 },
} as const;

/** 스탯 패널 접힘 여부에 따른 지도 span. 접히면 전폭. */
export function dashboardMapSpan(statsOpen: boolean): { md: 5 | 6; lg: 9 | 12 } {
  return statsOpen ? { md: 5, lg: 9 } : { md: 6, lg: 12 };
}

/**
 * 지도 아래 두 패널 span. 한쪽을 접으면 접힌 쪽은 헤더만 남는 좁은 폭,
 * 열린 쪽이 남은 폭을 가져 내용이 잘리지 않게 한다.
 */
export function dashboardLowerSpans(recentOpen: boolean, alertOpen: boolean) {
  if (recentOpen === alertOpen) {
    return {
      recentRuns: { md: 3 as const, lg: 6 as const },
      alertHistory: { md: 3 as const, lg: 6 as const },
    };
  }
  return recentOpen
    ? {
        recentRuns: { md: 4 as const, lg: 9 as const },
        alertHistory: { md: 2 as const, lg: 3 as const },
      }
    : {
        recentRuns: { md: 2 as const, lg: 3 as const },
        alertHistory: { md: 4 as const, lg: 9 as const },
      };
}
